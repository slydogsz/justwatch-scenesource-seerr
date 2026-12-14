import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const extensionDir = path.join(root, "dist", "chrome");
const fixture = fs.readFileSync(path.join(here, "fixtures", "scnsrc-home.html"));

const chromeCandidates = [
  process.env.CHROME_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
].filter(Boolean);

const chromePath = chromeCandidates.find((candidate) => fs.existsSync(candidate));
if (!chromePath) {
  console.log("Chrome/Edge not found; skipping end-to-end test.");
  process.exit(0);
}
assert.ok(fs.existsSync(path.join(extensionDir, "manifest.json")), "Run `python tools/build.py` before the end-to-end test.");

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const server = http.createServer((request, response) => {
  if (request.url === "/" || request.url.startsWith("/?")) {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(fixture);
    return;
  }
  response.writeHead(404);
  response.end("not found");
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const serverPort = server.address().port;

const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "jw-seerr-e2e-"));
const args = [
  "--headless=new",
  "--disable-gpu",
  // Ubuntu 24.04 restricts unprivileged user namespaces, which breaks the Chrome sandbox on CI.
  ...(process.platform === "linux" ? ["--no-sandbox"] : []),
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-background-networking",
  "--disable-component-update",
  "--disable-sync",
  "--disable-features=Translate,OptimizationHints,MediaRouter",
  `--user-data-dir=${profileDir}`,
  "--remote-debugging-port=0",
  `--disable-extensions-except=${extensionDir}`,
  `--load-extension=${extensionDir}`,
  "--host-resolver-rules=MAP www.scnsrc.me 127.0.0.1",
  "about:blank",
];
const chrome = spawn(chromePath, args, { stdio: ["ignore", "pipe", "pipe"] });
let chromeLog = "";
chrome.stdout.on("data", (data) => { chromeLog += data; });
chrome.stderr.on("data", (data) => { chromeLog += data; });

async function waitFor(fn, { timeout = 10000, interval = 100, label = "condition" } = {}) {
  const started = Date.now();
  let lastError;
  while (Date.now() - started < timeout) {
    try {
      const value = await fn();
      if (value) return value;
    } catch (error) {
      lastError = error;
    }
    await sleep(interval);
  }
  throw new Error(`Timed out waiting for ${label}${lastError ? `: ${lastError.message}` : ""}`);
}

class Cdp {
  constructor(webSocketUrl) {
    this.nextId = 1;
    this.pending = new Map();
    this.socket = new WebSocket(webSocketUrl);
    this.socket.onmessage = (event) => {
      const message = JSON.parse(event.data);
      if (!message.id) return;
      const pending = this.pending.get(message.id);
      if (!pending) return;
      this.pending.delete(message.id);
      if (message.error) pending.reject(new Error(`${message.error.message} (${message.error.code})`));
      else pending.resolve(message.result);
    };
  }

  async open() {
    if (this.socket.readyState === WebSocket.OPEN) return;
    await new Promise((resolve, reject) => {
      this.socket.onopen = resolve;
      this.socket.onerror = () => reject(new Error("Could not connect to DevTools."));
    });
  }

  send(method, params = {}, sessionId) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      const payload = { id, method, params };
      if (sessionId) payload.sessionId = sessionId;
      this.socket.send(JSON.stringify(payload));
    });
  }

  close() {
    try { this.socket.close(); } catch { /* ignore */ }
  }
}

async function evaluate(cdp, sessionId, expression) {
  const result = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || "Evaluation failed");
  }
  return result.result?.value;
}

const INSPECT_BUTTONS = `JSON.stringify([...document.querySelectorAll("[data-jw-seerr-host]")].map((host) => {
  const button = host.shadowRoot && host.shadowRoot.querySelector(".btn");
  const previous = host.previousElementSibling;
  return {
    label: (button && button.querySelector(".label") && button.querySelector(".label").textContent) || "",
    title: (button && button.title) || "",
    aria: (button && button.getAttribute("aria-label")) || "",
    parentTag: host.parentElement ? host.parentElement.tagName : "",
    prevTag: previous ? previous.tagName : "",
    prevHref: (previous && previous.getAttribute && previous.getAttribute("href")) || "",
    prevText: previous ? (previous.textContent || "").trim().replace(/\\s+/g, " ").slice(0, 90) : "",
  };
}))`;

let cdp;
let optionsPage;

try {
  const portFile = path.join(profileDir, "DevToolsActivePort");
  const devToolsPort = await waitFor(() => {
    if (!fs.existsSync(portFile)) return null;
    const [port, webSocketPath] = fs.readFileSync(portFile, "utf8").trim().split(/\r?\n/);
    return port && webSocketPath ? { port, webSocketPath } : null;
  }, { timeout: 15000, label: "Chrome DevTools port" }).catch((error) => {
    console.error(`Chrome log:\n${chromeLog.trim() || "(empty)"}`);
    throw error;
  });

  cdp = new Cdp(`ws://127.0.0.1:${devToolsPort.port}${devToolsPort.webSocketPath}`);
  await cdp.open();

  async function openPage(url) {
    const { targetId } = await cdp.send("Target.createTarget", { url });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send("Page.enable", {}, sessionId);
    return { targetId, sessionId };
  }

  async function buttonSnapshot(page) {
    return JSON.parse(await evaluate(cdp, page.sessionId, INSPECT_BUTTONS));
  }

  async function clickButton(page, index) {
    const before = new Set((await cdp.send("Target.getTargets")).targetInfos.map((target) => target.targetId));
    await evaluate(cdp, page.sessionId, `document.querySelectorAll("[data-jw-seerr-host]")[${index}].shadowRoot.querySelector(".btn").click()`);
    return waitFor(async () => {
      const targets = (await cdp.send("Target.getTargets")).targetInfos;
      const created = targets.find((target) => !before.has(target.targetId) && target.type === "page" && target.url && target.url !== "about:blank");
      return created ? created.url : null;
    }, { timeout: 6000, label: "a new tab to open" });
  }

  async function findExtensionId() {
    const internals = await openPage("chrome://extensions-internals/");
    const id = await waitFor(() => evaluate(cdp, internals.sessionId, `(() => {
      const text = document.body ? document.body.innerText : "";
      const nameIndex = text.indexOf('"JustWatch & SceneSource Add to Seerr"');
      if (nameIndex < 0) return null;
      const ids = [...text.slice(0, nameIndex).matchAll(/"id": "([a-p]{32})"/g)];
      return ids.length ? ids[ids.length - 1][1] : null;
    })()`), { label: "extension id in chrome://extensions-internals" });
    await cdp.send("Target.closeTarget", { targetId: internals.targetId });
    optionsPage = await openPage(`chrome-extension://${id}/options/options.html`);
    await waitFor(() => evaluate(cdp, optionsPage.sessionId, `document.title.includes("SceneSource")`), { label: "options page to load" });
    return id;
  }

  const page = await openPage(`http://www.scnsrc.me:${serverPort}/`);
  let buttons = await waitFor(async () => {
    const snapshot = await buttonSnapshot(page);
    return snapshot.length === 17 ? snapshot : null;
  }, { label: "17 SceneSource buttons" });

  assert.equal(buttons.length, 17);
  for (const button of buttons) {
    assert.equal(button.label, "Open in Seerr");
    assert.equal(button.parentTag, "H2", "button should sit inside the post title heading");
    assert.equal(button.prevTag, "A", "button should follow the post title link");
  }
  assert.equal(buttons[0].title, "Search Seerr for “The Gilded Age”");
  assert.equal(buttons[0].prevText, "The Gilded Age S04E01 Ring the Bells 1080p AMZN WEB-DL DDP5.1 Atmos H.264-FLUX");
  assert.equal(buttons[0].aria, "Open The Gilded Age in Seerr");

  const bySlug = (slug) => buttons.find((button) => button.prevHref.includes(slug));
  assert.equal(bySlug("resident-evil-2026-web-h264-musicana").title, "Search Seerr for “Resident Evil 2026”");
  assert.equal(bySlug("resident-evil-2026-2160p-it-web-dl-ddp-5-1-atmos-dv-h-265-chdweb").title, "Search Seerr for “Resident Evil 2026”");
  assert.equal(bySlug("maigret-2025-s02e03").title, "Search Seerr for “Maigret 2025”");
  assert.equal(bySlug("scorpion-2026-1080p").title, "Search Seerr for “Scorpion 2026”");
  assert.equal(bySlug("beware-boiuna-2026-720p").title, "Search Seerr for “Beware Boiuna 2026”");
  assert.equal(bySlug("it-welcome-to-derry-s00e01").title, "Search Seerr for “It Welcome to Derry”");

  const expectedClicks = [
    [0, "https://shows.ellercomp.com/search?query=The+Gilded+Age"],
    [buttons.findIndex((button) => button.title === "Search Seerr for “Resident Evil 2026”"), "https://shows.ellercomp.com/search?query=Resident+Evil+2026"],
    [buttons.findIndex((button) => button.title === "Search Seerr for “Maigret 2025”"), "https://shows.ellercomp.com/search?query=Maigret+2025"],
  ];
  for (const [index, expectedUrl] of expectedClicks) {
    const openedUrl = await clickButton(page, index);
    assert.equal(openedUrl, expectedUrl);
  }

  // Newly inserted posts get a button through the MutationObserver, without duplicating existing ones.
  await evaluate(cdp, page.sessionId, `(() => {
    const post = document.createElement("div");
    post.className = "post";
    post.innerHTML = '<h2><a href="https://www.scnsrc.me/dynamic-test/" rel="bookmark">Dynamic Test Movie 2026 1080p WEB-DL H264-GRP</a></h2><div class="cat meta"><a href="https://www.scnsrc.me/category/films/" rel="category tag">Movies</a></div>';
    document.querySelector(".content").append(post);
  })()`);
  buttons = await waitFor(async () => {
    const snapshot = await buttonSnapshot(page);
    return snapshot.length === 18 ? snapshot : null;
  }, { label: "button on dynamically added post" });
  assert.equal(buttons[17].title, "Search Seerr for “Dynamic Test Movie 2026”");
  await evaluate(cdp, page.sessionId, `document.querySelector(".content").lastElementChild.remove()`);
  await waitFor(async () => (await buttonSnapshot(page)).length === 17, { label: "button cleanup after post removal" });

  const extensionId = await findExtensionId();
  assert.ok(extensionId, "unpacked extension ID could be derived for options-page tests");

  async function setOptions(action) {
    return evaluate(cdp, optionsPage.sessionId, action);
  }

  const initialUrl = await waitFor(() => setOptions(`document.querySelector("#seerr-url").value || null`), { label: "options URL to load" });
  assert.equal(initialUrl, "https://shows.ellercomp.com/");

  // Changing the Seerr URL in options updates the button target.
  await setOptions(`(() => {
    const input = document.querySelector("#seerr-url");
    input.value = "http://mock.local/seerr";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  })()`);
  await waitFor(() => setOptions(`document.querySelector("#status").textContent.includes("Saved")`), { label: "options URL save" });
  await sleep(300);
  assert.equal(await clickButton(page, 0), "http://mock.local/seerr/search?query=The+Gilded+Age");

  // Turning SceneSource buttons off removes them live; turning them back on restores them.
  await setOptions(`(() => {
    const toggle = document.querySelector("#show-scnsrc-buttons");
    toggle.checked = false;
    toggle.dispatchEvent(new Event("change", { bubbles: true }));
  })()`);
  await waitFor(async () => (await buttonSnapshot(page)).length === 0, { label: "buttons to disappear when toggled off" });
  assert.equal(await setOptions(`document.querySelector("#scnsrc-status").textContent`), "SceneSource button setting saved.");
  await setOptions(`(() => {
    const toggle = document.querySelector("#show-scnsrc-buttons");
    toggle.checked = true;
    toggle.dispatchEvent(new Event("change", { bubbles: true }));
  })()`);
  await waitFor(async () => (await buttonSnapshot(page)).length === 17, { label: "buttons to return when toggled on" });

  // Clearing the URL makes the next click show the setup dialog, which saves and opens.
  await setOptions(`(() => {
    const input = document.querySelector("#seerr-url");
    input.value = "";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  })()`);
  await waitFor(() => setOptions(`document.querySelector("#status").textContent.includes("cleared")`), { label: "options URL clear" });
  await sleep(300);
  const beforeDialogClick = new Set((await cdp.send("Target.getTargets")).targetInfos.map((target) => target.targetId));
  await evaluate(cdp, page.sessionId, `document.querySelectorAll("[data-jw-seerr-host]")[0].shadowRoot.querySelector(".btn").click()`);
  await waitFor(() => evaluate(cdp, page.sessionId, `(() => {
    const dialog = document.querySelector("[data-jw-seerr-dialog]");
    return Boolean(dialog && !dialog.hidden);
  })()`), { timeout: 3000, label: "setup dialog to open" });
  const dialogValue = await evaluate(cdp, page.sessionId, `document.querySelector("[data-jw-seerr-dialog]").shadowRoot.querySelector("input").value`);
  assert.equal(dialogValue, "https://shows.ellercomp.com/");
  assert.equal((await cdp.send("Target.getTargets")).targetInfos.some((target) => !beforeDialogClick.has(target.targetId) && target.type === "page" && target.url && target.url !== "about:blank"), false);

  const beforeDialog = new Set((await cdp.send("Target.getTargets")).targetInfos.map((target) => target.targetId));
  await evaluate(cdp, page.sessionId, `(() => {
    const root = document.querySelector("[data-jw-seerr-dialog]").shadowRoot;
    root.querySelector("input").value = "http://dialog.example/";
    root.querySelector("form").requestSubmit();
  })()`);
  const dialogUrl = await waitFor(async () => {
    const targets = (await cdp.send("Target.getTargets")).targetInfos;
    const created = targets.find((target) => !beforeDialog.has(target.targetId) && target.type === "page" && target.url && target.url !== "about:blank");
    return created ? created.url : null;
  }, { timeout: 6000, label: "setup dialog to open Seerr" });
  assert.equal(dialogUrl, "http://dialog.example/search?query=The+Gilded+Age");
  assert.equal(await evaluate(cdp, page.sessionId, `document.querySelector("[data-jw-seerr-dialog]").hidden`), true);
  await waitFor(async () => (await setOptions(`chrome.storage.local.get("seerrBaseUrl").then((settings) => settings.seerrBaseUrl)`)) === "http://dialog.example/", { label: "dialog URL to be saved" });

  console.log("Chrome end-to-end test passed (17 post buttons, title cleaning, live settings, setup dialog).");
} finally {
  try { cdp?.close(); } catch { /* ignore */ }
  try { chrome.kill(); } catch { /* ignore */ }
  server.close();
  await sleep(300);
  try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch { /* ignore */ }
}

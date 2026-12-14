// Generates the Chrome Web Store / Firefox Add-ons listing images:
//   store/screenshots/01-scenesource-posts.png  1280x800
//   store/screenshots/02-justwatch-button.png   1280x800 (live justwatch.com title page)
//   store/screenshots/03-settings.png           1280x800
//   store/screenshots/04-popup.png              1280x800
//   store/promo/small-tile-440x280.png
//   store/promo/marquee-1400x560.png
//
// Usage (from the project folder, after `python tools/build.py`):
//   node tools/store-assets.mjs
// Needs Edge or Chrome (CHROME_PATH overrides). The JustWatch shot loads the live title page;
// the SceneSource shot renders tests/fixtures/scnsrc-home.html with the captured theme CSS.

import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const extensionDir = path.join(root, "dist", "chrome");
const shotsDir = path.join(root, "store", "screenshots");
const promoDir = path.join(root, "store", "promo");

const browserCandidates = [
  process.env.CHROME_PATH,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const browserPath = browserCandidates.find((candidate) => fs.existsSync(candidate));
if (!browserPath) {
  console.error("Edge or Chrome not found; set CHROME_PATH.");
  process.exit(1);
}
if (!fs.existsSync(path.join(extensionDir, "manifest.json"))) {
  console.error("Run `python tools/build.py` first.");
  process.exit(1);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const fixture = fs.readFileSync(path.join(root, "tests", "fixtures", "scnsrc-home.html"), "utf8");
const themeCss = fs.readFileSync(path.join(root, "tests", "fixtures", "scnsrc-theme.css"), "utf8");
const iconDataUri = `data:image/png;base64,${fs.readFileSync(path.join(root, "icons", "icon-128.png")).toString("base64")}`;

const scnsrcPreview = fixture
  .replace("<head>", `<head><base href="http://www.scnsrc.me/"><style>${themeCss}
    html, body { margin: 0; background: #141414; }
    #base { width: 960px; margin: 0 auto; min-height: 800px; background: #f4f4f4; }
    #center { min-height: 800px; padding: 0 0 1px; background: #f4f4f4; }
    .content { float: none; width: auto; padding: 14px 34px 0; }
    .post { padding-top: 12px; }
  </style>`)
  .replace("<body>", '<body><div id="base">')
  .replace("</body>", "</div></body>");

function crescentSvg(className) {
  return `<svg class="${className}" viewBox="0 0 128 128" aria-hidden="true"><defs><linearGradient id="${className}-g" x1="8%" y1="4%" x2="96%" y2="100%"><stop offset="0%" stop-color="#c78df6"/><stop offset="52%" stop-color="#9565f1"/><stop offset="100%" stop-color="#6673f4"/></linearGradient></defs><circle cx="64" cy="64" r="63" fill="url(#${className}-g)"/><circle cx="67" cy="69" r="39" fill="#090913"/><circle cx="45" cy="46" r="28" fill="url(#${className}-g)"/><path d="M25 43C32 24 48 12 68 10" fill="none" stroke="#f0d8ff" stroke-linecap="round" stroke-width="6" opacity="0.72"/></svg>`;
}

function promoHtml(width, height) {
  const k = width / 440;
  return `<!doctype html><html><head><meta charset="utf-8"><style>
    * { box-sizing: border-box; }
    html, body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; }
    body {
      position: relative; display: flex; align-items: center; gap: ${20 * k}px; padding: ${36 * k}px ${40 * k}px;
      background: radial-gradient(130% 130% at 88% 0%, #8a55e0 0%, #5d33a8 40%, #271543 100%);
      font-family: "Trebuchet MS", "Segoe UI", sans-serif; color: #fff;
    }
    .icon { width: ${84 * k}px; height: ${84 * k}px; flex: 0 0 auto; filter: drop-shadow(0 ${8 * k}px ${18 * k}px rgba(0, 0, 0, 0.45)); }
    .text { display: flex; flex-direction: column; gap: ${5 * k}px; z-index: 1; }
    .title { font-size: ${40 * k}px; font-weight: 700; line-height: 1.02; letter-spacing: -0.8px; white-space: nowrap; }
    .subtitle { font-size: ${12.5 * k}px; font-weight: 700; letter-spacing: ${1.8 * k}px; text-transform: uppercase; color: #dcc9fb; white-space: nowrap; }
    .moon { position: absolute; right: ${-120 * k}px; bottom: ${-150 * k}px; width: ${220 * k}px; height: ${220 * k}px; opacity: 0.9; }
    .spark { position: absolute; right: ${44 * k}px; top: ${14 * k}px; width: ${40 * k}px; height: ${40 * k}px; opacity: 0.5; transform: rotate(18deg); }
  </style></head><body>
    <img class="icon" src="${iconDataUri}" alt="">
    <div class="text"><div class="title">Add to Seerr</div><div class="subtitle">JustWatch &amp; SceneSource</div></div>
    ${crescentSvg("moon")}
    ${crescentSvg("spark")}
  </body></html>`;
}

const pages = {
  "/scnsrc-preview": { html: scnsrcPreview },
  "/promo/small": { html: promoHtml(440, 280) },
  "/promo/marquee": { html: promoHtml(1400, 560) },
};
const server = http.createServer((request, response) => {
  const page = pages[request.url];
  if (!page) {
    response.writeHead(404);
    response.end("not found");
    return;
  }
  response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
  response.end(page.html);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const serverPort = server.address().port;

const profileDir = fs.mkdtempSync(path.join(os.tmpdir(), "jw-store-assets-"));
const browser = spawn(browserPath, [
  "--headless=new",
  "--disable-gpu",
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-background-networking",
  "--disable-component-update",
  "--disable-sync",
  "--hide-scrollbars",
  "--lang=en-US",
  `--user-data-dir=${profileDir}`,
  "--remote-debugging-port=0",
  `--disable-extensions-except=${extensionDir}`,
  `--load-extension=${extensionDir}`,
  "--host-resolver-rules=MAP www.scnsrc.me 127.0.0.1",
  "about:blank",
], { stdio: ["ignore", "pipe", "pipe"] });
let browserLog = "";
browser.stdout.on("data", (chunk) => { browserLog += chunk; });
browser.stderr.on("data", (chunk) => { browserLog += chunk; });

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

async function waitFor(fn, { timeout = 15000, interval = 100, label = "condition" } = {}) {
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

let cdp;
try {
  const portFile = path.join(profileDir, "DevToolsActivePort");
  const devtools = await waitFor(() => {
    if (!fs.existsSync(portFile)) return null;
    const [port, webSocketPath] = fs.readFileSync(portFile, "utf8").trim().split(/\r?\n/);
    return port && webSocketPath ? { port, webSocketPath } : null;
  }, { label: "DevTools port" });
  cdp = new Cdp(`ws://127.0.0.1:${devtools.port}${devtools.webSocketPath}`);
  await cdp.open();

  async function evaluate(sessionId, expression) {
    const result = await cdp.send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }, sessionId);
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text || "Evaluation failed");
    }
    return result.result?.value;
  }

  async function openPage(url, width, height) {
    const { targetId } = await cdp.send("Target.createTarget", { url });
    const { sessionId } = await cdp.send("Target.attachToTarget", { targetId, flatten: true });
    await cdp.send("Runtime.enable", {}, sessionId);
    await cdp.send("Page.enable", {}, sessionId);
    await cdp.send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: 1, mobile: false }, sessionId);
    return { targetId, sessionId };
  }

  async function capture(sessionId, file) {
    const result = await cdp.send("Page.captureScreenshot", { format: "png" }, sessionId);
    fs.writeFileSync(file, Buffer.from(result.data, "base64"));
    console.log("wrote", path.relative(root, file).replace(/\\/g, "/"));
  }

  async function closePage(page) {
    await cdp.send("Target.closeTarget", { targetId: page.targetId });
  }

  fs.mkdirSync(shotsDir, { recursive: true });
  fs.mkdirSync(promoDir, { recursive: true });

  // 1. SceneSource listing with the per-post Open in Seerr buttons.
  {
    const page = await openPage(`http://www.scnsrc.me:${serverPort}/scnsrc-preview`, 1280, 800);
    await waitFor(() => evaluate(page.sessionId, `document.querySelectorAll("[data-jw-seerr-host]").length === 17`), { label: "SceneSource buttons" });
    await sleep(400);
    await capture(page.sessionId, path.join(shotsDir, "01-scenesource-posts.png"));
    await closePage(page);
  }

  // 2. JustWatch title page with the floating button (live site).
  {
    const page = await openPage("https://www.justwatch.com/us/tv-show/the-gilded-age", 1280, 800);
    try {
      await waitFor(() => evaluate(page.sessionId, `Boolean(document.getElementById("justwatch-add-to-seerr"))`), { timeout: 30000, label: "JustWatch floating button" });
      // Hide a cookie/consent layer if one is on screen; it is not part of the extension UI.
      await evaluate(page.sessionId, `(() => {
        const selectors = ["#onetrust-consent-sdk", "#onetrust-banner-sdk", "[class*='ConsentBanner']", "[id*='consent-banner']", "[class*='cookie-banner']", "[id*='cookie']"];
        for (const selector of selectors) for (const node of document.querySelectorAll(selector)) node.style.setProperty("display", "none", "important");
      })()`);
      await sleep(1800);
      await capture(page.sessionId, path.join(shotsDir, "02-justwatch-button.png"));
    } finally {
      await closePage(page);
    }
  }

  // 3. Settings page.
  let extensionId;
  {
    const internals = await openPage("chrome://extensions-internals/", 1280, 800);
    extensionId = await waitFor(() => evaluate(internals.sessionId, `(() => {
      const text = document.body ? document.body.innerText : "";
      const nameIndex = text.indexOf('"JustWatch & SceneSource Add to Seerr"');
      if (nameIndex < 0) return null;
      const ids = [...text.slice(0, nameIndex).matchAll(/"id": "([a-p]{32})"/g)];
      return ids.length ? ids[ids.length - 1][1] : null;
    })()`), { label: "extension id" });
    await closePage(internals);

    const page = await openPage(`chrome-extension://${extensionId}/options/options.html`, 1280, 800);
    await waitFor(() => evaluate(page.sessionId, `document.querySelector("#seerr-url").value.length > 0`), { label: "settings page" });
    await sleep(400);
    await capture(page.sessionId, path.join(shotsDir, "03-settings.png"));
    await closePage(page);
  }

  // 4. Toolbar popup composed on a branded canvas.
  {
    const page = await openPage(`chrome-extension://${extensionId}/popup/popup.html`, 1280, 800);
    await waitFor(() => evaluate(page.sessionId, `document.querySelector("#current-title").textContent !== "Checking this tab..."`), { label: "popup page" });
    await evaluate(page.sessionId, `(() => {
      const style = document.createElement("style");
      style.textContent = \`
        html, body { width: 1280px !important; height: 800px !important; margin: 0 !important; overflow: hidden !important; }
        body {
          display: flex !important; align-items: center !important; justify-content: center !important; gap: 72px !important;
          background: radial-gradient(120% 120% at 92% 4%, #7a48d1 0%, #4a2a8c 42%, #1c1130 100%) !important;
          font-family: "Trebuchet MS", "Segoe UI", sans-serif !important;
        }
        body::before {
          content: ""; position: fixed; right: -140px; bottom: -180px; width: 520px; height: 520px; border-radius: 50%;
          background: rgba(9, 9, 19, 0.55); box-shadow: inset 70px 70px 0 0 rgba(199, 141, 246, 0.28);
        }
        main { position: relative; z-index: 1; width: 360px !important; border-radius: 14px; box-shadow: 0 26px 64px rgba(0, 0, 0, 0.5); background: #f8f6fb; }
        .hero { position: relative; max-width: 430px; color: #fff; z-index: 1; }
        .hero img { width: 76px; height: 76px; border-radius: 18px; box-shadow: 0 12px 34px rgba(0, 0, 0, 0.4); }
        .hero h2 { margin: 20px 0 12px; font-size: 42px; line-height: 1.08; letter-spacing: -0.5px; }
        .hero p { margin: 0; font-size: 18px; line-height: 1.45; color: #dcccf5; }
      \`;
      document.head.append(style);
      const hero = document.createElement("div");
      hero.className = "hero";
      const img = document.createElement("img");
      img.src = ${JSON.stringify(iconDataUri)};
      img.alt = "";
      const heading = document.createElement("h2");
      heading.textContent = "Open in Seerr from the toolbar";
      const text = document.createElement("p");
      text.textContent = "The popup shows the title on the current page and opens your Seerr search in a new tab.";
      hero.append(img, heading, text);
      document.body.prepend(hero);
    })()`);
    await sleep(400);
    await capture(page.sessionId, path.join(shotsDir, "04-popup.png"));
    await closePage(page);
  }

  // Promo tiles.
  for (const [url, file] of [["/promo/small", "small-tile-440x280.png"], ["/promo/marquee", "marquee-1400x560.png"]]) {
    const small = file.startsWith("small");
    const page = await openPage(`http://127.0.0.1:${serverPort}${url}`, small ? 440 : 1400, small ? 280 : 560);
    await sleep(300);
    await capture(page.sessionId, path.join(promoDir, file));
    await closePage(page);
  }

  // Verify the PNG dimensions the stores expect.
  function pngSize(file) {
    const buffer = fs.readFileSync(file);
    return { width: buffer.readUInt32BE(16), height: buffer.readUInt32BE(20) };
  }
  const expected = [
    [path.join(shotsDir, "01-scenesource-posts.png"), 1280, 800],
    [path.join(shotsDir, "02-justwatch-button.png"), 1280, 800],
    [path.join(shotsDir, "03-settings.png"), 1280, 800],
    [path.join(shotsDir, "04-popup.png"), 1280, 800],
    [path.join(promoDir, "small-tile-440x280.png"), 440, 280],
    [path.join(promoDir, "marquee-1400x560.png"), 1400, 560],
  ];
  for (const [file, width, height] of expected) {
    const size = pngSize(file);
    if (size.width !== width || size.height !== height) {
      throw new Error(`${path.basename(file)} is ${size.width}x${size.height}, expected ${width}x${height}`);
    }
  }
  // Mirror the images used by the GitHub Pages site (docs/assets).
  const docsAssets = path.join(root, "docs", "assets");
  const mirror = ["icon-128.png", "icon-48.png", "icon-32.png"].map((name) => [path.join(root, "icons", name), path.join(docsAssets, name)]);
  for (const name of fs.readdirSync(shotsDir)) mirror.push([path.join(shotsDir, name), path.join(docsAssets, "screenshots", name)]);
  for (const name of fs.readdirSync(promoDir)) mirror.push([path.join(promoDir, name), path.join(docsAssets, "promo", name)]);
  for (const [source, target] of mirror) {
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.copyFileSync(source, target);
  }
  console.log("Store assets generated and verified; mirrored into docs/assets.");
} catch (error) {
  console.error(error);
  if (browserLog) console.error(browserLog.slice(-1500));
  process.exitCode = 1;
} finally {
  try { cdp?.close(); } catch { /* ignore */ }
  try { browser.kill(); } catch { /* ignore */ }
  server.close();
  await sleep(300);
  try { fs.rmSync(profileDir, { recursive: true, force: true }); } catch { /* ignore */ }
}

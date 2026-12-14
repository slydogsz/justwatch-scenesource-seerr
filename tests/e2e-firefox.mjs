import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Smoke test: loads dist/firefox into a temporary Firefox profile with web-ext, opens a local
// copy of a SceneSource page, and waits for the page to report the injected buttons back.

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const extensionDir = path.join(root, "dist", "firefox");
assert.ok(fs.existsSync(path.join(extensionDir, "manifest.json")), "Run `python tools/build.py` before the Firefox test.");

const firefoxCandidates = [
  process.env.FIREFOX_PATH,
  "C:/Program Files/Mozilla Firefox/firefox.exe",
  "C:/Program Files (x86)/Mozilla Firefox/firefox.exe",
  "/Applications/Firefox.app/Contents/MacOS/firefox",
  "/usr/bin/firefox",
].filter(Boolean);
const firefoxPath = firefoxCandidates.find((candidate) => fs.existsSync(candidate));
if (!firefoxPath) {
  console.log("Firefox not found; skipping Firefox smoke test.");
  process.exit(0);
}

const npxCli = path.join(path.dirname(process.execPath), "node_modules", "npm", "bin", "npx-cli.js");
assert.ok(fs.existsSync(npxCli), "npx-cli.js not found next to node.exe");

const probe = `
<script>
(function () {
  function snapshot() {
    return Array.from(document.querySelectorAll("[data-jw-seerr-host]")).map(function (host) {
      var button = host.shadowRoot && host.shadowRoot.querySelector(".btn");
      var label = button && button.querySelector(".label");
      var prev = host.previousElementSibling;
      return {
        label: label ? label.textContent : "",
        title: button ? button.title : "",
        parentTag: host.parentElement ? host.parentElement.tagName : "",
        prevTag: prev ? prev.tagName : ""
      };
    });
  }
  var tries = 0;
  (function wait() {
    var buttons = snapshot();
    if (buttons.length >= 17 || tries >= 80) {
      fetch("/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ href: location.href, count: buttons.length, buttons: buttons })
      }).catch(function () {});
      return;
    }
    tries += 1;
    setTimeout(wait, 100);
  })();
})();
</script>
`;

const fixture = fs.readFileSync(path.join(here, "fixtures", "scnsrc-home.html"), "utf8").replace("</body>", `${probe}</body>`);
let resolveReport;
const reportPromise = new Promise((resolve) => { resolveReport = resolve; });
const server = http.createServer((request, response) => {
  if (request.method === "POST" && request.url === "/report") {
    let body = "";
    request.on("data", (chunk) => { body += chunk; });
    request.on("end", () => {
      response.writeHead(204);
      response.end();
      try { resolveReport(JSON.parse(body)); } catch { /* ignore malformed report */ }
    });
    return;
  }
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

const webExtArgs = [
  npxCli,
  "--yes",
  "web-ext@latest",
  "run",
  "--source-dir",
  extensionDir,
  "--firefox",
  firefoxPath,
  "--no-reload",
  "--no-input",
  "--start-url",
  `http://www.scnsrc.me:${serverPort}/`,
  "--pref",
  "network.dns.localDomains=www.scnsrc.me",
  "--args=-headless",
];
const runner = spawn(process.execPath, webExtArgs, { stdio: ["ignore", "pipe", "pipe"] });
let runnerLog = "";
runner.stdout.on("data", (chunk) => { runnerLog += chunk; });
runner.stderr.on("data", (chunk) => { runnerLog += chunk; });
let runnerExited = false;
runner.on("exit", () => { runnerExited = true; });

function stopRunner() {
  if (runnerExited) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(runner.pid), "/T", "/F"], { stdio: "ignore" });
  } else {
    try { runner.kill("SIGTERM"); } catch { /* ignore */ }
  }
}

let timeoutHandle;
try {
  const timeout = new Promise((_, reject) => {
    timeoutHandle = setTimeout(() => reject(new Error(`Timed out waiting for the Firefox page probe.\n${runnerLog.slice(-3000)}`)), 60000);
  });
  const report = await Promise.race([reportPromise, timeout]);
  clearTimeout(timeoutHandle);
  assert.equal(report.count, 17, `expected 17 buttons in Firefox, got ${report.count}`);
  for (const button of report.buttons) {
    assert.equal(button.label, "Open in Seerr");
    assert.equal(button.parentTag, "H2");
    assert.equal(button.prevTag, "A");
  }
  assert.equal(report.buttons[0].title, "Search Seerr for “The Gilded Age”");
  assert.ok(report.buttons.some((button) => button.title === "Search Seerr for “Resident Evil 2026”"));
  assert.ok(report.buttons.some((button) => button.title === "Search Seerr for “Maigret 2025”"));
  console.log("Firefox smoke test passed (17 post buttons injected via web-ext + headless Firefox).");
} finally {
  clearTimeout(timeoutHandle);
  stopRunner();
  server.close();
}

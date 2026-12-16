// workbench.fontSize changes the size of the interface, and code keeps its own size.
//
// The desktop app scales its window through Electron, which cannot open a window inside ModJolt's
// isolation. So this check opens the same workbench in headless Chrome, starts the setting's own
// code from the build, with a stand-in for Electron's zoom call that only records the number, and
// gives Chrome the same zoom. Then it measures the text in pixels on the screen.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const app = process.cwd();
const main = path.join(app, "out/server-main.js");
if (!fs.existsSync(main)) {
  console.error("no built VS Code in " + app + " (run the build first)");
  process.exit(2);
}
const browser = [
  process.env.CHROME,
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((c) => c && fs.existsSync(c));
if (!browser) {
  console.error("no Chrome/Chromium found; set CHROME");
  process.exit(2);
}

// inside the app's own ignored build folder: a short path, which the server needs for its sockets
fs.mkdirSync(path.join(app, ".build"), { recursive: true });
const dir = fs.mkdtempSync(path.join(app, ".build", "uif-"));
const profile = fs.mkdtempSync(path.join(os.tmpdir(), "uif-chrome-"));
const settings = path.join(dir, "data/data/Machine/settings.json");
const work = path.join(dir, "work");
fs.mkdirSync(path.dirname(settings), { recursive: true });
fs.mkdirSync(work);
fs.writeFileSync(path.join(work, "hello.txt"), "hello from the editor\n");
const base = {
  "workbench.startupEditor": "none", "telemetry.telemetryLevel": "off", "extensions.autoCheckUpdates": false, "editor.fontFamily": "Courier New", "editor.fontSize": 14,
};
const write = (more = {}) => fs.writeFileSync(settings, JSON.stringify({ ...base, ...more }));
write();

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let log = "";
const start = (command, args, env = {}) => {
  const child = spawn(command, args, { cwd: app, env: { ...process.env, ...env }, stdio: ["ignore", "pipe", "pipe"] });
  child.stdout.on("data", (d) => (log += d));
  child.stderr.on("data", (d) => (log += d));
  return child;
};
const server = start(process.execPath, [main, "--host", "127.0.0.1", "--port", "0", "--without-connection-token", "--accept-server-license-terms",
  "--server-data-dir", path.join(dir, "data"), "--telemetry-level", "off"], { NODE_ENV: "development", VSCODE_DEV: "1" });
// --no-sandbox: a browser cannot start its own sandbox inside the operating-system sandbox this check runs in
const chrome = start(browser, ["--headless=new", "--no-sandbox", "--disable-gpu", "--disable-crash-reporter", "--disable-breakpad",
  "--no-first-run", "--no-default-browser-check", "--disable-extensions", "--disable-background-networking", "--disable-sync",
  "--window-size=1280,800", "--user-data-dir=" + profile, "--remote-debugging-port=0", "about:blank"]);
const end = async (code) => {
  for (const child of [chrome, server]) { try { child.kill("SIGKILL"); } catch {} }
  await sleep(1500);
  for (const d of [dir, profile]) { try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 5 }); } catch {} }
  process.exit(code);
};
const fail = (message) => { console.error("FAIL: " + message); return end(1); };
const until = async (what, seconds, f) => {
  for (let i = 0; i < seconds * 4; i++) { const v = await f().catch(() => null); if (v) return v; await sleep(250); }
  console.error(log.slice(-1500));
  await fail(what);
};

const web = await until("the VS Code server did not start", 60, async () => /Extension host agent listening on (\d+)/.exec(log)?.[1]);
const port = await until("the browser did not start", 60, async () => /DevTools listening on ws:\/\/[^:]+:(\d+)/.exec(log)?.[1]);
const page = await until("no browser page", 30, async () => (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page"));
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let id = 0;
const waiting = new Map();
ws.onmessage = (m) => { const d = JSON.parse(m.data); waiting.get(d.id)?.(d.result ?? {}); waiting.delete(d.id); };
const send = (method, params = {}) => new Promise((r) => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })); });
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true })).result?.value;
const file = "vscode-remote://127.0.0.1:" + web + path.join(work, "hello.txt");
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}` });
await send("DOM.enable");
await send("CSS.enable");

const SIZES = `JSON.stringify((() => {
  const z = window.devicePixelRatio;
  const px = (s) => { const e = document.querySelector(s); return e ? Math.round(parseFloat(getComputedStyle(e).fontSize) * z * 10) / 10 : 0; };
  const row = document.querySelector(".explorer-folders-view .monaco-list-row");
  return { explorer: px(".explorer-folders-view .label-name"), tab: px(".tabs-container .tab .label-name"), row: row ? Math.round(row.offsetHeight * z) : 0, code: px(".editor-instance .view-line span") };
})())`;
const sizes = async () => JSON.parse(await js(SIZES));
const WIDTH = 1280, HEIGHT = 800;
const zoom = async (level) => { const f = 1.2 ** level; await send("Emulation.setDeviceMetricsOverride", { width: Math.round(WIDTH / f), height: Math.round(HEIGHT / f), deviceScaleFactor: f, mobile: false }); };
const is = (a, explorer, code) => Math.abs(a.explorer - explorer) < 0.2 && Math.abs(a.tab - explorer) < 0.2 && Math.abs(a.code - code) < 0.2;

await zoom(0);
await until("the workbench did not finish loading", 90, async () => is(await sizes(), 13, 14));
const before = await sizes();
console.log("ok: at first the interface is 13 px and the code 14 px");

// the code of the setting, from the build, in the running workbench
const started = await js(`(async () => {
  try {
    const entry = performance.getEntriesByType("resource").map((e) => e.name).find((n) => n.includes("/out/vs/"));
    const base = entry.slice(0, entry.indexOf("/out/vs/") + 5);
    globalThis.vscode = { process: { platform: "darwin", env: {} }, webFrame: { setZoomLevel: (level) => { window.__level = level; } }, ipcRenderer: {}, context: {}, webUtils: {}, ipcMessagePort: {} };
    const { WorkbenchFontSizeContribution } = await import(base + "vs/workbench/electron-browser/workbenchFontSize.js");
    const listeners = new Set();
    window.__settings = {};
    const configuration = { getValue: (key) => window.__settings[key], onDidChangeConfiguration: (f) => { listeners.add(f); return { dispose() { listeners.delete(f); } }; } };
    new WorkbenchFontSizeContribution(configuration);
    window.__set = (value) => { window.__settings["workbench.fontSize"] = value; for (const f of listeners) f({ affectsConfiguration: (key) => key === "workbench.fontSize" }); return window.__level ?? 0; };
    return "started";
  } catch (e) { return String(e); }
})()`);
if (started !== "started") await fail("there is no workbench.fontSize in this build: " + started);

const set = async (value) => { await zoom(await js(`window.__set(${JSON.stringify(value)})`)); };
for (const size of [18, 10, 26]) {
  await set(size);
  const now = await until(`workbench.fontSize ${size} did not give ${size} px, with the code still 14 px`, 15, async () => { const a = await sizes(); return is(a, size, 14) && a; });
  if (Math.abs(now.row - before.row * size / 13) > 1.5) await fail(`rows are ${now.row} px at size ${size}`);
  console.log(`ok: ${size} gives an interface of ${now.explorer} px, rows of ${now.row} px, and code of ${now.code} px`);
}
for (const bad of ["big", null, undefined]) {
  await set(18); await set(bad);
  await until(`the value ${bad} should give the normal size`, 15, async () => is(await sizes(), 13, 14));
}
console.log("ok: a value that is not a number, or no value, gives the normal size");
await set(500);
await until("a huge value should stop at 26", 15, async () => is(await sizes(), 26, 14));
console.log("ok: a huge value stops at 26");
console.log("OK: the interface has the size of the setting, and the code keeps its own");
await end(0);

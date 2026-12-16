// Starts the built VS Code's own web server with a throwaway profile, opens it in headless
// Chrome, and reads the fonts the browser really used for the text on screen. The interface is
// the same code as in the desktop app.
//
//   node ui-font.mjs stock    without the setting, the interface has the system font    (guard)
//   node ui-font.mjs change   workbench.fontFamily changes it everywhere, live, and back (proof)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";

const mode = process.argv[2];
if (mode !== "stock" && mode !== "change") {
  console.error("usage: node ui-font.mjs stock|change");
  process.exit(2);
}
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
  "workbench.startupEditor": "none", "telemetry.telemetryLevel": "off", "extensions.autoCheckUpdates": false, "editor.fontFamily": "Courier New",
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
const js = async (expression) => (await send("Runtime.evaluate", { expression, returnByValue: true })).result?.value;
const file = "vscode-remote://127.0.0.1:" + web + path.join(work, "hello.txt");
await send("Page.enable");
await send("Page.navigate", { url: `http://127.0.0.1:${web}/?folder=${encodeURIComponent(work)}&payload=${encodeURIComponent(JSON.stringify([["openFile", file]]))}` });
await send("DOM.enable");
await send("CSS.enable");

/** the fonts actually drawn inside the first element that matches */
const drawn = async (selector) => {
  const { root } = await send("DOM.getDocument", { depth: 0 });
  const { nodeId } = await send("DOM.querySelector", { nodeId: root.nodeId, selector });
  if (!nodeId) return [];
  const { fonts = [] } = await send("CSS.getPlatformFontsForNode", { nodeId });
  return fonts.map((f) => f.familyName);
};
const PLACES = {
  "explorer": ".explorer-folders-view .label-name",
  "editor tab": ".tabs-container .tab .label-name",
  "side bar title": ".sidebar .composite.title h2",
  "status bar": '[id="status.editor.selection"] .statusbar-item-label',
};
const EDITOR = ".editor-instance .view-line span";
await until("the workbench did not finish loading", 90, async () => {
  for (const s of [...Object.values(PLACES), EDITOR]) if (!(await drawn(s)).length) return false;
  return true;
});
const all = async () => { const r = {}; for (const [k, s] of Object.entries(PLACES)) r[k] = await drawn(s); return r; };
const isCustom = (fonts) => fonts.some((f) => f === "Georgia");

const before = await all();
for (const [place, fonts] of Object.entries(before)) if (isCustom(fonts)) await fail(`${place} is already Georgia`);
if (!(await drawn(EDITOR)).includes("Courier New")) await fail("the editor does not have its own font");
console.log("ok: the interface has the system font: " + [...new Set(Object.values(before).flat())].join(", "));
if (mode === "stock") {
  console.log("OK: nothing changes without the setting");
  await end(0);
}

write({ "workbench.fontFamily": "Georgia" });
const changed = await until("workbench.fontFamily did not change the interface", 20, async () => { const a = await all(); return Object.values(a).every(isCustom) && a; });
for (const place of Object.keys(changed)) console.log(`ok: ${place} is drawn in Georgia, without a restart`);
const editor = await drawn(EDITOR);
if (isCustom(editor) || !editor.includes("Courier New")) await fail("the editor font changed too: " + editor);
console.log("ok: the editor keeps its own font");
if (!(await js(`(() => { const i = document.querySelector(".activitybar .codicon"); return getComputedStyle(i, "::before").fontFamily || getComputedStyle(i).fontFamily; })()`)).includes("codicon")) await fail("the icons lost their font");
console.log("ok: icons are still icons");
if (process.env.SHOT) { await sleep(800); fs.writeFileSync(process.env.SHOT, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64")); }

write({ "workbench.fontFamily": "}; not a font {" });
await until("an invalid value should give the system font back", 20, async () => Object.values(await all()).every((f) => f.length && !isCustom(f)));
console.log("ok: a value that is not a font is ignored");
write({ "workbench.fontFamily": "Georgia" });
await until("the font did not come back", 20, async () => Object.values(await all()).every(isCustom));
write();
await until("removing the setting should give the system font back", 20, async () => JSON.stringify(await all()) === JSON.stringify(before));
console.log("ok: removing the setting gives the system font back");
console.log("OK: one setting changes the font of the whole interface");
await end(0);

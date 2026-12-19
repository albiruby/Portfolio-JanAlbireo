// Makes src/app/opengraph-image.jpg, the picture LinkedIn, WhatsApp and others show next to a link to this site.
// It uses the site's own fonts. Start the site first, then: pnpm share [http://localhost:3000]
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const base = process.argv[2] ?? "http://localhost:3000";
const out = resolve("src/app/opengraph-image.jpg");
const browser = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p));
if (!browser) throw new Error("Chrome or Edge not found. Set CHROME_PATH to its program file.");

// Cards are often shown around 450px wide, so the name is large and there is only one more line.
const CARD = `
  <div style="position:fixed;inset:0;z-index:9999;overflow:hidden;background:#07080b">
    <img src="/stills/hero-wide.webp" alt="" style="position:absolute;left:0;top:-32px;width:1200px;max-width:none">
    <div style="position:absolute;inset:0;background:linear-gradient(50deg,rgb(7 8 11/.82) 30%,transparent 54%)"></div>
    <div style="position:absolute;left:60px;bottom:56px;color:#ecebe6">
      <p class="font-display" style="font-family:var(--font-dot);font-size:142px;line-height:.86;margin:0">Jan<br>Albireo</p>
      <p style="font-family:var(--font-body);font-size:38px;font-weight:500;line-height:1.2;margin:34px 0 0">Websites, watch faces,<br>3D worlds and games</p>
    </div>
  </div>`;

const profile = mkdtempSync(join(tmpdir(), "share-"));
const chrome = spawn(browser, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; !existsSync(portFile) || !readFileSync(portFile, "utf8").includes("\n"); i++) {
    if (i > 100) throw new Error("The browser did not start.");
    await pause(100);
  }
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const [tab] = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).filter((t) => t.type === "page");
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((done, fail) => {
    ws.onopen = done;
    ws.onerror = fail;
  });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    waiting.get(m.id)?.(m);
    waiting.delete(m.id);
  };
  const send = (method, params = {}) =>
    new Promise((done, fail) => {
      waiting.set(++id, (m) => (m.error ? fail(new Error(m.error.message)) : done(m.result)));
      ws.send(JSON.stringify({ id, method, params }));
    });
  const run = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };

  await send("Emulation.setDeviceMetricsOverride", { width: 1200, height: 630, deviceScaleFactor: 1, mobile: false });
  // The CV page is the lightest one that loads the fonts.
  await send("Page.navigate", { url: `${base}/cv` });
  for (let i = 0; !(await run(`location.pathname === "/cv" && document.readyState === "complete"`).catch(() => false)); i++) {
    if (i > 300) throw new Error(`${base}/cv did not load. Start the site first.`);
    await pause(100);
  }
  await run(`(async () => {
    document.body.insertAdjacentHTML("beforeend", ${JSON.stringify(CARD)});
    const card = document.body.lastElementChild;
    for (const el of [...document.body.children]) if (el !== card) el.style.display = "none";
    await card.querySelector("img").decode();
    await Promise.all([...card.querySelectorAll("p")].map((p) => {
      const s = getComputedStyle(p);
      return document.fonts.load(s.fontWeight + " " + s.fontSize + " " + s.fontFamily, p.textContent);
    }));
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  })()`);
  const { data } = await send("Page.captureScreenshot", { format: "jpeg", quality: 90 });
  writeFileSync(out, Buffer.from(data, "base64"));
  console.log(`${out} (${Math.round(Buffer.byteLength(data, "base64") / 1024)} kB)`);
  await send("Browser.close").catch(() => {});
} finally {
  chrome.kill();
  await pause(500);
  rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
}

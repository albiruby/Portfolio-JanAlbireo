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

/**
 * Runs in the page: the dotted name from the loading screen (src/components/fx/DotStage.tsx).
 * The name stays inside the middle 920px, because LinkedIn can cut the sides off.
 */
async function drawCard() {
  const W = 1200, H = 630, CELL = 7.5, SAMPLES = 4, WIDE = 920;
  const css = getComputedStyle(document.body);
  const font = css.fontFamily;
  await document.fonts.load(`800 100px ${font}`, "Albireo");
  const cols = W / CELL, rows = H / CELL;
  const make = (w, h) => Object.assign(document.createElement("canvas"), { width: w, height: h });

  // The name and its two stars, drawn small. Each cell is then read back as one dot.
  const small = make(cols * SAMPLES, rows * SAMPLES);
  const s = small.getContext("2d", { willReadFrequently: true });
  s.font = `800 10px ${font}`;
  const full = s.measureText("Albireo").width + 11;
  const k = ((WIDE / CELL) * SAMPLES) / full;
  s.translate(small.width / 2, small.height / 2);
  s.scale(k, k);
  for (const [color, x, r] of [["#e9b44c", 2.6, 2.6], ["#5b8cff", 7.2, 1.5]]) {
    s.fillStyle = color;
    s.beginPath();
    s.arc(x - full / 2, 0.6, r, 0, Math.PI * 2);
    s.fill();
  }
  s.fillStyle = "#ecebe6";
  s.textBaseline = "middle";
  s.fillText("Albireo", 11 - full / 2, 0);
  const px = s.getImageData(0, 0, small.width, small.height).data;

  const card = make(W, H);
  const c = card.getContext("2d");
  c.fillStyle = "#07080b";
  c.fillRect(0, 0, W, H);
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const sum = [0, 0, 0, 0];
      for (let i = 0; i < SAMPLES * SAMPLES; i++) {
        const at = ((y * SAMPLES + Math.floor(i / SAMPLES)) * small.width + x * SAMPLES + (i % SAMPLES)) * 4;
        for (let n = 0; n < 3; n++) sum[n] += px[at + n] * px[at + 3];
        sum[3] += px[at + 3];
      }
      const size = Math.sqrt(sum[3] / (255 * SAMPLES * SAMPLES));
      const on = size > 0.03;
      c.fillStyle = on ? `rgb(${sum.slice(0, 3).map((v) => Math.round(v / sum[3])).join(" ")})` : "rgb(236 235 230 / 0.13)";
      c.beginPath();
      c.arc((x + 0.5) * CELL, (y + 0.5) * CELL, on ? size * CELL * 0.47 : 0.7, 0, Math.PI * 2);
      c.fill();
    }
  return card.toDataURL("image/jpeg", 0.92).split(",")[1];
}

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

  // The CV page is the lightest one that loads the fonts.
  await send("Page.navigate", { url: `${base}/cv` });
  for (let i = 0; !(await run(`location.pathname === "/cv" && document.readyState === "complete"`).catch(() => false)); i++) {
    if (i > 300) throw new Error(`${base}/cv did not load. Start the site first.`);
    await pause(100);
  }
  const data = await run(`(${drawCard})()`);
  writeFileSync(out, Buffer.from(data, "base64"));
  console.log(`${out} (${Math.round(Buffer.byteLength(data, "base64") / 1024)} kB)`);
  await send("Browser.close").catch(() => {});
} finally {
  chrome.kill();
  await pause(500);
  rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
}

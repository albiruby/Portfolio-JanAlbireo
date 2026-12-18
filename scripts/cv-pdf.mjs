// Prints /cv to public/jan-albireo-cv.pdf with the Chrome or Edge on this computer.
// Start the site first, then: pnpm cv:pdf [http://localhost:3000]
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const base = process.argv[2] ?? "http://localhost:3000";
const out = resolve("public/jan-albireo-cv.pdf");
const browser = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p));

if (!browser) throw new Error("Chrome or Edge not found. Set CHROME_PATH to its program file.");
const page = await fetch(`${base}/cv`).catch(() => null);
if (!page?.ok) throw new Error(`${base}/cv does not answer. Start the site first.`);

// A profile of its own, so an open browser window is left alone.
const profile = mkdtempSync(join(tmpdir(), "cv-pdf-"));
const started = Date.now();
try {
  spawnSync(
    browser,
    ["--headless", "--disable-gpu", `--user-data-dir=${profile}`, "--no-pdf-header-footer", "--virtual-time-budget=8000", `--print-to-pdf=${out}`, `${base}/cv`],
    { stdio: "ignore", timeout: 60_000 },
  );
} finally {
  rmSync(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
if (!existsSync(out) || statSync(out).mtimeMs < started - 1000) throw new Error("The browser did not write a PDF.");
console.log(`${out} (${Math.round(statSync(out).size / 1024)} kB)`);

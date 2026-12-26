// Takes the pictures in public/stills that stand in for the 3D scenes in browsers without WebGL2.
// Run it again after changing a scene. Start the site first, then: pnpm stills [http://localhost:3000] [file name]
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const base = process.argv[2] ?? "http://localhost:3000";
const only = process.argv[3];
const out = resolve("public/stills");
const browser = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p));
if (!browser) throw new Error("Chrome or Edge not found. Set CHROME_PATH to its program file.");

const WIDE = [1440, 900, 1.5];
const SMALL = [390, 844, 2];
// `within` matters on the home page: two of its demos have a button called Wireframe.
const button = (label, within) => `[...document.querySelectorAll("${within} button")].find((b) => b.textContent.trim() === "${label}" || b.ariaLabel === "${label}")`;
const STAGE = "main [data-no-halo] canvas";

// [page, screen, canvas, [[file name, button to press first], ...], [tab to open, its panel]]
const SHOTS = [
  ["/", WIDE, ".world canvas", [["hero-wide", "Color"]]],
  ["/", SMALL, ".world canvas", [["hero-small", "Color"]]],
  ["/desk", WIDE, STAGE, [["desk-day-wide"], ["desk-night-wide", "Lamp"]]],
  ["/desk", SMALL, STAGE, [["desk-day-small"], ["desk-night-small", "Lamp"]]],
  ["/websites", WIDE, ".craft-hero canvas", [["craft-web-wide"]]],
  ["/websites", SMALL, ".craft-hero canvas", [["craft-web-small"]]],
  ["/3d-worlds", WIDE, ".craft-hero canvas", [["craft-3d-wide"]]],
  ["/3d-worlds", SMALL, ".craft-hero canvas", [["craft-3d-small"]]],
  ["/games", WIDE, ".craft-hero canvas", [["craft-game-wide"]]],
  ["/games", SMALL, ".craft-hero canvas", [["craft-game-small"]]],
  ["/3d-worlds", WIDE, "[aria-labelledby='cubes'] canvas", [["voxel-island", "Island"], ["voxel-watch", "Watch"], ["voxel-website", "Website"], ["voxel-gamepad", "Gamepad"], ["voxel-rocket", "Rocket"], ["voxel-castle", "Castle"], ["voxel-swan", "Swan"], ["voxel-robot", "Robot"], ["voxel-car", "Car"]], ["[aria-labelledby='cubes'] button", "[aria-labelledby='cubes']"]],
  ["/3d-worlds", WIDE, "#making-stage canvas", [["making-model", "Modelling"], ["making-sculpt", "Sculpting"], ["making-unwrap", "UV unwrap"], ["making-texture", "Texturing"], ["making-rig", "Rigging"], ["making-animate", "Animating"], ["making-light", "Lighting"], ["making-render", "Rendering"]], ["#making-stage", "main"]],
  ["/", WIDE, "#craft-panel-3d canvas", [["island-wire", "Wireframe"], ["island-clay", "Clay"], ["island-color", "Rendered"]], ["#craft-tab-3d", "#craft-panel-3d"]],
  ["/village", WIDE, STAGE, [["village-spring", "Spring"], ["village-summer", "Summer"], ["village-autumn", "Autumn"], ["village-winter", "Winter"]], ["main:not(:has([inert])) [aria-label='Fly to'] button:nth-child(2)", "main"]],
  ["/canal-town", WIDE, STAGE, [["canal-golden", "Overview"]], ["main:not(:has([inert])) [aria-label^='Fly to'] button", "main"]],
  ["/canal-town#night", WIDE, STAGE, [["canal-night", "Overview"]], ["main:not(:has([inert])) [aria-label^='Fly to'] button", "main"]],
  ["/watch-faces", WIDE, "#movement-stage canvas", [["movement"]], ["#movement-stage", "main"]],
];

const profile = mkdtempSync(join(tmpdir(), "stills-"));
const chrome = spawn(
  browser,
  ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--enable-unsafe-swiftshader", "about:blank"],
  { stdio: "ignore" },
);
const pause = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; !existsSync(portFile); i++) {
    if (i > 100) throw new Error("The browser did not start.");
    await pause(100);
  }
  await pause(200);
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
  const until = async (test, what) => {
    for (let i = 0; i < 300; i++) {
      if (await run(`!!(${test})`).catch(() => false)) return;
      await pause(100);
    }
    throw new Error(`Waited 30 seconds for ${what}`);
  };

  await send("Page.enable");
  // Reduced motion brings every scene straight to its resting pose.
  await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
  // Keeps the last drawn frame readable.
  await send("Page.addScriptToEvaluateOnNewDocument", {
    source: `const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, o) {
        return get.call(this, type, type === "webgl2" ? { ...o, preserveDrawingBuffer: true } : o);
      };`,
  });

  mkdirSync(out, { recursive: true });
  for (const [path, [width, height, deviceScaleFactor], canvas, files, [tabButton, panel = "main"] = []] of SHOTS) {
    if (only && !files.some(([name]) => name === only)) continue;
    await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor, mobile: width < 600 });
    await send("Page.navigate", { url: base + path });
    await until(`location.pathname + location.hash === "${path}" && document.readyState === "complete" && document.documentElement.dataset.ready !== "0"`, path);
    if (tabButton) {
      await until(`document.querySelector("${tabButton}")`, tabButton);
      await run(`document.querySelector("${tabButton}").scrollIntoView({ block: "center", behavior: "instant" }); document.querySelector("${tabButton}").click()`);
    }
    const picture = `document.querySelector("${canvas}").toDataURL("image/webp", 0.86)`;
    await until(`document.querySelector("${canvas}")?.width > 300`, canvas);
    // Some scenes fade or keep moving a little, so wait for a still frame but not forever.
    const settle = async (need) => {
      let last = "";
      for (let same = 0, i = 0; same < need && i < 40; i++) {
        await pause(250);
        const now = await run(picture);
        same = now === last ? same + 1 : 0;
        last = now;
      }
      return last;
    };
    // The first wait is longer: pictures and models are still loading.
    let last = await settle(8);
    const taken = new Map();
    for (const [name, press] of files) {
      if (press) {
        const before = last;
        await until(button(press, panel), press);
        await run(`${button(press, panel)}.click()`);
        // The new look can take a moment to reach the canvas. A button that was already on changes nothing.
        for (let i = 0; i < 20 && (await run(picture)) === before; i++) await pause(250);
        last = await settle(4);
      }
      if (taken.has(last)) throw new Error(`${name} came out the same as ${taken.get(last)}`);
      taken.set(last, name);
      const file = Buffer.from(last.split(",")[1], "base64");
      writeFileSync(join(out, `${name}.webp`), file);
      console.log(`${name}.webp ${Math.round(file.length / 1024)} kB`);
    }
  }
  await send("Browser.close").catch(() => {});
} finally {
  chrome.kill();
  await pause(500);
  rmSync(profile, { recursive: true, force: true, maxRetries: 8, retryDelay: 250 });
}

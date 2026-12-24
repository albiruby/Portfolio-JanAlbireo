// Turns the terrain pictures from scripts/village-export.py into the WebP files the /village page loads.
// Usage: node scripts/village-ground.mjs <folder with ground-*.png and village.bin>
import { copyFileSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import { join, resolve } from "node:path";

// sharp comes with Next, so it is looked up from there.
const sharp = createRequire(createRequire(import.meta.url).resolve("next/package.json"))("sharp");
const from = process.argv[2];
if (!from) throw new Error("Give the folder that village-export.py wrote.");
const out = resolve("public/models/village");
mkdirSync(out, { recursive: true });

for (const season of ["spring", "summer", "autumn", "winter"]) {
  const picture = sharp(join(from, `ground-${season}.png`));
  await picture.clone().webp({ quality: 74, effort: 6 }).toFile(join(out, `${season}.webp`));
  await picture.clone().resize(1024).webp({ quality: 74, effort: 6 }).toFile(join(out, `${season}-small.webp`));
}
copyFileSync(join(from, "village.bin"), resolve("public/models/village.bin"));
for (const f of readdirSync(out)) console.log(f, Math.round(statSync(join(out, f)).size / 1024), "kB");

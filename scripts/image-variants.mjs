// Generates responsive WebP variants next to each source photo (name-w640.webp, -w1280.webp, and one at the source width, max 1920)
// and writes src/data/imageManifest.json (intrinsic size + available widths) used by <Img>.
// Needs ImageMagick (`convert`/`identify`) with WebP support. Run: node scripts/image-variants.mjs
// Already-generated files are skipped, so it is safe to re-run after adding photos. Originals are untouched.
import { execFileSync, spawn } from "node:child_process";
import { readdirSync, existsSync, writeFileSync, statSync } from "node:fs";
import path from "node:path";

const ROOT = path.resolve("public/images");
const WIDTHS = [640, 1280];
const QUALITY = "74";

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]
  );
}
const sources = walk(ROOT).filter(
  (f) => /\.(jpe?g|webp)$/i.test(f) && !/-sm\.jpe?g$/i.test(f) && !/-w\d+\.webp$/i.test(f)
);

const manifest = {};
const jobs = [];
for (const f of sources) {
  const [w, h] = execFileSync("identify", ["-format", "%w %h", f + "[0]"]).toString().trim().split(" ").map(Number);
  const key = "/images/" + path.relative(ROOT, f).split(path.sep).join("/");
  const stem = f.replace(/\.[^.]+$/, "");
  // 640 / 1280 steps below the source, plus the source width itself (capped at 1920).
  const widths = [...WIDTHS.filter((x) => x < Math.min(w, 1920) && x < w), ...(w > 640 ? [Math.min(w, 1920)] : [])];
  const outs = widths.map((x) => ({ x, file: `${stem}-w${x}.webp` }));
  manifest[key] = { w, h, widths };
  for (const o of outs) if (!existsSync(o.file)) jobs.push([f, o]);
}

let i = 0;
async function worker() {
  while (i < jobs.length) {
    const [src, o] = jobs[i++];
    await new Promise((res, rej) => {
      const p = spawn("convert", [src + "[0]", "-auto-orient", "-strip", "-resize", `${o.x}x`, "-quality", QUALITY, "-define", "webp:method=5", o.file]);
      p.on("exit", (c) => (c === 0 ? res() : rej(new Error("convert failed: " + o.file))));
    });
  }
}
await Promise.all([worker(), worker(), worker(), worker()]);

writeFileSync("src/data/imageManifest.json", JSON.stringify(manifest, null, 0) + "\n");
console.log(`variants: ${jobs.length} written, ${Object.keys(manifest).length} images in manifest`);

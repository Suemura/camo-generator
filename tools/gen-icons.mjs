// インストール用アイコンを index.html の favicon (SVG) から作る。使い方: node tools/gen-icons.mjs
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT = path.join(ROOT, "public/icons");

const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
const svg = decodeURIComponent(html.match(/href="data:image\/svg\+xml,([^"]+)"/)[1]);
// OS が角を切り抜く用途では、角丸を外して地色を全面に敷き、柄を安全領域 (中央 80%) に収める
const bleed = svg
  .replace(/(<rect [^>]*?) rx='6'([^>]*\/>)/, "$1$2<g transform='translate(3.2 3.2) scale(.8)'>")
  .replace("</svg>", "</g></svg>");

fs.mkdirSync(OUT, { recursive: true });
for (const [name, source, size] of [
  ["icon-192.png", svg, 192],
  ["icon-512.png", svg, 512],
  ["icon-maskable-512.png", bleed, 512],
  ["apple-touch-icon.png", bleed, 180],
]) {
  const image = sharp(Buffer.from(source), { density: (72 * size) / 32 }).resize(size, size);
  // 全面の版は端の 1px にも透明を残さない
  if (source === bleed) image.flatten({ background: "#4c5f49" });
  await image.png({ compressionLevel: 9 }).toFile(path.join(OUT, name));
}

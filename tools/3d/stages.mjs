// 3D プレビューの屋外背景を Poly Haven の全周写真 (CC0) から作る。
//   node tools/3d/stages.mjs <元画像のフォルダ> [forest desert snow sea]
// フォルダには <名前>.jpg (Tonemapped JPG、8192×4096) と <名前>.hdr (1k) を置く。名前は下の STAGES。
// 太陽がカメラから見て左手前 (方位 SUN_AZ) に来るよう横に回してから書き出す。舞台を省くとすべて作る。
// 出力: public/3d/<舞台>.webp  見える背景。カメラはほとんど見上げないので仰角 22.5° より上は切り落とす
//       public/3d/<舞台>.hdr   環境光。太陽は影を落とす光源として別に置くので、二重にならないよう抑える
import { readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

// mirror: 左右反転。太陽を左手前に置いたまま、初期の視点の正面に開けた景色 (岩山・霧氷の林) を持ってくる
// sun: 太陽の方位。左手前では海が正面に来ないので、海だけ左奥へ回す (太陽が高く、影は短い)
const STAGES = {
  forest: { name: "forest_slope", mirror: false },
  desert: { name: "goegap", mirror: true },
  snow: { name: "horn-koppe_snow", mirror: true },
  sea: { name: "thompsons_beach_overlook", mirror: false, sun: 165 },
};
/** atan2(z, x)、度。初期の視点は +z 側にある */
const SUN_AZ = 135;
/** 6144px 幅での画素数 */
const FAR_BLUR = 4;
const [src, ...only] = process.argv.slice(2);
if (!src) throw new Error("元画像のフォルダを指定してください");
const out = (name) => fileURLToPath(new URL(`../../public/3d/${name}`, import.meta.url));

/** Radiance HDR (RLE) → 線形 RGB */
function readHdr(path) {
  const b = readFileSync(path);
  let p = b.indexOf("\n\n") + 2;
  const end = b.indexOf("\n", p);
  const [, h, w] = b
    .toString("latin1", p, end)
    .match(/-Y (\d+) \+X (\d+)/)
    .map(Number);
  p = end + 1;
  const rgb = new Float64Array(w * h * 3);
  const row = new Uint8Array(w * 4);
  for (let y = 0; y < h; y++) {
    p += 4;
    for (let o = 0; o < w * 4; ) {
      const n = b[p++];
      if (n > 128) row.fill(b[p++], o, (o += n - 128));
      else {
        row.set(b.subarray(p, p + n), o);
        o += n;
        p += n;
      }
    }
    for (let x = 0; x < w; x++) {
      const e = 2 ** (row[w * 3 + x] - 136);
      for (let k = 0; k < 3; k++) rgb[(y * w + x) * 3 + k] = row[w * k + x] * e;
    }
  }
  return { w, h, rgb };
}

function writeHdr(path, w, h, rgb) {
  const px = Buffer.alloc(w * h * 4);
  for (let i = 0; i < w * h; i++) {
    const c = [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]];
    const m = Math.max(...c, 1e-9);
    const e = Math.ceil(Math.log2(m) + 1e-9);
    for (let k = 0; k < 3; k++) px[i * 4 + k] = Math.min(255, (c[k] / 2 ** e) * 256);
    px[i * 4 + 3] = e + 128;
  }
  const head = `#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`;
  writeFileSync(path, Buffer.concat([Buffer.from(head), px]));
}

const lum = (a, i) => a[i] * 0.2126 + a[i + 1] * 0.7152 + a[i + 2] * 0.0722;

for (const [stage, { name, mirror, sun: sunAz = SUN_AZ }] of Object.entries(STAGES)) {
  if (only.length && !only.includes(stage)) continue;
  const { w, h, rgb } = readHdr(`${src}/${name}.hdr`);
  if (mirror)
    for (let y = 0; y < h; y++)
      for (let a = y * w, b = a + w - 1; a < b; a++, b--)
        for (let c = 0; c < 3; c++) {
          const t = rgb[a * 3 + c];
          rgb[a * 3 + c] = rgb[b * 3 + c];
          rgb[b * 3 + c] = t;
        }
  // 太陽の向き (明るい画素の重心)。scene3d-stage.ts の key.dir に使う
  let top = 0;
  for (let i = 0; i < rgb.length; i += 3) top = Math.max(top, lum(rgb, i));
  const sun = [0, 0, 0];
  for (let i = 0; i < w * h; i++)
    if (lum(rgb, i * 3) > top * 0.5) {
      const az = (((i % w) + 0.5) / w - 0.5) * 2 * Math.PI;
      const el = (0.5 - (((i / w) | 0) + 0.5) / h) * Math.PI;
      sun[0] += Math.cos(el) * Math.cos(az);
      sun[1] += Math.sin(el);
      sun[2] += Math.cos(el) * Math.sin(az);
    }
  const l = Math.hypot(...sun);
  // 横に回す量 (画像幅に対する割合)。環境光の 1/4 縮小とずれないよう 4 画素単位
  const az = (Math.atan2(sun[2], sun[0]) * 180) / Math.PI;
  const turn = ((((sunAz - az) / 360) % 1) + 1) % 1;
  const roll = Math.round((turn * w) / 4) * 4;
  // 1/4 に縮小し、平均輝度を 1 にそろえる
  const W = w / 4;
  const H = h / 4;
  const cut = new Float64Array(rgb.length);
  let mean = 0;
  let area = 0;
  for (let y = 0; y < h; y++) {
    const s = Math.cos(((y + 0.5) / h - 0.5) * Math.PI);
    for (let x = 0; x < w; x++) {
      const v = lum(rgb, (y * w + x) * 3);
      mean += Math.min(v, 4) * s;
      area += s;
    }
  }
  mean /= area;
  for (let i = 0; i < rgb.length; i += 3) {
    const v = lum(rgb, i) / mean;
    const k = (v > 6 ? 6 / v : 1) / mean;
    // 青空や葉の色をそのまま当てると、影側の迷彩が別の色に見える。色味は半分だけ残す
    for (let c = 0; c < 3; c++) cut[i + c] = (rgb[i + c] * 0.5 + lum(rgb, i) * 0.5) * k;
  }
  const small = new Float64Array(W * H * 3);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      for (let c = 0; c < 3; c++)
        small[(((y / 4) | 0) * W + ((((x + roll) % w) / 4) | 0)) * 3 + c] +=
          cut[(y * w + x) * 3 + c] / 16;
  writeHdr(out(`${stage}.hdr`), W, H, small);
  const cutX = 8192 - (roll / w) * 8192;
  const photo = await sharp(`${src}/${name}.jpg`).flop(mirror).toBuffer();
  const piece = (left, width) =>
    sharp(photo).extract({ left, top: 1536, width, height: 2560 }).toBuffer();
  const joined = await sharp({
    create: { width: 8192, height: 2560, channels: 3, background: "#000" },
  })
    .composite([
      { input: await piece(cutX, 8192 - cutX), left: 0, top: 0 },
      { input: await piece(0, cutX), left: 8192 - cutX, top: 0 },
    ])
    .png({ compressionLevel: 0 })
    .toBuffer();
  const sharpImg = await sharp(joined).resize(6144, 1920).removeAlpha().png().toBuffer();
  // 遠景だけぼかす (モデルにピントを合わせた写真の見え方)。足元の地面 (俯角 25° より下) は元のまま
  const soft = await sharp(sharpImg).blur(FAR_BLUR).raw().toBuffer();
  const near = await sharp(sharpImg).raw().toBuffer();
  for (let y = 0; y < 1920; y++) {
    const down = (y / 1920) * 112.5 - 22.5;
    const t = Math.min(1, Math.max(0, (25 - down) / 18));
    const a = t * t * (3 - 2 * t);
    for (let i = y * 6144 * 3, e = i + 6144 * 3; i < e; i++)
      near[i] = near[i] * (1 - a) + soft[i] * a;
  }
  await sharp(near, { raw: { width: 6144, height: 1920, channels: 3 } })
    .webp({ quality: 62, effort: 6 })
    .toFile(out(`${stage}.webp`));
  console.log(stage, "太陽の仰角", ((Math.asin(sun[1] / l) * 180) / Math.PI).toFixed(1));
}

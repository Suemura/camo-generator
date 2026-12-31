// og-image.mjs のスレッド。プリセットのキーを受け取り、JPEG を返す。null で終わる
import { parentPort } from "node:worker_threads";
import sharp from "sharp";
import { generate, PRESETS, registerSources, toRGBA } from "../src/core/camo.js";
import * as digsrc from "../src/core/digsrc.js";
import { scale2x } from "../src/lib/preview3d-math.ts";

const [W, H] = [1200, 630];
/** 棚から開いたときと同じ絵にする: 出力の既定 (正方形) の本プレビューの画素数と、棚のシード */
const EDGE = 768;
const SEED = 1234;

registerSources(digsrc);
sharp.concurrency(1); // 並列はスレッドの数で足りている
parentPort.on("message", async (key) => {
  if (key === null) return parentPort.close();
  const res = generate(key, EDGE, EDGE, SEED, 1, { tile: true });
  // 画面の「拡大」と同じく、輪郭を整えて 2 倍にし、上端から見せる
  const big = { ...res, ...scale2x(res) };
  const rgba = toRGBA(
    big,
    PRESETS[key].colors.map((c) => c.hex),
  );
  const jpg = await sharp(Buffer.from(rgba.buffer, rgba.byteOffset, rgba.length), {
    raw: { width: big.w, height: big.h, channels: 4 },
  })
    .resize(W, H, { position: "top" })
    .jpeg({ quality: 80, mozjpeg: true })
    .toBuffer();
  parentPort.postMessage({ key, jpg });
});

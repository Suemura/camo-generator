// 柄ごとの共有画像 (1200 × 630) を作る。ビルドのたびに作って dist にだけ置く (git に入れると、柄を直すたびに
// 数 MB の画像が履歴に積もり、作り直し忘れで実際の柄とも食い違う)。生成は CPU 律速なのでスレッドに分ける。
import os from "node:os";
import { Worker } from "node:worker_threads";

/** @returns {Promise<Map<string, Buffer>>} */
export async function ogImages(keys) {
  const out = new Map();
  let next = 0;
  const run = () =>
    new Promise((resolve, reject) => {
      const w = new Worker(new URL("./og-image.worker.mjs", import.meta.url));
      const feed = () => w.postMessage(keys[next++] ?? null);
      w.on("message", ({ key, jpg }) => {
        out.set(key, Buffer.from(jpg));
        feed();
      });
      w.on("error", reject);
      w.on("exit", (code) => (code ? reject(new Error(`og-image: exit ${code}`)) : resolve()));
      feed();
    });
  await Promise.all(Array.from({ length: Math.min(os.availableParallelism(), 8) }, run));
  return out;
}

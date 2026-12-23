// 補助マップ書き出しの非同期窓口。1 回ごとに Worker を立てて捨てる (続けて使う処理ではなく、巨大な index を残さない)。
import type { ReliefRequest, ReliefResponse } from "@/workers/relief.worker";
import { encodeRelief } from "./relief";

/** src.index は Worker へ転送され、呼び出し側では使えなくなる */
export async function exportRelief(
  req: ReliefRequest,
  onProgress?: (fraction: number) => void,
): Promise<Blob> {
  let worker: Worker;
  try {
    worker = new Worker(new URL("../workers/relief.worker.ts", import.meta.url), {
      type: "module",
    });
  } catch {
    return encodeRelief(req.src, req.map, req.opt, req.dpi, onProgress);
  }
  try {
    return await new Promise<Blob>((resolve, reject) => {
      worker.onmessage = (e: MessageEvent<ReliefResponse>) => {
        if ("progress" in e.data) onProgress?.(e.data.progress);
        else if ("error" in e.data) reject(new Error(e.data.error));
        else resolve(e.data.blob);
      };
      worker.onerror = () => reject(new Error("relief worker failed"));
      worker.postMessage(req, [req.src.index.buffer as ArrayBuffer]);
    });
  } finally {
    worker.terminate();
  }
}

// 補助マップの Worker: index マップからハイト / ノーマルを計算し、PNG にするところまで行う。
import { encodeRelief, type ReliefMap, type ReliefOptions, type ReliefSource } from "@/lib/relief";

export interface ReliefRequest {
  src: ReliefSource;
  map: ReliefMap;
  opt: ReliefOptions;
  dpi?: number;
}
export type ReliefResponse = { blob: Blob } | { progress: number } | { error: string };

const post = (msg: ReliefResponse) => (self as unknown as Worker).postMessage(msg);

self.onmessage = async (e: MessageEvent<ReliefRequest>) => {
  const { src, map, opt, dpi } = e.data;
  try {
    let last = 0;
    const blob = await encodeRelief(src, map, opt, dpi, (progress) => {
      if (progress - last < 0.02) return;
      last = progress;
      post({ progress });
    });
    post({ blob });
  } catch (err) {
    post({ error: err instanceof Error ? err.message : String(err) });
  }
};

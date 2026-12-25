// 生成の非同期窓口。Web Worker で実行し UI をブロックしない (Issue #3)。
// Worker が使えない環境 (古いブラウザ・テスト) ではメインスレッドにフォールバックする。
import {
  type GenResult,
  generate,
  hasSources,
  type PresetKey,
  registerSources,
} from "@/core/camo.js";
import type { WorkerRequest, WorkerResponse } from "@/workers/generate.worker";
import { LIMITS } from "./state";

export interface Size {
  w: number;
  h: number;
}

export interface GenerateRequest {
  preset: PresetKey;
  w: number;
  h: number;
  seed: number;
  scale: number;
  tileable: boolean;
  /** 絵を決める寸法。画面・書き出し・共有画像で同じ絵にするため、どれにも referenceSize() を渡す */
  ref?: Size;
}

let sourcesLoading: Promise<void> | null = null;
/** AOR 実物マップ (約 280KB) は必要になった時だけ読む (メインスレッド用) */
export function ensureSources(preset: PresetKey): Promise<void> {
  if (hasSources(preset)) return Promise.resolve();
  sourcesLoading ??= import("@/core/digsrc.js")
    .then((m) => registerSources(m))
    .catch((e) => {
      // 取得失敗 (オフライン・デプロイ直後のハッシュずれ等) はキャッシュを捨てて次回再試行できるようにする
      sourcesLoading = null;
      throw e;
    });
  return sourcesLoading;
}

let worker: Worker | null = null;
let workerBroken = false;
let seq = 0;
export type Progress = (fraction: number) => void;
const pending = new Map<
  number,
  { resolve: (r: GenResult) => void; reject: (e: Error) => void; onProgress?: Progress }
>();

function getWorker(): Worker | null {
  if (workerBroken || typeof Worker === "undefined") return null;
  if (worker) return worker;
  try {
    worker = new Worker(new URL("../workers/generate.worker.ts", import.meta.url), {
      type: "module",
    });
  } catch {
    workerBroken = true;
    return null;
  }
  worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
    const p = pending.get(e.data.id);
    if (!p) return;
    if ("progress" in e.data) {
      p.onProgress?.(e.data.progress);
      return;
    }
    pending.delete(e.data.id);
    if ("error" in e.data) p.reject(new Error(e.data.error));
    else p.resolve(e.data.res);
  };
  worker.onerror = () => {
    // Worker 自体が壊れたら以後はメインスレッドで。待っている要求は失敗させる
    workerBroken = true;
    for (const p of pending.values()) p.reject(new Error("generate worker failed"));
    pending.clear();
    worker?.terminate();
    worker = null;
  };
  return worker;
}

async function generateOnMain(req: GenerateRequest, onProgress?: Progress): Promise<GenResult> {
  await ensureSources(req.preset);
  return new Promise((resolve) => {
    // 描画フレームを 1 つ譲ってから実行 (進捗表示を描かせる)
    setTimeout(() => {
      resolve(
        generate(req.preset, req.w, req.h, req.seed, req.scale, {
          tileable: req.tileable,
          ref: req.ref,
          progress: onProgress,
        }),
      );
    }, 0);
  });
}

/** 生成 (Worker)。onProgress は 0..1 で単調増加、完了時に 1 */
export function generateAsync(req: GenerateRequest, onProgress?: Progress): Promise<GenResult> {
  const w = getWorker();
  if (!w) return generateOnMain(req, onProgress);
  const id = ++seq;
  return new Promise<GenResult>((resolve, reject) => {
    pending.set(id, { resolve, reject, onProgress });
    const msg: WorkerRequest = { id, req };
    w.postMessage(msg);
  }).catch(() => {
    // Worker 側で失敗したら (Worker 破損・巨大配列の確保失敗など) 1 回だけメインスレッドで再試行する。
    // メインでも同じ失敗なら二度目の例外がそのまま呼び出し側へ上がる
    return generateOnMain(req, onProgress);
  });
}

export const PREVIEW_EDGE = 768;
const SHARE_EDGE = 2048;
/** 短辺の下限。これより細いと図案が潰れるので、細長い出力では長辺が上限を超えてもよい */
const MIN_EDGE = 64;

/** 比率を保ったまま、長辺を上限に収める (拡大はしない) */
function fit({ w, h }: Size, k: number): Size {
  const r = Math.min(1, k);
  return { w: Math.max(1, Math.round(w * r)), h: Math.max(1, Math.round(h * r)) };
}

/** プレビューの画素数。長辺 maxEdge、ただし短辺が MIN_EDGE を下回らない大きさ */
export function previewSize(w: number, h: number, maxEdge: number): Size {
  const long = Math.max(w, h);
  // 書き出せない大きさ (LIMITS.px.max 超) の細長い寸法でも、プレビューの長辺は書き出し上限で止める
  const k = Math.min(Math.max(maxEdge / long, MIN_EDGE / Math.min(w, h)), LIMITS.px.max / long);
  return fit({ w, h }, k);
}

/** 出力寸法 → 絵を決める寸法。本プレビューの画素数そのもの (画面に出ている絵が正本) */
export function referenceSize(w: number, h: number): Size {
  return previewSize(w, h, PREVIEW_EDGE);
}

/** 共有画像の画素数 */
export function shareSize(w: number, h: number): Size {
  return fit({ w, h }, SHARE_EDGE / Math.max(w, h));
}

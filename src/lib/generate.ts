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

export interface GenerateRequest {
  preset: PresetKey;
  w: number;
  h: number;
  seed: number;
  scale: number;
  tileable: boolean;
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

export type Progress = (fraction: number) => void;
/** 用途別の待ち行列。大きな書き出しがプレビューを待たせないよう、それぞれ専用の Worker を持つ */
export type Lane = "preview" | "export";

interface Job {
  id: number;
  req: GenerateRequest;
  onProgress?: Progress;
  resolve: (r: GenResult) => void;
  reject: (e: unknown) => void;
}

/** 続けて落ちたら Worker を諦めてメインスレッドで生成する回数。1 回だけなら作り直して続ける */
const MAX_CRASHES = 2;
let seq = 0;

/**
 * 1 本の Worker に要求を 1 件ずつ渡す。待ち行列をこちら側に持つので、未着手の要求は渡す前に取り消せる。
 * 計算中の生成は同期処理でメッセージを受け取れない (共有メモリで伝えるには COOP/COEP ヘッダーが要る) ため、
 * Worker ごと止めて作り直す。
 */
function createLane() {
  let worker: Worker | null = null;
  let crashes = 0;
  let running: Job | null = null;
  const queue: Job[] = [];

  function spawn(): Worker | null {
    if (worker || crashes >= MAX_CRASHES || typeof Worker === "undefined") return worker;
    let w: Worker;
    try {
      w = new Worker(new URL("../workers/generate.worker.ts", import.meta.url), {
        type: "module",
      });
    } catch {
      crashes = MAX_CRASHES;
      return null;
    }
    w.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const job = running;
      if (worker !== w || job?.id !== e.data.id) return;
      if ("progress" in e.data) {
        job.onProgress?.(e.data.progress);
        return;
      }
      crashes = 0;
      if ("error" in e.data) runOnMain(job);
      else {
        job.resolve(e.data.res);
        next();
      }
    };
    w.onerror = () => {
      if (worker !== w) return;
      crashes++;
      stop();
      if (running) runOnMain(running);
    };
    worker = w;
    return w;
  }

  function stop() {
    worker?.terminate();
    worker = null;
  }

  // Worker が使えない・落ちた・失敗を返した (巨大配列の確保失敗など) 要求は、1 回だけメインスレッドで試す。
  // ここでも失敗すれば例外がそのまま呼び出し側へ上がる
  async function runOnMain(job: Job) {
    try {
      await ensureSources(job.req.preset);
      // 描画フレームを 1 つ譲ってから実行 (進捗表示を描かせる)
      await new Promise((r) => setTimeout(r, 0));
      if (running !== job) return; // 待つ間に取り消された
      const { preset, w, h, seed, scale, tileable } = job.req;
      job.resolve(generate(preset, w, h, seed, scale, { tileable, progress: job.onProgress }));
    } catch (e) {
      job.reject(e);
    }
    if (running === job) next();
  }

  function next() {
    running = queue.shift() ?? null;
    if (!running) return;
    const w = spawn();
    if (w) w.postMessage({ id: running.id, req: running.req } satisfies WorkerRequest);
    else runOnMain(running);
  }

  return {
    push(job: Job) {
      queue.push(job);
      if (!running) next();
    },
    cancel(job: Job) {
      if (running === job) {
        stop();
        next();
        spawn(); // 次の要求を待たせないよう、読み込みを先に済ませておく
      } else {
        const i = queue.indexOf(job);
        if (i >= 0) queue.splice(i, 1);
      }
    },
  };
}

const lanes = { preview: createLane(), export: createLane() };

/**
 * 生成 (Worker)。onProgress は 0..1 で単調増加、完了時に 1。
 * signal で取り消すと、待っている要求は計算せず、計算中の要求は止めて、AbortError で失敗する
 */
export function generateAsync(
  req: GenerateRequest,
  onProgress?: Progress,
  { lane = "export", signal }: { lane?: Lane; signal?: AbortSignal } = {},
): Promise<GenResult> {
  return new Promise<GenResult>((resolve, reject) => {
    signal?.throwIfAborted();
    const settle =
      <T>(fn: (v: T) => void) =>
      (v: T) => {
        signal?.removeEventListener("abort", onAbort);
        fn(v);
      };
    const job: Job = {
      id: ++seq,
      req,
      onProgress,
      resolve: settle(resolve),
      reject: settle(reject),
    };
    const onAbort = () => {
      reject(signal?.reason);
      lanes[lane].cancel(job);
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    lanes[lane].push(job);
  });
}

/** プレビュー用: 出力比率を保ちつつ長辺を上限に収める */
export function previewSize(w: number, h: number, maxEdge: number): { w: number; h: number } {
  const k = Math.min(1, maxEdge / Math.max(w, h));
  return { w: Math.max(64, Math.round(w * k)), h: Math.max(64, Math.round(h * k)) };
}

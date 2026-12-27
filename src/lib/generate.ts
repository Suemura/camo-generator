// 生成の非同期窓口。Web Worker で実行し UI をブロックしない (Issue #3)。
// Worker が使えない環境 (古いブラウザ・テスト) ではメインスレッドにフォールバックする。
import type { GenResult, PresetKey } from "@/core/camo.js";
import { PRESETS } from "@/presets/generated/presets.js";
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

/** digsrc.js の追加データが要る図案 (camo.js の registerSources が登録するもの) */
const EXTRA_SRC = new Set<unknown>(["aor1", "aor2"]);
/** 生成コアを読み込まずに、追加データの要否だけを見る */
export const needsExtraSource = (preset: PresetKey) => EXTRA_SRC.has(PRESETS[preset]?.src);

/**
 * メインスレッドで生成するときだけ、生成コア (と AOR の実物マップ) を読む。
 * 普段は Worker が持っているので、静的 import に戻すと同じものが初期バンドルにも入り、初回表示が遅くなる
 */
async function loadCore(preset: PresetKey) {
  const core = await import("@/core/camo.js");
  if (!core.hasSources(preset)) {
    core.registerSources(await import("@/core/digsrc.js"));
  }
  return core;
}

export type Progress = (fraction: number) => void;
/** 用途別の待ち行列。大きな書き出しがプレビューを待たせないよう、それぞれ専用の Worker を持つ */
export type Lane = "preview" | "export";

interface Job {
  id: number;
  req: GenerateRequest;
  onProgress?: Progress;
  onMain?: () => void;
  resolve: (r: GenResult) => void;
  reject: (e: unknown) => void;
  /** 今の置き場所から取り除く (別の用途の行列へ移ることがある) */
  cancel?: () => void;
  moved?: boolean;
}
interface LaneApi {
  /** 生成を渡せる Worker がある */
  alive(): boolean;
  push(job: Job): void;
}
interface Handle {
  w: Worker;
  /** スクリプトを読み込めた (1 度でも応答した) */
  ready: boolean;
}

/** 読み込めた Worker が続けて落ちたら、メインスレッドで生成する回数。1 回だけなら作り直して続ける */
const MAX_CRASHES = 2;
let seq = 0;

/**
 * 1 本の Worker に要求を 1 件ずつ渡す。待ち行列をこちら側に持つので、未着手の要求は渡す前に取り消せる。
 *
 * 計算中の生成は同期処理でメッセージを受け取れない (共有メモリで伝えるには COOP/COEP ヘッダーが要る) ため、
 * 取り消しは Worker の入れ替えで行う。オフラインやデプロイ後の古いタブではスクリプトを取り直せないので、
 * 動いている Worker は、替わりがデータまで読み込めてから止める。読み込めなければ計算の終わりを待って使い続ける。
 */
function createLane(other: () => LaneApi): LaneApi {
  let worker: Handle | null = null;
  let spare: Handle | null = null;
  let crashes = 0;
  let running: Job | null = null;
  /** 取り消したがまだ計算している要求の id (0 = なし) */
  let stale = 0;
  /** Worker が追加データを読み込んだプリセット。替わりにも同じものを持たせる */
  let heavy: PresetKey | undefined;
  const queue: Job[] = [];

  function open(preset: PresetKey): Handle | null {
    if (crashes >= MAX_CRASHES || typeof Worker === "undefined") return null;
    let h: Handle;
    try {
      const w = new Worker(new URL("../workers/generate.worker.ts", import.meta.url), {
        type: "module",
      });
      h = { w, ready: false };
    } catch {
      crashes = MAX_CRASHES;
      return null;
    }
    h.w.onmessage = (e: MessageEvent<WorkerResponse>) => onMessage(h, e.data);
    h.w.onerror = () => onError(h);
    h.w.postMessage({ id: ++seq, prepare: preset } satisfies WorkerRequest);
    return h;
  }

  function onMessage(h: Handle, msg: WorkerResponse) {
    if (h === spare) {
      if ("ready" in msg) {
        h.ready = true;
        useSpare();
      } else dropSpare();
      return;
    }
    if (h !== worker) return;
    h.ready = true;
    if ("progress" in msg) {
      if (running?.id === msg.id) running.onProgress?.(msg.progress);
      return;
    }
    if (stale === msg.id) {
      // 替わりより先に計算が終わったので、このまま使う
      stale = 0;
      dropSpare();
      next();
      return;
    }
    const job = running;
    if (job?.id !== msg.id || "ready" in msg) return;
    crashes = 0;
    if ("error" in msg) {
      if (msg.load) moveOrMain(job);
      else runOnMain(job);
    } else {
      job.resolve(msg.res);
      finish();
    }
  }

  function onError(h: Handle) {
    h.w.terminate();
    if (h === spare) spare = null;
    if (h !== worker) return;
    worker = null;
    if (h.ready) crashes++;
    if (stale) useSpare();
    else if (running) {
      if (h.ready) runOnMain(running);
      else moveOrMain(running);
    }
  }

  function dropSpare() {
    spare?.w.terminate();
    spare = null;
  }

  function useSpare() {
    worker?.w.terminate();
    worker = spare;
    spare = null;
    stale = 0;
    next();
  }

  // 読み込みに失敗した要求は、もう一方の Worker が動いていればそちらで生成する
  // (表示中の迷彩のデータは、プレビュー用の Worker が既に持っている)
  function moveOrMain(job: Job) {
    if (job.moved || !other().alive()) {
      runOnMain(job);
      return;
    }
    job.moved = true;
    other().push(job);
    finish();
  }

  // Worker が使えない・落ちた・失敗を返した (巨大配列の確保失敗など) 要求は、1 回だけメインスレッドで試す。
  // ここでも失敗すれば例外がそのまま呼び出し側へ上がる
  async function runOnMain(job: Job) {
    job.onMain?.();
    job.cancel = () => {
      if (running === job) finish();
    };
    try {
      const { generate } = await loadCore(job.req.preset);
      // 描画フレームを 1 つ譲ってから実行 (進捗表示を描かせる)
      await new Promise((r) => setTimeout(r, 32));
      if (running !== job) return; // 待つ間に取り消された
      const { preset, w, h, seed, scale, tileable, ref } = job.req;
      job.resolve(generate(preset, w, h, seed, scale, { tileable, ref, progress: job.onProgress }));
    } catch (e) {
      job.reject(e);
    }
    if (running === job) finish();
  }

  function finish() {
    running = null;
    next();
  }

  function next() {
    if (running || stale) return;
    running = queue.shift() ?? null;
    if (!running) return;
    const { id, req } = running;
    worker ??= open(req.preset);
    if (!worker) {
      runOnMain(running);
      return;
    }
    if (needsExtraSource(req.preset)) heavy = req.preset;
    worker.w.postMessage({ id, req } satisfies WorkerRequest);
  }

  function cancel(job: Job) {
    if (running === job) {
      running = null;
      stale = job.id;
      spare ??= open(heavy ?? job.req.preset);
      return;
    }
    const i = queue.indexOf(job);
    if (i >= 0) queue.splice(i, 1);
  }

  return {
    alive: () => !!worker?.ready,
    push(job: Job) {
      job.cancel = () => cancel(job);
      queue.push(job);
      next();
    },
  };
}

const lanes: Record<Lane, LaneApi> = {
  preview: createLane(() => lanes.export),
  export: createLane(() => lanes.preview),
};

interface AsyncOptions {
  lane?: Lane;
  /** 待っている要求は計算せず、計算中の要求は止めて、AbortError で失敗させる */
  signal?: AbortSignal;
  /** メインスレッドでの生成に切り替わった (以後は操作を受け付けられず、取り消せない) */
  onMain?: () => void;
}

/** 生成 (Worker)。onProgress は 0..1 で単調増加、完了時に 1 */
export function generateAsync(
  req: GenerateRequest,
  onProgress?: Progress,
  { lane = "export", signal, onMain }: AsyncOptions = {},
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
      onMain,
      resolve: settle(resolve),
      reject: settle(reject),
    };
    const onAbort = () => {
      reject(signal?.reason);
      job.cancel?.();
    };
    signal?.addEventListener("abort", onAbort, { once: true });
    lanes[lane].push(job);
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

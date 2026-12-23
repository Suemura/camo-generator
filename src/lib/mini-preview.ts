// 履歴・お気に入り一覧の小プレビュー生成。メインのプレビューは生成要求を 1 つの Worker に直列で積むので、
// 相乗りすると一覧の分だけ待たせてしまう。専用 Worker を立て、1 件ずつ流し、一覧を閉じたら捨てる。
// クイルト系は同じシードでも生成解像度で配置が変わり、小さく生成するとメインと同じ絵にならない。
// そこで、このタブでメインに表示した模様はその結果を縮小して使い (primeMini)、残りだけを生成する。
import type { GenResult } from "@/core/camo.js";
import type { WorkerRequest, WorkerResponse } from "@/workers/generate.worker";
import { type GenerateRequest, previewSize } from "./generate";
import { type AppState, LIMITS } from "./state";
import { outputPx } from "./units";

const MINI_EDGE = 128;
const CACHE_MAX = 100;

interface Job {
  key: string;
  req: GenerateRequest;
  done: (res: Mini | null) => void;
}

function miniRequest(s: AppState): GenerateRequest {
  const out = outputPx(s);
  const { preset, seed, tileable } = s;
  // URL と同じ桁に丸める (スライダー操作中の端数でキャッシュを外さない)
  const scale = +s.scale.toFixed(2);
  return { preset, seed, scale, tileable, ...previewSize(out.w, out.h, MINI_EDGE) };
}

type Mini = Pick<GenResult, "w" | "h" | "index">;
const cache = new Map<string, Mini>();
function remember(key: string, res: Mini) {
  cache.set(key, res);
  const oldest = cache.keys().next().value;
  if (cache.size > CACHE_MAX && oldest !== undefined) cache.delete(oldest);
}

/** メインのプレビュー結果を縮小して一覧用に覚えておく */
export function primeMini(s: AppState, res: GenResult) {
  const req = miniRequest(s);
  const { w, h } = req;
  const index = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = Math.floor((y * res.h) / h) * res.w;
    for (let x = 0; x < w; x++) index[y * w + x] = res.index[row + Math.floor((x * res.w) / w)];
  }
  remember(JSON.stringify(req), { w, h, index });
}

let worker: Worker | null = null;
let running: Job | null = null;
let queue: Job[] = [];
let seq = 0;

function finish(res: GenResult | null) {
  const job = running;
  running = null;
  if (!job) return;
  if (res) remember(job.key, res);
  job.done(res);
  next();
}

function next() {
  if (running) return;
  const job = queue.shift();
  if (!job) return;
  running = job;
  const id = ++seq;
  try {
    worker ??= new Worker(new URL("../workers/generate.worker.ts", import.meta.url), {
      type: "module",
    });
  } catch {
    finish(null);
    return;
  }
  worker.onmessage = (e: MessageEvent<WorkerResponse>) => {
    if (e.data.id !== id || "progress" in e.data) return;
    finish("res" in e.data ? e.data.res : null);
  };
  worker.onerror = () => {
    worker?.terminate();
    worker = null;
    finish(null);
  };
  worker.postMessage({ id, req: job.req } satisfies WorkerRequest);
}

/**
 * 小プレビューを求める。done(null) は失敗か、生成に時間のかかるスケール (呼び出し側はサムネイルで代用)。
 * 戻り値で未着手の予約を取り消す
 */
export function requestMini(state: AppState, done: Job["done"]): () => void {
  const req = miniRequest(state);
  const key = JSON.stringify(req);
  const hit = cache.get(key);
  if (hit || req.scale >= LIMITS.scale.heavy) {
    done(hit ?? null);
    return () => {};
  }
  const job: Job = { key, req, done };
  queue.push(job);
  next();
  return () => {
    queue = queue.filter((j) => j !== job);
    job.done = () => {};
  };
}

export function disposeMini() {
  worker?.terminate();
  worker = null;
  running = null;
  queue = [];
}

// 履歴・お気に入り一覧の小プレビュー生成。メインのプレビューは生成要求を 1 つの Worker に直列で積むので、
// 相乗りすると一覧の分だけ待たせてしまう。専用 Worker を立て、1 件ずつ流し、一覧を閉じたら捨てる。
// クイルト系は同じシードでも生成解像度で配置が変わり、小さく生成するとメインと同じ絵にならない。
// そこで、メインに表示した結果を縮小したもの (primeMini) を優先し、一覧にある分は端末にも残す。
// 生成で補うのは、それが無い行だけ。
import type { GenResult } from "@/core/camo.js";
import type { WorkerRequest, WorkerResponse } from "@/workers/generate.worker";
import { type GenerateRequest, PREVIEW_EDGE, previewSize } from "./generate";
import {
  decodeMini,
  encodeMini,
  type Mini,
  parseMinis,
  pickMinis,
  serializeMinis,
  shrink,
} from "./mini-store";
import { MINI_KEY } from "./saved";
import { type AppState, LIMITS, parseState } from "./state";
import { outputPx } from "./units";

const GENERATE_EDGE = 128;
const CACHE_MAX = 100;

interface Job {
  key: string;
  req: GenerateRequest;
  done: (res: Mini | null) => void;
}

/** 形を決める値だけのキー。配置はメインの生成解像度にも依存するので含める */
function miniKey(s: AppState): string {
  const out = outputPx(s);
  const { w, h } = previewSize(out.w, out.h, PREVIEW_EDGE);
  // スケールは URL と同じ桁に丸める (スライダー操作中の端数でキャッシュを外さない)
  return [s.preset, s.seed, +s.scale.toFixed(2), s.tileable ? 1 : 0, w, h].join();
}

function remember<T>(map: Map<string, T>, key: string, value: T) {
  map.delete(key);
  map.set(key, value);
  const oldest = map.keys().next().value;
  if (map.size > CACHE_MAX && oldest !== undefined) map.delete(oldest);
}

/** メインの結果の縮小 (このタブで表示した分) */
const primed = new Map<string, Mini>();
/** 専用 Worker で補った分。配置がメインと違いうるので保存しない */
const generated = new Map<string, Mini>();
/** 端末に保存した分 (エンコード済み) */
let stored = new Map<string, string>();
/** 履歴・お気に入りにある項目のキー (新しい順) */
let wanted: string[] = [];

function lookup(key: string): Mini | null {
  const code = stored.get(key);
  return primed.get(key) ?? (code ? decodeMini(code) : null) ?? generated.get(key) ?? null;
}

function flush() {
  try {
    const raw = window.localStorage.getItem(MINI_KEY);
    const disk = parseMinis(raw);
    // primed を先に見るのは、生成手法が変わった後に古い縮小を差し替えるため
    stored = pickMinis(wanted, (key) => {
      const p = primed.get(key);
      return p ? encodeMini(p) : (disk.get(key) ?? stored.get(key));
    });
    const next = serializeMinis(stored);
    if (stored.size === 0) window.localStorage.removeItem(MINI_KEY);
    else if (next !== raw) window.localStorage.setItem(MINI_KEY, next);
  } catch {
    /* 保存できなくても、このタブの間は手元の分で表示できる */
  }
}

/** 一覧にある項目 (新しい順のクエリ) を伝える。その分だけを端末に残し、消えた項目の分は捨てる */
export function keepMinis(queries: string[]) {
  wanted = queries.map((q) => miniKey(parseState(q)));
  flush();
}

/** メインのプレビュー結果を縮小して一覧用に覚えておく */
export function primeMini(s: AppState, res: GenResult) {
  const key = miniKey(s);
  remember(primed, key, shrink(res));
  if (wanted.includes(key)) flush();
}

let worker: Worker | null = null;
let running: Job | null = null;
let queue: Job[] = [];
let seq = 0;

function finish(res: GenResult | null) {
  const job = running;
  running = null;
  if (!job) return;
  if (res) remember(generated, job.key, res);
  job.done(res);
  next();
}

function next() {
  if (running) return;
  const job = queue.shift();
  if (!job) return;
  // 配色だけ違う行は形が同じ。待っている間に先の行で出来ていれば使う
  const hit = lookup(job.key);
  if (hit) {
    job.done(hit);
    next();
    return;
  }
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
  const key = miniKey(state);
  const hit = lookup(key);
  if (hit || state.scale >= LIMITS.scale.heavy) {
    done(hit);
    return () => {};
  }
  const { preset, seed, scale, tileable } = state;
  const out = outputPx(state);
  const size = previewSize(out.w, out.h, GENERATE_EDGE);
  const job: Job = { key, req: { preset, seed, scale, tileable, ...size }, done };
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

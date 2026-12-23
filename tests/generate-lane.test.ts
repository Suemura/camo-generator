// 生成の待ち行列: 用途別の Worker、順序、取り消し、Worker が使えない・落ちたときの復帰
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { GenerateRequest } from "../src/lib/generate";

const req = (seed: number): GenerateRequest => ({
  preset: "marpat",
  w: 64,
  h: 64,
  seed,
  scale: 1,
  tileable: true,
});
const result = { w: 1, h: 1, index: new Uint8Array(1) };

class FakeWorker {
  static all: FakeWorker[] = [];
  static failNew = false;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onerror: (() => void) | null = null;
  sent: { id: number; req: GenerateRequest }[] = [];
  terminated = false;
  constructor() {
    if (FakeWorker.failNew) throw new Error("blocked");
    FakeWorker.all.push(this);
  }
  postMessage(m: { id: number; req: GenerateRequest }) {
    this.sent.push(m);
  }
  terminate() {
    this.terminated = true;
  }
  get seeds() {
    return this.sent.map((m) => m.req.seed);
  }
  reply(data: object = { res: result }) {
    this.onmessage?.({ data: { id: this.sent.at(-1)?.id, ...data } });
  }
}

let generateAsync: typeof import("../src/lib/generate").generateAsync;
beforeEach(async () => {
  FakeWorker.all = [];
  FakeWorker.failNew = false;
  vi.stubGlobal("Worker", FakeWorker);
  vi.resetModules(); // 待ち行列はモジュールの状態なので毎回作り直す
  ({ generateAsync } = await import("../src/lib/generate"));
});
const live = () => FakeWorker.all.filter((w) => !w.terminated);

describe("Worker への割り当て", () => {
  it("1 件ずつ要求順に渡し、同じ Worker を使い回す", async () => {
    const a = generateAsync(req(1));
    const b = generateAsync(req(2));
    const [w] = FakeWorker.all;
    expect(w.seeds).toEqual([1]);
    w.reply();
    await a;
    expect(w.seeds).toEqual([1, 2]);
    w.reply();
    await b;
    expect(FakeWorker.all).toHaveLength(1);
  });
  it("書き出し中もプレビューは別の Worker で進む", async () => {
    generateAsync(req(1));
    const preview = generateAsync(req(2), undefined, { lane: "preview" });
    expect(FakeWorker.all.map((w) => w.seeds)).toEqual([[1], [2]]);
    FakeWorker.all[1].reply();
    await expect(preview).resolves.toBe(result);
  });
  it("進捗は計算中の要求にだけ届く", () => {
    const seen: number[] = [];
    generateAsync(req(1), (f) => seen.push(f));
    const [w] = FakeWorker.all;
    w.reply({ progress: 0.5 });
    w.reply({ id: 999, progress: 0.9 });
    expect(seen).toEqual([0.5]);
  });
});

describe("取り消し", () => {
  it("未着手の要求は Worker に渡らず、前後の要求に影響しない", async () => {
    const a = generateAsync(req(1));
    const ctrl = new AbortController();
    const b = generateAsync(req(2), undefined, { signal: ctrl.signal });
    const c = generateAsync(req(3));
    ctrl.abort();
    await expect(b).rejects.toThrow(expect.objectContaining({ name: "AbortError" }));
    const [w] = FakeWorker.all;
    w.reply();
    await a;
    w.reply();
    await c;
    expect(w.seeds).toEqual([1, 3]);
    expect(w.terminated).toBe(false);
  });
  it("計算中の要求は Worker ごと止め、次の要求を新しい Worker で始める", async () => {
    const ctrl = new AbortController();
    const a = generateAsync(req(1), undefined, { signal: ctrl.signal });
    const b = generateAsync(req(2));
    const old = FakeWorker.all[0];
    ctrl.abort();
    await expect(a).rejects.toThrow(expect.objectContaining({ name: "AbortError" }));
    expect(old.terminated).toBe(true);
    old.reply(); // 止めた Worker から遅れて届いた結果は無視する
    expect(live().map((w) => w.seeds)).toEqual([[2]]);
    live()[0].reply();
    await expect(b).resolves.toBe(result);
  });
  it("取り消した後は次の要求に備えて Worker を用意しておく", async () => {
    const ctrl = new AbortController();
    const a = generateAsync(req(1), undefined, { signal: ctrl.signal });
    ctrl.abort();
    await a.catch(() => {});
    expect(live()).toHaveLength(1);
    generateAsync(req(2));
    expect(live().map((w) => w.seeds)).toEqual([[2]]);
  });
  it("取り消し済みの signal では始めない。完了後の取り消しは何もしない", async () => {
    await expect(
      generateAsync(req(1), undefined, { signal: AbortSignal.abort() }),
    ).rejects.toThrow();
    expect(FakeWorker.all).toHaveLength(0);
    const ctrl = new AbortController();
    const a = generateAsync(req(2), undefined, { signal: ctrl.signal });
    FakeWorker.all[0].reply();
    await a;
    ctrl.abort();
    expect(FakeWorker.all[0].terminated).toBe(false);
  });
});

describe("メインスレッドへのフォールバックと復帰", () => {
  it.each(["undefined", "例外"])("Worker が使えない (%s) ときは順に生成する", async (kind) => {
    if (kind === "undefined") vi.stubGlobal("Worker", undefined);
    else FakeWorker.failNew = true;
    const ctrl = new AbortController();
    const order: number[] = [];
    const a = generateAsync(req(1)).then((r) => {
      order.push(1);
      return r;
    });
    const b = generateAsync(req(2), undefined, { signal: ctrl.signal });
    const c = generateAsync(req(3)).then(() => order.push(3));
    ctrl.abort();
    await expect(b).rejects.toThrow();
    expect((await a).index).toHaveLength(64 * 64);
    await c;
    expect(order).toEqual([1, 3]);
  });
  it("メインスレッドで始まる前の要求も取り消せる", async () => {
    vi.stubGlobal("Worker", undefined);
    const ctrl = new AbortController();
    const seen: number[] = [];
    const a = generateAsync(req(1), (f) => seen.push(f), { signal: ctrl.signal });
    const b = generateAsync(req(2));
    ctrl.abort();
    await expect(a).rejects.toThrow();
    await b;
    expect(seen).toEqual([]);
  });
  it("Worker が失敗を返した要求だけメインで生成し、Worker は使い続ける", async () => {
    const a = generateAsync(req(1));
    const b = generateAsync(req(2));
    const [w] = FakeWorker.all;
    w.reply({ error: "Array buffer allocation failed" });
    expect((await a).index).toHaveLength(64 * 64);
    await vi.waitFor(() => expect(w.seeds).toEqual([1, 2]));
    w.reply();
    await expect(b).resolves.toBe(result);
  });
  it("Worker が落ちたら作り直し、続けて落ちたら以後はメインで生成する", async () => {
    const a = generateAsync(req(1));
    FakeWorker.all[0].onerror?.();
    expect((await a).index).toHaveLength(64 * 64);
    const b = generateAsync(req(2));
    expect(FakeWorker.all).toHaveLength(2);
    FakeWorker.all[1].onerror?.();
    await b;
    expect((await generateAsync(req(3))).index).toHaveLength(64 * 64);
    expect(FakeWorker.all).toHaveLength(2);
    // もう一方の Worker は影響を受けない
    generateAsync(req(4), undefined, { lane: "preview" });
    expect(FakeWorker.all).toHaveLength(3);
  });
  it("メインでも失敗した要求は例外になり、次の要求は進む", async () => {
    const a = generateAsync({ ...req(1), preset: "nope" as "marpat" });
    const b = generateAsync(req(2));
    const [w] = FakeWorker.all;
    w.reply({ error: "bad" });
    await expect(a).rejects.toThrow();
    await vi.waitFor(() => expect(w.seeds).toEqual([1, 2]));
    w.reply();
    await expect(b).resolves.toBe(result);
  });
});

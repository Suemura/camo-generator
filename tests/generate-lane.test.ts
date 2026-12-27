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
  prepared: { id: number; prepare: string }[] = [];
  terminated = false;
  constructor() {
    if (FakeWorker.failNew) throw new Error("blocked");
    FakeWorker.all.push(this);
  }
  postMessage(m: { id: number; req: GenerateRequest } | { id: number; prepare: string }) {
    if ("prepare" in m) this.prepared.push(m);
    else this.sent.push(m);
  }
  /** スクリプトとデータを読み込めた */
  ready() {
    this.onmessage?.({ data: { id: this.prepared.at(-1)?.id, ready: true } });
    return this;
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
    const old = FakeWorker.all[0].ready();
    ctrl.abort();
    await expect(a).rejects.toThrow(expect.objectContaining({ name: "AbortError" }));
    expect(old.terminated).toBe(false); // 替わりが読み込めるまでは止めない
    FakeWorker.all[1].ready();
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
    FakeWorker.all[1].ready();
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

// オフライン、またはデプロイ後に旧ファイル名が 404 になった古いタブ。スクリプトやデータを取り直せない
describe("取り直せないとき", () => {
  const cancelable = (seed: number, preset: GenerateRequest["preset"] = "aor2") => {
    const ctrl = new AbortController();
    const result = generateAsync({ ...req(seed), preset }, undefined, {
      lane: "preview",
      signal: ctrl.signal,
    });
    result.catch(() => {});
    return { abort: () => ctrl.abort(), result };
  };

  it.each(["スクリプト", "追加データ"])(
    "替わりの%sを読めなければ、続けて取り消しても動いている Worker を使い続ける",
    async (kind) => {
      let last = cancelable(1);
      const old = FakeWorker.all[0].ready();
      for (let seed = 2; seed <= 5; seed++) {
        last.abort();
        last = cancelable(seed);
        const spare = FakeWorker.all.at(-1);
        expect(spare?.prepared.map((p) => p.prepare)).toEqual(["aor2"]);
        if (kind === "スクリプト") spare?.onerror?.();
        else {
          const id = spare?.prepared[0].id;
          spare?.onmessage?.({ data: { id, error: "Failed to fetch", load: true } });
        }
        expect(live()).toEqual([old]);
        old.reply(); // 取り消した計算が終わると、次の要求に移る
        expect(old.seeds.at(-1)).toBe(seed);
      }
      old.reply();
      await expect(last.result).resolves.toBe(result);
    },
  );
  it("替わりより先に計算が終わったら、そのまま使って替わりを捨てる", async () => {
    cancelable(1).abort();
    const b = cancelable(2);
    const [old, spare] = FakeWorker.all;
    old.reply();
    expect(spare.terminated).toBe(true);
    expect(old.seeds).toEqual([1, 2]);
    old.reply();
    await expect(b.result).resolves.toBe(result);
  });
  it("追加データを読んだ後は、別の迷彩に移っても替わりに同じデータを持たせる", async () => {
    const a = cancelable(1, "aor2");
    FakeWorker.all[0].reply();
    await a.result;
    cancelable(2, "marpat").abort();
    expect(FakeWorker.all[1].prepared.map((p) => p.prepare)).toEqual(["aor2"]);
  });
  it("書き出し用が読み込めなければ、動いているプレビュー用の Worker で生成し、取り消しもできる", async () => {
    const p = cancelable(1);
    const preview = FakeWorker.all[0].ready();
    preview.reply();
    await p.result;
    const a = generateAsync({ ...req(2), preset: "aor2" });
    FakeWorker.all[1].onerror?.();
    expect(preview.seeds).toEqual([1, 2]);
    preview.reply();
    await expect(a).resolves.toBe(result);
    // スクリプトは読めてもデータが無い場合も同じ
    const ctrl = new AbortController();
    const b = generateAsync({ ...req(3), preset: "aor2" }, undefined, { signal: ctrl.signal });
    const id = FakeWorker.all[2].sent[0].id;
    FakeWorker.all[2].reply({ id, error: "Failed to fetch", load: true });
    expect(preview.seeds).toEqual([1, 2, 3]);
    ctrl.abort();
    await expect(b).rejects.toThrow(expect.objectContaining({ name: "AbortError" }));
    const c = cancelable(4);
    preview.reply();
    preview.reply();
    await expect(c.result).resolves.toBe(result);
  });
  it("読み込みに何度失敗しても、つながれば Worker に戻る", async () => {
    for (let i = 1; i <= 3; i++) {
      const a = generateAsync(req(i));
      FakeWorker.all.at(-1)?.onerror?.();
      expect((await a).index).toHaveLength(64 * 64); // その間はメインスレッドで生成する
    }
    const b = generateAsync(req(4));
    const w = live()[0];
    expect(w.seeds).toEqual([4]);
    w.ready().reply();
    await expect(b).resolves.toBe(result);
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
  it("メインスレッドに切り替わる要求だけ、取り消せないことを知らせる", async () => {
    const onMain = vi.fn();
    const a = generateAsync(req(1), undefined, { onMain });
    FakeWorker.all[0].reply();
    await a;
    expect(onMain).not.toHaveBeenCalled();
    FakeWorker.all[0].ready().onerror?.();
    vi.stubGlobal("Worker", undefined);
    const b = generateAsync(req(2), undefined, { onMain });
    expect(onMain).toHaveBeenCalledTimes(1); // 表示が出る前に分かるよう、その場で呼ぶ
    await b;
  });
  it("Worker が失敗を返した要求だけメインで生成し、Worker は使い続ける", async () => {
    const a = generateAsync(req(1));
    const b = generateAsync(req(2));
    const [w] = FakeWorker.all;
    w.reply({ error: "Array buffer allocation failed", load: false });
    expect((await a).index).toHaveLength(64 * 64);
    await vi.waitFor(() => expect(w.seeds).toEqual([1, 2]));
    w.reply();
    await expect(b).resolves.toBe(result);
  });
  it("Worker が落ちたら作り直し、続けて落ちたら以後はメインで生成する", async () => {
    const a = generateAsync(req(1));
    FakeWorker.all[0].ready().onerror?.();
    expect((await a).index).toHaveLength(64 * 64);
    const b = generateAsync(req(2));
    expect(FakeWorker.all).toHaveLength(2);
    FakeWorker.all[1].ready().onerror?.();
    await b;
    expect((await generateAsync(req(3))).index).toHaveLength(64 * 64);
    expect(FakeWorker.all).toHaveLength(2);
    // もう一方の Worker は影響を受けない
    generateAsync(req(4), undefined, { lane: "preview" });
    expect(FakeWorker.all).toHaveLength(3);
  });
  it("生成コアを読み込めなければ例外になり、次の要求は進む", async () => {
    vi.doMock("../src/core/camo.js", () => {
      throw new Error("Failed to fetch");
    });
    try {
      const a = generateAsync(req(1));
      const b = generateAsync(req(2));
      FakeWorker.all[0].onerror?.();
      await expect(a).rejects.toThrow();
      await vi.waitFor(() => expect(live()[0]?.seeds).toEqual([2]));
      live()[0].reply();
      await expect(b).resolves.toBe(result);
    } finally {
      vi.doUnmock("../src/core/camo.js");
    }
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

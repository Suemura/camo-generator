// 履歴・お気に入りの小プレビュー: 保存形式、上限、メインの結果の再利用、生成の重複排除
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SavedDrawer } from "../src/components/Saved";
import { generate } from "../src/core/camo.js";
import { I18nProvider } from "../src/i18n";
import {
  decodeMini,
  encodeMini,
  MINI_BUDGET,
  MINI_EDGE,
  parseMinis,
  pickMinis,
  serializeMinis,
  shrink,
} from "../src/lib/mini-store";
import { MINI_KEY } from "../src/lib/saved";
import { parseState } from "../src/lib/state";

const mini = (values: number[]) => ({
  w: MINI_EDGE,
  h: MINI_EDGE,
  index: Uint8Array.from({ length: MINI_EDGE ** 2 }, (_, i) => values[(i * 7) % values.length]),
});

describe("保存形式", () => {
  it.each([[[3]], [[0, 1]], [[0, 1, 2, 3]], [[0, 2, 9, 40, 200]]])("値 %j が往復する", (values) => {
    const m = mini(values);
    expect(decodeMini(encodeMini(m))).toEqual(m);
  });
  it("256 種類の値も往復する", () => {
    const m = mini([...Array(256).keys()]);
    expect(decodeMini(encodeMini(m))).toEqual(m);
  });
  it("壊れた値は null", () => {
    const ok = encodeMini(mini([0, 1, 2]));
    // 3 種類の表に無い番号 3 だけの列
    const outOfTable = btoa(`\x02\x00\x01\x02${"\xff".repeat(1024)}`);
    for (const s of ["", "%", ok.slice(0, 40), `${ok}AAAA`, outOfTable])
      expect(decodeMini(s)).toBeNull();
  });
  it("壊れた値・別の版は空として扱う", () => {
    for (const raw of [null, "{", "null", "[]", '{"v":2,"items":{"a":"b"}}', '{"v":1}'])
      expect(parseMinis(raw).size).toBe(0);
    expect([...parseMinis('{"v":1,"items":{"a":"b","c":3}}')]).toEqual([["a", "b"]]);
    expect(parseMinis(serializeMinis(new Map([["k", "v"]]))).get("k")).toBe("v");
  });
  it("合計の上限を超えたら古い方から捨てる", () => {
    const keys = Array.from({ length: 500 }, (_, i) => `k${i}`);
    const kept = pickMinis(keys, () => "x".repeat(1400));
    expect(serializeMinis(kept).length).toBeLessThan(MINI_BUDGET + 100);
    expect(kept.size).toBeGreaterThan(100);
    expect([...kept.keys()]).toEqual(keys.slice(0, kept.size));
  });
  it("縦横比が違っても中央の正方形を縮小する", () => {
    const w = 256;
    const h = 128;
    const index = Uint8Array.from({ length: w * h }, (_, i) =>
      i % w < 64 || i % w >= 192 ? 1 : 0,
    );
    expect(new Set(shrink({ w, h, index }).index)).toEqual(new Set([0]));
  });
});

describe("小プレビューの取得", () => {
  const posted: { id: number }[] = [];
  let worker: { onmessage?: (e: unknown) => void };
  const data = new Map<string, string>();
  const reply = () => {
    const { id } = posted[posted.length - 1];
    worker.onmessage?.({ data: { id, res: { w: 1, h: 1, index: new Uint8Array(1) } } });
  };
  const load = () => import("../src/lib/mini-preview");
  const main = (q: string) => {
    const s = parseState(q);
    return { s, res: generate(s.preset, 96, 96, s.seed, 1, { tileable: true }) };
  };

  beforeEach(() => {
    vi.resetModules(); // 再読み込みに相当
    posted.length = 0;
    data.clear();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => data.get(k) ?? null,
        setItem: (k: string, v: string) => data.set(k, v),
        removeItem: (k: string) => data.delete(k),
      },
    });
    vi.stubGlobal(
      "Worker",
      class {
        onmessage?: (e: unknown) => void;
        constructor() {
          worker = this;
        }
        postMessage(m: { id: number }) {
          posted.push(m);
        }
        terminate() {}
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  it("一覧にある項目はメインの縮小を保存し、再読み込み後も配色違いも生成せずに使う", async () => {
    const { s, res } = main("?s=5");
    const a = await load();
    a.keepMinis(["?s=5"]);
    a.primeMini(s, res);
    vi.resetModules();
    const b = await load();
    b.keepMinis(["?s=5"]);
    const done = vi.fn();
    b.requestMini(parseState("?s=5"), done);
    b.requestMini(parseState("?s=5&c=111111,222222,333333,444444"), done);
    expect(done.mock.calls).toEqual([[shrink(res)], [shrink(res)]]);
    expect(posted).toEqual([]);
  });
  it("一覧から消えた項目の分は保存値からも消える", async () => {
    const { s, res } = main("?s=5");
    const m = await load();
    m.primeMini(s, res);
    expect(data.has(MINI_KEY)).toBe(false);
    m.keepMinis(["?s=5"]);
    expect(parseMinis(data.get(MINI_KEY) ?? null).size).toBe(1);
    m.keepMinis([]);
    expect(data.has(MINI_KEY)).toBe(false);
  });
  it("出力サイズでメインの生成解像度が違う項目は別物として扱う", async () => {
    const { s, res } = main("?s=5&w=2048&h=2048");
    const m = await load();
    m.primeMini(s, res);
    const done = vi.fn();
    m.requestMini(parseState("?s=5&w=512&h=512"), done);
    expect(done).not.toHaveBeenCalled();
    expect(posted).toHaveLength(1);
  });
  it("待っている同じ形は 1 回の生成で済ませ、生成した分は保存しない", async () => {
    const m = await load();
    m.keepMinis(["?s=6"]);
    const done = vi.fn();
    m.requestMini(parseState("?s=6"), done);
    m.requestMini(parseState("?s=6&c=111111,222222,333333,444444"), done);
    reply();
    expect(done).toHaveBeenCalledTimes(2);
    expect(posted).toHaveLength(1);
    expect(data.has(MINI_KEY)).toBe(false);
  });
  it("時間のかかるスケールは生成しない", async () => {
    const m = await load();
    const done = vi.fn();
    m.requestMini(parseState("?s=6&k=4"), done);
    expect(done).toHaveBeenCalledWith(null);
    expect(posted).toEqual([]);
  });
});

it("配色やサイズだけが違う行も、操作ボタンの読み上げ名が重ならない", () => {
  const noop = () => {};
  const html = renderToStaticMarkup(
    createElement(
      I18nProvider,
      null,
      createElement(SavedDrawer, {
        history: ["?s=1", "?s=1&c=111111,222222,333333,444444", "?s=1&t=0"].map((q, t) => ({
          q,
          t,
        })),
        favorites: [],
        persisted: true,
        current: "?s=1",
        onPick: noop,
        onFavorite: noop,
        onRemove: noop,
        onClear: noop,
        onClose: noop,
      }),
    ),
  );
  const names = [...html.matchAll(/aria-label="((?:お気に入り|履歴から削除): [^"]+)"/g)].map(
    (m) => m[1],
  );
  expect(names).toHaveLength(6);
  expect(new Set(names).size).toBe(6);
});

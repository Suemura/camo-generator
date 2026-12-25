// URL ⇄ 状態: 往復で情報が失われない / 不正値は既定値に戻る / 既定値は URL に出ない
import { describe, expect, it } from "vitest";
import { DEFAULT_STATE, parseState, serializeState } from "../src/lib/state";
import { outputPx } from "../src/lib/units";

describe("URL 状態", () => {
  it("既定状態は空クエリ", () => {
    expect(serializeState(DEFAULT_STATE)).toBe(`?s=${DEFAULT_STATE.seed}`);
    expect(parseState("")).toEqual(DEFAULT_STATE);
  });
  it("往復で一致する", () => {
    const s = {
      ...DEFAULT_STATE,
      preset: "marpat" as const,
      seed: 42,
      scale: 1.35,
      palette: ["#112233", "#445566", "#778899", "#aabbcc"],
      w: 2048,
      h: 1024,
      tileable: false,
    };
    expect(parseState(serializeState(s))).toEqual(s);
  });
  it("実寸モードの往復", () => {
    const s = { ...DEFAULT_STATE, unit: "mm" as const, w: 210, h: 297, dpi: 150 };
    const q = serializeState(s);
    expect(q).toContain("u=mm");
    expect(parseState(q)).toEqual(s);
    expect(outputPx(s)).toEqual({ w: 1240, h: 1754, over: false });
  });
  it("不正値は既定値にフォールバック", () => {
    const s = parseState("?p=nope&s=abc&k=99&c=zz,1,2,3&w=-5&d=1");
    expect(s.preset).toBe("woodland");
    expect(s.seed).toBe(DEFAULT_STATE.seed);
    expect(parseState("", 99).seed).toBe(99);
    expect(s.scale).toBe(10);
    expect(s.palette).toBeNull();
    expect(s.w).toBe(512);
  });
  it("パレット色数がプリセットと合わなければ無視", () => {
    expect(parseState("?p=ucp&c=111111,222222,333333,444444").palette).toBeNull();
    expect(parseState("?p=ucp&c=111111,222222,333333").palette).toEqual([
      "#111111",
      "#222222",
      "#333333",
    ]);
  });
  it("ハイト / ノーマルの設定: 既定では出さず、変えた分だけ往復する", () => {
    const s = {
      ...DEFAULT_STATE,
      relief: { heights: [0, 50, 100, 25], edge: 12, strength: 2.5, y: "dx" as const },
    };
    const q = serializeState(s);
    expect(q).toBe(`?s=${s.seed}&bh=0%2C50%2C100%2C25&be=12&bs=2.5&by=dx`);
    expect(parseState(q)).toEqual(s);
    // 既定と同じ高さを明示しても出さない
    const same = { ...DEFAULT_STATE, relief: { ...s.relief, heights: [0, 33, 67, 100] } };
    expect(serializeState(same)).not.toContain("bh=");
  });
  it("ハイト / ノーマルの設定: 不正値は既定値か範囲内に戻す", () => {
    const r = (q: string) => parseState(q).relief;
    expect(r("?bh=0,50,100").heights).toBeNull();
    expect(r("?bh=0,50,100,101").heights).toBeNull();
    expect(r("?bh=0,,100,1").heights).toBeNull();
    expect(r("?be=5").edge).toBe(6);
    expect(r("?be=999&bs=-1&by=x")).toEqual({ heights: null, edge: 64, strength: 0.1, y: "gl" });
  });
  it("以前の共有 URL は、読み込んで書き戻しても変わらない", () => {
    for (const q of [
      "?s=1234",
      "?p=marpat&s=42&k=1.35&c=112233%2C445566%2C778899%2Caabbcc&w=2048&t=0",
      "?p=multicam&s=7&u=mm&w=300&h=200&d=150",
    ]) {
      expect(serializeState(parseState(q))).toBe(q);
      expect(parseState(q).relief).toEqual(DEFAULT_STATE.relief);
    }
  });
});

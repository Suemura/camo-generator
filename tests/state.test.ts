// URL ⇄ 状態: 往復で情報が失われない / 不正値は既定値に戻る / 既定値は URL に出ない
import { describe, expect, it } from "vitest";
import {
  DEFAULT_STATE,
  effectivePalette,
  hasState,
  parseState,
  serializeState,
} from "../src/lib/state";
import { outputPx } from "../src/lib/units";

describe("URL 状態", () => {
  it("既定状態は空クエリ", () => {
    expect(serializeState(DEFAULT_STATE)).toBe(`s=${DEFAULT_STATE.seed}`);
    expect(parseState("")).toEqual(DEFAULT_STATE);
  });
  it("設定つきの URL だけを編集画面で開く", () => {
    expect(hasState("")).toBe(false);
    expect(hasState("?utm_source=x&fbclid=abc")).toBe(false);
    expect(hasState(serializeState(DEFAULT_STATE))).toBe(true);
    for (const q of ["?p=m81", "?k=2", "?c=ffffff", "?u=mm", "?fx=r40", "?t=0"])
      expect(hasState(q)).toBe(true);
  });
  it("配色は変わらない限り同じ配列を返す (描画のやり直しを防ぐ)", () => {
    const custom = { ...DEFAULT_STATE, palette: ["#112233", "#445566", "#778899", "#aabbcc"] };
    for (const s of [DEFAULT_STATE, custom]) expect(effectivePalette(s)).toBe(effectivePalette(s));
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
    expect(parseState(serializeState(s), 0, s.preset)).toEqual(s);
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
});

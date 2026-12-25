// URL ⇄ 状態: 往復で情報が失われない / 不正値は既定値に戻る / 既定値は URL に出ない
import { describe, expect, it } from "vitest";
import { CUSTOM_SHAPE } from "../src/core/camo.js";
import {
  DEFAULT_STATE,
  effectivePalette,
  parseState,
  serializeState,
  withColorCount,
} from "../src/lib/state";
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
});

describe("オリジナル迷彩の形 (URL)", () => {
  const custom = { ...DEFAULT_STATE, preset: "custom" as const };
  it("既定の形は URL に出ない", () => {
    expect(serializeState(custom)).toBe(`?p=custom&s=${DEFAULT_STATE.seed}`);
    expect(parseState("?p=custom")).toEqual(custom);
  });
  it("全つまみと色数ぶんの配色が往復で一致する", () => {
    const s = {
      ...custom,
      shape: {
        form: "digital" as const,
        colors: 6,
        size: 0,
        stretch: -75,
        edge: 100,
        detail: 1,
        ground: 99,
      },
      palette: ["#111111", "#222222", "#333333", "#444444", "#555555", "#666666"],
    };
    expect(parseState(serializeState(s))).toEqual(s);
  });
  it("範囲外は端に丸め、不正値と空は既定値に戻す", () => {
    expect(parseState("?p=custom&n=99&z=-5&x=-1000&e=1e9&v=12.6&g=0").shape).toEqual({
      form: "organic",
      colors: 6,
      size: 0,
      stretch: -100,
      edge: 100,
      detail: 13,
      ground: 0,
    });
    expect(parseState("?p=custom&f=nope&n=abc&z=&x=NaN&e=Infinity&v=%20").shape).toEqual(
      CUSTOM_SHAPE,
    );
  });
  it("他のプリセットでは形のキーを無視し、書き出しもしない", () => {
    const s = parseState("?p=marpat&s=1&f=digital&n=2&z=9");
    expect(s.shape).toEqual(CUSTOM_SHAPE);
    expect(serializeState(s)).toBe("?p=marpat&s=1");
  });
  it("色数に合わない配色は無視する", () => {
    expect(parseState("?p=custom&n=2&c=111111,222222").palette).toEqual(["#111111", "#222222"]);
    expect(parseState("?p=custom&n=3&c=111111,222222").palette).toBeNull();
  });
  it("色数を変えても選んだ色は残り、増えた分は既定色になる", () => {
    const s = { ...custom, palette: ["#111111", "#222222", "#333333", "#444444"] };
    const more = { ...s, ...withColorCount(s, 5) };
    expect(more.shape.colors).toBe(5);
    expect(effectivePalette(more)).toEqual([...s.palette, "#c9b49e"]);
    const less = { ...s, ...withColorCount(s, 2) };
    expect(effectivePalette(less)).toEqual(["#111111", "#222222"]);
    // 外れた色は URL に出さず、色数を戻すと復元する (途中の段階で変えた色も残る)
    expect(serializeState(less)).toContain("c=111111%2C222222");
    const back = { ...less, ...withColorCount({ ...less, palette: ["#abcdef", "#222222"] }, 3) };
    expect(effectivePalette(back)).toEqual(["#abcdef", "#222222", "#333333"]);
    const full = { ...back, ...withColorCount(back, 4) };
    expect(effectivePalette(full)).toEqual(["#abcdef", "#222222", "#333333", "#444444"]);
    expect(full.spareColors).toBeNull();
    expect(effectivePalette({ ...custom, ...withColorCount(custom, 6) })).toHaveLength(6);
  });
});

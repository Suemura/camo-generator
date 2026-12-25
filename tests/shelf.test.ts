// 入口の棚: 全プリセットがちょうど 1 回並び、年代が抜けなく続く
import { describe, expect, it } from "vitest";
import { PRESET_KEYS } from "../src/data/presets-meta";
import { decades } from "../src/lib/shelf";

describe("年代の棚", () => {
  const shelf = decades();
  it("全プリセットが 1 回ずつ並ぶ", () => {
    expect(shelf.flatMap((d) => d.items).sort()).toEqual([...PRESET_KEYS].sort());
  });
  it("柄の無い年代も空の棚として残す", () => {
    shelf.forEach((d, i) => {
      expect(d.year).toBe(shelf[0].year + i * 10);
    });
    // 1931 年と 1981 年だけを渡すと、間の 40〜70 年代は空の棚になる
    expect(decades(["splinter", "woodland"]).map((d) => d.items)).toEqual([
      ["splinter"],
      [],
      [],
      [],
      [],
      ["woodland"],
    ]);
  });
  it("年代の中は古い順に並ぶ", () => {
    const d = shelf.find((x) => x.year === 1940)?.items ?? [];
    expect(d.indexOf("leibermuster45")).toBe(d.length - 1);
  });
});

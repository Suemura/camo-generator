// CI のテスト分割: どのテストもちょうど 1 つのジョブが受け持ち、書式の誤りは例外になる
import { describe, expect, it } from "vitest";
import { parseShard, shardOf } from "./helpers/shard-runner";

describe("TEST_SHARD", () => {
  it.each([1, 2, 3, 4, 7])("%s 分割で、件数の偏りは 1 周ぶん以内", (count) => {
    for (const total of [1, 5, 240]) {
      const n = new Array(count).fill(0);
      for (let i = 0; i < total; i++) n[shardOf(i, count)]++;
      expect(n.reduce((a, b) => a + b)).toBe(total);
      expect(Math.max(...n) - Math.min(...n)).toBeLessThanOrEqual(1);
    }
  });
  it("1 始まりの番号を読み、不正な値は例外になる", () => {
    expect(parseShard("2/4")).toEqual({ shard: 1, count: 4 });
    for (const v of ["", "0/4", "5/4", "1/0", "2", "a/b"]) expect(() => parseShard(v)).toThrow();
  });
});

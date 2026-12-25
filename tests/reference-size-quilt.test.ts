// 基準寸法のテストのうちクイルト系。1 枚の生成が重いので reference-size.test.ts と分けて並列に走らせる
import { describe, expect, it } from "vitest";
import { generate, PRESETS } from "../src/core/camo.js";
import { expectSamePicture, KEYS } from "./helpers/same-picture";

const QUILT = KEYS.filter((k) => PRESETS[k].kind === "quilt");

describe("基準寸法 (クイルト系): 出力の画素数を変えても同じ絵", () => {
  it.each(QUILT)("%s", (key) => expectSamePicture(key, 1));
  it.each(["dbdu", "aor1"] as const)("%s (模様スケール 2)", (key) =>
    expectSamePicture(key, 2, 777),
  );
  it("dbdu (タイルにしない)", () => expectSamePicture("dbdu", 1, 777, false));
  it("出力寸法と同じ基準寸法は、省略したのと同じ", () => {
    const plain = generate("dbdu", 192, 160, 777, 1);
    const same = generate("dbdu", 192, 160, 777, 1, { ref: { w: 192, h: 160 } });
    expect(same.index).toEqual(plain.index);
  });
});

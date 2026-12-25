// 配色替え派生: 形状を共有元と参照で共有し、色だけを替えていること。
// 新しく足す分は tests/presets/<key>.test.ts に書く (ここへの追記は PR どうしの衝突になる)
import { describe } from "vitest";
import { testRecolor } from "./helpers/recolor";

describe("配色替え", () => {
  testRecolor("pla07_arid", "pla07");
  testRecolor("pla07_woodland", "pla07_ocean");
  testRecolor("pla07_urban", "pla07_ocean");
  testRecolor("emr_desert", "emr", [0, 1, 2, 2]);
  testRecolor("dpdu", "auscam");
  testRecolor("dpnu", "auscam");
  testRecolor("pla99_navy", "woodland");
  testRecolor("k17_coast", "k17_navy");
});

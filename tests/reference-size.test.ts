// 画面のプレビュー・書き出し・共有画像が同じ絵になること。生成器は基準寸法 (opt.ref) で数・配置・色を決め、
// 出力の画素数は描く細かさだけに効く。アプリは 3 つとも同じ基準寸法を渡す。
// 重いクイルト系は reference-size-quilt.test.ts に分けて並列に走らせる。
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type PresetKey } from "../src/core/camo.js";
import { previewSize, referenceSize, shareSize } from "../src/lib/generate";
import { generateRequest } from "../src/lib/request";
import { DEFAULT_STATE, LIMITS } from "../src/lib/state";
import { expectSamePicture, KEYS } from "./helpers/same-picture";

const FAST = KEYS.filter((k) => PRESETS[k].kind !== "quilt");
/** 手法ごとに 1 つと、手法の中で別の経路を通るもの */
const SAMPLES = [
  ...new Map(FAST.map((k) => [PRESETS[k].kind, k])).values(),
  ...([
    "ucp",
    "m05",
    "platanenmuster",
    "erbsenmuster44",
    "telo_mimetico",
    "jigsaw56",
    "flachentarn58",
    "m2015hu",
    "mkk38",
    "m89yu",
    "vz95",
    "vz60",
    "m59es",
    "nfp_navy",
    "mitchell53",
    "m2008tr",
    "wavepat",
    "m64pt",
    "taz90",
    "cadpat_ar",
    "daguet",
    "wineleaf53",
  ] as const),
] as PresetKey[];

describe("基準寸法: 出力の画素数を変えても同じ絵", () => {
  it.each(FAST)("%s", (key) => expectSamePicture(key, 1));
  it.each(SAMPLES)("%s (模様スケール 0.7 / 2)", (key) => {
    expectSamePicture(key, 0.7, 777);
    expectSamePicture(key, 2, 777);
  });
  it.each(SAMPLES)("%s (タイルにしない)", (key) => expectSamePicture(key, 1, 777, false));
  it.each(SAMPLES)("%s: 出力寸法と同じ基準寸法は、省略したのと同じ", (key) => {
    const plain = generate(key, 192, 160, 777, 1);
    const same = generate(key, 192, 160, 777, 1, { ref: { w: 192, h: 160 } });
    expect(same.index).toEqual(plain.index);
  });
});

describe("生成要求の寸法", () => {
  const letter = { ...DEFAULT_STATE, unit: "in" as const, w: 8.5, h: 11 };
  it("画面・書き出し・共有画像は同じ基準寸法を渡し、画面はその寸法で作る", () => {
    for (const s of [
      letter,
      { ...DEFAULT_STATE, w: 4096, h: 4096 },
      { ...DEFAULT_STATE, w: 512 },
    ]) {
      const [preview, exported, shared] = (["preview", "export", "share"] as const).map((p) =>
        generateRequest(s, p),
      );
      expect({ w: preview.w, h: preview.h }).toEqual(preview.ref);
      expect(exported.ref).toEqual(preview.ref);
      expect(shared.ref).toEqual(preview.ref);
    }
    const size = (p: "preview" | "export" | "share") => {
      const { w, h } = generateRequest(letter, p);
      return [w, h];
    };
    expect(size("preview")).toEqual([593, 768]);
    expect(size("export")).toEqual([2550, 3300]);
    expect(size("share")).toEqual([1583, 2048]);
  });
  it("粗いプレビューは、配置の計算が重い手法だけ基準寸法を渡さない", () => {
    const ref = (preset: PresetKey) => generateRequest({ ...letter, preset }, "coarse").ref;
    expect(ref("desert_night")).toEqual({ w: 593, h: 768 });
    expect(ref("woodland")).toBeUndefined();
  });
  it("小さい出力は拡大しない", () => {
    expect(referenceSize(595, 842)).toEqual({ w: 543, h: 768 });
    expect(referenceSize(512, 600)).toEqual({ w: 512, h: 600 });
    expect(shareSize(1000, 800)).toEqual({ w: 1000, h: 800 });
  });
  it("細長い出力でも縦横比を保つ", () => {
    expect(referenceSize(8192, 512)).toEqual({ w: 1024, h: 64 });
    expect(previewSize(512, 8192, 192)).toEqual({ w: 64, h: 1024 });
    const over = referenceSize(400000, 50); // 書き出せない大きさ。表示だけは続ける
    expect(over.w).toBe(LIMITS.px.max);
    expect(over.h).toBeGreaterThanOrEqual(1);
  });
});

// 「同じ絵を別の画素数で描いたもの」かどうかの判定 (reference-size*.test.ts 用)
import { expect, it } from "vitest";
import {
  type GenResult,
  generate,
  PRESETS,
  type PresetKey,
  registerSources,
} from "../../src/core/camo.js";
import * as digsrc from "../../src/core/digsrc.js";

registerSources(digsrc);
export const KEYS = Object.keys(PRESETS) as PresetKey[];
const STEPS = 11;

/** 色インデックスの表。2 色の中間 (layered) は重い側の色、ちょうど半々は -1 (どちらとも一致とみなす) */
function solidColors(n: number): number[] {
  const m = Array.from({ length: n }, (_, i) => i);
  if (n <= 7)
    for (let a = 0; a < n; a++)
      for (let b = a + 1; b < n; b++)
        for (let s = 1; s <= STEPS; s++) m.push(s * 2 < STEPS + 1 ? a : s * 2 > STEPS + 1 ? b : -1);
  return m;
}

/**
 * a の画素のうち、b の同じ場所の周囲 1px に同じ色が無いものの割合。輪郭が 1px 動くだけなら数えず、
 * 模様が別の場所にあるときだけ増える (別の絵なら 0.2〜0.8 になる)
 */
export function misplaced(a: GenResult, b: GenResult, colors: number): number {
  const solid = solidColors(colors);
  const at = (x: number, y: number) => {
    const px = Math.floor((((x + a.w) % a.w) + 0.5) * (b.w / a.w));
    const py = Math.floor((((y + a.h) % a.h) + 0.5) * (b.h / a.h));
    return solid[b.index[Math.min(b.h - 1, py) * b.w + Math.min(b.w - 1, px)]];
  };
  let bad = 0;
  for (let y = 0; y < a.h; y++) {
    for (let x = 0; x < a.w; x++) {
      const c = solid[a.index[y * a.w + x]];
      let ok = c < 0;
      for (let k = 0; k < 9 && !ok; k++) {
        const v = at(x + (k % 3) - 1, y + ((k / 3) | 0) - 1);
        ok = v === c || v < 0;
      }
      if (!ok) bad++;
    }
  }
  return bad / (a.w * a.h);
}

/** Letter の比率。丸めで縦横比がわずかにずれ、格子の段数が変わりやすい */
export const REF = { w: 223, h: 288 };
const OUT = { w: 383, h: 495 };

/** 基準寸法そのもの (= プレビュー) と、同じ基準寸法で大きく描いたもの (= 書き出し) が同じ絵か */
export function expectSamePicture(key: PresetKey, scale: number, seed = 1234, tileable = true) {
  const a = generate(key, REF.w, REF.h, seed, scale, { tileable });
  const b = generate(key, OUT.w, OUT.h, seed, scale, { tileable, ref: REF });
  expect([b.w, b.h, b.index.length]).toEqual([OUT.w, OUT.h, OUT.w * OUT.h]);
  expect(misplaced(a, b, PRESETS[key].colors.length), key).toBeLessThan(0.02);
  // セルグリッドは SVG の元データでもあるので完全に一致させる
  expect(b.grid?.cellColor).toEqual(a.grid?.cellColor);
}

export const testSamePicture = (key: PresetKey) => it(key, () => expectSamePicture(key, 1));

/** 手法の中で新しい経路を通るプリセット用の追加検査 */
export function testSamePictureMore(key: PresetKey) {
  it(`${key} (模様スケール 0.7 / 2)`, () => {
    expectSamePicture(key, 0.7, 777);
    expectSamePicture(key, 2, 777);
  });
  it(`${key} (タイルにしない)`, () => expectSamePicture(key, 1, 777, false));
  it(`${key}: 出力寸法と同じ基準寸法は、省略したのと同じ`, () => {
    const plain = generate(key, 192, 160, 777, 1);
    const same = generate(key, 192, 160, 777, 1, { ref: { w: 192, h: 160 } });
    expect(same.index).toEqual(plain.index);
  });
}

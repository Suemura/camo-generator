// 蔓縞図案 (genVine、darah64) の不変条件。決定性スナップショットが見ない性質を固定する:
//   - 縦長・横長・極端なスケールでも面積比が area に追従し、4 色とも残る
//   - 焦げ茶の縞が画面の上から下まで続き、内側に穴が開く (無地の波線や、切れ切れの斑に縮退しない)
//   - progress の有無で形が変わらない / プレビューと書き出しが同じ絵になる
import { describe, expect, it } from "vitest";
import { generate, PRESETS } from "../src/core/camo.js";

const SEEDS = [1234, 777, 211025];
const plates = PRESETS.darah64.plates as { color: number; area: number }[];
const BROWN = 3;

function areas(index: Uint8Array): number[] {
  const cnt = [0, 0, 0, 0];
  for (const v of index) cnt[v]++;
  return cnt.map((c) => c / index.length);
}

/** 縦横に周期的な 4 近傍連結成分 (match が真の画素) ごとの画素数と、触れた行の数 */
function components(index: Uint8Array, w: number, h: number, match: (c: number) => boolean) {
  const seen = new Uint8Array(w * h);
  const out: { size: number; rows: number }[] = [];
  for (let i = 0; i < w * h; i++) {
    if (seen[i] || !match(index[i])) continue;
    const rows = new Set<number>();
    const stack = [i];
    seen[i] = 1;
    let size = 0;
    while (stack.length > 0) {
      const p = stack.pop() as number;
      size++;
      const x = p % w;
      const y = (p - x) / w;
      rows.add(y);
      for (const q of [
        y * w + ((x + 1) % w),
        y * w + ((x + w - 1) % w),
        ((y + 1) % h) * w + x,
        ((y + h - 1) % h) * w + x,
      ]) {
        if (!seen[q] && match(index[q])) {
          seen[q] = 1;
          stack.push(q);
        }
      }
    }
    out.push({ size, rows: rows.size });
  }
  return out;
}

describe("genVine (darah64)", () => {
  for (const [w, h, scale] of [
    [512, 512, 1],
    [512, 512, 0.4],
    [512, 512, 10],
    [256, 1024, 1],
    [1024, 256, 0.4],
    [1024, 256, 2],
    [128, 2048, 1],
    [2048, 128, 1],
  ]) {
    it(`${w}×${h} ×${scale}: 面積比が area に ±0.03 で追従する`, () => {
      for (const seed of SEEDS) {
        const a = areas(generate("darah64", w, h, seed, scale).index);
        for (const p of plates) expect(Math.abs(a[p.color] - p.area)).toBeLessThan(0.03);
      }
    });
  }

  it("焦げ茶の縞が上下を貫き、縞の内側に穴が開く", () => {
    let holes = 0;
    for (const seed of SEEDS) {
      const { index } = generate("darah64", 512, 512, seed, 1);
      expect(components(index, 512, 512, (c) => c === BROWN).some((c) => c.rows === 512)).toBe(
        true,
      );
      const gaps = components(index, 512, 512, (c) => c !== BROWN);
      holes += gaps.filter((c) => c.size < 512 * 512 * 0.03).length;
    }
    expect(holes).toBeGreaterThanOrEqual(6);
  });

  it("progress の有無で index が変わらず、進捗は単調増加で 1 に達する", () => {
    const seen: number[] = [];
    const a = generate("darah64", 768, 768, 777, 1).index;
    const b = generate("darah64", 768, 768, 777, 1, { progress: (f) => seen.push(f) }).index;
    expect(b).toEqual(a);
    expect(seen).toEqual([...seen].sort((x, y) => x - y));
    expect(seen.at(-1)).toBe(1);
  });

  // 768px / 192px のプレビューと、寸法の丸めで縦横比が僅かに違う書き出し (A4 縦・Letter 縦・生地)
  // ×4 / ×5 は実装の守りを外すと落ちる条件: 縦横比を実寸から決めると Letter ×4 が、
  // 1/24 刻みの丸めを外すと 192px ×5 が、格子数のずれで別の絵になる (不一致がそれぞれ約 35% / 18%)
  const SCALES = [0.7, 1, 1.5];
  for (const [pw, ph, w, h, scales] of [
    [768, 768, 1024, 1024, SCALES],
    [136, 192, 1240, 1754, [...SCALES, 5]],
    [543, 768, 1240, 1754, SCALES],
    [593, 768, 1275, 1650, [...SCALES, 4]],
    [768, 512, 1500, 1000, SCALES],
  ] as [number, number, number, number, number[]][]) {
    it(`${w}×${h} の書き出しがプレビュー ${pw}×${ph} と同じ絵になる`, () => {
      for (const scale of scales) {
        const a = generate("darah64", pw, ph, 1234, scale).index;
        const b = generate("darah64", w, h, 1234, scale).index;
        let diff = 0;
        for (let y = 0; y < ph; y++) {
          const v = Math.floor(((y + 0.5) * h) / ph) * w;
          for (let x = 0; x < pw; x++) {
            if (a[y * pw + x] !== b[v + Math.floor(((x + 0.5) * w) / pw)]) diff++;
          }
        }
        expect(diff / a.length).toBeLessThan(pw < 200 ? 0.05 : 0.02);
      }
    });
  }
});

// 虫食い縞図案 (genWorm、wz.68 Moro 系) の構造不変条件。
// 決定性スナップショットは「変わったか」しか見ないので、この手法が守るべき性質をここで固定する:
//   - 2 色のみ。grid を返さない (SVG 出力の対象外)。opt.baseMax を参照しない
//   - 暗色の面積比が、スケール・縦横比によらず参照の実測 (0.40〜0.42) の近傍に収まる
//   - 縞が縦にそろい、独立した短線の並びではなく連結・分岐する
//   - 画素数だけを変えても同じ絵になる (768px のプレビューと書き出し)。細かさの上限に当たるスケールも含む
//   - progress の有無で絵が変わらない。tileable:false でも面積比を保つ
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type PresetKey } from "../src/core/camo.js";

const SEEDS = [1234, 777, 211025];
const KEYS = (Object.keys(PRESETS) as PresetKey[]).filter((k) => PRESETS[k].kind === "worm");

function fraction(index: Uint8Array): number {
  let n = 0;
  for (const v of index) n += v;
  return n / index.length;
}

// 暗色の平均ラン長 (横 / 縦)
function runs(index: Uint8Array, w: number, h: number) {
  let dark = 0;
  let startsX = 0;
  let startsY = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!index[i]) continue;
      dark++;
      if (x === 0 || !index[i - 1]) startsX++;
      if (y === 0 || !index[i - w]) startsY++;
    }
  return { x: dark / startsX, y: dark / startsY };
}

// 4 近傍の連結成分の面積 (暗色)
function components(index: Uint8Array, w: number, h: number): number[] {
  const seen = new Uint8Array(w * h);
  const out: number[] = [];
  for (let s = 0; s < w * h; s++) {
    if (!index[s] || seen[s]) continue;
    const st = [s];
    seen[s] = 1;
    let area = 0;
    while (st.length) {
      const i = st.pop() as number;
      area++;
      const x = i % w;
      const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w];
      for (const j of nb)
        if (j >= 0 && j < w * h && index[j] && !seen[j]) {
          seen[j] = 1;
          st.push(j);
        }
    }
    out.push(area);
  }
  return out;
}

describe("genWorm", () => {
  it("worm プリセットが 1 つ以上ある", () => {
    expect(KEYS.length).toBeGreaterThan(0);
  });

  for (const key of KEYS) {
    describe(key, () => {
      const P = PRESETS[key];
      const pitch = P.pitch as number;

      it("2 色で、grid を返さず、baseMax を参照しない", () => {
        expect(P.colors.length).toBe(2);
        const a = generate(key, 512, 512, 1234, 1);
        expect(new Set(a.index)).toEqual(new Set([0, 1]));
        expect(a.grid).toBeUndefined();
        expect(generate(key, 512, 512, 1234, 1, { baseMax: 256 }).index).toEqual(a.index);
      });

      for (const seed of SEEDS)
        it(`seed ${seed}: 暗色の面積比がスケール 0.4〜10 で [0.37, 0.44]`, () => {
          for (const scale of [0.4, 0.7, 1, 2, 5, 10]) {
            const f = fraction(generate(key, 512, 512, seed, scale).index);
            expect(f, `scale ${scale}`).toBeGreaterThan(0.37);
            expect(f, `scale ${scale}`).toBeLessThan(0.44);
          }
        });

      it("縦長・横長・極端に細いキャンバスでも縮退しない", () => {
        for (const [w, h] of [
          [724, 1024],
          [1024, 724],
          [2048, 256],
          [256, 2048],
          [4096, 48],
          [48, 4096],
        ])
          for (const scale of [0.4, 1, 10]) {
            const f = fraction(generate(key, w, h, 1234, scale).index);
            expect(f, `${w}x${h} scale ${scale}`).toBeGreaterThan(0.35);
            expect(f, `${w}x${h} scale ${scale}`).toBeLessThan(0.46);
          }
      });

      it("縞は縦にそろい、線幅がスケールに追従する", () => {
        for (const seed of SEEDS)
          for (const scale of [0.7, 1, 2]) {
            const r = runs(generate(key, 1024, 1024, seed, scale).index, 1024, 1024);
            const px = (pitch * 2) / scale;
            // 参照の実測: 横 0.41 / 縦 0.68〜0.71 ピッチ
            expect(r.x / px).toBeGreaterThan(0.33);
            expect(r.x / px).toBeLessThan(0.5);
            expect(r.y / r.x).toBeGreaterThan(1.35);
          }
      });

      it("短線が連結・分岐する (独立した短線の並びでも、全面がつながった網でもない)", () => {
        for (const seed of SEEDS) {
          const areas = components(generate(key, 1024, 1024, seed, 1).index, 1024, 1024);
          const p2 = (pitch * 2) ** 2;
          const dark = areas.reduce((a, b) => a + b, 0);
          // 縞 1 本ぶん (ピッチの 2 乗) を超える成分が暗色の半分以上を占める
          const joined = areas.filter((a) => a > p2).reduce((a, b) => a + b, 0);
          expect(joined / dark).toBeGreaterThan(0.5);
          expect(Math.max(...areas) / dark).toBeLessThan(0.05);
        }
      });

      it("画素数を 3 倍にしても、画素中心の色がすべて一致する", () => {
        for (const [w, h] of [
          [768, 768],
          [543, 768],
        ])
          for (const scale of [0.7, 2, 10]) {
            const a = generate(key, w, h, 777, scale).index;
            const b = generate(key, w * 3, h * 3, 777, scale).index;
            let diff = 0;
            for (let y = 0; y < h; y++)
              for (let x = 0; x < w; x++)
                if (a[y * w + x] !== b[(3 * y + 1) * w * 3 + 3 * x + 1]) diff++;
            // 境界の上に乗った画素が丸めで倒れる分だけを許す
            expect(diff, `${w}x${h} scale ${scale}`).toBeLessThan(5);
          }
      });

      it("progress は単調増加で最後に 1。渡しても絵が変わらない", () => {
        for (const seed of SEEDS) {
          const seen: number[] = [];
          const a = generate(key, 768, 768, seed, 1, { progress: (p) => seen.push(p) });
          for (let i = 1; i < seen.length; i++) expect(seen[i]).toBeGreaterThanOrEqual(seen[i - 1]);
          expect(seen.at(-1)).toBe(1);
          expect(a.index).toEqual(generate(key, 768, 768, seed, 1).index);
        }
      });

      it("tileable:false でも面積比を保つ", () => {
        for (const scale of [0.4, 1, 10]) {
          const f = fraction(generate(key, 512, 384, 1234, scale, { tileable: false }).index);
          expect(f).toBeGreaterThan(0.35);
          expect(f).toBeLessThan(0.46);
        }
      });
    });
  }
});

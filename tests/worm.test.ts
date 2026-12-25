// 虫食い縞図案 (genWorm、wz.68 Moro 系) の構造不変条件。
// 決定性スナップショットは「変わったか」しか見ないので、この手法が守るべき性質をここで固定する:
//   - 2 色のみ。grid を返さない (SVG 出力の対象外)。opt.baseMax を参照しない
//   - 暗色の面積比が、スケール・縦横比によらず参照の実測 (0.40〜0.42) の近傍に収まる
//   - 縞が縦にそろい、独立した短線の並びではなく連結・分岐する
//   - 画素数だけを変えても同じ絵になる (768px のプレビューと書き出し)。細かさの上限に当たるスケールも含む
//   - progress の有無で絵が変わらない
//   - 既定では向かい合う端がつながり、tileable:false ではつながらない
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { PREVIEW_EDGE } from "../src/components/Preview";
import { generate, PRESETS, type PresetKey, wormGrid } from "../src/core/camo.js";
import { previewSize } from "../src/lib/generate";
import { PAPER_PRESETS, PX_PRESETS, toPx } from "../src/lib/units";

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

// 向かい合う端の色変化数 ÷ 内部の隣り合う行 (列) の平均。端がつながっていれば 1 前後
function seams(index: Uint8Array, w: number, h: number) {
  let sx = 0;
  let sy = 0;
  let ix = 0;
  let iy = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const v = index[y * w + x];
      if (v !== index[y * w + ((x + 1) % w)]) x === w - 1 ? sx++ : ix++;
      if (v !== index[((y + 1) % h) * w + x]) y === h - 1 ? sy++ : iy++;
    }
  return { x: sx / (ix / (w - 1)), y: sy / (iy / (h - 1)) };
}

function meanSeams(key: PresetKey, w: number, h: number, scale: number, tileable: boolean) {
  const all = SEEDS.map((s) => seams(generate(key, w, h, s, scale, { tileable }).index, w, h));
  const mean = (f: (s: { x: number; y: number }) => number) =>
    all.reduce((a, s) => a + f(s), 0) / all.length;
  return { x: mean((s) => s.x), y: mean((s) => s.y) };
}

// UI で選べる寸法 (用紙・生地は縦横の両方、DPI は主なもの) と、比率が割り切れない代表的な画面寸法
const SIZES: [number, number][] = [
  ...PX_PRESETS.map((n): [number, number] => [n, n]),
  ...PAPER_PRESETS.flatMap((p) =>
    [36, 72, 96, 150, 300, 600].map((d): [number, number] => [
      toPx(p.w, "mm", d),
      toPx(p.h, "mm", d),
    ]),
  ),
  [1200, 630],
  [1920, 1080],
  [2560, 1440],
  [3840, 2160],
  [1080, 1350],
].flatMap(([w, h]): [number, number][] => [
  [w, h],
  [h, w],
]);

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

      it("プレビューの寸法へ丸めても、縞の本数が書き出しと一致する", () => {
        const bad: string[] = [];
        for (const [w, h] of SIZES) {
          const p = previewSize(w, h, PREVIEW_EDGE);
          for (let i = 8; i <= 200; i++) {
            const scale = i / 20;
            const a = wormGrid(p.w, p.h, scale, P);
            const b = wormGrid(w, h, scale, P);
            if (a.nx !== b.nx || a.ny !== b.ny) bad.push(`${w}x${h} ×${scale}`);
          }
        }
        expect(bad).toEqual([]);
      });

      it("比率が割り切れない寸法でも、プレビューと書き出しが同じ絵になる", () => {
        for (const [w, h, scale] of [
          [3508, 2480, 2.5],
          [1200, 630, 1.95],
        ]) {
          const p = previewSize(w, h, PREVIEW_EDGE);
          const a = generate(key, p.w, p.h, 1234, scale).index;
          const b = generate(key, w, h, 1234, scale).index;
          // 格子がずれると下へ行くほど無関係になるので、下 1/4 で比べる
          let diff = 0;
          let n = 0;
          for (let y = Math.floor(p.h * 0.75); y < p.h; y++)
            for (let x = 0; x < p.w; x++) {
              const bx = Math.floor(((x + 0.5) / p.w) * w);
              const by = Math.floor(((y + 0.5) / p.h) * h);
              n++;
              if (a[y * p.w + x] !== b[by * w + bx]) diff++;
            }
          // 残る差は標本点が 1 画素未満ずれる分だけ
          expect(diff / n, `${w}x${h} ×${scale}`).toBeLessThan(0.1);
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

      it("既定では向かい合う端がつながる (縦長・横長・細かさの上限を含む)", () => {
        for (const [w, h, scale] of [
          [512, 512, 1],
          [724, 1024, 1],
          [1024, 724, 2],
          [1536, 1536, 10],
        ]) {
          const s = meanSeams(key, w, h, scale, true);
          expect(s.x, `${w}x${h} ×${scale} 横`).toBeLessThan(1.4);
          expect(s.y, `${w}x${h} ×${scale} 縦`).toBeLessThan(1.4);
        }
      });

      it("tileable:false では向かい合う端がつながらず、出力が固定されている", () => {
        const s = meanSeams(key, 1024, 1024, 1, false);
        expect(s.x).toBeGreaterThan(2);
        expect(s.y).toBeGreaterThan(2);
        // 余白が足りず端の近くだけが乱れる退行は、端の比較では見えないのでハッシュで固定する
        const r = generate(key, 256, 256, 1234, 1, { tileable: false });
        expect(createHash("sha1").update(r.index).digest("hex")).toMatchInlineSnapshot(
          `"117a387d3f3eab945c0525e5203f6a548cdbbe78"`,
        );
      });
    });
  }
});

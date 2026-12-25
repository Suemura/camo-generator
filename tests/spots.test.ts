// 斑点配置 (genSpots、フロッグスキン系) の構造不変条件。
// 決定性スナップショットは「変わったか」しか見ないので、新エンジンが守るべき性質をここで固定する:
//   - 全ての版 (色) が出現し、地色 (index 0) が斑で埋め尽くされずに残る (地色に斑を置く構成)
//     ※ 当初は「地色が最大面積」を条件にしていたが、フレックターンは実物の可視面積比が
//       地色 0.228 に対しレッドブラウンの版が 0.308 で、地色は最大ではない (docs/01-tech-verification.md「計測と指標」)。
//       「地に刷る構成である」ことは地色の残存量で担保し、どの版も図案を支配しないことを別条件にする
//   - 重ね刷りで挟まれた薄片・微小片が残らない (P.minFrag による欠片除去の回帰ガード)
//   - tileable:false でも完走する (トーラス前提のコードが非タイル時に落ちない)
import { describe, expect, it } from "vitest";
import { generate, genSpots, PRESETS, type PresetKey } from "../src/core/camo.js";
import { previewSize } from "../src/lib/generate";

const SEEDS = [1234, 777, 211025];
const KEYS = (Object.keys(PRESETS) as PresetKey[]).filter((k) => PRESETS[k].kind === "spots");

/** 4 連結成分 (トーラス) の最小面積 */
function minComponentArea(index: Uint8Array, w: number, h: number): number {
  const seen = new Uint8Array(w * h);
  let min = Number.POSITIVE_INFINITY;
  for (let start = 0; start < w * h; start++) {
    if (seen[start]) continue;
    const c = index[start];
    const stack = [start];
    seen[start] = 1;
    let n = 0;
    while (stack.length) {
      const i = stack.pop() as number;
      n++;
      const x = i % w;
      const y = (i / w) | 0;
      const nb = [
        y * w + ((x + w - 1) % w),
        y * w + ((x + 1) % w),
        ((y + h - 1) % h) * w + x,
        ((y + 1) % h) * w + x,
      ];
      for (const j of nb) {
        if (!seen[j] && index[j] === c) {
          seen[j] = 1;
          stack.push(j);
        }
      }
    }
    if (n < min) min = n;
  }
  return min;
}

describe("genSpots", () => {
  it("spots プリセットが 1 つ以上ある", () => {
    expect(KEYS.length).toBeGreaterThan(0);
  });

  for (const key of KEYS) {
    describe(key, () => {
      const P = PRESETS[key];
      it("minFrag を持つ", () => {
        expect(P.minFrag).toBeGreaterThan(0);
      });
      // remap を持つプリセットは「元図案の版数」で合成してから colors の数へ写像するので、
      // 層が覆うべき範囲は colors.length ではなく remap.length で決まる (M/84 系は 5 版 → 3 色)
      const remap = P.remap as number[] | undefined;
      const nSrc = remap ? remap.length : P.colors.length;
      it("layers の color は 1..(元図案の版数-1) を重複なく覆う (0 は地色)", () => {
        const layers = P.layers as { color: number }[];
        const colors = layers.map((l) => l.color).sort((a, b) => a - b);
        expect(colors).toEqual(Array.from({ length: nSrc - 1 }, (_, i) => i + 1));
      });
      if (remap) {
        it("remap は元図案の全版を colors の全 index へ写す (取りこぼし・範囲外なし)", () => {
          expect(remap.length).toBe(nSrc);
          for (const v of remap) {
            expect(v).toBeGreaterThanOrEqual(0);
            expect(v).toBeLessThan(P.colors.length);
          }
          expect(new Set(remap).size).toBe(P.colors.length);
        });
      }
      for (const seed of SEEDS) {
        it(`seed ${seed}: 全色が出現し、地色 (0) が残り、どの版も支配的にならない`, () => {
          const r = generate(key, 512, 512, seed, 1.0);
          const n = r.index.length;
          const cnt = new Array(P.colors.length).fill(0);
          for (const v of r.index) cnt[v]++;
          for (const c of cnt) expect(c).toBeGreaterThan(0);
          // 地色が 15% 以上残る = 斑を刷り重ねても地が見えている
          expect(cnt[0] / n).toBeGreaterThanOrEqual(0.15);
          // どの色も 70% を超えない = 1 版が図案を塗り潰していない
          // (当初 60%。M05 雪型は実物の白地が 0.636 で、生成も 0.60〜0.62 になるため 70% に緩めた)
          expect(Math.max(...cnt) / n).toBeLessThan(0.7);
        });
        it(`seed ${seed}: minFrag 未満の欠片が残らない`, () => {
          const r = generate(key, 512, 512, seed, 1.0);
          expect(minComponentArea(r.index, 512, 512)).toBeGreaterThanOrEqual(P.minFrag as number);
        });
      }
      it("tileable:false でも完走し、全色が出現する", () => {
        const r = generate(key, 256, 256, 1234, 1.0, { tileable: false });
        expect(new Set(r.index).size).toBe(P.colors.length);
      });
      it("grid を返さない (SVG 出力の対象外)", () => {
        expect(generate(key, 128, 128, 1234, 1.0).grid).toBeUndefined();
      });
    });
  }
});

// 六方格子ドット量子化 (P.dots、M05 系) の回帰ガード。
// dots は層スタンプ後・remap / 欠片除去前に掛かる後処理で、rng を消費しない。
// 「dots を持つプリセットが増えていないか」と「後処理が実際に出力を変えているか」を固定する
describe("P.dots (六方格子ドット量子化)", () => {
  const DOTTED: PresetKey[] = ["m05", "m05_snow"];
  it("dots を持つのは M05 系だけ", () => {
    const keys = (Object.keys(PRESETS) as PresetKey[]).filter(
      (k) => (PRESETS[k] as { dots?: unknown }).dots,
    );
    expect(keys.sort()).toEqual([...DOTTED].sort());
  });
  it.each(DOTTED)("%s: dots を外すと同じ seed の出力が変わる", (key) => {
    const P = PRESETS[key];
    const { dots: _dots, ...noDots } = P as typeof P & { dots: unknown };
    const a = genSpots(256, 256, 1234, 1.0, P);
    const b = genSpots(256, 256, 1234, 1.0, noDots);
    expect(a.index).not.toEqual(b.index);
  });
  it.each(DOTTED)("%s: 小キャンバス × 高 scale (ピッチ下限 3px) でも全色が出現する", (key) => {
    const r = generate(key, 128, 128, 1234, 2.0);
    expect(new Set(r.index).size).toBe(PRESETS[key].colors.length);
  });
});

describe("m98no (大きな塊を fuse / under / fit で作る)", () => {
  // 塊が数個しか入らないので、fit と under が無いと面積比がシードで大きく振れる
  const SIZES = [
    [512, 512, 1.0],
    [512, 512, 2.0],
    [1024, 512, 1.0],
    [512, 1024, 1.0],
  ];
  for (const seed of SEEDS) {
    it.each(SIZES)(`seed ${seed} %i×%i scale %f: 面積比が目標に収まる`, (w, h, scale) => {
      const { index } = generate("m98no", w, h, seed, scale);
      const n = [0, 0, 0];
      for (const v of index) n[v]++;
      const [, green, tan] = n.map((x) => (x / (w * h)) * 100);
      expect(Math.abs(tan - 30.5)).toBeLessThan(1);
      expect(Math.abs(green - 27)).toBeLessThan(4);
    });
  }
  it("タンは腕を張り出した塊になる (丸い塊や棒だけに戻らない)", () => {
    // 塊の面積 ÷ 縦横の外接長方形。円は 0.79、枝分かれした塊は 0.5 前後になる
    const S = 512;
    const { index } = generate("m98no", S, S, 1234, 2);
    const seen = new Uint8Array(S * S);
    const fills: number[] = [];
    for (let i = 0; i < index.length; i++) {
      if (seen[i] || index[i] !== 2) continue;
      const stack = [i];
      seen[i] = 1;
      let [n, x0, x1, y0, y1] = [0, S, 0, S, 0];
      while (stack.length) {
        const q = stack.pop() as number;
        const [x, y] = [q % S, (q / S) | 0];
        n++;
        x0 = Math.min(x0, x);
        x1 = Math.max(x1, x);
        y0 = Math.min(y0, y);
        y1 = Math.max(y1, y);
        for (const [nx, ny] of [
          [x - 1, y],
          [x + 1, y],
          [x, y - 1],
          [x, y + 1],
        ]) {
          const j = ny * S + nx;
          if (nx < 0 || ny < 0 || nx >= S || ny >= S || seen[j] || index[j] !== 2) continue;
          seen[j] = 1;
          stack.push(j);
        }
      }
      // 端で切れた塊は形が分からないので数えない
      if (x0 > 0 && y0 > 0 && x1 < S - 1 && y1 < S - 1)
        fills.push(n / ((x1 - x0 + 1) * (y1 - y0 + 1)));
    }
    expect(fills.length).toBeGreaterThan(1);
    expect(Math.min(...fills)).toBeLessThan(0.5);
  });
  it.each([
    [1024, 1024, 1234, 5],
    [1024, 1024, 211025, 10],
    [2480, 3508, 777, 1],
  ])("プレビューと書き出しで配置が同じ (%i×%i seed %i ×%i)", (w, h, seed, scale) => {
    // 塗った画素数で配置を打ち切ると、寸法の丸めで部品が 1 個増減し、18〜33% の画素が別の色になる。
    // 配置が同じなら、違うのは輪郭の画素化だけ
    const p = previewSize(w, h, 768);
    const small = generate("m98no", p.w, p.h, seed, scale).index;
    const full = generate("m98no", w, h, seed, scale).index;
    let diff = 0;
    for (let y = 0; y < p.h; y++) {
      const fy = Math.floor(((y + 0.5) * h) / p.h);
      for (let x = 0; x < p.w; x++) {
        const fx = Math.floor(((x + 0.5) * w) / p.w);
        if (small[y * p.w + x] !== full[fy * w + fx]) diff++;
      }
    }
    expect(diff / small.length).toBeLessThan(0.04);
  });
  it("under / fit を使うのは m98no だけ", () => {
    const has = KEYS.filter((k) =>
      (PRESETS[k].layers as { under?: number; fit?: number }[]).some(
        (l) => l.under !== undefined || l.fit !== undefined,
      ),
    );
    expect(has).toEqual(["m98no"]);
  });
  it("極端なスケールと tileable: false でも 3 色が残る", () => {
    for (const scale of [0.4, 10]) {
      for (const tileable of [true, false]) {
        const { index } = generate("m98no", 512, 512, 1234, scale, { tileable });
        expect(new Set(index).size).toBe(3);
      }
    }
  });
});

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
        // fuse の層の縁は、独立した層を持たず halo としてだけ現れる版になりうる (プラタナス迷彩の茶)
        const layers = P.layers as { color: number; fuse?: number; halo?: { color: number } }[];
        const edges = layers.flatMap((l) => (l.fuse && l.halo ? [l.halo.color] : []));
        const colors = [...layers.map((l) => l.color), ...edges].sort((a, b) => a - b);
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

describe("L.fuse (溶け合う層)", () => {
  const isDark = (v: number) => v === 3;

  it("fuse を持つのは platanenmuster だけ", () => {
    const has = KEYS.filter((k) => (PRESETS[k].layers as { fuse?: number }[]).some((l) => l.fuse));
    expect(has).toEqual(["platanenmuster"]);
  });
  // 縁の幅はスケールに反比例して縮むので、細かい模様で 0px にならないことも見る。
  // seed 6 × 4 は、暗色に切られた縁の断片が欠片除去で地へ併合されて触れていたケース
  const edgeCases = [
    ...SEEDS.flatMap((seed) => [1, 3, 5, 10].map((scale) => ({ seed, scale }))),
    { seed: 6, scale: 4 },
  ];
  for (const { seed, scale } of edgeCases) {
    it(`seed ${seed} × ${scale}: 緑は地に直接触れない (茶の縁が途切れない)`, () => {
      const { index } = generate("platanenmuster", 512, 512, seed, scale);
      let touch = 0;
      for (let y = 0; y < 512; y++) {
        for (let x = 0; x < 512; x++) {
          const a = index[y * 512 + x];
          for (const b of [index[y * 512 + ((x + 1) % 512)], index[((y + 1) % 512) * 512 + x]]) {
            if ((a === 0 && b === 2) || (a === 2 && b === 0)) touch++;
          }
        }
      }
      expect(touch).toBe(0);
    });
  }
  it("大きな暗色の塊の中に刷り残しがある", () => {
    const top = (PRESETS.platanenmuster.layers as { color: number; mass: object }[])[1];
    // 暗色の版だけを刷り、外の地とつながらない明るい領域を数える
    const { index } = genSpots(512, 512, 777, 1.0, {
      ...PRESETS.platanenmuster,
      layers: [{ ...top, frac: 0 }],
    });
    const seen = new Uint8Array(index.length);
    const areas: number[] = [];
    for (let s = 0; s < index.length; s++) {
      if (seen[s] || isDark(index[s])) continue;
      const stack = [s];
      seen[s] = 1;
      let n = 0;
      while (stack.length) {
        const i = stack.pop() as number;
        n++;
        const x = i % 512;
        const y = (i / 512) | 0;
        for (const j of [
          y * 512 + ((x + 511) % 512),
          y * 512 + ((x + 1) % 512),
          ((y + 511) % 512) * 512 + x,
          ((y + 1) % 512) * 512 + x,
        ]) {
          if (seen[j] || isDark(index[j])) continue;
          seen[j] = 1;
          stack.push(j);
        }
      }
      areas.push(n);
    }
    expect(areas.length).toBeGreaterThanOrEqual(2);
  });
});

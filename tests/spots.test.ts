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
        // on の層は下の色から選ぶので、自分の色を持たない
        // fuse の層の縁は、独立した層を持たず halo としてだけ現れる版になりうる (プラタナス迷彩の茶)
        const layers = P.layers as { color?: number; fuse?: number; halo?: { color: number } }[];
        const edges = layers.flatMap((l) => (l.fuse && l.halo ? [l.halo.color] : []));
        // 重なりの色 (overprint) は層を持たず、2 つの版の交わりとして現れる
        const overlaps = ((P.overprint ?? []) as number[][]).map((o) => o[2]);
        const colors = [...layers.flatMap((l) => l.color ?? []), ...edges, ...overlaps].sort(
          (a, b) => a - b,
        );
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

describe("P.overprint (重なりの色)", () => {
  const L = (color: number) => ({
    color,
    frac: 0.35,
    r: [30, 50],
    elong: [0.1, 0.3],
    lobe: [0.05, 0.1],
    gap: -0.2,
    over: 1,
  });
  const synth = (layers: ReturnType<typeof L>[], overprint?: number[][]) =>
    genSpots(256, 256, 1234, 1.0, {
      name: "test",
      kind: "spots",
      colors: Array.from({ length: 4 }, () => ({ name: "", hex: "#000000" })),
      layers,
      ...(overprint ? { overprint } : {}),
    }).index;

  it("重なりを持つ斑点系は erbsentarn57 だけ", () => {
    const uses = KEYS.filter((k) => PRESETS[k].kind === "spots" && PRESETS[k].overprint);
    expect(uses).toEqual(["erbsentarn57"]);
  });
  it("2 つの版の交わりだけが重なりの色になり、それ以外の画素は変わらない", () => {
    const plain = synth([L(1), L(2)]);
    const mixed = synth([L(1), L(2)], [[1, 2, 3]]);
    const under = synth([L(1), { ...L(2), frac: 0 }]);
    let overlap = 0;
    for (let i = 0; i < plain.length; i++) {
      const crossed = plain[i] === 2 && under[i] === 1;
      if (mixed[i] !== (crossed ? 3 : plain[i])) throw new Error(`画素 ${i} の色が違う`);
      if (crossed) overlap++;
    }
    expect(overlap).toBeGreaterThan(0);
  });
  it("組の書き順を入れ替えても結果は同じ", () => {
    expect(synth([L(1), L(2)], [[1, 2, 3]])).toEqual(synth([L(1), L(2)], [[2, 1, 3]]));
  });
  it("組に無い版は重なりの上も覆う", () => {
    const idx = synth([L(1), L(2), L(4)], [[1, 2, 3]]);
    const top = synth([L(1), L(2), L(4)]);
    for (let i = 0; i < idx.length; i++) if (top[i] === 4) expect(idx[i]).toBe(4);
  });
  it.each([
    [
      "重なりの色を共有",
      [
        [1, 2, 4],
        [3, 1, 4],
      ],
    ],
    [
      "版を共有",
      [
        [1, 2, 5],
        [1, 3, 6],
      ],
    ],
    ["重なりの色が層にもある", [[1, 2, 3]]],
  ])("刷り順で結果が変わる指定は拒否する: %s", (_name, overprint) => {
    expect(() => synth([L(1), L(2), L(3)], overprint)).toThrow(/overprint/);
  });
});

describe("lobes / halo.p", () => {
  type Halo = { color: number; grow: number; p?: number };
  type SpotLayer = { color: number; lobes?: unknown; halo?: Halo };
  const layersOf = (k: PresetKey) => (PRESETS[k].layers ?? []) as SpotLayer[];
  const synth = (layer: Partial<SpotLayer> & { frac: number }) =>
    genSpots(256, 256, 1234, 1.0, {
      name: "test",
      kind: "spots",
      colors: [],
      layers: [{ color: 1, r: [20, 30], elong: [0.1, 0.3], lobe: [0.05, 0.1], ...layer }],
    }).index;
  const halo = { color: 2, grow: 0.5 };
  const count = (idx: Uint8Array, c: number) => idx.reduce((n, v) => n + (v === c ? 1 : 0), 0);

  it("持つのは erbsentarn57 だけ", () => {
    expect(KEYS.filter((k) => layersOf(k).some((l) => l.lobes))).toEqual(["erbsentarn57"]);
    expect(KEYS.filter((k) => layersOf(k).some((l) => l.halo?.p !== undefined))).toEqual([
      "erbsentarn57",
    ]);
  });
  it("halo.p: 0 は縁取りなし、省略は 1 と同じ、中間は一部の斑だけ", () => {
    const all = synth({ frac: 0.3, halo });
    expect(synth({ frac: 0.3, halo: { ...halo, p: 0 } })).toEqual(synth({ frac: 0.3 }));
    expect(synth({ frac: 0.3, halo: { ...halo, p: 1 } })).toEqual(all);
    const some = count(synth({ frac: 0.3, halo: { ...halo, p: 0.5 } }), 2);
    expect(some).toBeGreaterThan(0);
    expect(some).toBeLessThan(count(all, 2));
  });
  it("lobes: 房は主斑とつながった 1 つの塊になり、単独の斑より広い", () => {
    // frac を極小にして 1 個だけ置く
    const plain = count(synth({ frac: 0.0001 }), 1);
    const lobed = synth({ frac: 0.0001, lobes: { n: [2, 2], r: [0.5, 0.8] } });
    expect(count(lobed, 1)).toBeGreaterThan(plain);
    expect(minComponentArea(lobed, 256, 256)).toBe(count(lobed, 1));
  });
});

// 下の色に応じて色を選ぶ小斑 (L.on、エルプセンムスター 44)
describe("L.on (下の色で決まる斑の色)", () => {
  type Layer = { color?: number; frac: number; on?: Record<string, Record<string, number>> };
  const layersOf = (k: PresetKey) => PRESETS[k].layers as Layer[];
  const P = PRESETS.erbsenmuster44;
  const patches = layersOf("erbsenmuster44").filter((l) => !l.on);
  const dots = layersOf("erbsenmuster44").find((l) => l.on) as Layer;

  it("on を持つのは erbsenmuster44 だけ", () => {
    expect(KEYS.filter((k) => layersOf(k).some((l) => l.on))).toEqual(["erbsenmuster44"]);
  });
  it("対応表は全色を下の色として持ち、自分と同じ色は選ばない", () => {
    const on = dots.on as Record<string, Record<string, number>>;
    expect(Object.keys(on)).toEqual(P.colors.map((_, i) => String(i)));
    for (const [under, opts] of Object.entries(on)) expect(Object.keys(opts)).not.toContain(under);
  });
  it.each(SEEDS)("seed %i: 斑の色は中心の下にある色で決まる", (seed) => {
    // 塊 1 層の上に、地 (0) では 2、塊 (1) では 3 を選ぶ斑を置く。斑が無いときの色と画素ごとに比べ、
    // 対応どおりの割合を見る。塊の縁をまたぐ斑は中心の色で全体を刷るので、1 にはならない
    const L = { ...dots, zone: undefined, fill: 0, on: { 0: { 2: 1 }, 1: { 3: 1 } } };
    const gen = (layer: typeof L) =>
      genSpots(512, 512, seed, 1.0, { ...P, minFrag: 0, layers: [patches[0], layer] }).index;
    const under = gen({ ...L, frac: 0 });
    const all = gen(L);
    const painted = [0, 0];
    const matched = [0, 0];
    for (let i = 0; i < all.length; i++) {
      if (all[i] === under[i]) continue;
      painted[under[i]]++;
      if (all[i] === under[i] + 2) matched[under[i]]++;
    }
    expect(Math.min(...painted)).toBeGreaterThan(0);
    expect((matched[0] + matched[1]) / (painted[0] + painted[1])).toBeGreaterThan(0.9);
  });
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

  it("fuse を持つのは platanenmuster と m98no だけ", () => {
    const has = KEYS.filter((k) => (PRESETS[k].layers as { fuse?: number }[]).some((l) => l.fuse));
    expect(has).toEqual(["platanenmuster", "m98no"]);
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

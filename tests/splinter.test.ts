// 幾何ハードエッジ (genSplinter、スプリンター系) の構造不変条件。
// 決定性スナップショットは「変わったか」しか見ないので、この手法が守るべき性質をここで固定する:
//   - 面積比が P.frac に追従する (色割当の面積目標フィードバックの回帰ガード)
//   - 雨線を持つプリセットを固定し、色数を増やさない
//   - 片側だけの網点の縁 (sumpfmuster43) が欠片除去で消えず、緑の側の輪郭を変えない
//   - 雨線は欠片除去より後に描かれ、1px 幅のまま残る (描画順の回帰ガード)
//   - opt.baseMax を参照しない (常に実寸生成。ハードエッジが拡大で階段化しないことの前提)
//   - tileable:false でも完走する (トーラス前提のコードが非タイル時に落ちない)
import { describe, expect, it } from "vitest";
import { generate, genSplinter, PRESETS, type Preset, type PresetKey } from "../src/core/camo.js";

const SEEDS = [1234, 777, 211025];
const KEYS = (Object.keys(PRESETS) as PresetKey[]).filter((k) => PRESETS[k].kind === "splinter");

function fractions(index: Uint8Array, nc: number): number[] {
  const cnt = new Array(nc).fill(0);
  for (const v of index) cnt[v]++;
  return cnt.map((c) => c / index.length);
}

describe("genSplinter", () => {
  it("splinter プリセットが 1 つ以上ある", () => {
    expect(KEYS.length).toBeGreaterThan(0);
  });

  it("雨線を持つのは splinter と sumpfmuster43 だけ (他のプリセットへ波及していない)", () => {
    expect(KEYS.filter((key) => PRESETS[key].rain)).toEqual(["splinter", "sumpfmuster43"]);
  });

  it("雨線の色は既存のインデックス内 (色数を増やさない)", () => {
    const R = PRESETS.splinter.rain as { color: number };
    expect(R.color).toBeGreaterThanOrEqual(0);
    expect(R.color).toBeLessThan(PRESETS.splinter.colors.length);
  });

  for (const key of KEYS) {
    describe(key, () => {
      const P = PRESETS[key];
      const frac = P.frac as number[];

      it("frac の長さが colors の数と一致する", () => {
        expect(frac.length).toBe(P.colors.length);
      });

      for (const seed of SEEDS) {
        it(`seed ${seed}: 面積比が frac に ±0.08 で追従する`, () => {
          const r = generate(key, 512, 512, seed, 1.0);
          const got = fractions(r.index, frac.length);
          for (let c = 0; c < frac.length; c++) {
            expect(Math.abs(got[c] - frac[c])).toBeLessThan(0.08);
          }
        });
      }

      it("opt.baseMax を渡しても出力が変わらない (常に実寸生成)", () => {
        const a = generate(key, 512, 512, 1234, 1.0);
        const b = generate(key, 512, 512, 1234, 1.0, { baseMax: 256 });
        expect(b.index).toEqual(a.index);
      });

      it("tileable:false でも完走し、全色が出現する", () => {
        const r = generate(key, 256, 256, 1234, 1.0, { tileable: false });
        expect(new Set(r.index).size).toBe(P.colors.length);
      });

      it("grid を返さない (SVG 出力の対象外)", () => {
        expect(generate(key, 128, 128, 1234, 1.0).grid).toBeUndefined();
      });
    });
  }

  // 雨線は幅 1px なので、欠片除去 (cleanupFragments) より前に描くと丸ごと併合されて消える。
  // 「雨線あり」の出力には、雨線なしの出力より雨線色の 1px 幅の縦連結成分が多いことで順序を固定する
  it("雨線が欠片除去に消されずに残る", () => {
    const r = generate("splinter", 512, 512, 1234, 1.0);
    const w = 512;
    const R = PRESETS.splinter.rain as { color: number };
    // 左右の画素が雨線色以外で、自分だけが雨線色 = 1px 幅の縦線として残っている画素
    let thin = 0;
    for (let y = 0; y < 512; y++) {
      for (let x = 1; x < w - 1; x++) {
        const i = y * w + x;
        if (r.index[i] === R.color && r.index[i - 1] !== R.color && r.index[i + 1] !== R.color)
          thin++;
      }
    }
    expect(thin).toBeGreaterThan(1000);
  });
});

describe("sumpfmuster43 の網点の縁", () => {
  const [TAN, GREEN, BROWN] = [0, 1, 2];
  const P: Preset = { ...PRESETS.sumpfmuster43, rain: undefined };
  const gen = (p: Preset, size: number, scale: number, opt = {}) =>
    genSplinter(size, size, 1234, scale, p, opt).index;
  const plain = (size: number, scale: number) => gen({ ...P, stipple: undefined }, size, scale);
  /** 4 近傍 (トーラス) の画素番号 */
  const near = (i: number, w: number) => {
    const n = w * w;
    const x = i % w;
    const y = i - x;
    return [y + ((x + 1) % w), y + ((x + w - 1) % w), ((y - w + n) % n) + x, ((y + w) % n) + x];
  };

  it("stipple と assignW を持つのは sumpfmuster43 だけ", () => {
    const all = Object.keys(PRESETS) as PresetKey[];
    expect(all.filter((k) => PRESETS[k].stipple || PRESETS[k].assignW)).toEqual(["sumpfmuster43"]);
  });

  for (const scale of [0.4, 1, 10]) {
    it(`scale ${scale}: 緑の多角形はそのままで、その外側にだけ点が残る`, () => {
      const before = plain(512, scale);
      const got = gen(P, 512, scale);
      let dots = 0;
      let lost = 0;
      for (let i = 0; i < got.length; i++) {
        if (before[i] === GREEN && got[i] !== GREEN) lost++;
        if (before[i] !== GREEN && got[i] === GREEN) dots++;
      }
      expect(lost).toBe(0);
      expect(dots / got.length).toBeGreaterThan(0.02);
      // 中間色を作らない
      expect([...new Set(got)].sort()).toEqual([TAN, GREEN, BROWN]);
    });
  }

  it("赤褐色の面は帯で隔てられ、緑に直接触れない", () => {
    const stipple = { ...(P.stipple as object), density: [0, 0] };
    for (const scale of [0.4, 1, 2]) {
      const a = gen({ ...P, stipple }, 512, scale);
      let touch = 0;
      a.forEach((v, i) => {
        if (v === BROWN && near(i, 512).some((k) => a[k] === GREEN)) touch++;
      });
      expect(touch).toBe(0);
    }
  });

  it("点の密度は緑との境目から内側へ向かって減る", () => {
    const w = 768;
    const got = gen(P, w, 0.7);
    // 緑の面から 1px ずつ広げた輪ごとに、地色でない画素 (= 点) の割合を数える。帯の最小幅は約 19px
    const seen = plain(w, 0.7).map((v) => (v === GREEN ? 1 : 0));
    const share: number[] = [];
    let front = [...seen.keys()].filter((i) => seen[i]);
    for (let ring = 0; ring < 14; ring++) {
      const next: number[] = [];
      for (const i of front)
        for (const k of near(i, w))
          if (!seen[k]) {
            seen[k] = 1;
            next.push(k);
          }
      share.push(next.filter((i) => got[i] !== TAN).length / next.length);
      front = next;
    }
    const mean = (a: number[]) => a.reduce((p, v) => p + v, 0) / a.length;
    expect(mean(share.slice(0, 4))).toBeGreaterThan(mean(share.slice(5, 9)) + 0.05);
    expect(mean(share.slice(5, 9))).toBeGreaterThan(mean(share.slice(10, 14)) + 0.05);
  });

  // プレビュー (長辺 768px) と書き出し。長さの下限や格子の分割数が寸法の丸めで変わると、線や多角形が別の配置になる
  const SIZES: [string, [number, number], [number, number]][] = [
    ["正方形", [768, 768], [1024, 1024]],
    ["Letter の共有画像", [593, 768], [1583, 2048]],
    ["Letter (72dpi)", [594, 768], [612, 792]],
  ];
  const draw = (p: Preset, [w, h]: [number, number], scale: number) =>
    genSplinter(w, h, 1234, scale, p).index;
  for (const [name, small, large] of SIZES) {
    const to = (x: number, y: number) => [
      Math.floor(((x + 0.5) * large[0]) / small[0]),
      Math.floor(((y + 0.5) * large[1]) / small[1]),
    ];

    it(`${name}: プレビューと書き出しで多角形が揃う`, () => {
      const bare = { ...P, stipple: undefined };
      for (const scale of [1, 2, 3, 5]) {
        const a = draw(bare, small, scale);
        const b = draw(bare, large, scale);
        let same = 0;
        a.forEach((v, i) => {
          const [x, y] = to(i % small[0], Math.floor(i / small[0]));
          if (v === b[y * large[0] + x]) same++;
        });
        expect(same / a.length, `scale ${scale}`).toBeGreaterThan(0.93);
      }
    });

    it(`${name}: プレビューと書き出しで雨線の位置が揃う`, () => {
      const RAIN = 3;
      const p = { ...PRESETS.sumpfmuster43, stipple: undefined };
      const reach = Math.ceil((2 * large[0]) / small[0]);
      for (const scale of [1, 1.5, 2, 5]) {
        const a = draw(p, small, scale);
        const b = draw(p, large, scale);
        let total = 0;
        let hit = 0;
        a.forEach((v, i) => {
          if (v !== RAIN) return;
          total++;
          const [x, y] = to(i % small[0], Math.floor(i / small[0]));
          for (let d = -reach; d <= reach; d++)
            if (b[y * large[0] + ((x + d + large[0]) % large[0])] === RAIN) {
              hit++;
              break;
            }
        });
        expect(hit / total, `scale ${scale}`).toBeGreaterThan(0.85);
      }
    });
  }
});

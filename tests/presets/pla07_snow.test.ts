// 弾ける斑の正方形の粒 (genBurst の pixel / lean) の不変条件
import { describe, expect, it } from "vitest";
import { genBurst, generate, PRESETS } from "../../src/core/camo.js";
import { libraryByHex } from "../../src/data/palette";
import { expectSamePicture } from "../helpers/same-picture";

const KEY = "pla07_snow";
const P = PRESETS[KEY];

describe("07 式 寒区雪地 (正方形の粒)", () => {
  it.each([
    [512, 512, 1],
    [512, 512, 0.4],
    [512, 512, 10],
    [1024, 256, 1],
    [256, 1024, 0.7],
  ])("%i×%i ×%f: どのシードでも塗る面積は 0.03〜0.07", (w, h, scale) => {
    for (let seed = 1; seed <= 20; seed++) {
      const { index } = generate(KEY, w, h, seed * 37, scale);
      const a = index.reduce((n, v) => n + v, 0) / index.length;
      expect(a, `seed ${seed * 37}`).toBeGreaterThan(0.03);
      expect(a, `seed ${seed * 37}`).toBeLessThan(0.07);
    }
  });

  it("極端に細長いキャンバスを小さいスケールで出しても、地が残る", () => {
    // 粒が数百個しか入らず、塗る面積はシードで振れる。斑で埋まらないことだけを見る
    for (let seed = 1; seed <= 20; seed++) {
      const { index } = generate(KEY, 4096, 64, seed * 37, 0.4);
      const a = index.reduce((n, v) => n + v, 0) / index.length;
      expect(a, `seed ${seed * 37}`).toBeGreaterThan(0.01);
      expect(a, `seed ${seed * 37}`).toBeLessThan(0.12);
    }
  });

  it.each([0.4, 2, 10])("×%f: 画面と書き出しが同じ絵になる", (scale) => {
    for (const seed of [1234, 777, 211025]) expectSamePicture(KEY, scale, seed);
  });

  // 書き出しの SVG は、幅を w / gw、高さを h / gh で描く。縦横のセル数の丸めが違う非正方形でも合うこと
  it.each([
    [700, 420],
    [1024, 256],
    [1000, 1414],
  ])("%i×%i: index は grid の拡大と一致する (PNG と SVG が同じ絵になる)", (w, h) => {
    const { index, grid: g } = generate(KEY, w, h, 777, 1);
    if (!g) throw new Error("grid が無い");
    expect(g.cellColor.length).toBe(g.gw * g.gh);
    let diff = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const c = Math.floor(((y + 0.5) * g.gh) / h) * g.gw + Math.floor(((x + 0.5) * g.gw) / w);
        if (index[y * w + x] !== g.cellColor[c]) diff++;
      }
    expect(diff).toBe(0);
  });

  it("lean を付けると斑が細長くなる", () => {
    // 斑 1 個だけを置き、点の散らばりの主軸と副軸の比を測る。芯の並びだけを見るため、粒の届く距離は縮める。
    // 端をまたいでも測れるよう円周上の平均を使う
    const n = 512;
    const slender = (seed: number, lean?: number) => {
      const lobes = { ...(P.lobes as object), n: [5, 5], lean };
      const { index } = genBurst(n, n, seed, 2, {
        ...P,
        lobes,
        per: 1e9,
        area: 0.02,
        fringe: [8, 10],
      });
      const pts: [number, number][] = [];
      for (let i = 0; i < index.length; i++) if (index[i]) pts.push([i % n, Math.floor(i / n)]);
      const center = (k: 0 | 1) => {
        const s = pts.reduce((a, p) => a + Math.sin((p[k] * 2 * Math.PI) / n), 0);
        const c = pts.reduce((a, p) => a + Math.cos((p[k] * 2 * Math.PI) / n), 0);
        return (Math.atan2(s, c) * n) / (2 * Math.PI);
      };
      const [cx, cy] = [center(0), center(1)];
      const near = (d: number) => ((((d + n / 2) % n) + n) % n) - n / 2;
      let [xx, yy, xy] = [0, 0, 0];
      for (const [x, y] of pts) {
        const [dx, dy] = [near(x - cx), near(y - cy)];
        xx += dx * dx;
        yy += dy * dy;
        xy += dx * dy;
      }
      const m = (xx + yy) / 2;
      const r = Math.hypot((xx - yy) / 2, xy);
      return Math.sqrt((m + r) / (m - r));
    };
    const seeds = Array.from({ length: 16 }, (_, i) => i * 91 + 5);
    const mean = (lean?: number) => seeds.reduce((a, s) => a + slender(s, lean), 0) / seeds.length;
    expect(mean((P.lobes as { lean: number }).lean)).toBeGreaterThan(mean() * 1.2);
    // 0 は芯を一直線に並べる指定。角度が NaN になって芯が 1 点に重ならないこと
    expect(mean(0)).toBeGreaterThan(mean() * 1.2);
  });

  it("どの色も、カラーライブラリで自分の迷彩の色として引ける", () => {
    for (const c of P.colors)
      expect(libraryByHex(c.hex)?.id, c.name).toMatch(new RegExp(`^${KEY}-`));
  });
});

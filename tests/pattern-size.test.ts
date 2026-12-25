// 実物大: 出力の寸法・DPI・単位・縦横比を変えても、模様の mm 寸法が変わらないこと
import { describe, expect, it } from "vitest";
import { generate, PRESETS, type PresetKey } from "../src/core/camo.js";
import { PATTERN_CALIBRATION } from "../src/data/pattern-calibration";
import { gridToSvg } from "../src/lib/export";
import { needsHeavyConfirm, patternSize, realSize, realSizeHeavy } from "../src/lib/pattern-size";
import { runGenerate } from "../src/lib/run-generate";
import { type AppState, DEFAULT_STATE, LIMITS, parseState, serializeState } from "../src/lib/state";
import { withSvgSize } from "../src/lib/svg-size";
import { outputPx } from "../src/lib/units";

const calibrated = Object.keys(PATTERN_CALIBRATION) as PresetKey[];
const isGrowth = (p: PresetKey) => PRESETS[p].kind === "growth";
const real = (patch: Partial<AppState>): AppState => ({
  ...DEFAULT_STATE,
  unit: "mm",
  w: 300,
  h: 300,
  realSize: true,
  ...patch,
});
const render = (s: AppState) => {
  const { w, h } = outputPx(s);
  return runGenerate({
    preset: s.preset,
    w,
    h,
    seed: s.seed,
    tileable: s.tileable,
    ...patternSize(s),
  });
};
/** 色 v の面積 ÷ 境界の長さ (mm)。模様の太さの目安 */
function thicknessMm(res: { w: number; h: number; index: Uint8Array }, v: number, mmPerPx: number) {
  const { w, h, index } = res;
  let area = 0;
  let edge = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const a = index[y * w + x] === v;
      if (a) area++;
      if (a !== (index[y * w + ((x + 1) % w)] === v)) edge++;
      if (a !== (index[((y + 1) % h) * w + x] === v)) edge++;
    }
  }
  return (area / edge) * mmPerPx;
}

const SIZES: Partial<AppState>[] = [
  { w: 300, h: 300, dpi: 300 },
  { w: 300, h: 300, dpi: 72 },
  { w: 297, h: 420, dpi: 150 },
  { w: 900, h: 300, dpi: 100 },
  { unit: "in", w: 20, h: 40, dpi: 96 },
];

describe("実物大の換算", () => {
  it.each(calibrated)("%s: 寸法・DPI・単位・縦横比に依らず同じ縮尺になる", (preset) => {
    const base = PATTERN_CALIBRATION[preset]?.baseWidthMm ?? 0;
    expect(base).toBeGreaterThan(0);
    for (const size of SIZES) {
      const s = real({ preset, ...size });
      const r = realSize(s);
      const wMm = s.unit === "in" ? s.w * 25.4 : s.w;
      expect(r?.ratio).toBe(1);
      if (!r) continue;
      if (isGrowth(preset)) {
        // セルの幅: セル数を整数に丸めるぶん (半セル ÷ 幅) だけずれる
        const { gw, gh } = r.cells ?? { gw: 0, gh: 0 };
        const cellMm = (base * (PRESETS[preset].cell as number)) / 512;
        expect(Math.abs(wMm / gw / cellMm - 1)).toBeLessThanOrEqual(0.51 / gw);
        // 塊のセル数 (コアでは gw·gh / scale² に比例) は基準と同じ
        expect((gw * gh) / r.scale ** 2).toBeCloseTo((512 / (PRESETS[preset].cell as number)) ** 2);
      } else {
        // コアでは模様の px 寸法が w / (512·scale) に比例する
        expect(r.cells).toBeUndefined();
        expect(wMm / r.scale).toBeCloseTo(base);
      }
    }
  });

  it("DPI だけを変えても生成条件は同じ", () => {
    for (const preset of calibrated) {
      expect(patternSize(real({ preset, dpi: 72 }))).toEqual(
        patternSize(real({ preset, dpi: 600 })),
      );
    }
  });

  it("模様スケールの範囲を超えるときは範囲内に収め、実物との比を返す", () => {
    for (const preset of calibrated) {
      const base = PATTERN_CALIBRATION[preset]?.baseWidthMm ?? 0;
      const small = realSize(real({ preset, w: base / 5, h: base / 5 }));
      const large = realSize(real({ preset, w: base * 20, h: base * 20 }));
      expect(small?.ratio).toBeCloseTo(0.5);
      expect(small?.scale).toBeCloseTo(LIMITS.scale.min, 1);
      expect(large?.ratio).toBeCloseTo(2);
      expect(large?.scale).toBeCloseTo(LIMITS.scale.max, 1);
    }
  });

  it("px 指定・未校正・オフでは、利用者の模様スケールをそのまま使う", () => {
    for (const patch of [{ unit: "px" }, { preset: "cadpat" }, { realSize: false }] as const) {
      const s = real({ scale: 1.7, ...patch });
      expect(realSize(s)).toBeNull();
      expect(patternSize(s)).toEqual({ scale: 1.7 });
    }
  });
});

describe("重い模様スケールの確認", () => {
  const light = real({ preset: "flecktarn" });
  const wide = { w: 1100, h: 1000 };

  it("ON にしたとき・サイズやプリセットを変えたときに、×4 以上へ入るなら確認する", () => {
    expect(needsHeavyConfirm({ ...light, ...wide, realSize: false }, { ...light, ...wide })).toBe(
      true,
    );
    expect(needsHeavyConfirm(light, { ...light, ...wide })).toBe(true);
    expect(needsHeavyConfirm(real({ ...wide }), { ...light, ...wide })).toBe(true);
    // 成長系はスケールの数値が大きくても軽いので、そこから重いプリセットへ移るときも確認する
    const marpat = real({ preset: "marpat", w: 1600, h: 1600 });
    expect(realSize(marpat)?.scale).toBeGreaterThan(LIMITS.scale.heavy);
    expect(needsHeavyConfirm(marpat, { ...marpat, preset: "flecktarn" })).toBe(true);
  });

  it("軽い変更・既に重い間の変更・手動スケールの変更では確認しない", () => {
    const heavy = { ...light, ...wide };
    expect(needsHeavyConfirm(light, { ...light, w: 400 })).toBe(false);
    expect(needsHeavyConfirm(heavy, { ...heavy, w: 1500, seed: 2 })).toBe(false);
    expect(needsHeavyConfirm(heavy, light)).toBe(false);
    expect(needsHeavyConfirm(light, real({ preset: "marpat", w: 1600, h: 1600 }))).toBe(false);
    // 手動で ×4 以上を確認済みなら、ON にしても確認し直さない
    expect(needsHeavyConfirm({ ...heavy, realSize: false, scale: 5 }, heavy)).toBe(false);
    // 手動スケールの確認は PatternSection が持つ
    expect(realSizeHeavy({ ...light, realSize: false, scale: 5 })).toBe(false);
  });
});

describe("実物大の SVG", () => {
  const sized = async (svg: string, w: number, h: number) => {
    const out = await withSvgSize(new Blob([svg], { type: "image/svg+xml" }), { w, h });
    expect(out.type).toBe("image/svg+xml");
    return out.text();
  };

  it("ルートの寸法だけを mm にし、viewBox と中身は変えない", async () => {
    const s = real({ preset: "marpat", w: 210, h: 297, dpi: 300 });
    const svg = gridToSvg(render(s), ["#111111", "#222222", "#333333", "#444444"]);
    const out = await sized(svg, 210, 297);
    expect(out).toMatch(
      /^<svg width="210mm" height="297mm" preserveAspectRatio="none" xmlns="[^"]+" viewBox="0 0 2480 3508" shape-rendering="crispEdges">/,
    );
    expect(out.slice(out.indexOf("<rect"))).toBe(svg.slice(svg.indexOf("<rect")));
  });

  it("前置きや属性の違う SVG にも使え、中の width は変えない", async () => {
    const body = '<rect width="9" height="9"/></svg>';
    expect(
      await sized(
        `<!-- 迷彩 --><svg xmlns="x" width="9" height="9" viewBox="0 0 9 9">${body}`,
        25.4,
        10,
      ),
    ).toBe(
      `<!-- 迷彩 --><svg width="25.4mm" height="10mm" preserveAspectRatio="none" xmlns="x" viewBox="0 0 9 9">${body}`,
    );
    await expect(sized('<svg width="9">', 1, 1)).rejects.toThrow();
  });
});

describe("実物大の画素での寸法", () => {
  it("MARPAT: 1 セルが校正値の幅で並び、DPI を変えても同じ模様になる", () => {
    const [lo, hi] = [72, 200].map((dpi) => {
      const s = real({ preset: "marpat", w: 300, h: 200, dpi });
      const res = render(s);
      const runs: number[] = [];
      for (let y = 0; y < res.h; y++) {
        let start = 0;
        for (let x = 1; x <= res.w; x++) {
          if (x < res.w && res.index[y * res.w + x] === res.index[y * res.w + x - 1]) continue;
          if (start > 0 && x < res.w) runs.push(x - start);
          start = x;
        }
      }
      // 色が続く長さはセル幅の整数倍。最も短い組の平均が 1 セル
      const cellPx = (2.8125 / 25.4) * dpi;
      const one = runs.filter((n) => n < cellPx * 1.5);
      expect(one.length).toBeGreaterThan(500);
      const mm = ((one.reduce((a, b) => a + b, 0) / one.length) * 300) / res.w;
      expect(Math.abs(mm / 2.8125 - 1)).toBeLessThan(0.02);
      return res;
    });
    expect(lo.grid?.cellColor).toEqual(hi.grid?.cellColor);
  });

  it.each(["woodland", "flecktarn", "erdl"] as const)(
    "%s: 斑の太さが mm で変わらない",
    (preset) => {
      const black = PRESETS[preset].colors.length - 1;
      const mean = (size: Partial<AppState>) => {
        const seeds = [1234, 777, 211025];
        const sum = seeds.reduce((acc, seed) => {
          const s = real({ preset, seed, ...size });
          return acc + thicknessMm(render(s), black, 25.4 / s.dpi);
        }, 0);
        return sum / seeds.length;
      };
      const a = mean({ w: 400, h: 400, dpi: 50 });
      const b = mean({ w: 800, h: 500, dpi: 40 });
      // 配置は乱数で変わるので、同じ図案でも太さの平均は数 % 動く。比例計算の誤り (この例では 2 倍) は検出できる
      expect(Math.abs(b / a - 1)).toBeLessThan(0.2);
    },
  );

  it("格子系 (genGrid): 正方形の数を整数に丸めても、ピッチのずれは半ピッチ ÷ 幅まで", () => {
    for (const scale of [0.4, 1, 1.37, 2.9]) {
      const g = generate("desert_night", 1024, 640, 1, scale).grid;
      const pitch = 1024 / ((g?.gw ?? 0) / (PRESETS.desert_night.sub as number));
      const want = ((PRESETS.desert_night.pitch as number) * 2) / scale;
      expect(Math.abs(pitch - want)).toBeLessThanOrEqual((pitch * want) / 2 / 1024 + 1e-9);
    }
  });
});

describe("実物大と URL", () => {
  it("既存の共有 URL は同じ条件のまま開く", () => {
    for (const q of ["?s=5&k=1.35", "?p=marpat&s=42&k=2&u=mm&w=300&h=200&d=150", "?s=1&u=in"]) {
      const s = parseState(q);
      expect(s.realSize).toBe(false);
      expect(patternSize(s)).toEqual({ scale: s.scale });
      expect(serializeState(s)).toBe(q);
    }
    // 成長系も従来の経路のまま (画素まで一致)
    const s = parseState("?p=marpat&s=42&k=2&u=mm&w=150&h=100&d=100");
    const { w, h } = outputPx(s);
    expect(render(s).index).toEqual(generate("marpat", w, h, 42, 2, { tileable: true }).index);
  });

  it("実物大は r=1 で往復し、使わない k は書かない", () => {
    const s = real({ preset: "ocp", w: 1100, h: 1000, scale: 1.7 });
    const q = serializeState(s);
    expect(q).toContain("r=1");
    expect(q).not.toContain("k=");
    expect(parseState(q)).toEqual({ ...s, scale: 1 });
  });

  it("px 指定と未校正のプリセットでは r を読まず、書かない", () => {
    for (const q of ["?s=1&r=1", "?p=cadpat&s=1&u=mm&r=1"]) {
      expect(parseState(q).realSize).toBe(false);
    }
    expect(serializeState(real({ preset: "cadpat", scale: 1.7 }))).toBe(
      "?p=cadpat&s=1234&k=1.7&u=mm&w=300&h=300",
    );
    expect(serializeState(real({ unit: "px", w: 1024, h: 1024 }))).toBe("?s=1234");
  });
});

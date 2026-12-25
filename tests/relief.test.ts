// 補助マップ: 既知の答え (平面・一定勾配・段差)、タイルの継ぎ目、色数だけに依存すること、PNG の中身
import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { blendIndex, generate, toRGBA } from "../src/core/camo.js";
import {
  defaultHeights,
  encodeRelief,
  heightTable,
  type ReliefOptions,
  type ReliefSource,
  reliefStrips,
} from "../src/lib/relief";

const OPT: ReliefOptions = { heights: [0, 100], edge: 4, strength: 1, y: "gl", tileable: true };

function make(w: number, h: number, f: (x: number, y: number) => number): ReliefSource {
  const index = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) index[y * w + x] = f(x, y);
  return { w, h, index };
}
function pixels(src: ReliefSource, map: "height" | "normal", opt: ReliefOptions) {
  return Uint8Array.from([...reliefStrips(src, map, opt, 7)].flatMap((s) => [...s]));
}
function height(src: ReliefSource, opt: ReliefOptions) {
  const b = pixels(src, "height", opt);
  return (x: number, y: number) => b[(y * src.w + x) * 2] * 256 + b[(y * src.w + x) * 2 + 1];
}
function normal(src: ReliefSource, opt: ReliefOptions) {
  const b = pixels(src, "normal", opt);
  return (x: number, y: number) => [...b.subarray((y * src.w + x) * 3, (y * src.w + x) * 3 + 3)];
}
const roll = (s: ReliefSource, dx: number, dy: number) =>
  make(s.w, s.h, (x, y) => s.index[((y + dy) % s.h) * s.w + ((x + dx) % s.w)]);

describe("ハイト / ノーマルマップ", () => {
  it("平らな面は (128,128,255)、高さはそのまま", () => {
    // 3D プレビューは拡大した画像に貼るため、設定の上限 64 の 2 倍まで使う
    for (const edge of [2, 4, 64, 128]) {
      const opt = { ...OPT, heights: [0, 37], edge };
      const src = make(40, 30, () => 1);
      const px = pixels(src, "normal", opt);
      for (let i = 0; i < px.length; i += 3) {
        expect([px[i], px[i + 1], px[i + 2]]).toEqual([128, 128, 255]);
      }
      expect(height(src, opt)(39, 29)).toBe(Math.round(0.37 * 65535));
    }
  });

  it("縁が設定の上限を大きく超えても桁あふれしない", () => {
    // 出力が数 px だと、3D プレビューの拡大した画像では縁がここまで広がる (586 = 5mm・72dpi・64px)
    const src = make(64, 64, () => 1);
    const half = make(64, 64, (x) => (x < 32 ? 0 : 1));
    for (const edge of [364, 586, 8192]) {
      const opt = { ...OPT, edge };
      expect(height(src, opt)(10, 20)).toBe(65535);
      expect(normal(src, opt)(10, 20)).toEqual([128, 128, 255]);
      // 画像より広い縁でならすと、半々の柄は平均の高さに近づく (三角形の重みで残る波は 1% 未満)
      expect(Math.abs(height(half, opt)(10, 20) - 32768)).toBeLessThan(655);
    }
  });

  it("一定の勾配は、傾きから計算した法線になる", () => {
    // 1px ごとに高さ 1/100、縁 4 × 強さ 5 → 傾き 0.2。三角形の重みは直線を変えない
    const heights = Array.from({ length: 101 }, (_, i) => i);
    const opt = { ...OPT, heights, strength: 5, tileable: false };
    const l = Math.hypot(0.2, 1);
    const hi = Math.round((0.2 / l) * 127.5 + 127.5);
    const lo = Math.round((-0.2 / l) * 127.5 + 127.5);
    const z = Math.round((1 / l) * 127.5 + 127.5);
    // 右へ高くなる面は左 (-X) を向く
    expect(
      normal(
        make(101, 20, (x) => x),
        opt,
      )(50, 10),
    ).toEqual([lo, 128, z]);
    // 画像の下へ高くなる面は上 (+Y) を向く。DirectX では符号が逆
    const down = make(20, 101, (_, y) => y);
    expect(normal(down, opt)(10, 50)).toEqual([128, hi, z]);
    expect(normal(down, { ...opt, y: "dx" })(10, 50)).toEqual([128, lo, z]);
  });

  it("段差は縁の幅で渡りきり、平均の傾きが強さになる", () => {
    const src = make(80, 8, (x) => (x < 40 ? 0 : 1));
    for (const edge of [2, 4, 16, 64]) {
      const at = height(src, { ...OPT, edge, tileable: false });
      expect(at(40 - edge / 2, 4)).toBe(0);
      expect(at(39 + edge / 2, 4)).toBe(65535);
      if (edge > 2) {
        expect(at(41 - edge / 2, 4)).toBeGreaterThan(0);
        expect(at(38 + edge / 2, 4)).toBeLessThan(65535);
      }
      const n = normal(src, { ...OPT, edge, strength: 0.5, tileable: false });
      let climb = 0;
      for (let x = 0; x < 80; x++) {
        const [r, , b] = n(x, 4);
        if (r !== 128) climb -= (r - 127.5) / (b - 127.5); // 128 は 0 の丸め
      }
      expect(climb / edge).toBeCloseTo(0.5, 1);
    }
  });

  it("法線の長さは 1 (8bit の丸めの範囲)", () => {
    const { w, h, index } = generate("woodland", 512, 512, 1234, 1);
    const px = pixels({ w, h, index }, "normal", {
      ...OPT,
      heights: defaultHeights(4),
      strength: 4,
    });
    let worst = 0;
    for (let i = 0; i < px.length; i += 3) {
      const l = Math.hypot(px[i] / 127.5 - 1, px[i + 1] / 127.5 - 1, px[i + 2] / 127.5 - 1);
      worst = Math.max(worst, Math.abs(l - 1));
    }
    expect(worst).toBeLessThan(0.008);
  });

  it("シームレスなら、柄をずらしてから作っても、作ってからずらしても同じ", () => {
    const src = make(53, 41, (x, y) => ((x * 7 + y * 13) % 11 < 4 ? 1 : 0));
    // 縁が画像より大きい場合も含む
    for (const edge of [2, 8, 64]) {
      const opt = { ...OPT, edge };
      const a = normal(roll(src, 20, 17), opt);
      const b = normal(src, opt);
      for (let y = 0; y < 41; y++) {
        for (let x = 0; x < 53; x++) expect(a(x, y)).toEqual(b((x + 20) % 53, (y + 17) % 41));
      }
    }
  });

  it("シームレス OFF では反対側の影響を受けない", () => {
    const src = make(40, 40, (x, y) => (x === 39 || y === 39 ? 1 : 0));
    const at = (tileable: boolean) => normal(src, { ...OPT, tileable })(0, 0);
    expect(at(false)).toEqual([128, 128, 255]);
    expect(at(true)).not.toEqual([128, 128, 255]);
  });

  it("2 色の中間は高さも中間。色の復号 (toRGBA) と同じ割合になる", () => {
    const heights = [0, 90, 20, 60, 100, 10, 45];
    const t = heightTable(heights);
    const index = Uint8Array.from({ length: 238 }, (_, i) => i); // 7 色 + 21 組 × 11 段
    const grey = heights.map((h) => {
      const v = Math.round(h * 2.55)
        .toString(16)
        .padStart(2, "0");
      return `#${v}${v}${v}`;
    });
    const rgba = toRGBA({ w: 238, h: 1, index }, grey);
    for (const i of index) expect(Math.abs(t[i] / 257 - rgba[i * 4])).toBeLessThanOrEqual(1.1);
    expect(t[blendIndex(7, 0, 4, 6)]).toBe(32768);
  });

  it("PNG: 16bit グレースケール / 8bit RGB、DPI 付き、色空間の情報なし、画素が一致", async () => {
    const src = make(70, 150, (x, y) => ((x >> 3) + (y >> 4)) & 1);
    for (const map of ["height", "normal"] as const) {
      const blob = await encodeRelief(src, map, OPT, 300);
      const file = Buffer.from(await blob.arrayBuffer());
      expect(file.includes("sRGB") || file.includes("gAMA") || file.includes("iCCP")).toBe(false);
      const meta = await sharp(file).metadata();
      expect([meta.width, meta.height, meta.density]).toEqual([70, 150, 300]);
      expect(meta.depth).toBe(map === "height" ? "ushort" : "uchar");
      const raw = await sharp(file)
        .toColourspace(map === "height" ? "grey16" : "srgb")
        .raw({ depth: map === "height" ? "ushort" : "uchar" })
        .toBuffer();
      if (map === "height") raw.swap16(); // sharp はリトルエンディアン
      expect(Buffer.from(pixels(src, map, OPT)).equals(raw)).toBe(true);
    }
  });
});

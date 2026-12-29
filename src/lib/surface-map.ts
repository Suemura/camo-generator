// 生地の凹凸を 3D ソフトやゲームエンジンで使う画像にする (docs/02-spec.md §3.9)。
// 絵柄に焼き込む陰影 (fabric.ts) と同じ寸法・同じ周期なので、同じ大きさの絵柄と糸の位置が合い、端もつながる。
import { CLOTH_ROUGHNESS, clothOf, clothSpec, type ReliefLayer, reliefLayers } from "./cloth";
import { type FabricLayer, type FabricSettings, RELIEF_NORMAL } from "./fabric";

/** normal-gl は緑が上向き (OpenGL 方式)、normal-dx は下向き (DirectX 方式) */
export type SurfaceMap = "normal-gl" | "normal-dx" | "roughness";

/** 書き出せる凹凸があるか */
export const hasSurface = (f: FabricSettings) => clothOf(f.cloth) !== null && f.relief > 0;

/** 糸の山は押されて滑らかに、糸の間は毛羽と影で粗く見える。高さ 1mm あたりの粗さの差と、その上限 */
const ROUGH_PER_MM = 0.5;
const ROUGH_RANGE = 0.15;

/** 1 周期の表を画像の画素で引く位置。引き伸ばしても標本の段が見えないよう、隣と混ぜる */
function positions(px: number, count: number, size: number) {
  const a = new Int32Array(px);
  const b = new Int32Array(px);
  const t = new Float32Array(px);
  for (let i = 0; i < px; i++) {
    const p = (((i + 0.5) / px) * count * size - 0.5 + size) % size;
    a[i] = Math.floor(p);
    b[i] = (a[i] + 1) % size;
    t[i] = p - a[i];
  }
  return { a, b, t };
}

/** 表の y 行目を out に足す関数を作る */
function rowReader(l: ReliefLayer, w: number, h: number) {
  const X = positions(w, l.count.w, l.w);
  const Y = positions(h, l.count.h, l.h);
  return (table: Float32Array, y: number, gain: number, out: Float32Array) => {
    const top = Y.a[y] * l.w;
    const bottom = Y.b[y] * l.w;
    const low = gain * Y.t[y];
    const high = gain - low;
    for (let x = 0; x < w; x++) {
      const [a, b, t] = [X.a[x], X.b[x], X.t[x]];
      const p = table[top + a] * high + table[bottom + a] * low;
      const q = table[top + b] * high + table[bottom + b] * low;
      out[x] += p + (q - p) * t;
    }
  };
}

/** w×h のマップの y0 行目から n 行ぶんの RGBA を返す関数を作る。帯の切り方で結果は変わらない */
export function surfacePainter(map: SurfaceMap, w: number, h: number, layer: FabricLayer) {
  const { settings, tile } = layer;
  const kind = clothOf(settings.cloth);
  const gain = settings.relief / RELIEF_NORMAL;
  const layers =
    kind && gain > 0 ? reliefLayers(clothSpec(kind, tile, settings.grid), { w, h }, tile) : [];
  const sources = layers.map((l) => ({ ...l, add: rowReader(l, w, h) }));
  const rough = kind ? CLOTH_ROUGHNESS[kind] : 1;
  const green = map === "normal-dx" ? -1 : 1;
  // 凹凸の出どころが増えても、1 行ぶんの傾きと高さを足し込めば同じマップに入る
  const slopeX = new Float32Array(w);
  const slopeY = new Float32Array(w);
  const open = new Float32Array(w);

  return (y0: number, n: number) => {
    const rgba = new Uint8ClampedArray(w * n * 4);
    for (let r = 0, o = 0; r < n; r++) {
      if (map === "roughness") {
        open.fill(0);
        for (const s of sources) s.add(s.open, y0 + r, gain, open);
        for (let x = 0; x < w; x++, o += 4) {
          const d = Math.min(ROUGH_RANGE, Math.max(-ROUGH_RANGE, open[x] * ROUGH_PER_MM));
          rgba[o] = rgba[o + 1] = rgba[o + 2] = (rough - d) * 255;
          rgba[o + 3] = 255;
        }
        continue;
      }
      slopeX.fill(0);
      slopeY.fill(0);
      for (const s of sources) {
        s.add(s.slopeX, y0 + r, gain, slopeX);
        s.add(s.slopeY, y0 + r, gain, slopeY);
      }
      for (let x = 0; x < w; x++, o += 4) {
        const [gx, gy] = [slopeX[x], slopeY[x]];
        const k = 127.5 / Math.sqrt(gx * gx + gy * gy + 1);
        rgba[o] = 127.5 - gx * k;
        // gy > 0 は画像の下へ行くほど高い面で、法線は上へ傾く
        rgba[o + 1] = 127.5 + green * gy * k;
        rgba[o + 2] = 127.5 + k;
        rgba[o + 3] = 255;
      }
    }
    return rgba;
  };
}

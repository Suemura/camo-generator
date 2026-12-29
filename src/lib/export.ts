// 出力: index マップ → 画像 Blob / SVG 文字列 (docs/02-spec.md §2.3 / §3.2)
import type { GenResult } from "@/core/camo.js";
import { toRGBA } from "@/core/paint.js";
import { type FabricLayer, fabricActive, fabricPainter } from "./fabric";
import { withDpi } from "./png";
import { type SurfaceMap, surfacePainter } from "./surface-map";

export type Format = "png" | "jpg" | "webp" | "svg";

export function drawToCanvas(
  res: GenResult,
  palette: string[],
  canvas: HTMLCanvasElement | OffscreenCanvas,
  fabric?: FabricLayer,
) {
  canvas.width = res.w;
  canvas.height = res.h;
  const ctx = canvas.getContext("2d") as
    | CanvasRenderingContext2D
    | OffscreenCanvasRenderingContext2D
    | null;
  if (!ctx) throw new Error("2D context unavailable");
  const rgba = toRGBA(res, palette);
  if (fabric && fabricActive(fabric.settings)) fabricPainter(res.w, res.h, fabric)(rgba);
  ctx.putImageData(new ImageData(rgba, res.w, res.h), 0, 0);
}

/** 1 回に処理する画素数と、続けて処理する時間の上限。入力の遅れを感じない長さに収める */
const BAND_PX = 1 << 17;
const SLICE_MS = 40;

/** 描画や入力に順番を譲る。setTimeout は裏のタブで 1 秒に間引かれるので使わない */
const yieldToUi = () =>
  new Promise<void>((resolve) => {
    const ch = new MessageChannel();
    ch.port1.onmessage = () => {
      ch.port1.close();
      resolve();
    };
    ch.port2.postMessage(0);
  });

type Progress = (fraction: number) => void;

/** 大きな画像を帯に分けて描く。画面を止めず、RGBA も全面ぶんは確保しない。band は y 行目から n 行ぶんの RGBA を返す */
async function drawBands(
  w: number,
  h: number,
  canvas: HTMLCanvasElement,
  band: (y: number, n: number) => Uint8ClampedArray<ArrayBuffer>,
  onProgress?: Progress,
) {
  canvas.width = w;
  canvas.height = h;
  // 書き込みと読み出しだけなので CPU 側の canvas にする
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("2D context unavailable");
  const rows = Math.max(1, Math.floor(BAND_PX / w));
  let last = performance.now();
  for (let y = 0; y < h; y += rows) {
    const n = Math.min(rows, h - y);
    ctx.putImageData(new ImageData(band(y, n), w, n), 0, y);
    if (performance.now() - last < SLICE_MS) continue;
    onProgress?.((y + n) / h);
    await yieldToUi();
    last = performance.now();
  }
}

function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), type, quality);
  });
}

async function canvasToPng(canvas: HTMLCanvasElement, dpi?: number) {
  const blob = await canvasToBlob(canvas, "image/png");
  return dpi ? withDpi(blob, dpi) : blob;
}

/** 生地の凹凸のマップ。圧縮のむらが凹凸として見えてしまうので、劣化の無い PNG だけにする */
export async function exportMap(
  map: SurfaceMap,
  size: { w: number; h: number },
  fabric: FabricLayer,
  dpi?: number,
  onProgress?: Progress,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const paint = surfacePainter(map, size.w, size.h, fabric);
  await drawBands(size.w, size.h, canvas, paint, onProgress);
  return canvasToPng(canvas, dpi);
}

export async function exportRaster(
  res: GenResult,
  palette: string[],
  format: Exclude<Format, "svg">,
  dpi?: number,
  fabric?: FabricLayer,
  onProgress?: Progress,
): Promise<Blob> {
  const canvas = document.createElement("canvas");
  if (fabric && fabricActive(fabric.settings)) {
    const { w, h, index } = res;
    const paint = fabricPainter(w, h, fabric);
    const band = (y: number, n: number) => {
      const rgba = toRGBA({ w, h: n, index: index.subarray(y * w, (y + n) * w) }, palette);
      paint(rgba, y);
      return rgba;
    };
    await drawBands(w, h, canvas, band, onProgress);
  } else drawToCanvas(res, palette, canvas);
  if (format === "png") return canvasToPng(canvas, dpi);
  if (format === "jpg") return canvasToBlob(canvas, "image/jpeg", 0.92);
  return canvasToBlob(canvas, "image/webp", 0.92);
}

/** セルグリッド系のみ: 水平ランを結合した rect で出力 (プロトタイプ由来) */
export function gridToSvg(res: GenResult, palette: string[]): string {
  const g = res.grid;
  if (!g) throw new Error("SVG export is available for cell-grid presets only");
  const { gw, gh, cellColor } = g;
  const cw = res.w / gw;
  const ch = res.h / gh;
  let body = "";
  for (let y = 0; y < gh; y++) {
    let x = 0;
    while (x < gw) {
      const c = cellColor[y * gw + x];
      let x2 = x + 1;
      while (x2 < gw && cellColor[y * gw + x2] === c) x2++;
      body += `<rect x="${(x * cw).toFixed(2)}" y="${(y * ch).toFixed(2)}" width="${((x2 - x) * cw).toFixed(2)}" height="${(ch + 0.5).toFixed(2)}" fill="${palette[c]}"/>`;
      x = x2;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${res.w}" height="${res.h}" viewBox="0 0 ${res.w} ${res.h}" shape-rendering="crispEdges">${body}</svg>`;
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** suffix は素材の種類。同じ柄の画像と並んだときに見分けるため、寸法の後ろに付ける */
export function exportFilename(
  preset: string,
  seed: number,
  w: number,
  h: number,
  ext: Format,
  suffix?: string,
) {
  return `camo-${preset}-${seed}-${w}x${h}${suffix ? `-${suffix}` : ""}.${ext}`;
}

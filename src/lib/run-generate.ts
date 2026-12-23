// 生成要求 → 生成コアの呼び出し。Worker とメインスレッドの両方から使う。
import { type GenerateOptions, type GenResult, generate, genGrowth, PRESETS } from "@/core/camo.js";
import type { GenerateRequest } from "./generate";

export function runGenerate(req: GenerateRequest, progress?: GenerateOptions["progress"]) {
  const opt: GenerateOptions = { tileable: req.tileable, progress };
  if (!req.cells) return generate(req.preset, req.w, req.h, req.seed, req.scale, opt);
  // 成長系を決まったセル数で作る。1 セル = 1px で生成し、出力の大きさへ引き伸ばす。
  // 生成コアに px 幅を渡すとセル幅が整数 px に丸められ、低 DPI では寸法が 1 割ほどずれるため
  const { gw, gh } = req.cells;
  const P = { ...PRESETS[req.preset], cell: 512 / gw };
  return stretch(genGrowth(gw, gh, req.seed, req.scale, P, opt), req.w, req.h);
}

function stretch(src: GenResult, w: number, h: number): GenResult {
  const { w: gw, h: gh, index: cellColor } = src;
  const index = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    const row = Math.floor((y * gh) / h) * gw;
    for (let x = 0; x < w; x++) index[y * w + x] = cellColor[row + Math.floor((x * gw) / w)];
  }
  return { w, h, index, grid: { gw, gh, cellPx: w / gw, cellColor } };
}

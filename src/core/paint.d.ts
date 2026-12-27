import type { GenResult } from "./camo.js";

/** 2 色の中間の段数 */
export const BLEND_STEPS: number;
/** 2 色 lo < hi の中間を表す index (step 1..11、大きいほど hi 寄り)。n = 色数 (7 以下) */
export function blendIndex(n: number, lo: number, hi: number, step: number): number;
export function toRGBA(res: GenResult, palette: string[]): Uint8ClampedArray<ArrayBuffer>;
export function hexToRgb(hex: string): [number, number, number];
export function hash2(ix: number, iy: number, seed: number): number;

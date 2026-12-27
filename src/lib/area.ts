// 色ごとの面積比 (帯の面積バー用)
import type { GenResult } from "@/core/camo.js";
import { toRGBA } from "@/core/paint.js";

/**
 * 各色が占める面積の割合 (合計 1)。
 * index には 2 色の中間を表す値もある。その復号は toRGBA だけが知っているので、
 * 「1 色だけ白、残りは黒」のパレットで塗った明るさを、その色の取り分として読む。
 */
export function areaShares(res: Pick<GenResult, "index">, colors: number): number[] {
  const count = new Uint32Array(256);
  for (let i = 0; i < res.index.length; i++) count[res.index[i]]++;
  const used = [...count.keys()].filter((v) => count[v] > 0);
  const values = { w: used.length, h: 1, index: Uint8Array.from(used) };
  return Array.from({ length: colors }, (_, slot) => {
    const only = Array.from({ length: colors }, (_, i) => (i === slot ? "#ffffff" : "#000000"));
    const rgba = toRGBA(values, only);
    const sum = used.reduce((n, v, i) => n + (count[v] * rgba[i * 4]) / 255, 0);
    return sum / res.index.length;
  });
}

// 入口の棚の並び。年代は抜けている 10 年も空の棚として出し、時代の間隔を保つ
import type { PresetKey } from "@/core/camo.js";
import { PRESET_KEYS, PRESET_META } from "@/data/presets-meta";

export interface Decade {
  year: number;
  /** 古い順 */
  items: PresetKey[];
}

const decadeOf = (k: PresetKey) => Number.parseInt(PRESET_META[k].era, 10);

/** 補足の先頭にある採用年。無ければ年代の初年 */
function yearOf(k: PresetKey) {
  const y = PRESET_META[k].note.en.match(/\b(?:19|20)\d\d\b/)?.[0];
  // 補足の年は派生元を指すことがあるので、タグの年代に入っているときだけ使う
  return y && Math.floor(Number(y) / 10) * 10 === decadeOf(k) ? Number(y) : decadeOf(k);
}

export function decades(keys: PresetKey[] = PRESET_KEYS): Decade[] {
  const all = keys.map(decadeOf);
  const from = Math.min(...all);
  return Array.from({ length: (Math.max(...all) - from) / 10 + 1 }, (_, i) => {
    const year = from + i * 10;
    return {
      year,
      items: keys.filter((k) => decadeOf(k) === year).sort((a, b) => yearOf(a) - yearOf(b)),
    };
  });
}

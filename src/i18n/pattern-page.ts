// 柄ごとの共有ページの題名。画面の題名と、ビルドで作る HTML (tools/pattern-page.ts) の両方が使う
import type { PresetKey } from "@/core/camo.js";
import { PRESET_META } from "@/presets/generated/meta";
import type { L10n } from "./types";

export function patternTitle(key: PresetKey): L10n {
  const { ja, en } = PRESET_META[key].label;
  return { ja: `${ja} の迷彩柄 | Camo Generator`, en: `${en} camo pattern | Camo Generator` };
}

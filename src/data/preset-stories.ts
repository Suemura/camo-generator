// 迷彩の由来の説明 (どの国が・いつ・何のために)。選択中カードと PresetPickerDrawer の詳細画面で表示する。
// summary は選択中カードに常時出すので 1〜2 文に収め、豆知識は trivia に 1 つだけ書く。
// 史実は sources で裏が取れることだけを書く。資料で割れる点・推測・商用図案はその旨を本文に明記する。
// ここで説明するのは実物の迷彩であり、アプリが生成する図案 (「〜風」) は複製ではない。

import type { PresetKey } from "@/core/camo.js";
import { PRESET_KEYS } from "@/data/presets-meta";
import type { L10n } from "@/i18n/types";
import { PRESET_STORIES } from "@/presets/generated/stories";

export { PRESET_STORIES };

export interface StorySource {
  label: string;
  url: string;
}

export interface PresetStory {
  /** 国・時期・目的 (1〜2 文) */
  summary: L10n;
  /** 豆知識 (1 つ) */
  trivia: L10n;
  /** 出典 (1 件以上) */
  sources: StorySource[];
  /** 関連する迷彩 (原型と派生、配色違い、置き換え、強い影響)。相手側にも自動で出るので、後から足した側にだけ書く */
  related?: PresetKey[];
}

const PAIRS = PRESET_KEYS.flatMap((k) =>
  (PRESET_STORIES[k].related ?? []).map((r): [PresetKey, PresetKey] => [r, k]),
);

/** 関連する迷彩。どちらの詳細画面にも互いを出す */
export function relatedPresets(key: PresetKey): PresetKey[] {
  return PAIRS.flatMap(([a, b]) => (a === key ? [b] : b === key ? [a] : []));
}

// 迷彩の一覧 (入口の棚・ピッカー) と帯で共通に使う、国・年代の表記と検索対象
import type { PresetKey } from "@/core/camo.js";
import { COUNTRY_LABEL } from "@/data/countries";
import {
  ENV_LABEL,
  ERA_LABEL,
  PRESET_GROUPS,
  PRESET_META,
  type PresetMeta,
} from "@/data/presets-meta";
import { type L10n, pickOr, useI18n } from "@/i18n";

/** 検索対象: 表示名・補足・国名・全タグのラベル。両言語を常に含める (ja UI で "woodland"、en UI で「砂漠」も引ける) */
export function searchText(m: PresetMeta) {
  const both = (l: L10n | undefined) => (l ? `${l.ja} ${l.en}` : "");
  return [
    both(m.label),
    both(m.note),
    both(COUNTRY_LABEL[m.country]),
    ...m.env.map((e) => both(ENV_LABEL[e])),
    both(ERA_LABEL[m.era]),
    both(PRESET_GROUPS.find((g) => g.key === m.group)?.label),
  ]
    .join(" ")
    .toLowerCase();
}

/** 「米国、1981年〜」。採用年が分かる柄は年、分からない柄は年代 */
export function useOrigin() {
  const { t, lang, pick } = useI18n();
  return (key: PresetKey) => {
    const m = PRESET_META[key];
    const year = m.note.en.match(/^\d{4}(?=–)/)?.[0];
    return t("pattern.origin", {
      country: pickOr(COUNTRY_LABEL[m.country], lang, m.country),
      era: year ? t("pattern.since", { year }) : pick(ERA_LABEL[m.era]),
    });
  };
}

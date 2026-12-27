// 迷彩の一覧 (入口の棚・ピッカー) と帯で共通に使う、国・年代の表記
import type { PresetKey } from "@/core/camo.js";
import { COUNTRY_LABEL } from "@/data/countries";
import { ERA_LABEL, PRESET_META } from "@/data/presets-meta";
import { pickOr, useI18n } from "@/i18n";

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

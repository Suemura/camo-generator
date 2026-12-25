import type { PresetStory } from "@/data/preset-stories";
import { camopedia } from "../_shared/sources";

export default {
  summary: {
    ja: "トルコ軍の M2008（通称「nano」）の雪上版。雪に覆われた土地向けで、主に山岳部隊や特殊部隊などに支給されたとされる。登場時期は確認できておらず、このアプリでの年代は元の M2008 に合わせた仮の分類。",
    en: "The snow version of the Turkish Armed Forces’ M2008, nicknamed “nano”. It was made for snow-covered terrain and is said to have been issued mainly to mountain units and special forces. Its introduction date is unconfirmed, so the decade shown here simply follows the original M2008.",
  },
  trivia: {
    ja: "山岳コマンド部隊では、2022 年から 2 種類の新しい雪上迷彩に置き換わったとされる。新しい柄は、陸軍の M2021 と同じ質感の図案だという。",
    en: "Turkey’s mountain commandos reportedly replaced it with two new snow patterns from 2022. Those share the texture of the army’s M2021 pattern.",
  },
  sources: [camopedia("Turkey")],
  related: ["m2008tr"],
} satisfies PresetStory;

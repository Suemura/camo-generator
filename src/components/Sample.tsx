// 書き出す 1 枚の全体像。布は画面いっぱいに広げて端が切れるので、比率と端をここで見せる
import { useEffect, useRef } from "react";
import { useI18n } from "@/i18n";
import { drawToCanvas } from "@/lib/export";
import { type AppState, effectivePalette } from "@/lib/state";
import { fits, type Tagged, useFabricLayer } from "./Preview";

export function Sample({ state, res }: { state: AppState; res: Tagged | null }) {
  const { t } = useI18n();
  const ref = useRef<HTMLCanvasElement>(null);
  const fabric = useFabricLayer(state, res);
  const palette = effectivePalette(state);
  useEffect(() => {
    if (ref.current && fits(res, state)) drawToCanvas(res, palette, ref.current, fabric);
  }, [res, state, palette, fabric]);
  return <canvas ref={ref} role="img" aria-label={t("export.sample")} />;
}

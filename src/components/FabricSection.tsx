// 布の質感 (リップストップ / 織り目 / 褪色 / 汚し) の調整。描画は src/lib/fabric.ts
import { type MessageKey, useI18n } from "@/i18n";
import {
  FABRIC_LIMITS,
  FABRIC_OFF,
  type FabricSettings,
  fabricActive,
  gridVisibility,
  weaveVisibility,
} from "@/lib/fabric";
import { previewSize } from "@/lib/generate";
import { tileSizeMm } from "@/lib/preview3d-math";
import type { AppState } from "@/lib/state";
import { outputPx } from "@/lib/units";
import styles from "./FabricSection.module.scss";
import { PREVIEW_EDGE } from "./Preview";

const EFFECTS: { key: Exclude<keyof FabricSettings, "grid">; label: MessageKey }[] = [
  { key: "ripstop", label: "fabric.ripstop" },
  { key: "weave", label: "fabric.weave" },
  { key: "fade", label: "fabric.fade" },
  { key: "soil", label: "fabric.soil" },
];

/** これより薄く写るときに案内を出す (weaveVisibility / gridVisibility の値) */
const VISIBLE = { weave: 0.5, ripstop: 0.35 };

interface Props {
  state: AppState;
  onChange: (patch: Partial<AppState>) => void;
}

export function FabricSection({ state, onChange }: Props) {
  const { t } = useI18n();
  const { fabric } = state;
  const set = (patch: Partial<FabricSettings>) => onChange({ fabric: { ...fabric, ...patch } });
  const out = outputPx(state);
  const tile = tileSizeMm(state);
  const shown = previewSize(out.w, out.h, PREVIEW_EDGE);
  const visibility = (key: keyof typeof VISIBLE, size: { w: number; h: number }) =>
    key === "weave" ? weaveVisibility(size, tile) : gridVisibility(size, tile, fabric.grid);
  /** 細かすぎてプレビューに写らない効果に、書き出しには写るかどうかを添える */
  const fineHint = (key: keyof typeof VISIBLE, label: MessageKey) =>
    fabric[key] > 0 &&
    visibility(key, shown) < VISIBLE[key] && (
      <p className="hint" role="status">
        {t(label)}{" "}
        {t(visibility(key, out) < VISIBLE[key] ? "fabric.fineLost" : "fabric.fineExport")}
      </p>
    );
  return (
    <div className="section">
      <h2 className="sectionTitle">
        {t("fabric.title")}
        <button
          type="button"
          className="btn ghost sm"
          disabled={!fabricActive(fabric)}
          onClick={() => onChange({ fabric: FABRIC_OFF })}
        >
          {t("fabric.reset")}
        </button>
      </h2>
      <p className="hint">{t("fabric.hint")}</p>
      {EFFECTS.map(({ key, label }) => (
        <div key={key} className="field">
          <label className="label" htmlFor={`fabric-${key}`}>
            {t(label)} <span className="mono">{fabric[key]}%</span>
          </label>
          <input
            id={`fabric-${key}`}
            className="range"
            type="range"
            {...FABRIC_LIMITS.strength}
            step={5}
            value={fabric[key]}
            onChange={(e) => set({ [key]: Number(e.target.value) })}
          />
          {key === "ripstop" && fabric.ripstop > 0 && (
            <div className={`field ${styles.grid}`}>
              <label className="label" htmlFor="fabric-grid">
                {t("fabric.grid")} <span className="mono">{fabric.grid} mm</span>
              </label>
              <input
                id="fabric-grid"
                className="range"
                type="range"
                {...FABRIC_LIMITS.grid}
                value={fabric.grid}
                onChange={(e) => set({ grid: Number(e.target.value) })}
              />
            </div>
          )}
          {key === "ripstop" && fineHint("ripstop", "fabric.fineGrid")}
          {key === "weave" && fineHint("weave", "fabric.fineHint")}
        </div>
      ))}
    </div>
  );
}

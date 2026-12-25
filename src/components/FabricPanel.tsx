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
import styles from "./FabricPanel.module.scss";

const EFFECTS: { key: keyof FabricSettings; label: MessageKey; note: MessageKey }[] = [
  { key: "ripstop", label: "fabric.ripstop", note: "fabric.ripstopNote" },
  { key: "grid", label: "fabric.grid", note: "fabric.gridNote" },
  { key: "weave", label: "fabric.weave", note: "fabric.weaveNote" },
  { key: "fade", label: "fabric.fade", note: "fabric.fadeNote" },
  { key: "soil", label: "fabric.soil", note: "fabric.soilNote" },
];

/** これより薄く写るときに案内を出す (weaveVisibility / gridVisibility の値) */
const VISIBLE = { weave: 0.5, ripstop: 0.35 };

interface Props {
  state: AppState;
  /** 画面に出している絵の長辺 (px)。細かさが写るかの判定に使う */
  shownEdge: number;
  onChange: (patch: Partial<AppState>) => void;
}

export function FabricPanel({ state, shownEdge, onChange }: Props) {
  const { t } = useI18n();
  const { fabric } = state;
  const out = outputPx(state);
  const tile = tileSizeMm(state);
  const shown = previewSize(out.w, out.h, shownEdge);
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
    <div className={styles.panel}>
      <div className={styles.head}>
        <p className="hint">{t("fabric.hint")}</p>
        <button
          type="button"
          className="btn"
          disabled={!fabricActive(fabric)}
          onClick={() => onChange({ fabric: FABRIC_OFF })}
        >
          {t("fabric.reset")}
        </button>
      </div>
      <div className={styles.effects}>
        {EFFECTS.map(({ key, label, note }) => {
          const limits = key === "grid" ? FABRIC_LIMITS.grid : FABRIC_LIMITS.strength;
          return (
            <div key={key} className={styles.effect}>
              <label htmlFor={`fabric-${key}`}>{t(label)}</label>
              <output htmlFor={`fabric-${key}`}>
                {fabric[key]}
                {key === "grid" ? " mm" : "%"}
              </output>
              <input
                id={`fabric-${key}`}
                className="range"
                type="range"
                {...limits}
                step={key === "grid" ? 1 : 5}
                // 格子の間隔は、格子を出していないと何も変わらない
                disabled={key === "grid" && fabric.ripstop === 0}
                value={fabric[key]}
                onChange={(e) => onChange({ fabric: { ...fabric, [key]: Number(e.target.value) } })}
              />
              <p className="hint">{t(note)}</p>
              {key === "ripstop" && fineHint("ripstop", "fabric.fineGrid")}
              {key === "weave" && fineHint("weave", "fabric.fineHint")}
            </div>
          );
        })}
      </div>
    </div>
  );
}

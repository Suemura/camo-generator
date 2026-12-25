// ハイト / ノーマルマップの書き出しと設定。サイズと DPI は ExportSection の値に従う。
import { PRESETS } from "@/core/camo.js";
import { useI18n } from "@/i18n";
import { colorRole } from "@/i18n/color-roles";
import { canEncodePng } from "@/lib/png";
import { RELIEF_LIMITS, type ReliefMap, type ReliefSettings } from "@/lib/relief";
import { type AppState, effectiveHeights, effectivePalette } from "@/lib/state";
import { fromPx, outputPx } from "@/lib/units";
import styles from "./ReliefSection.module.scss";

interface Props {
  state: AppState;
  onChange: (patch: Partial<AppState>) => void;
  onExport: (map: ReliefMap) => void;
  busy: boolean;
}

export function ReliefSection({ state, onChange, onExport, busy }: Props) {
  const { t, lang } = useI18n();
  const { relief, unit, dpi } = state;
  const heights = effectiveHeights(state);
  const palette = effectivePalette(state);
  const supported = canEncodePng();
  const edgeText = `${relief.edge} px${unit !== "px" ? ` (${fromPx(relief.edge, "mm", dpi).toFixed(1)} mm)` : ""}`;
  const strengthText = `×${relief.strength.toFixed(1)}`;
  const disabled = !supported || busy || outputPx(state).over;
  const set = (patch: Partial<ReliefSettings>) => onChange({ relief: { ...relief, ...patch } });
  const { edge, strength } = RELIEF_LIMITS;
  return (
    <div className="section">
      <h2 className="sectionTitle">{t("relief.title")}</h2>
      <p className="hint">{t("relief.intro")}</p>
      <div className={styles.maps}>
        <button
          type="button"
          className="btn"
          disabled={disabled}
          title={t("relief.heightTitle")}
          onClick={() => onExport("height")}
        >
          {t("relief.height")}
        </button>
        <button
          type="button"
          className="btn"
          disabled={disabled}
          title={t("relief.normalTitle")}
          onClick={() => onExport("normal")}
        >
          {t("relief.normal")}
        </button>
      </div>
      <p className={supported ? "hint" : "hint warn"}>
        {t(supported ? "relief.colorSpace" : "relief.unsupported")}
      </p>
      <details className={styles.settings}>
        <summary>{t("relief.settings")}</summary>
        <div className={styles.body}>
          <div className="field" role="group" aria-labelledby="reliefHeights">
            <span id="reliefHeights" className="label">
              {t("relief.heights")}
            </span>
            {PRESETS[state.preset].colors.map((c, i) => (
              <label key={c.name} className={styles.slot}>
                <span className="swatch" style={{ background: palette[i] }} />
                <span className={styles.name}>{colorRole(c.name, lang)}</span>
                <input
                  className="range"
                  type="range"
                  min={0}
                  max={100}
                  value={heights[i]}
                  onChange={(e) => {
                    const next = [...heights];
                    next[i] = Number(e.target.value);
                    set({ heights: next });
                  }}
                />
                {/* 値はスライダー自体が読み上げるので、ラベルの名前に含めない (下の 2 つも同じ) */}
                <span className={`mono ${styles.value}`} aria-hidden="true">
                  {heights[i]}
                </span>
              </label>
            ))}
            <button
              type="button"
              className="btn sm"
              disabled={relief.heights === null}
              onClick={() => set({ heights: null })}
            >
              {t("relief.resetHeights")}
            </button>
          </div>
          <div className="field">
            <label className="label" htmlFor="reliefEdge">
              {t("relief.edge")}{" "}
              <span className="mono" aria-hidden="true">
                {edgeText}
              </span>
            </label>
            <input
              id="reliefEdge"
              className="range"
              type="range"
              {...edge}
              value={relief.edge}
              aria-valuetext={edgeText}
              onChange={(e) => set({ edge: Number(e.target.value) })}
            />
            <p className="hint">{t("relief.edgeHint")}</p>
          </div>
          <div className="field">
            <label className="label" htmlFor="reliefStrength">
              {t("relief.strength")}{" "}
              <span className="mono" aria-hidden="true">
                {strengthText}
              </span>{" "}
              {t("relief.normalOnly")}
            </label>
            <input
              id="reliefStrength"
              className="range"
              type="range"
              {...strength}
              value={relief.strength}
              aria-valuetext={strengthText}
              onChange={(e) => set({ strength: Number(e.target.value) })}
            />
          </div>
          <div className="field">
            <span className="label">{t("relief.y")}</span>
            <div className="row">
              <div className="seg" role="group" aria-label={t("relief.y")}>
                <button
                  type="button"
                  aria-pressed={relief.y === "gl"}
                  onClick={() => set({ y: "gl" })}
                >
                  OpenGL
                </button>
                <button
                  type="button"
                  aria-pressed={relief.y === "dx"}
                  onClick={() => set({ y: "dx" })}
                >
                  DirectX
                </button>
              </div>
            </div>
            <p className="hint">{t("relief.yHint")}</p>
          </div>
        </div>
      </details>
    </div>
  );
}

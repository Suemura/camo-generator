import { type CalibrationConfidence, PATTERN_CALIBRATION } from "@/data/pattern-calibration";
import { type MessageKey, useI18n } from "@/i18n";
import { realSize } from "@/lib/pattern-size";
import { type AppState, LIMITS } from "@/lib/state";

const LEVEL: Record<CalibrationConfidence, MessageKey> = {
  medium: "real.medium",
  low: "real.low",
};

interface Props {
  state: AppState;
  onChange: (patch: Partial<AppState>) => void;
}

/** 実寸モードの「模様を実物大にする」。未校正のプリセットでは選べず、理由を表示する */
export function RealSizeField({ state, onChange }: Props) {
  const { t } = useI18n();
  const cal = PATTERN_CALIBRATION[state.preset];
  const real = realSize(state);
  const pct = real ? Math.round(real.ratio * 100) : 100;
  return (
    <div className="field">
      <label className="toggle">
        <input
          type="checkbox"
          checked={real !== null}
          disabled={!cal}
          aria-describedby="real-size-hint"
          onChange={(e) => onChange({ realSize: e.target.checked })}
        />
        {t("real.toggle")}
      </label>
      <div id="real-size-hint" className="field">
        <p className="hint">
          {cal ? t("real.confidence", { level: t(LEVEL[cal.confidence]) }) : t("real.uncalibrated")}
        </p>
        {real && (
          <p className="hint">
            {t("real.scale", { scale: real.scale.toFixed(2) })}
            {real.cell && (
              <>
                {" "}
                {t("real.cell", {
                  mm: real.cell.mm.toFixed(2),
                  real: real.cell.realMm.toFixed(2),
                })}
              </>
            )}
          </p>
        )}
        {real && <p className="hint">{t("real.formats")}</p>}
        {pct !== 100 && (
          <p className="hint warn">
            {t("real.clamped", { pct, min: LIMITS.scale.min, max: LIMITS.scale.max })}
          </p>
        )}
        {real && !real.cells && real.scale >= LIMITS.scale.heavy && (
          <p className="hint">{t("pattern.scaleHint", { heavy: LIMITS.scale.heavy })}</p>
        )}
      </div>
    </div>
  );
}

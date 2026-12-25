import type { ReactNode } from "react";
import { PRESET_META } from "@/data/presets-meta";
import { useI18n } from "@/i18n";
import type { Format } from "@/lib/export";
import { fabricActive } from "@/lib/fabric";
import { type AppState, LIMITS, type Unit } from "@/lib/state";
import { fromPx, outputPx, PAPER_PRESETS, PX_PRESETS, toPx } from "@/lib/units";
import styles from "./ExportPanel.module.scss";

const UNITS: { key: Unit; label: string }[] = [
  { key: "px", label: "px" },
  { key: "mm", label: "mm" },
  { key: "in", label: "inch" },
];
const FORMATS: { key: Format; label: string }[] = [
  { key: "png", label: "PNG" },
  { key: "jpg", label: "JPG" },
  { key: "webp", label: "WebP" },
  { key: "svg", label: "SVG" },
];

interface Props {
  state: AppState;
  /** 書き出す 1 枚の全体像 */
  sample: ReactNode;
  /** 比率の固定。パネルを閉じても保つため呼び出し側が持つ */
  lock: boolean;
  onLock: (on: boolean) => void;
  onChange: (patch: Partial<AppState>) => void;
  onExport: (format: Format) => void;
  onCopyLink: () => void;
  onShare?: () => void;
  busy: boolean;
}

export function ExportPanel(props: Props) {
  const { state, sample, lock, onLock, onChange, onExport, onCopyLink, onShare, busy } = props;
  const { t, pick } = useI18n();
  const out = outputPx(state);
  const svgOk = PRESET_META[state.preset].svg;
  const ratio = state.w / state.h;

  const setW = (w: number) => onChange(lock ? { w, h: round(w / ratio, state.unit) } : { w });
  const setH = (h: number) => onChange(lock ? { h, w: round(h * ratio, state.unit) } : { h });

  const switchUnit = (unit: Unit) => {
    if (unit === state.unit) return;
    // 現在の出力 px を維持したまま単位を換算
    const px = outputPx(state);
    onChange({ unit, w: fromPx(px.w, unit, state.dpi), h: fromPx(px.h, unit, state.dpi) });
  };
  const setPaper = (i: number) => {
    const p = PAPER_PRESETS[i];
    if (!p) return;
    onChange(
      state.unit === "mm"
        ? { w: p.w, h: p.h }
        : {
            w: fromPx(toPx(p.w, "mm", state.dpi), "in", state.dpi),
            h: fromPx(toPx(p.h, "mm", state.dpi), "in", state.dpi),
          },
    );
  };
  const step = state.unit === "px" ? 1 : 0.1;

  return (
    <div className={styles.panel}>
      <section className={styles.size}>
        <div className={styles.head}>
          <h3>{t("export.size")}</h3>
          <div className="seg" role="group" aria-label={t("export.sizeMode")}>
            {UNITS.map((u) => (
              <button
                key={u.key}
                type="button"
                aria-pressed={state.unit === u.key}
                onClick={() => switchUnit(u.key)}
              >
                {u.label}
              </button>
            ))}
          </div>
        </div>
        <div className={styles.dims}>
          <div className={styles.sample}>{sample}</div>
          <div className="field">
            <label className="label" htmlFor="outW">
              {t("export.width")}
            </label>
            <input
              id="outW"
              className="input"
              type="number"
              step={step}
              value={state.w}
              onChange={(e) => setW(Number(e.target.value) || 1)}
            />
          </div>
          <span aria-hidden="true">×</span>
          <div className="field">
            <label className="label" htmlFor="outH">
              {t("export.height")}
            </label>
            <input
              id="outH"
              className="input"
              type="number"
              step={step}
              value={state.h}
              onChange={(e) => setH(Number(e.target.value) || 1)}
            />
          </div>
          <label className="toggle">
            <input type="checkbox" checked={lock} onChange={(e) => onLock(e.target.checked)} />
            {t("export.lockRatio")}
          </label>
        </div>
        {state.unit === "px" ? (
          <div className={styles.links}>
            {PX_PRESETS.map((p) => (
              <button
                type="button"
                key={p}
                className="link"
                aria-label={`${p} × ${p}`}
                aria-pressed={state.w === p && state.h === p}
                onClick={() => onChange({ w: p, h: p })}
              >
                {p}
              </button>
            ))}
          </div>
        ) : (
          <>
            <div className={styles.print}>
              <label className="label" htmlFor="dpi">
                DPI
              </label>
              <input
                id="dpi"
                className="input"
                type="number"
                min={LIMITS.dpi.min}
                max={LIMITS.dpi.max}
                value={state.dpi}
                onChange={(e) =>
                  onChange({
                    dpi: Math.min(
                      LIMITS.dpi.max,
                      Math.max(LIMITS.dpi.min, Number(e.target.value) || 72),
                    ),
                  })
                }
              />
              <div className={styles.links}>
                {[72, 150, 300].map((d) => (
                  <button
                    type="button"
                    key={d}
                    className="link"
                    aria-pressed={state.dpi === d}
                    onClick={() => onChange({ dpi: d })}
                  >
                    {d}
                  </button>
                ))}
              </div>
              <select
                className="select"
                aria-label={t("export.paper")}
                value=""
                onChange={(e) => setPaper(Number(e.target.value))}
              >
                <option value="">{t("export.paper")}</option>
                {PAPER_PRESETS.map((p, i) => (
                  <option key={p.label.en} value={i}>
                    {pick(p.label)}
                  </option>
                ))}
              </select>
            </div>
            <p className="hint">{t("export.outputPx", { w: out.w, h: out.h })}</p>
          </>
        )}
        {out.over && <p className="hint warn">{t("export.overMax", { max: LIMITS.px.max })}</p>}
        {Math.min(out.w, out.h) < LIMITS.px.min && (
          <p className="hint warn">{t("export.underMin", { min: LIMITS.px.min })}</p>
        )}
      </section>

      <section>
        <h3>{t("export.format")}</h3>
        <div className={styles.formats}>
          {FORMATS.map((f) => (
            <button
              key={f.key}
              type="button"
              className={`btn ${f.key === "png" ? "primary" : ""}`}
              disabled={busy || out.over || (f.key === "svg" && !svgOk)}
              onClick={() => onExport(f.key)}
            >
              {f.label}
            </button>
          ))}
        </div>
        {!svgOk && <p className="hint">{t("export.svgHint")}</p>}
        {svgOk && fabricActive(state.fabric) && (
          <p className="hint warn">{t("export.svgNoFabric")}</p>
        )}
        <label className="toggle">
          <input
            type="checkbox"
            checked={state.tileable}
            onChange={(e) => onChange({ tileable: e.target.checked })}
          />
          {t("pattern.tileable")}
        </label>
      </section>

      <section>
        <h3>{t("share.title")}</h3>
        <div className={styles.share}>
          <button type="button" className="btn" onClick={onCopyLink}>
            {t("header.copyLink")}
          </button>
          {onShare && (
            <button type="button" className="btn" disabled={busy} onClick={onShare}>
              {t("share.share")}
            </button>
          )}
        </div>
        <p className="hint">{t("share.hint")}</p>
      </section>
    </div>
  );
}

function round(v: number, unit: Unit) {
  return unit === "px" ? Math.round(v) : +v.toFixed(1);
}

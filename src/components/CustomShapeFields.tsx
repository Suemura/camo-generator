// オリジナル迷彩 (preset "custom") の形のつまみ。範囲と既定値は src/core/camo.js が正本。
import { CUSTOM_FORMS, CUSTOM_LIMITS, CUSTOM_SHAPE, type CustomForm } from "@/core/camo.js";
import { type MessageKey, useI18n } from "@/i18n";
import { type AppState, withColorCount } from "@/lib/state";

interface Props {
  state: AppState;
  onChange: (patch: Partial<AppState>) => void;
}

const FORM_LABEL: Record<CustomForm, MessageKey> = {
  organic: "custom.organic",
  angular: "custom.angular",
  digital: "custom.digital",
};
const KNOBS = [
  ["size", "custom.size"],
  ["stretch", "custom.stretch"],
  ["edge", "custom.edge"],
  ["detail", "custom.detail"],
  ["ground", "custom.ground"],
] as const satisfies readonly (readonly [keyof typeof CUSTOM_LIMITS, MessageKey])[];
const COUNTS = Array.from(
  { length: CUSTOM_LIMITS.colors[1] - CUSTOM_LIMITS.colors[0] + 1 },
  (_, i) => CUSTOM_LIMITS.colors[0] + i,
);

export function CustomShapeFields({ state, onChange }: Props) {
  const { t } = useI18n();
  const { shape } = state;
  const isDefault = (Object.keys(CUSTOM_SHAPE) as (keyof typeof CUSTOM_SHAPE)[]).every(
    (k) => shape[k] === CUSTOM_SHAPE[k],
  );
  const show = (knob: (typeof KNOBS)[number][0]) => {
    const v = shape[knob];
    if (knob !== "stretch") return String(v);
    if (v === 0) return t("custom.stretchNone");
    const x = (2 ** (Math.abs(v) / 50)).toFixed(1);
    return v > 0 ? t("custom.stretchWide", { x }) : t("custom.stretchTall", { x });
  };
  return (
    <>
      <div className="field">
        <span className="label" id="custom-form">
          {t("custom.form")}
        </span>
        <div className="row">
          <div className="seg" role="group" aria-labelledby="custom-form">
            {CUSTOM_FORMS.map((form) => (
              <button
                key={form}
                type="button"
                aria-pressed={shape.form === form}
                onClick={() => onChange({ shape: { ...shape, form } })}
              >
                {t(FORM_LABEL[form])}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="field">
        <span className="label" id="custom-colors">
          {t("custom.colors")}
        </span>
        <div className="row">
          <div className="seg mono" role="group" aria-labelledby="custom-colors">
            {COUNTS.map((n) => (
              <button
                key={n}
                type="button"
                aria-pressed={shape.colors === n}
                onClick={() => onChange(withColorCount(state, n))}
              >
                {n}
              </button>
            ))}
          </div>
        </div>
      </div>
      {KNOBS.map(([knob, label]) => (
        <div key={knob} className="field">
          <label className="label" htmlFor={`custom-${knob}`}>
            {t(label)} <span className="mono">{show(knob)}</span>
          </label>
          <input
            id={`custom-${knob}`}
            className="range"
            type="range"
            min={CUSTOM_LIMITS[knob][0]}
            max={CUSTOM_LIMITS[knob][1]}
            value={shape[knob]}
            aria-valuetext={show(knob)}
            onChange={(e) => onChange({ shape: { ...shape, [knob]: Number(e.target.value) } })}
          />
        </div>
      ))}
      <button
        type="button"
        className="btn sm"
        disabled={isDefault}
        onClick={() =>
          onChange({ ...withColorCount(state, CUSTOM_SHAPE.colors), shape: CUSTOM_SHAPE })
        }
      >
        {t("custom.reset")}
      </button>
    </>
  );
}

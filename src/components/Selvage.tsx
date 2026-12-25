// 帯: 生地の耳にあたる操作部。柄名、色、シードと大きさ、書き出しの入口を常に出す。
// 詳しい設定 (色 / 布の質感 / 書き出し) は帯の上に開くパネルに分ける。
import { type CSSProperties, type MouseEvent, useEffect, useRef, useState } from "react";
import type { Theme } from "@/app/useTheme";
import type { PresetKey } from "@/core/camo.js";
import { COUNTRY_LABEL } from "@/data/countries";
import { ERA_LABEL, PRESET_META } from "@/data/presets-meta";
import { pickOr, useI18n } from "@/i18n";
import { needsLightText, type Slot } from "@/lib/slots";
import { type AppState, LIMITS } from "@/lib/state";
import { ConfirmDialog } from "./ConfirmDialog";
import { Icon } from "./Icon";
import { PresetPickerDrawer } from "./PresetPickerDrawer";
import styles from "./Selvage.module.scss";
import { SiteLinks } from "./TopBar";

export type Panel = "color" | "fabric" | "export";
export const PANEL_ID = "panel";

interface Props {
  state: AppState;
  onChange: (patch: Partial<AppState>) => void;
  slots: Slot[];
  slot: number;
  onSlot: (i: number) => void;
  /** 色ごとの面積比。形状ができるまでは null */
  shares: number[] | null;
  panel: Panel | null;
  /** from は押したボタン。閉じたときにフォーカスを戻す先になる (Safari は押しただけではフォーカスしない) */
  onPanel: (p: Panel | null, from: HTMLElement) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

/** 「ウッドランド風 (M81)」→ 名前と括弧の中 */
function splitLabel(label: string): [string, string | null] {
  const m = label.match(/^(.*?)\s*\((.*)\)$/);
  return m ? [m[1], m[2]] : [label, null];
}

/** 文字列のおおよその幅 (全角 = 1)。柄名を 1 行に収める文字サイズの計算に使う */
const textUnits = (s: string) => [...s].reduce((n, c) => n + (c > "\u2e80" ? 1 : 0.6), 0);

export function Selvage(props: Props) {
  const { state, onChange, slots, slot, onSlot, shares, panel, onPanel } = props;
  const { t, lang, pick } = useI18n();
  const meta = PRESET_META[state.preset];
  const label = pick(meta.label);
  const [name, sub] = splitLabel(label);
  const country = pickOr(COUNTRY_LABEL[meta.country], lang, meta.country);
  // 採用年が分かる柄は年、分からない柄は年代
  const year = pick(meta.note).match(/^\d{4}(?=[〜–])/)?.[0];
  const era = year ? t("pattern.since", { year }) : pick(ERA_LABEL[meta.era]);

  const [picker, setPicker] = useState<"list" | "detail" | null>(null);
  const change = useRef<HTMLButtonElement>(null);
  const more = useRef<HTMLButtonElement>(null);
  // 閉じたら、開くときに押したボタンへフォーカスを戻す
  const closePicker = () => {
    (picker === "detail" ? more : change).current?.focus();
    setPicker(null);
  };
  const choose = (k: PresetKey) => {
    onChange({ preset: k, palette: null });
    closePicker();
  };

  const current = slots[slot];
  const opener = (p: Panel) => ({
    type: "button" as const,
    "aria-expanded": panel === p,
    "aria-controls": panel === p ? PANEL_ID : undefined,
    onClick: (e: MouseEvent<HTMLElement>) => onPanel(panel === p ? null : p, e.currentTarget),
  });

  return (
    <div className={styles.band}>
      <div className={styles.main}>
        <div className={styles.name}>
          <h1 style={{ "--units": textUnits(sub ? `${name} ${sub}` : name) } as CSSProperties}>
            {name}
            {sub && <span> {sub}</span>}
          </h1>
          <div className={styles.origin}>
            <button
              ref={change}
              type="button"
              className="btn"
              aria-haspopup="dialog"
              onClick={() => setPicker("list")}
            >
              {t("pattern.change")}
            </button>
            <span>{t("pattern.origin", { country, era })}</span>
            <button
              ref={more}
              type="button"
              className="link"
              aria-haspopup="dialog"
              aria-label={`${t("detail.more")}: ${label}`}
              onClick={() => setPicker("detail")}
            >
              {t("detail.more")}
            </button>
          </div>
        </div>

        <div className={styles.palette} role="group" aria-label={t("palette.title")}>
          <div className={styles.dots}>
            {slots.map((s, i) => (
              <button
                key={`${i}-${s.role}`}
                type="button"
                className={styles.dot}
                style={{ background: s.hex }}
                data-light={needsLightText(s.hex)}
                aria-pressed={i === slot}
                aria-label={t("palette.editSlot", {
                  n: i + 1,
                  name: s.name ?? t("palette.custom"),
                })}
                onClick={(e) => {
                  onSlot(i);
                  onPanel("color", e.currentTarget);
                }}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <div className={styles.areas} aria-hidden="true">
            {slots.map((s, i) => (
              <span
                key={`${i}-${s.role}`}
                style={{ background: s.hex, flexGrow: shares?.[i] ?? 1 }}
              />
            ))}
          </div>
          <div className={styles.selected}>
            <span>
              <b>{current.name ?? t("palette.custom")}</b> {current.hex}
            </span>
            <button className="link" {...opener("color")}>
              {panel === "color" ? t("palette.close") : t("palette.edit")}
            </button>
          </div>
        </div>

        <SeedAndScale state={state} onChange={onChange} />

        <div className={styles.actions}>
          <button className={`btn primary ${styles.export}`} {...opener("export")}>
            {panel === "export" ? t("common.close") : t("export.title")}
          </button>
          <button className="btn" {...opener("fabric")}>
            {panel === "fabric" ? t("common.close") : t("fabric.title")}
          </button>
        </div>
      </div>
      <div className={styles.pins} aria-hidden="true" />
      <nav className={styles.site} aria-label={t("header.actions")}>
        <SiteLinks theme={props.theme} onToggleTheme={props.onToggleTheme} />
      </nav>
      <PresetPickerDrawer
        open={picker !== null}
        current={state.preset}
        onPick={choose}
        initialDetail={picker === "detail" ? state.preset : null}
        onClose={closePicker}
      />
    </div>
  );
}

function SeedAndScale({ state, onChange }: Pick<Props, "state" | "onChange">) {
  const { t } = useI18n();
  const setSeed = (n: number) =>
    onChange({ seed: Math.min(LIMITS.seed.max, Math.max(0, Math.round(n))) });
  // 模様スケール: LIMITS.scale.heavy 未満はドラッグ中も即反映する。
  // heavy 以上はクイルト系の生成時間が scale² で伸び、Worker への要求は取り消せずに積み上がるため、
  // ドラッグ中はローカル値だけ動かし、離した時点で 1 回だけ確定する。heavy 未満 → 以上へ跨ぐときは
  // 確認モーダルを挟む (既に heavy 以上で使っている間は再確認しない)
  const HEAVY = LIMITS.scale.heavy;
  const [scaleDraft, setScaleDraft] = useState(state.scale);
  const [heavyPending, setHeavyPending] = useState<number | null>(null);
  useEffect(() => setScaleDraft(state.scale), [state.scale]);
  const moveScale = (v: number) => {
    setScaleDraft(v);
    if (v < HEAVY) onChange({ scale: v });
  };
  const commitScale = () => {
    if (scaleDraft < HEAVY || scaleDraft === state.scale || heavyPending !== null) return;
    if (state.scale >= HEAVY) onChange({ scale: scaleDraft });
    else setHeavyPending(scaleDraft);
  };
  return (
    <div className={styles.controls}>
      <label htmlFor="seed">{t("pattern.seed")}</label>
      <div className={styles.seed}>
        <button
          type="button"
          aria-label={t("pattern.prevSeed")}
          onClick={() => setSeed(state.seed - 1)}
        >
          −
        </button>
        <input
          id="seed"
          type="number"
          min={0}
          max={LIMITS.seed.max}
          value={state.seed}
          onChange={(e) => setSeed(Number(e.target.value) || 0)}
        />
        <button
          type="button"
          aria-label={t("pattern.nextSeed")}
          onClick={() => setSeed(state.seed + 1)}
        >
          +
        </button>
        <button
          type="button"
          aria-label={t("pattern.random")}
          title={t("pattern.random")}
          onClick={() => setSeed(Math.floor(Math.random() * 1_000_000))}
        >
          <Icon name="shuffle" />
        </button>
      </div>
      <label htmlFor="scale">{t("pattern.scale")}</label>
      <div className={styles.scale}>
        <input
          id="scale"
          className="range"
          type="range"
          min={LIMITS.scale.min}
          max={LIMITS.scale.max}
          step={0.05}
          value={scaleDraft}
          onChange={(e) => moveScale(Number(e.target.value))}
          onPointerUp={commitScale}
          onKeyUp={commitScale}
          onBlur={commitScale}
        />
        <output htmlFor="scale">×{scaleDraft.toFixed(2)}</output>
      </div>
      <ConfirmDialog
        open={heavyPending !== null}
        title={t("pattern.heavyTitle")}
        onConfirm={() => {
          if (heavyPending !== null) onChange({ scale: heavyPending });
          setHeavyPending(null);
        }}
        onCancel={() => {
          setHeavyPending(null);
          setScaleDraft(state.scale);
        }}
      >
        <p>{t("pattern.heavyBody", { scale: heavyPending?.toFixed(2) ?? "" })}</p>
        <p>{t("pattern.heavyConfirm")}</p>
      </ConfirmDialog>
    </div>
  );
}

/** 耳の刷り文字。実物の生地と同じく、同じ内容を端まで繰り返す。表記は言語によらず英語 */
export function Ticker({ state, extra }: { state: AppState; extra: string[] }) {
  const items = [
    PRESET_META[state.preset].label.en,
    `Seed ${state.seed}`,
    `Scale ${state.scale.toFixed(2)}`,
    ...(state.tileable ? ["Seamless"] : []),
    ...extra,
  ];
  return (
    <p className={styles.ticker} lang="en">
      {items.map((x) => (
        <span key={x}>{x}</span>
      ))}
      {items.map((x) => (
        <span key={x} aria-hidden="true">
          {x}
        </span>
      ))}
    </p>
  );
}

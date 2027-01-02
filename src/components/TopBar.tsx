// 布の上に置く操作。左にサイト名、右に見せ方と全体の操作
import { useEffect, useState } from "react";
import type { Theme } from "@/app/useTheme";
import { type MessageKey, useI18n } from "@/i18n";
import { JA_PATH } from "@/i18n/pages";
import { MODELS_3D, type Model3D } from "@/lib/preview3d-math";
import { parseTileCount, TILE_MAX, type TileSetting } from "@/lib/tiling";
import type { ViewMode, ViewState } from "@/lib/view";
import { PANEL_ID, type Panel } from "./Selvage";
import styles from "./TopBar.module.scss";

const MODES: { key: ViewMode; label: MessageKey; long?: MessageKey }[] = [
  { key: "fill", label: "preview.fill", long: "preview.fillLong" },
  { key: "fit", label: "preview.fit", long: "preview.fitLong" },
  { key: "tile", label: "preview.tile", long: "preview.tileLong" },
  { key: "3d", label: "preview.3d" },
];

const MODEL_LABEL: Record<Model3D, MessageKey> = {
  jacket: "preview.jacket",
  mannequin: "preview.mannequin",
  helmet: "preview.helmet",
  backpack: "preview.backpack",
  vehicle: "preview.vehicle",
  cloth: "preview.cloth",
  sphere: "preview.sphere",
};

interface Props {
  view: ViewState;
  onView: (patch: Partial<ViewState>) => void;
  onCopyLink: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  /** 入口の棚へ戻る */
  onHome: () => void;
  /** 全画面では帯が隠れるので、帯にあるパネルの入口をここに出す */
  full: boolean;
  panel: Panel | null;
  onPanel: (p: Panel | null, from: HTMLElement) => void;
}

/** 全画面で開けるパネル。書き出しは見ながら試すものではないので出さない */
const FULL_PANELS: { key: Panel; label: MessageKey }[] = [
  { key: "color", label: "palette.title" },
  { key: "fabric", label: "fabric.title" },
];

export function TopBar(props: Props) {
  const { onView } = props;
  const { mode, tiles, model } = props.view;
  const { onCopyLink, theme, onToggleTheme, onHome, full, panel, onPanel } = props;
  const { t } = useI18n();
  return (
    <header className={styles.bar} data-controls>
      <a
        href="/"
        className={styles.brand}
        onClick={(e) => {
          if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
          e.preventDefault();
          onHome();
        }}
      >
        Camo Generator
      </a>
      <div className={styles.groups}>
        {mode === "tile" && <TileControls tiles={tiles} onTiles={(tiles) => onView({ tiles })} />}
        <div className={styles.row}>
          {mode === "3d" && (
            <div
              className={`${styles.group} ${styles.second} ${styles.models}`}
              role="group"
              aria-label={t("preview.model")}
            >
              {MODELS_3D.map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={model === m}
                  onClick={() => model !== m && onView({ model: m, camera: null })}
                >
                  {t(MODEL_LABEL[m])}
                </button>
              ))}
            </div>
          )}
          <div className={styles.group} role="group" aria-label={t("preview.viewMode")}>
            {MODES.map((m) => (
              <button
                key={m.key}
                type="button"
                aria-pressed={mode === m.key}
                title={m.long && t(m.long)}
                onClick={() => onView({ mode: m.key })}
              >
                {t(m.label)}
              </button>
            ))}
          </div>
          {full && (
            <div className={styles.group} role="group" aria-label={t("preview.adjust")}>
              {FULL_PANELS.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  data-opens={p.key}
                  aria-expanded={panel === p.key}
                  aria-controls={panel === p.key ? PANEL_ID : undefined}
                  onClick={(e) => onPanel(panel === p.key ? null : p.key, e.currentTarget)}
                >
                  {t(p.label)}
                </button>
              ))}
            </div>
          )}
          <nav className={`${styles.group} ${styles.site}`} aria-label={t("header.actions")}>
            <button type="button" onClick={onCopyLink}>
              {t("header.copyLink")}
            </button>
            <SiteLinks theme={theme} onToggleTheme={onToggleTheme} />
          </nav>
        </div>
      </div>
    </header>
  );
}

/** タイリングの枚数。「自動」は画面が埋まるまで並べ、数を入れるとその枚数ちょうどを収める */
function TileControls(props: { tiles: TileSetting; onTiles: (t: TileSetting) => void }) {
  const { tiles, onTiles } = props;
  const { t } = useI18n();
  const set = (patch: Partial<TileSetting>) => onTiles({ ...tiles, auto: false, ...patch });
  return (
    <div
      className={`${styles.group} ${styles.second} ${styles.tiles}`}
      role="group"
      aria-label={t("preview.tileGrid")}
      data-auto={tiles.auto || undefined}
    >
      <button
        type="button"
        aria-pressed={tiles.auto}
        title={t("preview.tileAutoLong")}
        onClick={() => set({ auto: !tiles.auto })}
      >
        {t("preview.tileAuto")}
      </button>
      <Count
        name={t("preview.tileAcross")}
        label={t("preview.tileCols")}
        value={tiles.cols}
        onChange={(cols) => set({ cols })}
      />
      <span aria-hidden="true">×</span>
      <Count
        name={t("preview.tileDown")}
        label={t("preview.tileRows")}
        value={tiles.rows}
        onChange={(rows) => set({ rows })}
      />
    </div>
  );
}

interface CountProps {
  /** 見える短い見出し。読み上げには label を使う */
  name: string;
  label: string;
  value: number;
  onChange: (n: number) => void;
}

function Count(props: CountProps) {
  const { name, label, value, onChange } = props;
  // 打ち替える途中の空欄などはそのまま見せ、枚数として読めたときだけ反映する
  const [draft, setDraft] = useState(String(value));
  useEffect(() => setDraft(String(value)), [value]);
  const step = (d: number) => onChange(Math.min(TILE_MAX, Math.max(1, value + d)));
  return (
    <span className={styles.count}>
      <span aria-hidden="true">{name}</span>
      <button
        type="button"
        aria-label={`${label} −1`}
        aria-disabled={value <= 1}
        onClick={() => step(-1)}
      >
        −
      </button>
      <input
        type="text"
        inputMode="numeric"
        aria-label={label}
        title={`${label} (1–${TILE_MAX})`}
        value={draft}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          setDraft(e.target.value);
          const n = parseTileCount(e.target.value);
          if (n) onChange(n);
        }}
        onKeyDown={(e) => {
          const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
          if (!d) return;
          e.preventDefault();
          step(d);
        }}
        onBlur={() => setDraft(String(value))}
      />
      <button
        type="button"
        aria-label={`${label} +1`}
        aria-disabled={value >= TILE_MAX}
        onClick={() => step(1)}
      >
        +
      </button>
    </span>
  );
}

interface SiteLinksProps extends Pick<Props, "theme" | "onToggleTheme"> {
  /** 入口の棚に置く。言語ごとの URL があるのは入口だけなので、そこでは切替をリンクにする */
  entry?: boolean;
}

/** 言語・テーマ・About。広い画面では上に、狭い画面では帯の下端に置く */
export function SiteLinks({ theme, onToggleTheme, entry }: SiteLinksProps) {
  const { t, lang, setLang } = useI18n();
  const other = lang === "ja" ? "en" : "ja";
  const text = other === "ja" ? "日本語" : "EN";
  const label = t(other === "ja" ? "lang.ja" : "lang.en");
  const href = other === "ja" ? JA_PATH : "/";
  return (
    <>
      {entry ? (
        // 検索エンジンが言語違いのページを見つけられるよう、ボタンではなくリンクにする
        <a
          href={href}
          lang={other}
          hrefLang={other}
          aria-label={label}
          onClick={(e) => {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
            // 読み込み直さずに替える。選んだ柄・検索・絞り込みは URL に無く、移動すると消える
            e.preventDefault();
            window.history.replaceState(null, "", `${href}${window.location.search}`);
            setLang(other);
          }}
        >
          {text}
        </a>
      ) : (
        <button type="button" lang={other} aria-label={label} onClick={() => setLang(other)}>
          {text}
        </button>
      )}
      <button
        type="button"
        aria-label={theme === "dark" ? t("header.themeToLight") : t("header.themeToDark")}
        onClick={onToggleTheme}
      >
        {theme === "dark" ? t("header.light") : t("header.dark")}
      </button>
      <a href="/about">About</a>
    </>
  );
}

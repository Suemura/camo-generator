// 布の上に置く操作。左にサイト名、右に見せ方と全体の操作
import type { Theme } from "@/app/useTheme";
import { type MessageKey, useI18n } from "@/i18n";
import { MODELS_3D, type Model3D } from "@/lib/preview3d-math";
import type { ViewMode } from "./Preview";
import styles from "./TopBar.module.scss";

const MODES: { key: ViewMode; label: MessageKey }[] = [
  { key: "single", label: "preview.single" },
  { key: "tile", label: "preview.tile" },
  { key: "3d", label: "preview.3d" },
];

const MODEL_LABEL: Record<Model3D, MessageKey> = {
  jacket: "preview.jacket",
  mannequin: "preview.mannequin",
  helmet: "preview.helmet",
  backpack: "preview.backpack",
  cloth: "preview.cloth",
  sphere: "preview.sphere",
};

interface Props {
  mode: ViewMode;
  onMode: (m: ViewMode) => void;
  model: Model3D;
  onModel: (m: Model3D) => void;
  onCopyLink: () => void;
  theme: Theme;
  onToggleTheme: () => void;
  /** 入口の棚へ戻る */
  onHome: () => void;
}

export function TopBar(props: Props) {
  const { mode, onMode, model, onModel, onCopyLink, theme, onToggleTheme, onHome } = props;
  const { t } = useI18n();
  return (
    <header className={styles.bar}>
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
        {mode === "3d" && (
          <div
            className={`${styles.group} ${styles.models}`}
            role="group"
            aria-label={t("preview.model")}
          >
            {MODELS_3D.map((m) => (
              <button key={m} type="button" aria-pressed={model === m} onClick={() => onModel(m)}>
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
              onClick={() => onMode(m.key)}
            >
              {t(m.label)}
            </button>
          ))}
        </div>
        <nav className={`${styles.group} ${styles.site}`} aria-label={t("header.actions")}>
          <button type="button" onClick={onCopyLink}>
            {t("header.copyLink")}
          </button>
          <SiteLinks theme={theme} onToggleTheme={onToggleTheme} />
        </nav>
      </div>
    </header>
  );
}

/** 言語・テーマ・About。広い画面では上に、狭い画面では帯の下端に置く */
export function SiteLinks({ theme, onToggleTheme }: Pick<Props, "theme" | "onToggleTheme">) {
  const { t, lang, setLang } = useI18n();
  const other = lang === "ja" ? "en" : "ja";
  return (
    <>
      <button
        type="button"
        lang={other}
        aria-label={t(other === "ja" ? "lang.ja" : "lang.en")}
        onClick={() => setLang(other)}
      >
        {other === "ja" ? "日本語" : "EN"}
      </button>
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

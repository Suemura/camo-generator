// 迷彩 1 種の由来を読む画面。PresetPickerDrawer の中で一覧と入れ替えて表示する。
// ホバーに頼らないので、マウス / タッチ / キーボードで同じ操作になる。
import type { RefObject } from "react";
import type { PresetKey } from "@/core/camo.js";
import { COUNTRY_LABEL } from "@/data/countries";
import { PRESET_STORIES, relatedPresets } from "@/data/preset-stories";
import { ENV_LABEL, ERA_LABEL, PRESET_META } from "@/data/presets-meta";
import { pickOr, useI18n } from "@/i18n";
import styles from "./PresetDetail.module.scss";

interface Props {
  preset: PresetKey;
  current: PresetKey | null;
  /** 開いた迷彩の名前が読み上げられるよう、表示時に呼び出し側がフォーカスする見出し */
  headingRef: RefObject<HTMLHeadingElement | null>;
  onPick: (key: PresetKey) => void;
  /** 関連する迷彩の詳細へ移る */
  onShow: (key: PresetKey) => void;
}

export function PresetDetail({ preset, current, headingRef, onPick, onShow }: Props) {
  const { t, lang, pick } = useI18n();
  const meta = PRESET_META[preset];
  const story = PRESET_STORIES[preset];
  const related = relatedPresets(preset);
  const inUse = preset === current;
  return (
    <>
      {/* key で迷彩ごとに作り直し、関連する迷彩へ移ったときに先頭から表示する */}
      <article key={preset} className={styles.body}>
        <img
          className={styles.hero}
          src={`/thumbs/${preset}.jpg`}
          alt=""
          width={256}
          height={256}
          decoding="async"
        />
        <div className={styles.heading}>
          <h3 ref={headingRef} tabIndex={-1} className={styles.name}>
            {pick(meta.label)}
          </h3>
          <p className={styles.note}>{pick(meta.note)}</p>
        </div>
        <dl className={styles.facts}>
          <div>
            <dt>{t("detail.country")}</dt>
            <dd>{pickOr(COUNTRY_LABEL[meta.country], lang, meta.country)}</dd>
          </div>
          <div>
            <dt>{t("detail.era")}</dt>
            <dd>{pick(ERA_LABEL[meta.era])}</dd>
          </div>
          <div>
            <dt>{t("detail.env")}</dt>
            <dd>{meta.env.map((e) => pick(ENV_LABEL[e])).join(lang === "ja" ? "、" : ", ")}</dd>
          </div>
        </dl>
        <p className={styles.text}>{pick(story.summary)}</p>
        <p className={styles.text}>{pick(story.trivia)}</p>
        {related.length > 0 && (
          <section className={styles.block}>
            <h4 className={styles.blockTitle}>{t("detail.related")}</h4>
            <div className={styles.related}>
              {related.map((k) => (
                <button
                  key={k}
                  type="button"
                  className={styles.relatedItem}
                  onClick={() => onShow(k)}
                >
                  <img src={`/thumbs/${k}.jpg`} alt="" width={256} height={256} loading="lazy" />
                  <span>{pick(PRESET_META[k].label)}</span>
                </button>
              ))}
            </div>
          </section>
        )}
        <section className={styles.block}>
          <h4 className={styles.blockTitle}>{t("detail.sources")}</h4>
          <ul className={styles.sources}>
            {story.sources.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <p className={styles.note}>{t("detail.disclaimer")}</p>
        </section>
      </article>
      <button
        type="button"
        className="btn primary block"
        disabled={inUse}
        onClick={() => onPick(preset)}
      >
        {t(inUse ? "detail.inUse" : "detail.use")}
      </button>
    </>
  );
}

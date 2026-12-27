// 迷彩プリセットのピッカー: 大カテゴリ (すべて / 用途 / 国 / 系統 / 年代) をタブで切替、
// その軸のタグをチップ (数の多い国だけはプルダウン) で絞り込む。タグ未選択時はタグごとに見出しを付けてグループ表示する。
// 各カードの ⓘ から由来の説明 (PresetDetail) に切り替えられる。選択前に読み比べられるよう、選択とは別のボタンにしている。
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { PresetKey } from "@/core/camo.js";
import { COUNTRY_LABEL } from "@/data/countries";
import {
  ALL_ENVS,
  ALL_ERAS,
  ALL_PRESET_COUNTRIES,
  ENV_LABEL,
  ERA_LABEL,
  PRESET_GROUPS,
  PRESET_KEYS,
  PRESET_META,
  type PresetMeta,
} from "@/data/presets-meta";
import { type L10n, type Lang, type MessageKey, pickOr, useI18n } from "@/i18n";
import { searchPresets } from "@/lib/preset-search";
import { Icon } from "./Icon";
import { PresetDetail } from "./PresetDetail";
import styles from "./PresetPickerDrawer.module.scss";

interface Props {
  open: boolean;
  /** 使用中の迷彩。入口ではまだ決まっていないので null */
  current: PresetKey | null;
  /** 開いた直後に説明を表示する迷彩 (null なら一覧から始める) */
  initialDetail: PresetKey | null;
  onPick: (key: PresetKey) => void;
  onClose: () => void;
}

type Axis = "all" | "env" | "country" | "group" | "era";
const AXES: Axis[] = ["all", "env", "country", "group", "era"];
const AXIS_KEY: Record<Axis, MessageKey> = {
  all: "common.all",
  env: "axis.env",
  country: "axis.country",
  group: "axis.group",
  era: "axis.era",
};

const country = (code: string): L10n => COUNTRY_LABEL[code] ?? { ja: code, en: code };

/** その国の迷彩の数 */
const countIn = (code: string) => PRESET_KEYS.filter((k) => PRESET_META[k].country === code).length;

const TAGS: Record<Exclude<Axis, "all">, { key: string; label: L10n }[]> = {
  env: ALL_ENVS.map((k) => ({ key: k, label: ENV_LABEL[k] })),
  // 数の多い国から並べる (同数は一覧の順)
  country: [...ALL_PRESET_COUNTRIES]
    .sort((a, b) => countIn(b) - countIn(a))
    .map((k) => ({ key: k, label: country(k) })),
  group: PRESET_GROUPS.map((g) => ({ key: g.key, label: g.label })),
  era: ALL_ERAS.map((k) => ({ key: k, label: ERA_LABEL[k] })),
};

function hasTag(m: PresetMeta, axis: Exclude<Axis, "all">, key: string) {
  if (axis === "env") return m.env.includes(key as PresetMeta["env"][number]);
  if (axis === "country") return m.country === key;
  if (axis === "group") return m.group === key;
  return m.era === key;
}

export function PresetPickerDrawer({ open, current, initialDetail, onPick, onClose }: Props) {
  const { t, lang, pick } = useI18n();
  const [q, setQ] = useState("");
  const [axis, setAxis] = useState<Axis>("all");
  const [tag, setTag] = useState<string | null>(null);
  const [detail, setDetail] = useState<PresetKey | null>(null);
  const first = useRef<HTMLInputElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  // 説明から開くとき、切り替わる前の一覧の検索欄にフォーカスしない (モバイルでキーボードが出るため)
  const openingDetail = useRef(false);
  const list = useRef<HTMLDivElement>(null);
  // 一覧に戻ったとき、元のスクロール位置と ⓘ ボタンへ復帰するための控え
  const returnTo = useRef<{ top: number; infoId: string } | null>(null);

  // 描画前に切り替え、一覧が一瞬見えてから説明に変わるのを防ぐ
  useLayoutEffect(() => {
    returnTo.current = null;
    openingDetail.current = open && initialDetail !== null;
    setDetail(open ? initialDetail : null);
  }, [open, initialDetail]);

  useLayoutEffect(() => {
    if (!open) return;
    if (detail) {
      openingDetail.current = false;
      heading.current?.focus({ preventScroll: true });
      return;
    }
    if (openingDetail.current) return;
    const from = returnTo.current;
    returnTo.current = null;
    if (from && list.current) {
      list.current.scrollTop = from.top;
      document.getElementById(from.infoId)?.focus({ preventScroll: true });
    } else first.current?.focus();
  }, [open, detail]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      // 一覧から開いた説明は一覧へ戻し、それ以外はドロワーを閉じる
      if (detail && returnTo.current) setDetail(null);
      else onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, detail, onClose]);

  const groups = useMemo((): { key: string; label: string | null; items: PresetKey[] }[] => {
    const base = searchPresets(q);
    if (axis === "all") return [{ key: "all", label: null, items: base }];
    if (tag)
      return [
        { key: tag, label: null, items: base.filter((k) => hasTag(PRESET_META[k], axis, tag)) },
      ];
    return TAGS[axis]
      .map((tg) => ({
        key: tg.key,
        label: tg.label[lang],
        items: base.filter((k) => hasTag(PRESET_META[k], axis, tg.key)),
      }))
      .filter((g) => g.items.length);
  }, [axis, tag, q, lang]);
  // 用途は複数タグを持てるので、グループの合計ではなく実プリセット数を数える
  const total = new Set(groups.flatMap((g) => g.items)).size;

  if (!open) return null;
  return (
    <>
      <button
        type="button"
        className={styles.backdrop}
        aria-label={t("common.close")}
        onClick={onClose}
      />
      <aside
        className={styles.drawer}
        role="dialog"
        aria-modal="true"
        aria-label={
          detail ? t("picker.info", { name: pick(PRESET_META[detail].label) }) : t("picker.title")
        }
      >
        <header className={styles.head}>
          {detail ? (
            <button type="button" className="btn ghost" onClick={() => setDetail(null)}>
              {t("detail.back")}
            </button>
          ) : (
            <h2 className="sectionTitle">{t("picker.title")}</h2>
          )}
          <button
            type="button"
            className="btn ghost icon"
            onClick={onClose}
            aria-label={t("common.close")}
          >
            <Icon name="close" />
          </button>
        </header>
        {detail ? (
          <PresetDetail
            preset={detail}
            current={current}
            headingRef={heading}
            onPick={onPick}
            onShow={setDetail}
          />
        ) : (
          <>
            <input
              ref={first}
              className={`input ${styles.search}`}
              type="search"
              aria-label={t("shelf.searchLabel")}
              placeholder={t("picker.search")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <div className={`seg ${styles.axis}`} role="tablist" aria-label={t("axis.aria")}>
              {AXES.map((a) => (
                <button
                  type="button"
                  key={a}
                  role="tab"
                  aria-selected={axis === a}
                  aria-pressed={axis === a}
                  onClick={() => {
                    setAxis(a);
                    setTag(null);
                  }}
                >
                  {t(AXIS_KEY[a])}
                </button>
              ))}
            </div>
            {/* 国は数が多く、チップを並べると一覧の場所がなくなる */}
            {axis === "country" && (
              <select
                className={`select ${styles.country}`}
                aria-label={t("axis.country")}
                value={tag ?? ""}
                onChange={(e) => setTag(e.target.value || null)}
              >
                <option value="">{t("picker.allCountries")}</option>
                {TAGS.country.map((tg) => (
                  <option key={tg.key} value={tg.key}>
                    {pick(tg.label)} ({countIn(tg.key)})
                  </option>
                ))}
              </select>
            )}
            {axis !== "all" && axis !== "country" && (
              <div className={styles.chips} aria-label={t(AXIS_KEY[axis])}>
                <button
                  type="button"
                  className="chip"
                  aria-pressed={tag === null}
                  onClick={() => setTag(null)}
                >
                  {t("common.all")}
                </button>
                {TAGS[axis].map((tg) => (
                  <button
                    type="button"
                    key={tg.key}
                    className="chip"
                    aria-pressed={tag === tg.key}
                    onClick={() => setTag(tag === tg.key ? null : tg.key)}
                  >
                    {pick(tg.label)}
                  </button>
                ))}
              </div>
            )}
            <p className="hint" role="status">
              {total ? t("picker.count", { n: total }) : t("shelf.empty")}
            </p>
            <div ref={list} className={styles.list}>
              {groups.map((g) => {
                const headingId = `preset-tag-${g.key}`;
                return (
                  <section key={g.key} className={styles.group}>
                    {g.label && (
                      <h3 id={headingId} className={styles.groupTitle}>
                        {g.label} <span>{g.items.length}</span>
                      </h3>
                    )}
                    <div
                      className={styles.grid}
                      role="radiogroup"
                      aria-labelledby={g.label ? headingId : undefined}
                      aria-label={g.label ? undefined : t("picker.title")}
                    >
                      {g.items.map((k) => {
                        const m = PRESET_META[k];
                        // 用途軸では同じ迷彩が複数の見出しに出るため、見出しのキーも含めて一意にする
                        const infoId = `preset-info-${g.key}-${k}`;
                        return (
                          <div key={k} className={styles.cell}>
                            <button
                              type="button"
                              role="radio"
                              aria-checked={k === current}
                              className={`${styles.card} ${k === current ? styles.active : ""}`}
                              onClick={() => onPick(k)}
                            >
                              <img
                                className={styles.thumb}
                                src={`/thumbs/${k}.jpg`}
                                alt=""
                                width={256}
                                height={256}
                                loading="lazy"
                                decoding="async"
                              />
                              <span className={styles.cardName}>{pick(m.label)}</span>
                              <span className={styles.cardNote}>
                                {pickOr(COUNTRY_LABEL[m.country], lang as Lang, m.country)} ·{" "}
                                {pick(m.note)}
                              </span>
                            </button>
                            <button
                              id={infoId}
                              type="button"
                              className={styles.info}
                              aria-label={t("picker.info", { name: pick(m.label) })}
                              onClick={() => {
                                returnTo.current = { top: list.current?.scrollTop ?? 0, infoId };
                                setDetail(k);
                              }}
                            >
                              <span aria-hidden="true">i</span>
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </>
        )}
      </aside>
    </>
  );
}

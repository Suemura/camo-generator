// 色のパネル: 使っている色を並べ、選んだ 1 色をライブラリ・自由な色・画像から差し替える。
// 選んでも閉じない。布を見ながら続けて試せるようにするため。
import { useMemo, useState } from "react";
import type { Hue, LibraryColor } from "@/data/palette";
import { type L10n, useI18n } from "@/i18n";
import type { ColorLibrary, Slot } from "@/lib/slots";
import styles from "./ColorPanel.module.scss";

interface Props {
  /** 大きいので静的 import せず、読み込めたものを受け取る (use-color-library.ts) */
  library: ColorLibrary;
  slots: Slot[];
  slot: number;
  onSlot: (i: number) => void;
  onHex: (hex: string) => void;
  onLibrary: (c: LibraryColor) => void;
  onResetSlot: () => void;
  onResetAll: () => void;
  onExtract: () => void;
}

type Filter = "all" | Hue | "country" | "use";
const asIs = (k: string): L10n => ({ ja: k, en: k });
const tagsOf = ({ ALL_COUNTRIES, ALL_USES, COUNTRY_LABEL, USE_LABEL }: ColorLibrary) => ({
  country: ALL_COUNTRIES.map((k) => ({ key: k, label: COUNTRY_LABEL[k] ?? asIs(k) })),
  use: ALL_USES.map((k) => ({ key: k, label: USE_LABEL[k] ?? asIs(k) })),
});

const searchText = (c: LibraryColor) =>
  [c.name, c.nameEn, c.std, c.stdEn, c.code, c.codeEn, c.note, c.noteEn, c.hex]
    .join(" ")
    .toLowerCase();

/** 色見本の下に置く短い番号。規格名が長いもの (実測した迷彩名など) は番号だけにする */
function shortCode(std: string, code: string) {
  if (std === "FS 595") return `FS ${code}`;
  return std.length > 7 ? code : `${std} ${code}`;
}

export function ColorPanel(props: Props) {
  const { LIBRARY, HUE_LABEL, libraryLabel } = props.library;
  const TAGS = useMemo(() => tagsOf(props.library), [props.library]);
  const { slots, slot, onSlot, onHex, onLibrary, onResetSlot, onResetAll, onExtract } = props;
  const { t, lang, pick } = useI18n();
  const current = slots[slot];
  const nameOf = (s: Slot) => s.name ?? t("palette.custom");
  const [q, setQ] = useState("");
  // 最初は、いまの色に近い色味を出す
  const [filter, setFilter] = useState<Filter>(current.lib?.tags.hue ?? "all");
  const [tag, setTag] = useState<string>("");
  const tags = filter === "country" || filter === "use" ? TAGS[filter] : null;

  const needle = q.trim().toLowerCase();
  const items = useMemo(() => {
    // 検索中は絞り込みに関わらず全体から探す
    if (needle) return LIBRARY.filter((c) => searchText(c).includes(needle));
    if (filter === "all") return LIBRARY;
    if (filter === "country" || filter === "use")
      return LIBRARY.filter((c) => c.tags[filter].includes(tag));
    return LIBRARY.filter((c) => c.tags.hue === filter);
  }, [LIBRARY, needle, filter, tag]);

  const choose = (f: Filter) => {
    setQ("");
    setFilter(f);
    if (f === "country" || f === "use") setTag(TAGS[f][0].key);
  };
  const filters: { key: Filter; label: string }[] = [
    { key: "all", label: t("common.all") },
    ...(Object.keys(HUE_LABEL) as Hue[]).map((h) => ({ key: h, label: pick(HUE_LABEL[h]) })),
    { key: "country", label: t("axis.country") },
    { key: "use", label: t("axis.use") },
  ];

  return (
    <div className={styles.panel}>
      <div className={styles.slots}>
        {slots.map((s, i) => (
          <button
            key={`${i}-${s.role}`}
            type="button"
            className={styles.slot}
            aria-pressed={i === slot}
            aria-label={[i + 1, s.role, s.isDefault ? null : nameOf(s), s.hex]
              .filter(Boolean)
              .join(" ")}
            onClick={() => onSlot(i)}
          >
            <span className={styles.chip} style={{ background: s.hex }} />
            <span className={styles.slotName}>
              {i + 1} <span>{nameOf(s)}</span> <small>{s.hex}</small>
            </span>
          </button>
        ))}
      </div>
      <div className={styles.body}>
        <div className={styles.edit}>
          <h3>{t("palette.replace", { name: nameOf(current) })}</h3>
          <p className={styles.note}>
            {!current.isDefault && <b>{t("palette.role", { name: current.role })}</b>}
            {current.code ? `${current.code} · ${current.hex}` : current.hex}
            {current.note && <span>{current.note}</span>}
          </p>
          <div className={styles.buttons}>
            <label className={`btn ${styles.custom}`}>
              {t("palette.pickColor")}
              <input
                type="color"
                className="srOnly"
                value={current.hex}
                onChange={(e) => onHex(e.target.value)}
              />
            </label>
            <button type="button" className="btn" onClick={onExtract}>
              {t("palette.extract")}
            </button>
            <button
              type="button"
              className="btn"
              disabled={current.isDefault}
              onClick={onResetSlot}
            >
              {t("palette.resetSlot")}
            </button>
            <button
              type="button"
              className="btn"
              disabled={slots.every((s) => s.isDefault)}
              onClick={onResetAll}
            >
              {t("palette.reset")}
            </button>
          </div>
        </div>
        <div className={styles.library}>
          <div className={styles.filters}>
            <div className={styles.links} role="group" aria-label={t("library.filter")}>
              {filters.map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className="link"
                  aria-pressed={!needle && filter === f.key}
                  onClick={() => choose(f.key)}
                >
                  {f.label}
                </button>
              ))}
            </div>
            {tags && !needle && (
              <select
                className="select"
                aria-label={t(filter === "country" ? "axis.country" : "axis.use")}
                value={tag}
                onChange={(e) => setTag(e.target.value)}
              >
                {tags.map((g) => (
                  <option key={g.key} value={g.key}>
                    {pick(g.label)}
                  </option>
                ))}
              </select>
            )}
            <input
              className={`input ${styles.search}`}
              type="search"
              aria-label={t("library.title")}
              placeholder={t("library.search")}
              value={q}
              onChange={(e) => setQ(e.target.value)}
              // 文字があるときの Esc は検索の取り消し。パネルは App 側で開いたままにする
              onKeyDown={(e) => {
                if (e.key === "Escape" && !e.nativeEvent.isComposing) setQ("");
              }}
            />
          </div>
          <p className="srOnly" role="status">
            {t("library.count", { n: items.length })}
          </p>
          <ul className={styles.colors}>
            {items.map((c) => {
              const l = libraryLabel(c, lang);
              const full = `${l.name} (${l.std} ${l.code})`;
              return (
                <li key={c.id}>
                  <button
                    type="button"
                    className={styles.color}
                    title={full}
                    aria-label={full}
                    aria-pressed={c.id === current.lib?.id}
                    onClick={() => onLibrary(c)}
                  >
                    <span style={{ background: c.hex }} />
                    <span>{shortCode(l.std, l.code)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          {items.length === 0 && <p className="hint">{t("library.empty")}</p>}
        </div>
      </div>
    </div>
  );
}

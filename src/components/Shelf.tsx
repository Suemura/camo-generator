// 入口: 迷彩を採用年代の棚に積んだ反物で見せ、1 つ選んで編集画面へ進む。
// 広い画面では年代を横に並べて積み、狭い画面・タッチでは名前つきの一覧にする (Shelf.module.scss)。
import {
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Theme } from "@/app/useTheme";
import type { PresetKey } from "@/core/camo.js";
import { PRESET_STORIES } from "@/data/preset-stories";
import { ALL_ENVS, ENV_SHORT, PRESET_META, type PresetEnv } from "@/data/presets-meta";
import { useI18n } from "@/i18n";
import { drawToCanvas } from "@/lib/export";
import { generateAsync } from "@/lib/generate";
import { searchPresets } from "@/lib/preset-search";
import { useOrigin } from "@/lib/preset-text";
import { decades } from "@/lib/shelf";
import { defaultPalette } from "@/lib/state";
import { PresetPickerDrawer } from "./PresetPickerDrawer";
import styles from "./Shelf.module.scss";
import { SiteLinks } from "./TopBar";

export interface ShelfState {
  preset: PresetKey;
  env: PresetEnv | null;
  q: string;
}

interface Props {
  value: ShelfState;
  onChange: (patch: Partial<ShelfState>) => void;
  onOpen: (url: string) => void;
  theme: Theme;
  onToggleTheme: () => void;
}

const SHELF = decades();
/** 左上の説明の下に来る棚の数。残りは右上の検索の下に来る */
const LEFT = Math.ceil(SHELF.length * 0.55);
const tallest = (ds: typeof SHELF) => Math.max(1, ...ds.map((d) => d.items.length));
const LAYOUT = {
  "--cols": SHELF.length,
  "--left": LEFT,
  "--n-left": tallest(SHELF.slice(0, LEFT)),
  "--n-right": tallest(SHELF.slice(LEFT)),
} as CSSProperties;

/** サムネイルの生成条件 (tools/gen-thumbs.mjs) */
const THUMB = { w: 512, h: 512, seed: 1234, scale: 1 };
/** 棚で見た柄に近いものが編集画面に出るよう、シードを揃える */
const editUrl = (k: PresetKey) => `/?p=${k}&s=${THUMB.seed}`;
const thumb = (k: PresetKey) => `/thumbs/${k}.jpg`;

const ARROWS: Record<string, [number, number]> = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
};

/** 選んだ柄の見本。サムネイルを先に出し、同じ条件で生成し直した細かい絵を重ねる */
function Hero({ preset }: { preset: PresetKey }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState<PresetKey | null>(null);
  useEffect(() => {
    let alive = true;
    // 矢印キーで続けて選んでいる間は積まない
    const timer = setTimeout(async () => {
      try {
        const res = await generateAsync({ preset, ...THUMB, tileable: true });
        if (!alive || !canvas.current) return;
        drawToCanvas(res, defaultPalette(preset), canvas.current);
        setReady(preset);
      } catch (e) {
        if (alive) console.error(e); // サムネイルが出ているので画面はそのまま
      }
    }, 200);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [preset]);
  return (
    <div className={styles.hero}>
      <img src={thumb(preset)} alt="" width={256} height={256} />
      <canvas ref={canvas} hidden={ready !== preset} aria-hidden="true" />
    </div>
  );
}

/** 押した矢印の向きで、見た目がいちばん近い反物。積み方が画面幅で変わるので位置から探す */
function neighbor(from: HTMLElement, all: HTMLElement[], [dx, dy]: [number, number]) {
  const center = (el: HTMLElement) => {
    const r = el.getBoundingClientRect();
    return [r.left + r.width / 2, r.top + r.height / 2];
  };
  const [x, y] = center(from);
  // 1 列の一覧では左右を前後に読み替える
  if (dx && all.every((el) => Math.abs(center(el)[0] - x) < 1)) return neighbor(from, all, [0, dx]);
  let best: HTMLElement | null = null;
  let min = Number.POSITIVE_INFINITY;
  for (const el of all) {
    const [ex, ey] = center(el);
    const ahead = (ex - x) * dx + (ey - y) * dy;
    const aside = Math.abs((ex - x) * dy) + Math.abs((ey - y) * dx);
    // 上下は同じ列の中だけ。列の端で別の年代へ飛ばない
    if (dy && aside > 1) continue;
    if (ahead > 1 && ahead + aside * 4 < min) {
      min = ahead + aside * 4;
      best = el;
    }
  }
  return best;
}

// 見せ方の比較用 (?top=a / b / c)。案が決まったら 1 つに絞る
type Top = "now" | "a" | "b" | "c";
const TOP = (new URLSearchParams(window.location.search).get("top") ?? "a") as Top;
/** 3D で着せた姿の静止画。比較用に一部の柄だけ用意している */
const worn = (model: "jacket" | "vehicle", k: PresetKey) => `/top/${model}-${k}.webp`;

const TINTS = ["#d9d4c7", "#8fa3ad", "#4a6274", "#1f2d3a"];
const recolor = (k: PresetKey) => defaultPalette(k).map((_, i) => TINTS[i % TINTS.length]);
/** 同じ柄を別の色で塗った見本 */
function Recolored({ preset }: { preset: PresetKey }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const palette = recolor(preset);
  useEffect(() => {
    let alive = true;
    generateAsync({ preset, ...THUMB, tileable: true }).then(
      (res) => {
        if (alive && canvas.current) drawToCanvas(res, recolor(preset), canvas.current);
      },
      (e) => console.error(e),
    );
    return () => {
      alive = false;
    };
  }, [preset]);
  return (
    <div className={styles.recolor}>
      <canvas ref={canvas} aria-hidden="true" />
      <span className={styles.dots} aria-hidden="true">
        {[...new Set(palette)].map((c) => (
          <i key={c} style={{ background: c }} />
        ))}
      </span>
    </div>
  );
}

const ALL = SHELF.flatMap((d) => d.items);
function find(env: PresetEnv | null, q: string) {
  const found = new Set(searchPresets(q));
  return ALL.filter((k) => found.has(k) && (!env || PRESET_META[k].env.includes(env)));
}

export function Shelf({ value, onChange, onOpen, theme, onToggleTheme }: Props) {
  const { t, pick } = useI18n();
  const origin = useOrigin();
  const { preset, env, q } = value;
  const [detail, setDetail] = useState(false);
  const group = useRef<HTMLDivElement>(null);
  const more = useRef<HTMLButtonElement>(null);

  const hits = find(env, q);
  // 選んだ柄が外れたら、残った先頭を選ぶ。選んだまま押せない反物を作らないため (0 件のときだけはそのまま)
  const filter = (patch: Partial<Pick<ShelfState, "env" | "q">>) => {
    const next = { env, q, ...patch };
    const left = find(next.env, next.q);
    onChange({ ...patch, preset: left.includes(preset) ? preset : (left[0] ?? preset) });
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    const dir = ARROWS[e.key];
    if (!dir || !group.current) return;
    e.preventDefault();
    const all = [...group.current.querySelectorAll<HTMLElement>("button:enabled")];
    const to = neighbor(e.currentTarget, all, dir);
    if (!to?.dataset.preset) return;
    to.focus();
    onChange({ preset: to.dataset.preset as PresetKey });
  };
  const open = (e: MouseEvent) => {
    // 新しいタブで開く操作はブラウザに任せる
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    onOpen(editUrl(preset));
  };

  const label = pick(PRESET_META[preset].label);
  const envs: { key: PresetEnv | null; label: string }[] = [
    { key: null, label: t("common.all") },
    ...ALL_ENVS.map((k) => ({ key: k, label: pick(ENV_SHORT[k]) })),
  ];

  return (
    <div className={styles.page} data-top={TOP} style={LAYOUT}>
      {TOP === "now" ? (
        <h1 tabIndex={-1} className={styles.title}>
          {t("shelf.title")}
        </h1>
      ) : (
        <header className={styles.intro}>
          <h1 tabIndex={-1}>{t("shelf.name")}</h1>
          <p>{t(`shelf.lede.${TOP}`, { n: ALL.length })}</p>
          {TOP === "a" && <p className={styles.facts}>{t("shelf.facts")}</p>}
        </header>
      )}
      {TOP === "b" && (
        <div className={styles.worn}>
          <img src={worn("vehicle", preset)} alt={t("shelf.wornVehicle", { name: label })} />
          <img src={worn("jacket", preset)} alt={t("shelf.wornJacket", { name: label })} />
        </div>
      )}
      {TOP === "c" && (
        <ol className={styles.steps}>
          <li>
            <img className={styles.flat} src={thumb(preset)} alt="" />
            <b>{t("shelf.step1")}</b>
          </li>
          <li>
            <Recolored preset={preset} />
            <b>{t("shelf.step2")}</b>
          </li>
          <li>
            <img src={worn("jacket", preset)} alt="" />
            <b>{t("shelf.step3")}</b>
          </li>
          <li>
            <span className={styles.tiles} style={{ backgroundImage: `url(${thumb(preset)})` }} />
            <b>{t("shelf.step4")}</b>
          </li>
        </ol>
      )}
      <div className={styles.tools}>
        <input
          className={`input ${styles.search}`}
          type="search"
          aria-label={t("shelf.searchLabel")}
          placeholder={t("shelf.search")}
          value={q}
          onChange={(e) => filter({ q: e.target.value })}
        />
        <nav className={styles.site} aria-label={t("header.actions")}>
          <SiteLinks theme={theme} onToggleTheme={onToggleTheme} />
        </nav>
        <div className={styles.envs} role="group" aria-label={t("library.filter")}>
          {envs.map((e) => (
            <button
              key={e.key ?? "all"}
              type="button"
              className="link"
              aria-pressed={env === e.key}
              onClick={() => filter({ env: e.key })}
            >
              {e.label}
            </button>
          ))}
          <b role="status">{t("picker.count", { n: hits.length })}</b>
        </div>
      </div>

      <div ref={group} className={styles.decades} role="radiogroup" aria-label={t("picker.title")}>
        {SHELF.map((d) => (
          <section key={d.year} className={styles.decade}>
            <h2>{t("shelf.decade", { year: d.year })}</h2>
            {d.items.map((k) => {
              const name = pick(PRESET_META[k].label);
              return (
                <button
                  key={k}
                  type="button"
                  role="radio"
                  className={styles.item}
                  data-preset={k}
                  aria-checked={k === preset}
                  tabIndex={k === preset ? 0 : -1}
                  title={name}
                  disabled={!hits.includes(k)}
                  onClick={() => onChange({ preset: k })}
                  onKeyDown={onKeyDown}
                >
                  <span className={styles.bolt}>
                    <img
                      src={thumb(k)}
                      alt=""
                      width={256}
                      height={256}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className={styles.text}>
                    <span>{name}</span> <small>{origin(k)}</small>
                  </span>
                </button>
              );
            })}
          </section>
        ))}
        {hits.length === 0 && <p className={styles.empty}>{t("shelf.empty")}</p>}
      </div>

      <section className={styles.detail} aria-label={t("shelf.selected")}>
        <Hero preset={preset} />
        <div className={styles.about}>
          <p className={styles.origin}>{origin(preset)}</p>
          <h2>{label}</h2>
          <p className={styles.story}>{pick(PRESET_STORIES[preset].summary)}</p>
          <button
            ref={more}
            type="button"
            className={`link ${styles.more}`}
            aria-haspopup="dialog"
            aria-label={`${t("detail.more")}: ${label}`}
            onClick={() => setDetail(true)}
          >
            {t("detail.more")}
          </button>
          <a className={`btn primary ${styles.make}`} href={editUrl(preset)} onClick={open}>
            {t("shelf.make")}
          </a>
        </div>
      </section>

      <PresetPickerDrawer
        open={detail}
        current={null}
        initialDetail={preset}
        onPick={(k) => onOpen(editUrl(k))}
        onClose={() => {
          setDetail(false);
          more.current?.focus();
        }}
      />
    </div>
  );
}

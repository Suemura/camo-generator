// 履歴・お気に入り: 設定パネル上部の操作列と、右からのドロワー。
import { type RefObject, useEffect, useMemo, useRef, useState } from "react";
import { PRESET_META } from "@/data/presets-meta";
import { useI18n } from "@/i18n";
import { drawToCanvas } from "@/lib/export";
import { disposeMini, requestMini } from "@/lib/mini-preview";
import { HISTORY_LIMIT, mergeEntries, type SavedEntry } from "@/lib/saved";
import { type AppState, effectivePalette, parseState } from "@/lib/state";
import { ConfirmDialog } from "./ConfirmDialog";
import styles from "./Saved.module.scss";

interface BarProps {
  favorite: boolean;
  onFavorite: (on: boolean) => void;
  onOpen: () => void;
  open: boolean;
  trigger: RefObject<HTMLButtonElement | null>;
}

export function SavedBar({ favorite, onFavorite, onOpen, open, trigger }: BarProps) {
  const { t } = useI18n();
  return (
    <div className={`row ${styles.bar}`}>
      <button
        type="button"
        className="btn"
        aria-pressed={favorite}
        onClick={() => onFavorite(!favorite)}
      >
        <Star on={favorite} />
        {t("saved.favorite")}
      </button>
      <button
        ref={trigger}
        type="button"
        className="btn grow"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={onOpen}
      >
        {t("saved.open")}
      </button>
    </div>
  );
}

function Star({ on }: { on: boolean }) {
  return (
    <span className={on ? styles.starOn : undefined} aria-hidden="true">
      {on ? "★" : "☆"}
    </span>
  );
}

/** 表示範囲に入った行だけ生成する。生成しない・失敗した場合はプリセットのサムネイル */
function MiniPreview({ state }: { state: AppState }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    let cancel = () => {};
    let done = false;
    const io = new IntersectionObserver(([entry]) => {
      cancel();
      if (done || !entry.isIntersecting) return;
      cancel = requestMini(state, (res) => {
        done = true;
        try {
          if (!res) throw new Error("no preview");
          drawToCanvas(res, effectivePalette(state), el);
        } catch {
          setFallback(true); // 生成失敗のほか、キャッシュの色番号が今の配色に合わない場合
        }
      });
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancel();
    };
  }, [state]);
  return fallback ? (
    <img className={styles.thumb} src={`/thumbs/${state.preset}.jpg`} alt="" />
  ) : (
    <canvas ref={canvas} className={styles.thumb} aria-hidden="true" />
  );
}

type Tab = "history" | "favorites";

interface DrawerProps {
  history: SavedEntry[];
  favorites: SavedEntry[];
  persisted: boolean;
  /** 表示中の状態のクエリ */
  current: string;
  onPick: (q: string) => void;
  onFavorite: (entry: SavedEntry, on: boolean) => void;
  onRemove: (q: string) => void;
  onClear: () => void;
  onClose: () => void;
}

/** 開いている間だけマウントする */
export function SavedDrawer({
  history,
  favorites,
  persisted,
  current,
  onPick,
  onFavorite,
  onRemove,
  onClear,
  onClose,
}: DrawerProps) {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>("history");
  const [confirming, setConfirming] = useState(false);
  // お気に入りタブで ☆ に戻した行は、押し間違いを戻せるようタブを切り替えるまで残す
  const [dropped, setDropped] = useState<SavedEntry[]>([]);
  const firstTab = useRef<HTMLButtonElement>(null);
  const clearBtn = useRef<HTMLButtonElement>(null);
  const removeBtns = useRef(new Map<string, HTMLButtonElement>());

  useEffect(() => {
    firstTab.current?.focus();
    return disposeMini;
  }, []);
  useEffect(() => {
    if (confirming) return; // 確認モーダルの Escape でドロワーまで閉じない
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirming, onClose]);

  const favoriteSet = new Set(favorites.map((e) => e.q));
  const items = tab === "history" ? history : mergeEntries([favorites, dropped]);

  const select = (next: Tab) => {
    setTab(next);
    setDropped([]);
  };
  const toggle = (e: SavedEntry, on: boolean) => {
    if (tab === "favorites" && !on) setDropped((d) => [...d, e]);
    // 履歴の時刻は「最後に使った」時刻なので、お気に入りには追加した時刻を付け直す
    onFavorite(tab === "history" ? { q: e.q, t: Date.now() } : e, on);
  };
  const remove = (i: number) => {
    // 押したボタンが消えるので、次 (無ければ前) の行へフォーカスを移す
    const neighbor = items[i + 1] ?? items[i - 1];
    const target = neighbor ? removeBtns.current.get(neighbor.q) : firstTab.current;
    target?.focus();
    onRemove(items[i].q);
  };

  return (
    <>
      <button
        type="button"
        className={styles.backdrop}
        aria-label={t("common.close")}
        onClick={onClose}
      />
      <aside className={styles.drawer} role="dialog" aria-modal="true" aria-label={t("saved.open")}>
        <header className={styles.head}>
          <h2 className="sectionTitle">{t("saved.open")}</h2>
          <button
            type="button"
            className="btn ghost icon"
            onClick={onClose}
            aria-label={t("common.close")}
          >
            ✕
          </button>
        </header>
        <div className={`seg ${styles.tabs}`} role="tablist" aria-label={t("saved.open")}>
          <button
            ref={firstTab}
            type="button"
            role="tab"
            aria-selected={tab === "history"}
            aria-pressed={tab === "history"}
            onClick={() => select("history")}
          >
            {t("saved.history")} <span className="mono">{history.length}</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "favorites"}
            aria-pressed={tab === "favorites"}
            onClick={() => select("favorites")}
          >
            {t("saved.favorites")} <span className="mono">{favorites.length}</span>
          </button>
        </div>
        <p className={styles.note}>{t("saved.note", { n: HISTORY_LIMIT })}</p>
        {!persisted && (
          <p className={`${styles.note} warn`} role="status">
            {t("saved.notSaved")}
          </p>
        )}
        {items.length === 0 ? (
          <p className={styles.empty}>
            {t(tab === "history" ? "saved.emptyHistory" : "saved.emptyFavorites")}
          </p>
        ) : (
          <ul className={styles.list}>
            {items.map((e, i) => (
              <SavedRow
                key={e.q}
                q={e.q}
                position={i + 1}
                current={e.q === current}
                favorite={favoriteSet.has(e.q)}
                onPick={onPick}
                onFavorite={(on) => toggle(e, on)}
                onRemove={tab === "history" ? () => remove(i) : undefined}
                removeRef={(el) => {
                  if (el) removeBtns.current.set(e.q, el);
                  else removeBtns.current.delete(e.q);
                }}
              />
            ))}
          </ul>
        )}
        {tab === "history" && history.length > 0 && (
          <button
            ref={clearBtn}
            type="button"
            className="btn block"
            onClick={() => setConfirming(true)}
          >
            {t("saved.clear")}
          </button>
        )}
      </aside>
      <ConfirmDialog
        open={confirming}
        title={t("saved.clearTitle")}
        confirmLabel={t("saved.clearConfirm")}
        initialFocus="cancel"
        onConfirm={() => {
          setConfirming(false);
          firstTab.current?.focus();
          onClear();
        }}
        onCancel={() => {
          setConfirming(false);
          clearBtn.current?.focus();
        }}
      >
        <p>{t("saved.clearBody", { n: history.length })}</p>
      </ConfirmDialog>
    </>
  );
}

interface RowProps {
  q: string;
  position: number;
  current: boolean;
  favorite: boolean;
  onPick: (q: string) => void;
  onFavorite: (on: boolean) => void;
  onRemove?: () => void;
  removeRef: (el: HTMLButtonElement | null) => void;
}

function SavedRow({
  q,
  position,
  current,
  favorite,
  onPick,
  onFavorite,
  onRemove,
  removeRef,
}: RowProps) {
  const { t, pick } = useI18n();
  const state = useMemo(() => parseState(q), [q]);
  const name = pick(PRESET_META[state.preset].label);
  const meta = t("saved.meta", { seed: state.seed, scale: state.scale.toFixed(2) });
  const size = `${state.w}×${state.h} ${state.unit}`;
  // 配色だけが違う行も読み上げで区別できるよう、操作名に行番号を入れる
  const label = `${position}. ${name}, ${meta}, ${size}`;
  return (
    <li className={`${styles.row} ${current ? styles.current : ""}`}>
      <button
        type="button"
        className={styles.item}
        aria-current={current || undefined}
        onClick={() => onPick(q)}
      >
        <MiniPreview state={state} />
        <span className={styles.meta}>
          <span className={styles.name}>{name}</span>
          <span className={`${styles.sub} mono`}>
            <span>{meta}</span>
            <span>{size}</span>
          </span>
          <span className={styles.swatches} aria-hidden="true">
            {effectivePalette(state).map((hex, i) => (
              <span key={`${i}-${hex}`} className="swatch" style={{ background: hex }} />
            ))}
          </span>
        </span>
      </button>
      <button
        type="button"
        className="btn ghost icon"
        aria-pressed={favorite}
        aria-label={t("saved.toggleItem", { name: label })}
        onClick={() => onFavorite(!favorite)}
      >
        <Star on={favorite} />
      </button>
      {onRemove && (
        <button
          ref={removeRef}
          type="button"
          className="btn ghost icon"
          aria-label={t("saved.removeItem", { name: label })}
          onClick={onRemove}
        >
          ✕
        </button>
      )}
    </li>
  );
}

// 履歴の自動記録と、履歴・お気に入りの読み書き。保存形式と統合の規則は src/lib/saved.ts。
import { useCallback, useEffect, useRef, useState } from "react";
import { keepMinis } from "@/lib/mini-preview";
import {
  createSavedStore,
  HISTORY_LIMIT,
  isRestorable,
  mergeEntries,
  recordEntry,
  removeEntry,
  SAVED_KEY,
  type SavedEntry,
} from "@/lib/saved";

const SETTLE_MS = 2000;
const store = createSavedStore(() => window.localStorage);

const load = () => ({
  history: store.read("history").filter(isRestorable),
  favorites: store.read("favorites").filter(isRestorable),
  persisted: store.persisted("history") && store.persisted("favorites"),
});

/** @param query 現在の状態の normalizeQuery() */
export function useSaved(query: string) {
  const [lists, setLists] = useState(load);
  const reload = useCallback(() => setLists(load()), []);

  // 別タブの変更を反映する (key が null なのは localStorage.clear())
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || Object.values(SAVED_KEY).includes(e.key)) reload();
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [reload]);

  useEffect(() => {
    keepMinis(mergeEntries([lists.history, lists.favorites]).map((e) => e.q));
  }, [lists]);

  // スライダーをつかんでいる間 (止めている間も含む) は途中の値とみなす
  const sliding = useRef(false);
  useEffect(() => {
    const onDown = (e: PointerEvent) => {
      sliding.current = e.target instanceof HTMLInputElement && e.target.type === "range";
    };
    const onUp = () => {
      sliding.current = false;
    };
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, []);

  // 値が落ち着いてから記録する
  useEffect(() => {
    let timer = 0;
    const arm = () => {
      timer = window.setTimeout(() => {
        if (sliding.current) return arm();
        const now = Date.now();
        store.change("history", (items) => recordEntry(items, query, now, HISTORY_LIMIT));
        reload();
      }, SETTLE_MS);
    };
    arm();
    return () => clearTimeout(timer);
  }, [query, reload]);

  /** 戻り値: 端末に保存できたか */
  const setFavorite = useCallback(
    (entry: SavedEntry, on: boolean): boolean => {
      const ok = store.change("favorites", (items) =>
        on ? mergeEntries([items, [entry]]) : removeEntry(items, entry.q),
      );
      reload();
      return ok;
    },
    [reload],
  );
  const removeHistory = useCallback(
    (q: string) => {
      store.change("history", (items) => removeEntry(items, q));
      reload();
    },
    [reload],
  );
  const clearHistory = useCallback(() => {
    store.change("history", () => []);
    reload();
  }, [reload]);

  return { ...lists, setFavorite, removeHistory, clearHistory };
}

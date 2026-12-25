// 履歴・お気に入り: 保存するのはパーマリンクのクエリ文字列と時刻だけ。復元は URL 状態の経路 (parseState) に任せる。
// 履歴とお気に入りはキーを分ける。自動で頻繁に書く履歴の失敗・破損・競合に、お気に入りを巻き込まないため。
import { PRESET_KEYS } from "@/data/presets-meta";
import { normalizeQuery } from "./state";

export interface SavedEntry {
  /** normalizeQuery() の出力 ("?" 始まり)。同一判定のキーを兼ねる */
  q: string;
  /** 記録時刻 (epoch ms)。並び順とタブ間の統合に使う */
  t: number;
}
export type SavedKind = "history" | "favorites";

export const SAVED_VERSION = 1;
export const HISTORY_LIMIT = 50;
export const SAVED_KEY: Record<SavedKind, string> = {
  history: "camo-history",
  favorites: "camo-favorites",
};
/** 小プレビューのキャッシュ (mini-store.ts)。作り直せるので、容量が足りなければ真っ先に消す */
export const MINI_KEY = "camo-minis";
const MAX_QUERY = 512;
const MAX_TIME = 8.64e15; // Date の上限。壊れた巨大値が先頭に居座るのを防ぐ

function isEntry(x: unknown): x is SavedEntry {
  if (typeof x !== "object" || x === null) return false;
  const { q, t } = x as Record<string, unknown>;
  return (
    typeof q === "string" &&
    q.startsWith("?") &&
    q.length <= MAX_QUERY &&
    typeof t === "number" &&
    t >= 0 &&
    t < MAX_TIME
  );
}

/** 同じクエリは新しい時刻の 1 件にまとめ、新しい順に並べて上限で切る */
export function mergeEntries(lists: SavedEntry[][], limit = Number.POSITIVE_INFINITY) {
  const byQuery = new Map<string, number>();
  for (const { q, t } of lists.flat()) byQuery.set(q, Math.max(t, byQuery.get(q) ?? 0));
  return [...byQuery]
    .map(([q, t]): SavedEntry => ({ q, t }))
    .sort((a, b) => b.t - a.t)
    .slice(0, limit);
}

/** 先頭へ追加。端末の時計が戻っていても必ず先頭になるよう、既存の最新より後の時刻にする */
export function recordEntry(
  items: SavedEntry[],
  q: string,
  now: number,
  limit: number,
): SavedEntry[] {
  const newest = items.reduce((m, e) => Math.max(m, e.t), -1);
  return mergeEntries([items, [{ q, t: Math.max(now, newest + 1) }]], limit);
}

export function removeEntry(items: SavedEntry[], q: string): SavedEntry[] {
  return items.filter((e) => e.q !== q);
}

export function serializeSaved(items: SavedEntry[]): string {
  return JSON.stringify({ v: SAVED_VERSION, items });
}

/** 壊れた値は空、壊れた要素は読み飛ばす。新しい版の形式は読めないので writable: false で上書きを禁じる */
export function parseSaved(raw: string | null): { items: SavedEntry[]; writable: boolean } {
  if (raw === null) return { items: [], writable: true };
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { items: [], writable: true };
  }
  if (typeof data !== "object" || data === null) return { items: [], writable: true };
  const { v, items } = data as Record<string, unknown>;
  if (typeof v === "number" && v > SAVED_VERSION) return { items: [], writable: false };
  if (v !== SAVED_VERSION || !Array.isArray(items)) return { items: [], writable: true };
  const known = items
    .filter(isEntry)
    .map((e) => (isRestorable(e) ? { q: normalizeQuery(e.q), t: e.t } : e));
  return { items: mergeEntries([known]), writable: true };
}

/** このビルドが知らないプリセットは parseState が既定値に化けさせるので、一覧に出さない (保存値は残す) */
export function isRestorable(e: SavedEntry): boolean {
  const p = new URLSearchParams(e.q).get("p");
  return p === null || (PRESET_KEYS as string[]).includes(p);
}

type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

type Change = (items: SavedEntry[]) => SavedEntry[];

/**
 * 変更のたびに保存値を読み直してから 1 操作だけ適用して書く。手元の一覧を丸ごと書くと別タブの変更が消えるため。
 * 書けなかったときは操作そのものを溜め、読むたびに最新の保存値へ順に適用する。
 * 一覧の形で持って統合すると、和集合では表せない削除 (自タブ・別タブとも) が取り消されてしまう。
 */
export function createSavedStore(getStorage: () => StorageLike) {
  const pending: Record<SavedKind, Change[]> = { history: [], favorites: [] };

  const load = (kind: SavedKind) => {
    let disk: ReturnType<typeof parseSaved>;
    try {
      disk = parseSaved(getStorage().getItem(SAVED_KEY[kind]));
    } catch {
      disk = { items: [], writable: false };
    }
    return { ...disk, items: pending[kind].reduce((items, fn) => fn(items), disk.items) };
  };
  const write = (kind: SavedKind, items: SavedEntry[]) => {
    if (items.length) getStorage().setItem(SAVED_KEY[kind], serializeSaved(items));
    else getStorage().removeItem(SAVED_KEY[kind]);
  };

  return {
    read: (kind: SavedKind): SavedEntry[] => load(kind).items,
    /** 直近の変更まで端末に保存できているか */
    persisted: (kind: SavedKind): boolean => pending[kind].length === 0,
    /** @param fn 溜めて後から適用し直すことがあるので、時刻などは呼び出し側で確定しておく。戻り値: 端末に保存できたか */
    change(kind: SavedKind, fn: Change): boolean {
      pending[kind].push(fn);
      const { items, writable } = load(kind);
      if (!writable) return false;
      try {
        try {
          write(kind, items);
        } catch {
          getStorage().removeItem(MINI_KEY);
          write(kind, items);
        }
      } catch {
        return false; // 容量超過・private mode
      }
      pending[kind] = [];
      return true;
    },
  };
}

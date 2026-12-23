// 履歴・お気に入りの保存: 重複排除・上限・破損・別形式・保存不可・複数タブ
import { describe, expect, it } from "vitest";
import {
  createSavedStore,
  isRestorable,
  MINI_KEY,
  mergeEntries,
  parseSaved,
  recordEntry,
  removeEntry,
  SAVED_KEY,
  type SavedEntry,
  serializeSaved,
} from "../src/lib/saved";
import { DEFAULT_STATE, parseState, serializeState } from "../src/lib/state";

const e = (n: number, t = n): SavedEntry => ({ q: `?s=${n}`, t });
const qs = (items: SavedEntry[]) => items.map((x) => x.q);

function fakeStorage(init: Record<string, string> = {}) {
  const data = new Map(Object.entries(init));
  const s = {
    full: false,
    data,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (s.full) throw new DOMException("full", "QuotaExceededError");
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
  };
  return s;
}

describe("一覧の操作", () => {
  it("新しいものが先頭、同じ状態は重複せず先頭へ移る", () => {
    let items = recordEntry([], "?s=1", 1, 50);
    items = recordEntry(items, "?s=2", 2, 50);
    items = recordEntry(items, "?s=1", 3, 50);
    expect(items).toEqual([e(1, 3), e(2)]);
  });
  it("上限を超えたら古いものから捨てる", () => {
    let items: SavedEntry[] = [];
    for (let i = 0; i < 6; i++) items = recordEntry(items, `?s=${i}`, i, 4);
    expect(qs(items)).toEqual(["?s=5", "?s=4", "?s=3", "?s=2"]);
  });
  it("時計が戻っていても新しい記録が先頭になる", () => {
    expect(qs(recordEntry([e(1, 1000)], "?s=2", 5, 50))).toEqual(["?s=2", "?s=1"]);
  });
  it("統合は新しい時刻を残し、入力を変更しない", () => {
    const a = [e(1, 10), e(2, 5)];
    expect(mergeEntries([a, [e(2, 20), e(3, 1)]])).toEqual([e(2, 20), e(1, 10), e(3, 1)]);
    expect(a).toEqual([e(1, 10), e(2, 5)]);
  });
  it("個別に削除する", () => {
    expect(removeEntry([e(2), e(1)], "?s=2")).toEqual([e(1)]);
  });
});

describe("保存形式", () => {
  it("往復し、クエリは URL 状態の復元経路で元に戻る", () => {
    const s = { ...DEFAULT_STATE, preset: "marpat" as const, seed: 9, scale: 1.5, tileable: false };
    const { items, writable } = parseSaved(serializeSaved([{ q: serializeState(s), t: 1 }]));
    expect(writable).toBe(true);
    expect(parseState(items[0].q)).toEqual(s);
  });
  it.each([null, "", "{", "null", "1", "[]", '{"v":1}', '{"v":1,"items":{}}', '{"items":[]}'])(
    "壊れた値 %s は空として扱い、次の保存で上書きできる",
    (raw) => {
      expect(parseSaved(raw)).toEqual({ items: [], writable: true });
    },
  );
  it("壊れた要素だけ捨て、重複と順序も直す", () => {
    const items = [
      e(1),
      null,
      3,
      { q: "?s=2" },
      { q: "javascript:1", t: 1 },
      { q: "?s=4", t: "x" },
      { q: "?s=5", t: 1e300 },
      { q: `?${"x".repeat(600)}`, t: 1 },
      e(3, 9),
      e(1, 7),
    ];
    expect(parseSaved(JSON.stringify({ v: 1, items })).items).toEqual([e(3, 9), e(1, 7)]);
  });
  it("範囲外の値や古い表記は呼び出し後と同じクエリに揃え、重複をまとめる", () => {
    const items = [
      { q: "?s=7&w=5", t: 1 },
      { q: "?w=512&s=7", t: 2 },
      { q: "?s=7&w=10000", t: 3 },
    ];
    const parsed = parseSaved(JSON.stringify({ v: 1, items })).items;
    expect(parsed).toEqual([
      { q: "?s=7&w=8192", t: 3 },
      { q: "?s=7&w=512", t: 2 },
    ]);
    for (const { q } of parsed) expect(serializeState(parseState(q))).toBe(q);
  });
  it("知らないプリセットの項目は書き換えずに残す", () => {
    const items = [{ q: "?p=future&s=7&w=5", t: 1 }];
    expect(parseSaved(JSON.stringify({ v: 1, items })).items).toEqual(items);
  });
  it("このビルドが知らないプリセットは一覧に出さない", () => {
    expect(isRestorable({ q: "?p=future&s=1", t: 1 })).toBe(false);
    expect(isRestorable({ q: "?p=marpat&s=1", t: 1 })).toBe(true);
    expect(isRestorable(e(1))).toBe(true);
  });
});

describe("保存ストア", () => {
  const add = (n: number) => (items: SavedEntry[]) => mergeEntries([items, [e(n)]]);

  it("別タブの追加と削除を消さない", () => {
    const disk = fakeStorage();
    const a = createSavedStore(() => disk);
    const b = createSavedStore(() => disk);
    a.change("favorites", add(1));
    a.change("favorites", add(2));
    b.change("favorites", add(3));
    b.change("favorites", (i) => removeEntry(i, "?s=1"));
    a.change("favorites", add(4));
    expect(qs(a.read("favorites"))).toEqual(["?s=4", "?s=3", "?s=2"]);
  });
  it("履歴の消去・破損はお気に入りに及ばない", () => {
    const disk = fakeStorage();
    const s = createSavedStore(() => disk);
    s.change("favorites", add(1));
    s.change("history", add(1));
    s.change("history", () => []);
    expect(disk.data.has(SAVED_KEY.history)).toBe(false);
    disk.data.set(SAVED_KEY.history, "{broken");
    expect(s.read("history")).toEqual([]);
    expect(s.read("favorites")).toEqual([e(1)]);
  });
  it("容量超過の間はメモリに持ち、書けるようになったら別タブの分と統合する", () => {
    const disk = fakeStorage();
    const s = createSavedStore(() => disk);
    s.change("favorites", add(1));
    disk.full = true;
    expect(s.change("favorites", add(2))).toBe(false);
    expect(s.persisted("favorites")).toBe(false);
    expect(qs(s.read("favorites"))).toEqual(["?s=2", "?s=1"]);
    disk.full = false;
    createSavedStore(() => disk).change("favorites", add(3));
    expect(s.change("favorites", add(4))).toBe(true);
    expect(s.persisted("favorites")).toBe(true);
    expect(qs(parseSaved(disk.getItem(SAVED_KEY.favorites)).items)).toEqual([
      "?s=4",
      "?s=3",
      "?s=2",
      "?s=1",
    ]);
  });
  it("書けない間の変更は、別タブの削除も自分の削除も取り消さない", () => {
    const disk = fakeStorage();
    const a = createSavedStore(() => disk);
    a.change("favorites", add(1));
    a.change("favorites", add(2));
    disk.full = true;
    a.change("favorites", add(3));
    disk.full = false;
    createSavedStore(() => disk).change("favorites", (i) => removeEntry(i, "?s=1"));
    // 失敗したタブにも別タブの変更が見える
    expect(qs(a.read("favorites"))).toEqual(["?s=3", "?s=2"]);
    disk.full = true;
    a.change("favorites", (i) => removeEntry(i, "?s=2"));
    a.change("favorites", add(5));
    expect(qs(a.read("favorites"))).toEqual(["?s=5", "?s=3"]);
    disk.full = false;
    a.change("favorites", add(4));
    expect(qs(parseSaved(disk.getItem(SAVED_KEY.favorites)).items)).toEqual([
      "?s=5",
      "?s=4",
      "?s=3",
    ]);
  });
  it("容量が足りなければ小プレビューのキャッシュを消して本体を保存する", () => {
    const disk = fakeStorage({ [MINI_KEY]: "x".repeat(900) });
    const set = disk.setItem;
    disk.setItem = (k, v) => {
      const others = [...disk.data]
        .filter(([key]) => key !== k)
        .reduce((n, e) => n + e[1].length, 0);
      if (others + v.length > 920) throw new DOMException("full", "QuotaExceededError");
      set(k, v);
    };
    expect(createSavedStore(() => disk).change("favorites", add(1))).toBe(true);
    expect(disk.data.has(MINI_KEY)).toBe(false);
  });
  it("localStorage に触れるだけで例外になる環境でもタブ内では使える", () => {
    const s = createSavedStore(() => {
      throw new DOMException("denied", "SecurityError");
    });
    expect(s.read("history")).toEqual([]);
    expect(s.change("history", add(1))).toBe(false);
    expect(s.read("history")).toEqual([e(1)]);
    s.change("history", () => []);
    expect(s.read("history")).toEqual([]);
  });
  it("新しい版の保存値は読めなくても上書きしない", () => {
    const raw = '{"v":2,"entries":{}}';
    const disk = fakeStorage({ [SAVED_KEY.favorites]: raw });
    const s = createSavedStore(() => disk);
    expect(s.read("favorites")).toEqual([]);
    expect(s.change("favorites", add(1))).toBe(false);
    s.change("favorites", () => []);
    expect(disk.getItem(SAVED_KEY.favorites)).toBe(raw);
  });
});

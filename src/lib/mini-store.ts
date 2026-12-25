// 小プレビューの保存形式。色ではなく色インデックスを持つので、配色だけ違う項目で共有できる。
// 失っても作り直せるキャッシュなので、壊れた値・別の版は黙って捨てる。
import type { GenResult } from "@/core/camo.js";

export type Mini = Pick<GenResult, "w" | "h" | "index">;

export const MINI_EDGE = 64;
/** 合計の上限 (文字数)。localStorage の一般的な上限 (約 5M 文字) に対して十分小さく取る */
export const MINI_BUDGET = 256 * 1024;
const VERSION = 1;
const AREA = MINI_EDGE * MINI_EDGE;

/** 一覧の表示 (object-fit: cover) と同じく中央の正方形を切り出して縮小する */
export function shrink({ w, h, index }: Mini): Mini {
  const side = Math.min(w, h);
  const x0 = (w - side) / 2;
  const y0 = (h - side) / 2;
  const at = (i: number) => ((i + 0.5) * side) / MINI_EDGE;
  const out = new Uint8Array(AREA);
  for (let y = 0; y < MINI_EDGE; y++) {
    const row = Math.floor(y0 + at(y)) * w;
    for (let x = 0; x < MINI_EDGE; x++)
      out[y * MINI_EDGE + x] = index[row + Math.floor(x0 + at(x))];
  }
  return { w: MINI_EDGE, h: MINI_EDGE, index: out };
}

const bitsFor = (n: number) => Math.ceil(Math.log2(n));

/** [値の種類数 - 1, 値の表, 表の番号を必要最小のビット幅で詰めた列] を base64 にする */
export function encodeMini({ index }: Mini): string {
  const values = [...new Set(index)].sort((a, b) => a - b);
  const bits = bitsFor(values.length);
  const head = 1 + values.length;
  const bytes = new Uint8Array(head + Math.ceil((AREA * bits) / 8));
  bytes.set([values.length - 1, ...values]);
  const code = new Map(values.map((v, i) => [v, i]));
  let bit = head * 8;
  for (const v of index) {
    const c = code.get(v) ?? 0;
    for (let b = bits - 1; b >= 0; b--, bit++) bytes[bit >> 3] |= ((c >> b) & 1) << (7 - (bit & 7));
  }
  return btoa(String.fromCharCode(...bytes));
}

export function decodeMini(s: string): Mini | null {
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
  } catch {
    return null;
  }
  const n = bytes[0] + 1;
  const bits = bitsFor(n);
  if (bytes.length !== 1 + n + Math.ceil((AREA * bits) / 8)) return null;
  const index = new Uint8Array(AREA);
  let bit = (1 + n) * 8;
  for (let i = 0; i < AREA; i++) {
    let c = 0;
    for (let b = 0; b < bits; b++, bit++) c = (c << 1) | ((bytes[bit >> 3] >> (7 - (bit & 7))) & 1);
    if (c >= n) return null;
    index[i] = bytes[1 + c];
  }
  return { w: MINI_EDGE, h: MINI_EDGE, index };
}

export function parseMinis(raw: string | null): Map<string, string> {
  try {
    const { v, items } = JSON.parse(raw ?? "");
    if (v !== VERSION) return new Map();
    return new Map(
      Object.entries(items).filter((e): e is [string, string] => typeof e[1] === "string"),
    );
  } catch {
    return new Map();
  }
}

/** 一覧にある項目の分だけを新しい順に残し、上限に達したら以降 (古い方) を捨てる */
export function pickMinis(
  keys: string[],
  find: (key: string) => string | undefined,
  budget = MINI_BUDGET,
): Map<string, string> {
  const out = new Map<string, string>();
  let used = 0;
  for (const key of new Set(keys)) {
    const code = find(key);
    if (code === undefined) continue;
    used += JSON.stringify(key).length + code.length + 4; // 引用符・区切り
    if (used > budget) break;
    out.set(key, code);
  }
  return out;
}

export const serializeMinis = (minis: Map<string, string>): string =>
  JSON.stringify({ v: VERSION, items: Object.fromEntries(minis) });

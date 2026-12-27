// 色スロットの表示名と、ライブラリ色との対応

import type { LibraryColor } from "@/data/palette";
import type { Lang } from "@/i18n";
import { colorRole } from "@/i18n/color-roles";
import { PRESETS } from "@/presets/generated/presets.js";
import { type AppState, defaultPalette, effectivePalette } from "./state";

export interface Slot {
  hex: string;
  /** 柄の中での役割名 (地色、斑など) */
  role: string;
  /** 表示名: 既定色なら役割名、ライブラリ色ならその名称、それ以外は null (呼び出し側で「カスタム」) */
  name: string | null;
  /** 規格と番号。ライブラリ色のときだけ */
  code: string | null;
  note: string | null;
  lib: LibraryColor | undefined;
  isDefault: boolean;
}

/** カラーライブラリ。大きいので後から読む (use-color-library.ts) */
export type ColorLibrary = typeof import("@/data/palette");

function resolve(
  library: ColorLibrary,
  hex: string,
  id: string | undefined,
): LibraryColor | undefined {
  const byId = library.libraryById(id);
  if (byId && byId.hex.toLowerCase() === hex.toLowerCase()) return byId;
  return library.libraryByHex(hex);
}

/**
 * ids: スロット → ライブラリ id (同じ hex が複数の規格にあるときの確定用。URL には hex しか無い)
 * library: 読み込み前は null。その間は、ライブラリ色の名称と規格が付かない
 */
export function slotsOf(
  state: AppState,
  ids: (string | undefined)[],
  lang: Lang,
  library: ColorLibrary | null,
): Slot[] {
  const def = defaultPalette(state.preset);
  const roles = PRESETS[state.preset].colors.map((c) => colorRole(c.name, lang));
  return effectivePalette(state).map((hex, i) => {
    const lib = library ? resolve(library, hex, ids[i]) : undefined;
    const l = lib && library?.libraryLabel(lib, lang);
    const isDefault = hex.toLowerCase() === def[i].toLowerCase();
    return {
      hex,
      role: roles[i],
      name: isDefault ? roles[i] : l ? l.name : null,
      code: l ? `${l.std} ${l.code}` : null,
      note: l?.note ?? null,
      lib,
      isDefault,
    };
  });
}

/** 色の上に載せる文字色が白か */
export function needsLightText(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const v = Number.parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  // 白と黒でコントラスト比が等しくなる相対輝度
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 0.179;
}

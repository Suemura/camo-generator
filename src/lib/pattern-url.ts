// 編集画面の URL。柄はパスに、ほかの設定はクエリに載せる。
// SNS のクローラーは JS を実行しないので、柄ごとに別の HTML (題名・説明・画像) を返せるようパスを分ける。
// HTML はビルドで作った静的ファイル (tools/site-html.ts)。/?p=<key> の古い URL も同じ状態で開ける。
import type { Lang } from "@/i18n/types";
import { PRESETS, type PresetKey } from "@/presets/generated/presets.js";
import { type AppState, hasState, serializeState } from "./state";
import { serializeView, type ViewState } from "./view";

/** 言語は共有したときの題名と画像の説明にだけ効く。開いた人の画面はその人の言語で出る (public/theme.js) */
export const patternPath = (key: PresetKey, lang: Lang) => `${lang === "ja" ? "/ja" : ""}/p/${key}`;

export function presetFromPath(pathname: string): PresetKey | null {
  const key = /^(?:\/ja)?\/p\/([a-z0-9_]+)\/?$/.exec(pathname)?.[1];
  return key && Object.hasOwn(PRESETS, key) ? (key as PresetKey) : null;
}

/** 編集画面で開く URL か */
export const isEditUrl = ({ pathname, search }: Pick<Location, "pathname" | "search">) =>
  presetFromPath(pathname) !== null || hasState(search);

export function editUrl(state: AppState, view: ViewState, lang: Lang): string {
  const q = [serializeState(state), serializeView(view)].filter(Boolean).join("&");
  return `${patternPath(state.preset, lang)}?${q}`;
}

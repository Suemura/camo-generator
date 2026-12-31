// URL ⇄ 状態の 1 本道。変更は replaceState で即時反映 (履歴は汚さない)。
import { useCallback, useEffect, useState } from "react";
import type { Lang } from "@/i18n";
import { editUrl, isEditUrl, presetFromPath } from "@/lib/pattern-url";
import { type AppState, parseState } from "@/lib/state";
import { parseView, type ViewState } from "@/lib/view";

// 初回アクセスでシード未指定なら毎回違う模様を見せる
const readState = () =>
  parseState(
    window.location.search,
    Math.floor(Math.random() * 1_000_000),
    presetFromPath(window.location.pathname),
  );
const readView = () => parseView(window.location.search);

export function useUrlState(lang: Lang) {
  const [state, setState] = useState<AppState>(readState);
  const [view, setView] = useState<ViewState>(readView);

  useEffect(() => {
    const next = editUrl(state, view, lang);
    if (next !== `${window.location.pathname}${window.location.search}`) {
      window.history.replaceState(null, "", next);
    }
  }, [state, view, lang]);

  useEffect(() => {
    const onPop = () => {
      // 入口へ戻ったときはこの画面ごと閉じる (App)。ここで既定値を URL に書くと入口に戻れなくなる
      if (!isEditUrl(window.location)) return;
      setState(readState());
      setView(readView());
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const update = useCallback((patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)) => {
    setState((s) => ({ ...s, ...(typeof patch === "function" ? patch(s) : patch) }));
  }, []);
  const updateView = useCallback(
    (patch: Partial<ViewState>) => setView((v) => ({ ...v, ...patch })),
    [],
  );

  return { state, update, view, updateView };
}

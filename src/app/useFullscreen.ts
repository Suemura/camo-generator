import { type RefObject, useCallback, useEffect, useState } from "react";

/** 操作が止まってから、布の上の操作部を隠すまで (ms) */
const IDLE_MS = 3000;

/**
 * 全画面モード。ブラウザの全画面表示を使えない環境 (iPhone の Safari など) でも、
 * 帯を隠して布を広げるところまでは同じにする。そのため表示の正本は Fullscreen API ではなく full に置く。
 */
export function useFullscreen() {
  const [full, setFull] = useState(false);

  const toggle = useCallback(() => {
    if (full) {
      setFull(false);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      return;
    }
    setFull(true);
    // 通知やダイアログも見えるよう、布だけでなくページ全体を広げる
    document.documentElement.requestFullscreen?.().catch(() => {});
  }, [full]);

  useEffect(() => {
    if (!full) return;
    // ブラウザ側の操作 (Esc など) で抜けたときも帯を戻す
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    // ブラウザの全画面でないときの Esc はページに届く
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !e.isComposing && !document.fullscreenElement) setFull(false);
    };
    document.addEventListener("fullscreenchange", onChange);
    window.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("fullscreenchange", onChange);
      window.removeEventListener("keydown", onKey);
    };
  }, [full]);

  // 「戻る」で棚へ移ったとき
  useEffect(
    () => () => {
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    },
    [],
  );

  return { full, toggle };
}

/** 全画面の間、操作が止まっているか。キーボードで操作部を選んでいる間は止まったとみなさない */
export function useIdle(root: RefObject<HTMLElement | null>, active: boolean): boolean {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (!active) return;
    let timer = 0;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (root.current?.querySelector("[data-controls]:is(:focus-visible, :has(:focus-visible))"))
          wake();
        else setIdle(true);
      }, IDLE_MS);
    };
    // 指では触れた時点で出さない。出すと、同じ指が離れたときに現れたボタンを押してしまう。
    // 布を回している間も隠したままになり、軽く叩いたとき (click) だけ出る
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "touch") wake();
    };
    wake();
    window.addEventListener("pointermove", onMove);
    window.addEventListener("click", wake, true);
    window.addEventListener("keydown", wake, true);
    return () => {
      clearTimeout(timer);
      setIdle(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", wake, true);
      window.removeEventListener("keydown", wake, true);
    };
  }, [active, root]);

  return idle;
}

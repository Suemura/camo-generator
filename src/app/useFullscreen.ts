import { type RefObject, useCallback, useEffect, useRef, useState } from "react";

/** 操作が止まってから、布の上の操作部を隠すまで (ms) */
const IDLE_MS = 3000;

/** Esc を先に使う相手がいるか。重なったダイアログと、文字の入った検索欄 (ColorPanel) は自分で Esc を受ける */
export function escTaken(e: KeyboardEvent): boolean {
  const el = e.target;
  return (
    document.querySelector('[aria-modal="true"]') !== null ||
    (el instanceof HTMLInputElement && el.type === "search" && el.value !== "")
  );
}

/**
 * 全画面モード。ブラウザの全画面表示を使えない環境 (iPhone の Safari など) でも、
 * 帯を隠して布を広げるところまでは同じにする。そのため表示の正本は Fullscreen API ではなく full に置く。
 */
export function useFullscreen() {
  const [full, setFull] = useState(false);
  // ブラウザの全画面は遅れて切り替わる。待つ間に気が変わっても、最後に望んだ状態へ合わせる
  const want = useRef(false);
  const pending = useRef(false);

  const set = useCallback((on: boolean) => {
    want.current = on;
    setFull(on);
  }, []);
  const settle = useCallback(() => {
    if (pending.current) return;
    if (!document.fullscreenElement) set(false);
    else if (!want.current) document.exitFullscreen().catch(() => {});
  }, [set]);

  const toggle = useCallback(() => {
    if (want.current) {
      set(false);
      if (document.fullscreenElement) settle();
      return;
    }
    set(true);
    // 通知やダイアログも見えるよう、布だけでなくページ全体を広げる
    const request = document.documentElement.requestFullscreen?.();
    if (!request) return;
    pending.current = true;
    request.then(
      () => {
        pending.current = false;
        settle();
      },
      () => {
        pending.current = false; // 断られたら、ページ内で広げたままにする
      },
    );
  }, [set, settle]);

  useEffect(() => {
    // ブラウザ側の操作 (Esc など) で抜けたときも帯を戻す
    document.addEventListener("fullscreenchange", settle);
    return () => {
      document.removeEventListener("fullscreenchange", settle);
      // 「戻る」で棚へ移ったとき
      want.current = false;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [settle]);

  useEffect(() => {
    if (!full) return;
    // ブラウザの全画面でないときの Esc はページに届く
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing || document.fullscreenElement) return;
      if (escTaken(e)) return;
      // 同じ Esc でパネルまで閉じない (App の keydown)
      e.stopImmediatePropagation();
      set(false);
    };
    // ダイアログや検索欄が Esc を処理して閉じる前に判定するため、capture で受ける
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [full, set]);

  return { full, toggle };
}

/** 全画面の間、操作が止まっているか。キーボードで操作部を選んでいる間は止まったとみなさない */
export function useIdle(root: RefObject<HTMLElement | null>, active: boolean): boolean {
  const [idle, setIdle] = useState(false);

  useEffect(() => {
    if (!active) return;
    let timer = 0;
    let hidden = false;
    const wake = () => {
      hidden = false;
      setIdle(false);
      clearTimeout(timer);
      timer = window.setTimeout(() => {
        const el = root.current;
        if (el?.querySelector("[data-controls]:is(:focus-visible, :has(:focus-visible))")) wake();
        else {
          hidden = true;
          setIdle(true);
        }
      }, IDLE_MS);
    };
    // パネルで調整している間は布に触れていない。布の上の操作部は出さず、変化が見えるようにする
    const inPanel = (e: Event) => e.target instanceof Element && !!e.target.closest("[data-quiet]");
    const onOther = (e: Event) => {
      if (!inPanel(e)) wake();
    };
    // 指では、隠れている間に触れても出さない。出すと、同じ指が離れたときに現れたボタンを押してしまう。
    // 布を回している間も隠したままになり、軽く叩いたとき (click) だけ出る
    const onPointer = (e: PointerEvent) => {
      if (inPanel(e)) return;
      if (e.pointerType !== "touch" || !hidden) wake();
    };
    // 横に送れる操作部は、送っている間 pointermove が来ない
    const onScroll = (e: Event) => {
      if (!hidden && !inPanel(e)) wake();
    };
    wake();
    const ctrl = new AbortController();
    const opt = { capture: true, passive: true, signal: ctrl.signal };
    window.addEventListener("pointerdown", onPointer, opt);
    window.addEventListener("pointermove", onPointer, opt);
    window.addEventListener("scroll", onScroll, opt);
    for (const type of ["click", "keydown", "focusin"]) window.addEventListener(type, onOther, opt);
    return () => {
      clearTimeout(timer);
      setIdle(false);
      ctrl.abort();
    };
  }, [active, root]);

  return idle;
}

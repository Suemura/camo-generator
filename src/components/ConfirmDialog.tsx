// 汎用の確認モーダル。開いたら「続ける」(取り消せない操作は initialFocus で「キャンセル」) にフォーカスし、Escape / 背景クリックはキャンセル扱い
import { type ReactNode, useEffect, useRef } from "react";
import { useI18n } from "@/i18n";
import styles from "./ConfirmDialog.module.scss";

interface Props {
  open: boolean;
  title: string;
  children: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  initialFocus?: "confirm" | "cancel";
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel,
  initialFocus = "confirm",
  onConfirm,
  onCancel,
}: Props) {
  const { t } = useI18n();
  const initialBtn = useRef<HTMLButtonElement>(null);
  // フォーカスは開いたときの 1 回だけ。onCancel が変わるたびに戻すと、選んだボタンが勝手に変わる
  useEffect(() => {
    if (open) initialBtn.current?.focus();
  }, [open]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onCancel();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <>
      <button
        type="button"
        className={styles.backdrop}
        aria-label={t("common.close")}
        onClick={onCancel}
      />
      <div
        className={styles.dialog}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
      >
        <h2 id="confirm-title" className="sectionTitle">
          {title}
        </h2>
        <div id="confirm-body" className={styles.body}>
          {children}
        </div>
        <div className={styles.foot}>
          <button
            ref={initialFocus === "cancel" ? initialBtn : undefined}
            type="button"
            className="btn"
            onClick={onCancel}
          >
            {cancelLabel ?? t("common.cancel")}
          </button>
          <button
            ref={initialFocus === "confirm" ? initialBtn : undefined}
            type="button"
            className="btn primary"
            onClick={onConfirm}
          >
            {confirmLabel ?? t("confirm.continue")}
          </button>
        </div>
      </div>
    </>
  );
}

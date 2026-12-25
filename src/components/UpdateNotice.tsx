// 新しい版の案内。作業中に勝手に切り替えず、利用者が選んだときだけ再読み込みする。
import { type FocusEvent, useEffect, useRef, useState } from "react";
import { useI18n } from "@/i18n";
import { watchUpdate } from "@/lib/pwa";
import styles from "./UpdateNotice.module.scss";

interface Props {
  /** 最初の画面が出そろったら解決する。待つものが無い画面では省く */
  firstView?: Promise<unknown>;
}

export function UpdateNotice({ firstView }: Props) {
  const { t } = useI18n();
  const [apply, setApply] = useState<(() => void) | null>(null);
  useEffect(() => watchUpdate((fn) => setApply(() => fn), firstView), [firstView]);
  // 案内を閉じたら、案内へ来る前の場所へフォーカスを戻す (ボタンごと消えて先頭に戻るのを防ぐ)
  const cameFrom = useRef<HTMLElement | null>(null);
  const onFocus = (e: FocusEvent<HTMLElement>) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    cameFrom.current = e.relatedTarget as HTMLElement | null;
  };
  const later = () => {
    setApply(null);
    cameFrom.current?.focus();
  };
  return (
    <div className={styles.region} role="status" onFocus={onFocus}>
      {apply && (
        <div className={styles.notice}>
          <p className={styles.text}>{t("update.ready")}</p>
          <div className={styles.actions}>
            <button type="button" className="btn ghost" onClick={later}>
              {t("update.later")}
            </button>
            <button type="button" className="btn primary" onClick={apply}>
              {t("update.apply")}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

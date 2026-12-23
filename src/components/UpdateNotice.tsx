// 新しい版の案内。作業中に勝手に切り替えず、利用者が選んだときだけ再読み込みする。
import { useEffect, useState } from "react";
import { useI18n } from "@/i18n";
import { watchUpdate } from "@/lib/pwa";
import styles from "./UpdateNotice.module.scss";

export function UpdateNotice() {
  const { t } = useI18n();
  const [apply, setApply] = useState<(() => void) | null>(null);
  useEffect(() => watchUpdate((fn) => setApply(() => fn)), []);
  return (
    <div className={styles.region} role="status">
      {apply && (
        <div className={styles.notice}>
          <p className={styles.text}>{t("update.ready")}</p>
          <div className={styles.actions}>
            <button type="button" className="btn ghost" onClick={() => setApply(null)}>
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

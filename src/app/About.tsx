// About ページのシェル。上部バー (戻るリンク + 言語切替) を持ち、本文は言語ごとの AboutJa / AboutEn に委ねる。

import { useEffect } from "react";
import { LangSwitch } from "@/components/LangSwitch";
import { useI18n } from "@/i18n";
import styles from "./About.module.scss";
import { AboutEn } from "./AboutEn";
import { AboutJa } from "./AboutJa";

export function About() {
  const { lang } = useI18n();
  // 本文は読み込み後に描くので、ブラウザ任せでは #terms の位置へ移動しない
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (id) document.getElementById(id)?.scrollIntoView();
  }, []);
  return (
    <main className={styles.about}>
      <div className={styles.bar}>
        <a href="/" className="btn ghost sm">
          {lang === "en" ? "← Back to generator" : "← ジェネレータへ戻る"}
        </a>
        <LangSwitch />
      </div>
      {lang === "en" ? <AboutEn /> : <AboutJa />}
    </main>
  );
}

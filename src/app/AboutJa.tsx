// About ページ本文 (日本語)。上部バー (戻る + 言語切替) は About.tsx が持つ。
import styles from "./About.module.scss";
import { CREDITS, LINKS } from "./about-links";

export function AboutJa() {
  return (
    <>
      <h1>About</h1>
      <p>
        Camo Generator
        は迷彩模様をブラウザ内で計算生成するツールです。シード値で同じ模様を再現でき、色・サイズを自由に変えて
        PNG / JPG / WebP / SVG に書き出せます。
      </p>

      <h2 id="terms">利用条件</h2>
      <p>
        作った画像は、個人・商用を問わず無料で使えます。クレジットは不要です。ただし、陸自迷彩 2
        型・DPM・デザート DPM・TAZ 83
        は、元の写真のライセンスにより、公開・配布するときに出典の表示が必要です。必要な表示は、柄を選んで「書き出す」を開くとコピーできます。
      </p>
      <p>柄の名称や図案には、第三者の商標などの権利が残る場合があります。</p>

      <h2>商標について</h2>
      <p>
        MARPAT、MultiCam
        などの名称は各権利者の商標です。本ツールの各プリセットは実物の「設計言語」を参考にした
        <strong>〜風</strong>
        の生成であり、公式図案の複製ではありません。生成物の利用は各自の責任で行ってください。
      </p>

      <h2>プライバシー</h2>
      <p>
        生成・書き出し・画像からのパレット抽出はすべてお使いのブラウザ内で完結し、画像や設定がサーバーへ送信されることはありません。共有
        URL に含まれるのはパターン・シード・色・サイズの数値のみです。
      </p>

      <h2>3D プレビューのアセット</h2>
      <p>
        「3D」表示モードで使う布地の質感マップと屋外の背景写真は CC0 (パブリックドメイン相当)
        です。モデルとスタジオの照明はこのプロジェクトで制作したものです。
      </p>
      <ul className={styles.credits}>
        <li>
          布地の normal / roughness: <em>{CREDITS.fabric036Title}</em> —{" "}
          <a href={LINKS.ambientCgFabric036}>{CREDITS.ambientCg}</a> (CC0)
        </li>
        <li>
          背景 (森 / 砂漠 / 雪 / 海): <a href={LINKS.polyHavenForest}>{CREDITS.forestTitle}</a> /{" "}
          <a href={LINKS.polyHavenDesert}>{CREDITS.desertTitle}</a> /{" "}
          <a href={LINKS.polyHavenSnow}>{CREDITS.snowTitle}</a> /{" "}
          <a href={LINKS.polyHavenSea}>{CREDITS.seaTitle}</a> — {CREDITS.forestAuthor} /{" "}
          {CREDITS.desertAuthor} / {CREDITS.snowAuthor} / {CREDITS.seaAuthor}, {CREDITS.polyHaven}{" "}
          (CC0)
        </li>
        <li>
          3D 描画は <a href={LINKS.threeJs}>{CREDITS.threeJs}</a> (MIT)
        </li>
      </ul>

      <h2>アルゴリズムの出典</h2>
      <ul>
        <li>M81 ソースマップは米政府図案 (パブリックドメイン) のインデックス化データ</li>
        <li>
          陸自迷彩 2 型のソースマップは{" "}
          <a href={LINKS.wikimediaJgsdfType2}>{CREDITS.jgsdfType2FileTitle}</a> (
          {CREDITS.jgsdfType2Photographer} 撮影、<a href={LINKS.ccBy30}>CC BY 3.0</a>)
          のインデックス化データ
        </li>
        <li>
          DPM / デザート DPM のソースマップは{" "}
          <a href={LINKS.wikimediaDpm}>{CREDITS.dpmFileTitle}</a> ({CREDITS.dpmPhotographer}{" "}
          撮影、UK MOD) のインデックス化データ。<a href={LINKS.ogl10}>{CREDITS.oglNotice}</a>
        </li>
        <li>
          TAZ 83 のソースマップは <a href={LINKS.wikimediaTaz83}>{CREDITS.taz83FileTitle}</a> (
          {CREDITS.taz83Photographer} 撮影、<a href={LINKS.ccBy20}>CC BY 2.0</a>)
          の布地をつなぎ合わせたインデックス化データ
        </li>
        <li>
          ABU のソースマップは <a href={LINKS.wikimediaAbu}>{CREDITS.abuFileTitle}</a> (
          {CREDITS.abuPhotographer} 撮影、パブリックドメイン) のインデックス化データ
        </li>
        <li>
          クイルト方式は Efros &amp; Freeman (2001) Image Quilting
          の考え方を有機輪郭パッチに拡張したもの
        </li>
        <li>
          一部の探索実装は <a href={LINKS.camogen}>{CREDITS.camogen}</a> (MIT)
          のアルゴリズムを参考にした
        </li>
      </ul>

      <h2>カラーライブラリの出典</h2>
      <p>
        FS 595 / RAL / BS 381C / RLM 等の規格色の sRGB 値は、GSA 公開の FED-STD-595C
        測色データの変換値および各規格の公開チャートに基づきます。模型塗料の品番は参考情報としてのみ併記しています。詳細はリポジトリの{" "}
        <span>{CREDITS.paletteSourcesDoc}</span> を参照してください。
      </p>

      <h2>デザイン</h2>
      <p>
        フォントは <a href={LINKS.murecho}>{CREDITS.murecho}</a> と{" "}
        <a href={LINKS.shippori}>{CREDITS.shippori}</a> (SIL OFL、自前配信) です。
      </p>

      <h2>ソースコード</h2>
      <p>
        <a href={LINKS.repository}>GitHub</a> で公開しています。
      </p>
    </>
  );
}

import { AUSCAM_PATTERN } from '../_shared/auscam.js';

export default {
  // オーストラリア DPCU (Auscam / 通称ヘリーテディー、1980 年代〜)。実物の特徴:
  //   - 5 色。サンド地に、ミッドグリーン / オレンジブラウン / ミッドブラウン / ダークグリーンの
  //     斑が「互いに離れて」置かれる。斑は M81 より小ぶりで丸く、輪郭の入り組みが浅い
  //     → クイルトは局所形状 = ソース図案そのものなので、この丸みと斑の孤立配置は
  //       専用ソース図案 (auscamsrc、5 値) が担う。パラメータでは作れない
  //   - Issue #27 の「パッチ密度を下げて地色を残す」案は現行の genQuilt では効かない:
  //     v17 以降ベースを敷かず全面をパッチで被覆する設計なので、patchR は継ぎ目の頻度しか
  //     決めない。地色比を決めるのはソース図案の面積比 (frac) と面積比フィードバック
  //   - オレンジブラウンの小斑が識別性の核 (jelly bean の由来)。5 色目が平滑化・欠片除去で
  //     消えないよう genQuilt は P.frac.length を色数として全経路に通している
  name: 'オーストラリア DPCU 風', kind: 'quilt', ref: 'auscam', ...AUSCAM_PATTERN,
  // 実測: node tools/extract-palette.mjs refs/auscam.jpg 5 --core --flatten=60
  // (--core = 領域内部の中央値。斑の輪郭が滲んだ写真なので素の重心だと混色に引かれる。
  //  --flatten は 256px 縮小後の px なので、640px でソースマップに使った 120 と相対値が揃う)
  // 参照写真は全体が青寄りに転んでおり、ダークグリーンが青緑 (#2d4d57) として出る。
  // 感覚で補正せず実測値のまま採用している (docs/01-tech-verification.md「参照画像とパレット実測」)
  colors: [
    {name:'サンド',        hex:'#a8a996'},
    {name:'ミッドグリーン',  hex:'#769b65'},
    {name:'オレンジブラウン', hex:'#a87c4f'},
    {name:'ミッドブラウン',  hex:'#765d3e'},
    {name:'ダークグリーン',  hex:'#2d4d57'},
  ],
};

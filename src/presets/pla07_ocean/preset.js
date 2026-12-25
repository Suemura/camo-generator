import { PLA07_OCEAN_LAYERS, PLA07_OCEAN_SPECKLE } from '../_shared/pla07.js';

export default {
  // 07 式 海洋迷彩 (中国海軍陸戦隊)。07 式ファミリーだが通用型 (pla07) の配色替えではない。
  // 実物の特徴 (refs/private/pla07_ocean.jpg = 制服写真、面積比は Skjoldbro スウォッチの実測 49 / 26 / 14 / 11%):
  //   - ブルーが地色 (約 半分) で、明色が地になっていない → NWU Type I と同じく index 0 を地色に割り当てる
  //   - ホワイトグレーの大きな塊とオリーブグリーンの塊が互いに独立して地に散る。
  //     通用型では黒が緑の内側に落ちるが、海洋型では緑は白の内側には現れない
  //     → 白と緑を別々に eat: [0] で成長させ、seedNear で連鎖させない
  //   - グリーンは塊の数が白の約 3 倍 (512px 換算で 283 vs 88 成分) で個々は小さい → min/max を白の 1/10〜1/7 に絞る
  //   - タンは最小面積で数が少なく (25 成分) 中程度の塊。白の縁に重なって地へはみ出す
  //     → eat: [0,1] / seedNear: 1 で白に寄せる
  //   - ピクセル粒度は 07 式共通 → cell 5 (通用型と同じ)。スペックルも通用型と同等に留める
  name: '07 式 海洋迷彩 (中国海軍)', kind: 'growth', ref: 'pla07_ocean',
  cell: 5, growDither: 1,
  layers: PLA07_OCEAN_LAYERS, growSpeckle: PLA07_OCEAN_SPECKLE,
  // 実測: 制服写真 3 枚 (Commons PD、2013 Harbin / 2014 Haikou / 2016 Hengshui) の順光部を色相ゲートで版ごとに集め、
  // 露出が飽和していない 2016 Hengshui (ヘルメットカバー + 胸ポケット) の中央値を採った。
  // 初版は 2013 Harbin の白飛びした 1 枚から測っており、ブルーが明るく紫寄り (#6699bc)、タンが灰寄りになっていた
  // (docs/01-tech-verification.md「参照画像とパレット実測」)。k-means は小面積の緑を青の影と混ぜるため使わない
  colors: [
    {name:'ブルー',        hex:'#5a7f95'},
    {name:'ホワイトグレー', hex:'#cdd2d8'},
    {name:'オリーブグリーン', hex:'#707b6d'},
    {name:'タン',          hex:'#c3b388'},
  ],
};

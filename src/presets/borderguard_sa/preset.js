export default {
  // サウジアラビア国境警備隊の、灰色を基調にした 6 色デザート。実物の特徴:
  //   - 桃色がかったベージュの地に、灰褐色の大きな塊と、青みの灰の塊が寄り添う。輪郭はゆるく曲がり、太い腕を出す
  //   - 塊の上に、黒い縁の付いた白い小石が数個から十数個ずつ群れて散る。小石は米軍の 6 色デザート (dbdu) より細かい
  // → 塊は dbdu の図案 (dcu) より丸く腕が太いので共有せず、genLayered の limb で描き、小石だけ同じ chips 層を使う
  // 参照は権利表記の無い布地写真 (Camopedia) なので、目視比較と実測にだけ使い、ソース図案は作らない
  name: '国境警備隊 6 色デザート風 (サウジアラビア)', kind: 'layered', ref: 'borderguard_sa',
  flat: true, iso: true, plan: 8, minFrag: 200, rippleSize: [70, 60],
  patches: [],
  // 面積比の実測 (小石を除く): 地 0.64 / 灰褐色 0.17 / 青灰 0.17
  marks: [
    {color: 1, ripple: 7, round: 9, cover: .27, draw: [
      {ink: 'limb', n: 2.4, len: [380, 640], r: [52, 84], bend: .8, end: .7, lobes: 1.4, arms: 1.2, armR: [.5, .8], gap: 560, tries: 40}]},
    {color: 2, ripple: 7, round: 9, cover: .175, draw: [
      {ink: 'limb', n: 2.6, len: [300, 560], r: [34, 60], bend: .9, end: .7, lobes: 1.5, arms: 1.4, armR: [.5, .8], gap: 540, tries: 60, beside: 1}]},
  ],
  chips: {v: 3, rimV: 4, r: 4.3, rim: 0.5, spacing: 14, density: 0.5, blackOnly: 0.35, clump: {cell: 44, min: 0.56}},
  // 実測: node tools/extract-palette.mjs <透かしより上の切り出し> 8 --core=1 --max-edge=600 --blur=1.2
  colors: [
    {name: 'ピンクベージュ', hex: '#b8ac9e'},
    {name: 'ミッドグレー', hex: '#8b8b89'},
    {name: 'ブルーグレー', hex: '#777b81'},
    {name: '小石ホワイト', hex: '#ecdecf'},
    {name: 'ダークグレー', hex: '#545858'},
  ],
};

// 海自デジタル迷彩風 (海上自衛隊の青紫系の作業服)。識別点 (参照の実測面積比 54 / 36 / 5 / 5%) と再現:
//   - 暗い青紫が地で、青灰の塊が横へ長く連なる → index 0 を地にし、大きい塊と小片の 2 段で elongX を強めて成長させる
//   - 明るい色は青灰の塊に沿って細く走る → 青灰を種にした筋 (seedNear) と、青灰の内側の小片
//   - 最暗色は地の側に、短い横長の片で点在する → 地だけを食わせる
//   - ピクセルが細かく、輪郭に 1〜2 マスの刻みが並ぶ → cell 2 と、最後の微小な 3 層
export default {
  name: '海自デジタル迷彩 (海上自衛隊)', kind: 'growth', ref: 'jmsdf_digital',
  cell: 2, growDither: 0, sizeByWidth: true,
  layers: [
    {color: 1, ratio: 0.310, eat: [0], brush: 2, min: 0.004, max: 0.022, compact: 0.2, drift: 1.2, elongX: 2.6, jitter: 1.4, wander: 0.6, rough: {amp: 5, w: 14, h: 4}, stratify: 5},
    {color: 1, ratio: 0.100, eat: [0], brush: 2, min: 0.0003, max: 0.003, compact: 0.2, drift: 1.2, elongX: 2.6, jitter: 1.4, wander: 0.6, rough: {amp: 5, w: 14, h: 4}, stratify: 8},
    {color: 3, ratio: 0.043, eat: [0], brush: 2, min: 0.0009, max: 0.0022, compact: 0, drift: 1.4, elongX: 3.4, jitter: 1.4, wander: 0.5, rough: {amp: 4, w: 8, h: 4}, stratify: 5},
    {color: 2, ratio: 0.034, eat: [0,1], seedNear: 1, brush: 2, min: 0.0008, max: 0.0024, compact: -0.3, drift: 1.2, elongX: 2.4, jitter: 1.6, wander: 0.6, rough: {amp: 5, w: 8, h: 4}, stratify: 4},
    {color: 2, ratio: 0.014, eat: [1], brush: 2, min: 0.0001, max: 0.0006, compact: -0.2, drift: 1.2, elongX: 2.0, jitter: 1.6, wander: 0.6, stratify: 7},
    {color: 0, ratio: 0.016, eat: [1,2], brush: 2, min: 0.00005, max: 0.0002, compact: 1.0, drift: 1.0, elongX: 1.0, jitter: 1.2},
    {color: 1, ratio: 0.010, eat: [0,3], brush: 2, min: 0.00005, max: 0.0002, compact: 1.0, drift: 1.0, elongX: 1.0, jitter: 1.2},
    {color: 3, ratio: 0.006, eat: [0], brush: 2, min: 0.00005, max: 0.0003, compact: 1.0, drift: 1.0, elongX: 1.0, jitter: 1.2},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/jmsdf_digital.jpg 4 --core=1 --max-edge=600 --median=3 --chroma=2 --flatten=80 --crop=0,0,600,290
  // (透かしより上だけを使う)。資料は「青」と書くが、参照の布地写真では紫に寄る。別の写真で色かぶりを確かめられていないので、補正せず実測値のまま使う
  colors: [
    {name:'パープルブルー',   hex:'#5c5375'},
    {name:'ブルーグレー',     hex:'#757a99'},
    {name:'ペールブルー',     hex:'#abb0cc'},
    {name:'ダークグレー',     hex:'#3f3c4c'},
  ],
};

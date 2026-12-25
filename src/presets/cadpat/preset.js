export default {
  // CADPAT TW (温帯林、カナダ)。MARPAT の原型なのでピクセル粒度は同等 (cell 4)。
  // 実物の特徴 (refs/cadpat.png の 4 色実測。面積比 17 / 44 / 29 / 10%):
  //   - 緑 3 段 + タンの構成で、MARPAT のような明るいタン地を持たない。
  //     ミッドグリーンが最大面積 (44%) を占め、全体が緑に寄る
  //   - ダークグリーンは MARPAT のブラウンブラック (17%) より広い 29% で、
  //     枝状に細く散るのではなく大きめの塊として連なる → min/max を MARPAT より大きく、
  //     compact を上げて塊寄りにする
  //   - タンは最小面積 (10%)。緑の塊の縁に沿って点在するので seedNear でダークグリーンに寄せる
  name: 'CADPAT TW (カナダ)', kind: 'growth', ref: 'cadpat',
  cell: 4, growDither: 1,
  layers: [
    {color: 1, ratio: 0.74, eat: [0], min: 0.0015, max: 0.006, compact: 1.3, drift: 2.2, jitter: 1.3, wander: 0.4, stratify: 5},
    {color: 2, ratio: 0.36, eat: [0,1], seedNear: 1, min: 0.0012, max: 0.005, compact: 1.4, drift: 2.0, jitter: 1.1, wander: 0.35},
    {color: 3, ratio: 0.11, eat: [0,1,2], seedNear: 2, min: 0.0005, max: 0.0025, compact: 1.5, drift: 1.4, jitter: 1.0, wander: 0.30},
  ],
  growSpeckle: [
    {on: 1, dot: 0, density: 0.06}, {on: 0, dot: 1, density: 0.05},
    {on: 2, dot: 1, density: 0.05}, {on: 3, dot: 2, density: 0.04},
  ],
  colors: [
    {name:'ライトグリーン', hex:'#81925c'},
    {name:'ミッドグリーン', hex:'#525d3c'},
    {name:'ダークグリーン', hex:'#35392d'},
    {name:'タン',        hex:'#847b5d'},
  ],
};

export default {
  // TTsMKK (ТЦМКК、三色迷彩服)、ソ連 1944。参照は布地スウォッチ (refs/private/ttsmkk44.jpg)。再現する特徴:
  //   - 輪郭が全て水平・垂直の階段。段は 600px 幅の参照で約 7px → cell 6 (512px 基準)、境界に点描は無い → growDither 0
  //   - 3 色とも大きな塊で、つながって見えるのはダークグリーン (最大の連結成分が 36%)。黄褐色は布の地だが、
  //     最大でも 4% の塊に分かれて散る → ダークグリーンを index 0 に置き、黄褐色を後から載せる。
  //     黄褐色を地にすると残った隙間が全面につながり、塊に見えない
  //   - 塊は斜めに流れる。右上がりの区画と右下がりの区画があり、全体を平均すると向きは残らない
  //     → flowField は水平を基準に ±57 度で振る
  //   - 中間緑は黄褐色の塊に食い込み、流れに沿って細長く切り分ける (黄褐色の輪郭の約半分が中間緑に接する)
  //     → seedNear と強い flow の層。残りの中間緑は大きな塊
  //   - 中間緑の中に黄褐色の細い斜めの枝が残る → 最後に flow の最も強い小片の層で刷る
  name: 'TTsMKK 風 (ソ連 1944)', kind: 'growth', ref: 'ttsmkk44',
  cell: 6, growDither: 0, growClean: true, sizeByWidth: true,
  flowField: {angle: 0, sway: 1.0, waves: 3},
  layers: [
    {color: 2, ratio: 0.42, eat: [0], min: 0.004, max: 0.035, compact: 0.8, drift: 1.6, jitter: 0.9, wander: 0.4, flow: 1.2, stratify: 5},
    {color: 1, ratio: 0.12, eat: [0,2], seedNear: 2, min: 0.0015, max: 0.006, compact: 0.8, drift: 0.8, jitter: 0.9, wander: 0.4, flow: 4},
    {color: 1, ratio: 0.18, eat: [0,2], min: 0.004, max: 0.025, compact: 0.8, drift: 1.2, jitter: 0.9, wander: 0.4, flow: 1.4, stratify: 4},
    {color: 0, ratio: 0.03, eat: [1,2], min: 0.0008, max: 0.003, compact: 0.8, drift: 0.8, jitter: 0.9, wander: 0.4, flow: 3},
    {color: 2, ratio: 0.04, eat: [0,1], seedNear: 1, min: 0.0006, max: 0.003, compact: 0.8, drift: 0.8, jitter: 0.9, wander: 0.4, flow: 6},
  ],
  // 実測: 参照から中央の透かしの帯 (y 283〜325) を除いた画像に
  // node tools/extract-palette.mjs <画像> 3 --max-edge=600 --core=3 --median=5 --flatten=200
  colors: [
    {name:'ダークグリーン',     hex:'#51592c'},
    {name:'フォリッジグリーン', hex:'#6e7743'},
    {name:'タン',               hex:'#edba8c'},
  ],
};

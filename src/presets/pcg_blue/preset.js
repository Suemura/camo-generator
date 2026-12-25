// フィリピン沿岸警備隊デジタル迷彩風。識別点 (参照 2 区画の実測面積比 43〜45 / 28〜41 / 6〜14 / 10〜13%) と再現:
//   - 灰緑と紺が大きく組み合い、面積が近い → 灰緑を初期値にして紺の大きな塊を重ね、小片で境を崩す
//   - 明灰と黒はどちらも横へ流れる中くらいの塊 → elongX を 2 以上にする。黒のほうがまとまりが強いので compact を上げる
//   - 黒は明灰を避け、灰緑と紺の上に載る → eat: [0,1]
//   - 明灰の周りに細かい片が散る → 最後の小片の層
export default {
  name: 'フィリピン沿岸警備隊デジタル迷彩', kind: 'growth', ref: 'pcg_blue',
  cell: 4, growDither: 0, growClean: true, sizeByWidth: true,
  layers: [
    {color: 1, ratio: 0.360, eat: [0], brush: 2, min: 0.006, max: 0.030, compact: 0.1, drift: 1.4, elongX: 1.6, jitter: 1.4, wander: 0.6, rough: {amp: 4, w: 9, h: 5}, stratify: 4},
    {color: 1, ratio: 0.130, eat: [0], min: 0.0002, max: 0.003, compact: 0, drift: 1.4, elongX: 1.4, jitter: 1.4, wander: 0.7, stratify: 8},
    {color: 0, ratio: 0.040, eat: [1], min: 0.0002, max: 0.002, compact: 0, drift: 1.2, elongX: 1.4, jitter: 1.4, wander: 0.7},
    {color: 2, ratio: 0.078, eat: [0,1], min: 0.0010, max: 0.006, compact: -0.2, drift: 1.6, elongX: 2.2, jitter: 1.4, wander: 0.6, rough: {amp: 4, w: 9, h: 4}, stratify: 5},
    {color: 3, ratio: 0.110, eat: [0,1], brush: 2, min: 0.0010, max: 0.007, compact: 0.4, drift: 1.6, elongX: 2.4, jitter: 1.2, wander: 0.5, stratify: 5},
    {color: 0, ratio: 0.012, eat: [1,3], min: 0.0001, max: 0.0005, compact: 0.6, drift: 1.0, elongX: 1.2, jitter: 1.2},
    {color: 2, ratio: 0.025, eat: [0,1], min: 0.0001, max: 0.0010, compact: 0.2, drift: 1.0, elongX: 1.6, jitter: 1.2, stratify: 6},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/pcg_blue.jpg 4 --core=2 --max-edge=600 --median=5 --chroma=2 --crop=0,0,600,255 (透かしより上だけを使う)
  colors: [
    {name:'グレーグリーン', hex:'#647174'},
    {name:'ネイビーブルー', hex:'#304156'},
    {name:'ライトグレー',   hex:'#b3b2b2'},
    {name:'ブラック',       hex:'#262624'},
  ],
};

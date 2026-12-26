export default {
  // CADPAT の多地形型。cadpat (温帯林型) とは別の図案で、配色替えでは作れない。
  // 実物の特徴 (布の見本 268px。1 セル 3.56px で 73×74 セルに落とし、透かし文字を除いて数えた値):
  //   - 5 色。カーキ地にブラウン・サンド・ダークオリーブが入り組み、ブラックはわずか。面積比 0.35 / 0.27 / 0.17 / 0.18 / 0.03
  //     → 温帯林型に無いサンドとブラックの版を足し、暗い版ほど後に刷る
  //   - ダークオリーブの塊は 260 セルを超え、ブラウン (最大 220) とサンド (最大 125) は小さい → 層ごとに max を変える
  //     見本は 73×74 セルで大きい塊が端で切れる。128×128 の生成全体の最大は見本の約 2 倍になるが、同じ窓で切り出すとブラウンとサンドの最大は見本並み
  //   - どの色も 2〜4 セルの小片が一番多く、別の色の面の中にも散る。境目はセル 1 つおきに噛み合う
  //     → fray に加えて、色ごとの細かい層を大きい層の後に置く
  //   - ブラックは 20〜30 セルの塊と数セルの点の 2 種類 → 2 層に分ける
  // 参照は権利表記の無い布の見本なので、ソース図案は作らず目視比較と実測にだけ使う
  name: 'CADPAT MT 風 (カナダ)', kind: 'growth', ref: 'cadpat_mt',
  cell: 4, growDither: 0, sizeByWidth: true,
  layers: [
    {color: 1, ratio: 0.38, eat: [0], min: 0.004, max: 0.014, compact: 0.7, drift: 1.2, elongX: 0.6, jitter: 1.2, wander: 0.4, stratify: 6, rough: {amp: 6, w: 12, h: 9},
      fray: {gap: 2, size: 1, walk: 4, notch: 0.5, loose: 0.6, in: 0.3, hole: 1, reach: 5}},
    {color: 2, ratio: 0.185, eat: [0,1], min: 0.0020, max: 0.0080, compact: 0.6, drift: 1.4, elongX: 0.4, jitter: 1.2, wander: 0.5, stratify: 6, rough: {amp: 6, w: 8, h: 7},
      fray: {gap: 2, size: 1, walk: 4, notch: 0.5, loose: 0.6, in: 0.3, hole: 1, reach: 6}},
    {color: 3, ratio: 0.175, eat: [0,1,2], min: 0.006, max: 0.024, compact: 0.6, drift: 1.4, elongX: 0.6, jitter: 1.2, wander: 0.5, stratify: 3, rough: {amp: 6, w: 11, h: 8},
      fray: {gap: 2, size: 1, walk: 4, notch: 0.5, loose: 0.6, in: 0.4, hole: 1, reach: 6, holeColors: [0,1,2]}},
    {color: 1, ratio: 0.050, eat: [0,2,3], min: 0.00012, max: 0.0005, compact: 0.5, jitter: 1.5, stratify: 14},
    {color: 2, ratio: 0.040, eat: [0,1,3], min: 0.00012, max: 0.0005, compact: 0.5, jitter: 1.5, stratify: 13},
    {color: 0, ratio: 0.030, eat: [1,2,3], min: 0.00012, max: 0.0004, compact: 0.5, jitter: 1.5, stratify: 12},
    {color: 3, ratio: 0.030, eat: [0,1,2], min: 0.00012, max: 0.0006, compact: 0.5, jitter: 1.5, stratify: 11},
    {color: 4, ratio: 0.021, eat: [0,1,2,3], min: 0.0010, max: 0.0020, compact: 0.45, drift: 1.2, jitter: 1.5, stratify: 4},
    {color: 4, ratio: 0.010, eat: [0,1,2,3], min: 0.00008, max: 0.0004, compact: 0.4, jitter: 1.5, stratify: 7},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/cadpat_mt.jpg 7 --max-edge=268 --core=1 --chroma=3 --crop=4,4,260,112
  // 7 色のうち混色の 2 色を除いた 5 色。k=5 ではブラックが分かれない。crop は透かし文字を避けた上側
  colors: [
    {name:'カーキ',       hex:'#877954'},
    {name:'ブラウン',     hex:'#6d5b41'},
    {name:'サンド',       hex:'#98876e'},
    {name:'ダークオリーブ', hex:'#433f26'},
    {name:'ブラック',     hex:'#302d2a'},
  ],
};

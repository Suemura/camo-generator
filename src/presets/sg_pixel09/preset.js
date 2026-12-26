// シンガポール軍 (SAF) の No.4 Dress ピクセル迷彩 (2009)。参照の実測面積比 黄褐色 43 / 緑 30 / 黒 22 / 黄緑 5%。
// 識別点と再現:
//   - 黄褐色と青みのある緑がほぼ同量で入り組む → 黄褐色を地にし、緑を食い込む形 (compact 負) で成長させる
//   - 黒は緑の中や縁に寄り、細かく枝分かれした塊になる → seedNear で緑に寄せ、compact を下げて枝状にする
//   - 黄緑は緑のそばに小さく群れる → 緑に寄せた小さな塊にする
//   - 黒と緑の 1 セルの粒が、面の中に点々と散る → 塊とは別の層にする (塊の min を下げると、塊の数が粒に食われる)
//   - 縦横どちらにも流れない → elongX / elongY は使わない
export default {
  name: 'SAF ピクセル迷彩風 (シンガポール 2009)', kind: 'growth', ref: 'sg_pixel09',
  cell: 4, growDither: 0, sizeByWidth: true,
  layers: [
    {color: 1, ratio: 0.33, eat: [0], min: 0.003, max: 0.012, compact: -0.4, drift: 1.8, jitter: 1.8, wander: 0.7, rough: {amp: 6, w: 9, h: 9}, stratify: 6},
    {color: 1, ratio: 0.10, eat: [0], min: 0.0003, max: 0.0022, compact: -0.2, drift: 1.4, jitter: 1.8, wander: 0.8, stratify: 9},
    {color: 2, ratio: 0.115, eat: [0,1], seedNear: 1, min: 0.0018, max: 0.0065, compact: -0.3, drift: 2.4, jitter: 1.8, wander: 0.8, rough: {amp: 6, w: 9, h: 9}, stratify: 6},
    {color: 2, ratio: 0.080, eat: [0,1], min: 0.0002, max: 0.0014, compact: 0, drift: 1.6, jitter: 1.7, wander: 0.8, stratify: 10},
    {color: 3, ratio: 0.052, eat: [0,1], seedNear: 1, min: 0.0003, max: 0.0030, compact: -0.4, drift: 1.4, jitter: 1.8, wander: 0.8, stratify: 5},
  ],
  growSpeckle: [
    {on: 0, dot: 2, density: 0.035}, {on: 1, dot: 2, density: 0.035}, {on: 0, dot: 1, density: 0.03},
    {on: 2, dot: 1, density: 0.05}, {on: 1, dot: 3, density: 0.010},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/sg_pixel09.jpg 4 --max-edge=600 --median=5 --chroma=2 --core=2 --crop=0,330,600,270
  // (布の上側は皺の影で暗いので、下側だけで測る)
  colors: [
    {name:'タン',         hex:'#c6bf9b'},
    {name:'ブルーグリーン', hex:'#88b09a'},
    {name:'ブラック',     hex:'#657273'},
    {name:'イエローグリーン', hex:'#c3ddb9'},
  ],
};

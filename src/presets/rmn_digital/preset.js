// マレーシア海軍デジタル迷彩風。識別点 (参照の実測面積比 41 / 33 / 24 / 3%) と再現:
//   - 砂漠用に見える灰茶とオフホワイトがほぼ同量で入り組み、どちらが地とも言えない → 灰茶を初期値にし、
//     オフホワイトを食い込む形 (compact 負) で成長させてから、灰茶で少し食い戻す
//   - 青は数マスの塊から細片まで連続した大きさで全面に散る → 大・中・小の 3 段に分ける
//   - 濃い青は最小面積で、丸くまとまった小さな塊 → compact を高くして最後に刷る
//   - 横長の偏りが弱い → elongX はほぼ 1
export default {
  name: 'マレーシア海軍デジタル迷彩', kind: 'growth', ref: 'rmn_digital',
  cell: 4, growDither: 0, growClean: true, sizeByWidth: true,
  layers: [
    {color: 2, ratio: 0.130, eat: [0], brush: 2, min: 0.008, max: 0.020, compact: 0.4, drift: 1.2, elongX: 1.2, jitter: 1.4, wander: 0.6, rough: {amp: 4, w: 8, h: 6}, stratify: 3},
    {color: 1, ratio: 0.270, eat: [0,2], brush: 2, min: 0.002, max: 0.012, compact: -0.3, drift: 1.2, elongX: 1.0, jitter: 1.6, wander: 0.8, rough: {amp: 5, w: 6, h: 5}, stratify: 6},
    {color: 2, ratio: 0.170, eat: [0,1], brush: 2, min: 0.0010, max: 0.006, compact: -0.3, drift: 1.2, elongX: 1.0, jitter: 1.6, wander: 0.8, rough: {amp: 5, w: 6, h: 5}, stratify: 8},
    {color: 0, ratio: 0.050, eat: [1,2], brush: 2, min: 0.0005, max: 0.003, compact: -0.3, drift: 1.2, elongX: 1.0, jitter: 1.6, wander: 0.8, stratify: 7},
    {color: 1, ratio: 0.100, eat: [0,2], brush: 2, min: 0.0004, max: 0.0024, compact: 0, drift: 1.2, elongX: 1.0, jitter: 1.4, wander: 0.7, stratify: 8},
    {color: 1, ratio: 0.075, eat: [0,2], min: 0.0002, max: 0.0012, compact: -0.2, drift: 1.4, elongX: 1.0, jitter: 1.6, wander: 0.7, stratify: 10},
    {color: 2, ratio: 0.080, eat: [0,1], brush: 2, min: 0.0003, max: 0.0020, compact: 0, drift: 1.2, elongX: 1.0, jitter: 1.4, wander: 0.7, stratify: 9},
    {color: 3, ratio: 0.027, eat: [0,1,2], brush: 2, min: 0.0004, max: 0.0013, compact: 1.4, drift: 0.8, jitter: 1.0, stratify: 6},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/rmn_digital.jpg 4 --core=2 --max-edge=600 --median=5 --chroma=2 --crop=0,0,600,270
  // ネイビーブルーは小さく混色に埋もれるので、その塊がある範囲だけで測る: 4 --core=1 --max-edge=600 --chroma=1.5 --crop=400,370,200,130
  colors: [
    {name:'グレーブラウン', hex:'#a5988c'},
    {name:'オフホワイト',   hex:'#d3d2ca'},
    {name:'ブルー',         hex:'#73849e'},
    {name:'ネイビーブルー', hex:'#565f7c'},
  ],
};

// 99 式 海洋迷彩風 (中国海軍)。M81 ウッドランドの図案を青系に替えたものとされるため、図案とパラメータは woodland と共有し、色だけを替える。
// 図案が同一だとは参照画像の位置合わせでは確かめられなかった。
//   - 版と色の対応は面積比で決めた (参照 19 / 27 / 37 / 16% に対し、サンド 24 / グリーン 27 / ブラウン 33 / ブラック 16%)
//   - 淡いラベンダーが最も明るく、黒い枝が最上層に載る → サンドとブラックの版に当てる
export default {
  name: '99 式 海洋迷彩 (中国海軍)', kind: 'quilt', src: 'm81', ref: 'pla99_navy',
  kBase: 0.95, patchR: 185, organic: true, topLayer: 3,
  frac: [0.24, 0.27, 0.333, 0.157], divw: [1, 1, 1, 2.4],
  // 実測: node tools/extract-palette.mjs refs/private/pla99_navy.jpg 5 --core=3 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
  colors: [
    {name:'ペールラベンダー', hex:'#d3dbec'},
    {name:'スレートブルー',   hex:'#59586d'},
    {name:'ブルーグレー',     hex:'#939cb5'},
    {name:'ブラック',         hex:'#494640'},
  ],
};

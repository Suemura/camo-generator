import { EMR_LAYERS, EMR_SPECKLE } from '../_shared/emr.js';

export default {
  // EMR (デジタルフローラ、ロシア)。実物の特徴 (refs/emr.png 実測。面積比 43 / 42 / 10 / 6%):
  //   - カーキとダークグリーンがほぼ同面積で噛み合い、地色がどちらとも言えない
  //   - ピクセルが極小 (参照スウォッチで幅の約 1/290) → cell 3
  //   - クラスタが縦方向へ細長く伸びる。UCP の横長 (elongX) と対称に elongY を使う。
  //     縦異方性を蛇行で崩さないよう drift を MARPAT より下げ、
  //     縦縞の反復に退化しないよう elongY は 1.8 に留めて min/max の分散で崩す
  //   - ブラウンとブラックは緑の縁に沿う細片なので seedNear で連鎖させる
  name: 'EMR (ロシア)', kind: 'growth', ref: 'emr',
  cell: 2, growDither: 1,
  layers: EMR_LAYERS, growSpeckle: EMR_SPECKLE,
  colors: [
    {name:'カーキ',      hex:'#7d7d50'},
    {name:'ダークグリーン', hex:'#434e38'},
    {name:'ブラウン',     hex:'#513d32'},
    {name:'ブラック',     hex:'#302d31'},
  ],
};

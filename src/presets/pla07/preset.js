import { PLA07_LAYERS, PLA07_SPECKLE } from '../_shared/pla07.js';

export default {
  // 07 式 通用迷彩 (中国)。実物の特徴 (refs/pla07.jpg 実測。面積比 42 / 36 / 10 / 10%):
  //   - ライトグレーの地が最大面積で、明暗コントラストが MARPAT より強い
  //   - グリーンの塊は輪郭が整い、MARPAT のような細い蛇行が少ない
  //     → wander / drift を下げて compact を上げ、丸みのある塊にする
  //   - ブラックは緑塊の内側に落ちる (eat: [1] で緑だけを食う)。
  //     ブラウンは緑と地の境界を縫う細い帯 (eat: [0,1])
  //   - ピクセルが MARPAT より粗い (Issue #30) → cell 5。粗いセルでスペックルを強くすると
  //     微小点アーティファクトが目立つので density は MARPAT より低くする
  name: '07 式 通用迷彩 (中国)', kind: 'growth', ref: 'pla07',
  cell: 5, growDither: 1,
  layers: PLA07_LAYERS, growSpeckle: PLA07_SPECKLE,
  colors: [
    {name:'ライトグレー', hex:'#d8d7dc'},
    {name:'グリーン',   hex:'#48594f'},
    {name:'ブラウン',    hex:'#605645'},
    {name:'ブラック',    hex:'#292d30'},
  ],
};

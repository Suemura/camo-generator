import { FLECKTARN_LAYERS, M84_REMAP } from '../_shared/flecktarn.js';

export default {
  // デンマーク T/99 デザート試験型 (1999)。M/01 の前段で、より淡い
  name: 'T/99 デザート風 (デンマーク)', kind: 'spots', ref: 't99dk',
  layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
  // 実測: node tools/extract-palette.mjs refs/private/t99dk.jpg 3 --core=2
  colors: [
    {name:'セージグリーン', hex:'#627864'},
    {name:'オフホワイト',   hex:'#e5e4e0'},
    {name:'ピンクブラウン', hex:'#c48c72'},
  ],
};

import { FLECKTARN_LAYERS, M84_REMAP } from '../_shared/flecktarn.js';

export default {
  // デンマーク M/01 デザート (2001〜)。M/84 の砂漠配色
  name: 'M/01 デザート風 (デンマーク)', kind: 'spots', ref: 'm01dk',
  layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
  // 実測: node tools/extract-palette.mjs refs/private/m01dk.jpeg 3 --core=2
  colors: [
    {name:'オリーブグリーン', hex:'#415a35'},
    {name:'タン',           hex:'#baaf9d'},
    {name:'レッドブラウン',   hex:'#8d452d'},
  ],
};

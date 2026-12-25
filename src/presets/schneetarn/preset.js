import { FLECKTARN_LAYERS, M84_REMAP } from '../_shared/flecktarn.js';

export default {
  // Schneetarn (独 TacGear の商用スノー迷彩。仏 13e RDP が雪中で使用)。M/84 派生の白地配色
  name: 'Schneetarn 風 (スノー)', kind: 'spots', ref: 'schneetarn',
  layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
  // 実測: node tools/extract-palette.mjs refs/private/schneetarn.jpg 3 --core=2
  colors: [
    {name:'ブラック',        hex:'#231e1b'},
    {name:'ホワイト',        hex:'#fefefe'},
    {name:'ダークオリーブ',   hex:'#405a35'},
  ],
};

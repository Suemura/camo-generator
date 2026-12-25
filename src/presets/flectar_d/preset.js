import { FLECKTARN_LAYERS, M84_REMAP } from '../_shared/flecktarn.js';

export default {
  // ロシア Flectar-D / Sever (2006〜)。M/84 とほぼ同一図案でタン寄りの明色地
  name: 'Flectar-D 風 (ロシア)', kind: 'spots', ref: 'flectar_d',
  layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
  // 実測: node tools/extract-palette.mjs refs/private/flectar_d.png 3 --core=2
  colors: [
    {name:'ブラック',        hex:'#231e1b'},
    {name:'ミッドグリーン',   hex:'#5c843e'},
    {name:'ペールイエロー',   hex:'#e2e8ba'},
  ],
};

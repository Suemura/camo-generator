import { FLECKTARN_LAYERS, M84_REMAP } from '../_shared/flecktarn.js';

export default {
  // M/84 アーバン (商用配色)。無彩色 3 段で、寒色にも暖色にも寄せていない
  name: 'M/84 アーバン風', kind: 'spots', ref: 'm84urban',
  layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
  // 実測: node tools/extract-palette.mjs refs/private/m84urban.jpg 3 --core=2
  colors: [
    {name:'ペールグレー',   hex:'#cac1b2'},
    {name:'ミッドグレー',   hex:'#817873'},
    {name:'ブラック',      hex:'#211d1a'},
  ],
};

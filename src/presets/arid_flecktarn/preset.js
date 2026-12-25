import { FLECKTARN_LAYERS } from '../_shared/flecktarn.js';

export default {
  // Arid Flecktarn (独 Mil-Tec、2013〜)。実物の特徴:
  //   - ドイツ フレックターンと同一図案の 5 色配色替えで、配色を MultiCam 寄りに振ったもの
  //   - **商用製品で、いずれの軍でも制式採用されていない**
  name: 'Arid フレックターン風 (商用)', kind: 'spots', ref: 'arid_flecktarn',
  layers: FLECKTARN_LAYERS, minFrag: 30,
  // 実測: node tools/extract-palette.mjs refs/private/arid_flecktarn.png 5 --core=2
  colors: [
    {name:'ペールサンド',   hex:'#d8d1c0'},
    {name:'カーキ',        hex:'#ae9c70'},
    {name:'ブラウン',      hex:'#6b4935'},
    {name:'ミッドグリーン',  hex:'#486838'},
    {name:'ダークブラウン',  hex:'#3a2112'},
  ],
};

import { FLECKTARN_LAYERS } from '../_shared/flecktarn.js';

export default {
  // 中国 07 式以前の高原用「Type 03 Plateau」、通称 Tibetarn (2000 年代前半)。実物の特徴:
  //   - ドイツ フレックターンと同一図案の 5 色配色替え。淡いブルーグレーの地に
  //     グレー / ミッドブラウン / オレンジブラウン / ブラック。岩と乾いた土の高原向け
  //   - Wikipedia は「図案はドイツ版と同一だが、中国版は完全な図案の一部だけを使う」と注記する。
  //     手続き生成では「一部だけ」に相当する切り出しは持たない (シードで無限に生成するため)
  name: 'Tibetarn 風 (中国 高原)', kind: 'spots', ref: 'tibetarn',
  layers: FLECKTARN_LAYERS, minFrag: 30,
  // 実測: node tools/extract-palette.mjs refs/private/tibetarn.png 5 --core=2
  colors: [
    {name:'ペールブルーグレー', hex:'#dce4e8'},
    {name:'グレー',           hex:'#a7b3b8'},
    {name:'ミッドブラウン',     hex:'#5a3f2e'},
    {name:'オレンジブラウン',   hex:'#98450e'},
    {name:'ブラック',         hex:'#211d1a'},
  ],
};

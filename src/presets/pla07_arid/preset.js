import { PLA07_LAYERS, PLA07_SPECKLE } from '../_shared/pla07.js';

export default {
  // 07 式 荒漠迷彩 (中国)。通用型と同一図案の 4 色配色替え。
  //   - 根拠: 同じ作者が同じ構図で描いたスウォッチ 2 枚 (Commons「Type 07 universal.jpg」と
  //     「Type 07 arid.jpg」、GTRus) をセル単位で交差集計すると、版が 1 対 1 に対応する
  //     (地 93% / 主版 87% / 茶 66% / 黒 92%。通用側は低解像度 JPEG)
  //   - **明度順では対応しない**。通用型で最明の地が中間のタンに、通用型の茶が最明のカーキになる
  name: '07 式 荒漠迷彩 (中国)', kind: 'growth', ref: 'pla07_arid',
  cell: 5, growDither: 1,
  layers: PLA07_LAYERS, growSpeckle: PLA07_SPECKLE,
  // 実測: node tools/extract-palette.mjs refs/private/pla07_arid.jpg 4 --max-edge=1172 --core=2
  colors: [
    {name:'タン',          hex:'#976945'},
    {name:'ダークブラウン',  hex:'#66412f'},
    {name:'ライトカーキ',    hex:'#cfb69a'},
    {name:'ブラック',       hex:'#2a2b2f'},
  ],
};

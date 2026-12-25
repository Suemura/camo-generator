import { TAZ90_PATTERN } from '../_shared/taz90.js';

// 乾燥地の派遣用の配色違い。色の対応は kamouflage.net の説明 (黒 → 赤茶、茶 → タン、緑 → 淡緑、カーキ → 砂色) に従う
export default {
  name:'TAZ 07 風 (スイス)', kind:'layered', ref:'taz07', ...TAZ90_PATTERN,
  // 実測: node tools/extract-palette.mjs refs/private/taz07.jpg 5 --core --max-edge=600 --median=7 --chroma=2 --flatten=200
  // (5 番目は透かし)。上下で明るさが違う写真なので平坦化する。砂色は灰色に写るが、色被りは補正しない
  colors:[{name:'ペールサンド', hex:'#a4a1a0'}, {name:'モーブブラウン', hex:'#927f80'}, {name:'レッドブラウン', hex:'#73514f'}, {name:'ペールグレーグリーン', hex:'#7d938a'}],
};

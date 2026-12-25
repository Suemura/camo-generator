import { K17_PATTERN } from '../_shared/k17.js';

export default {
  name:'K17 海軍型 (ベトナム)', kind:'layered', ref:'k17_navy', ...K17_PATTERN,
  // 実測: node tools/extract-palette.mjs refs/private/k17_navy.jpg 5 --core=2 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
  // 青は写真で紫に寄る。中立な別の布の写真が無いので補正しない
  colors:[{name:'オレンジブラウン', hex:'#ae6937'}, {name:'ネイビーブルー', hex:'#353969'}, {name:'ブラウンブラック', hex:'#322326'}, {name:'ペールブルー', hex:'#b9ccd6'}],
};

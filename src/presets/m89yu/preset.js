import { M89_PATTERN } from '../_shared/m89.js';

// ユーゴスラビア人民軍の M89 (オークリーフ)。1993 年型の被服 (M93) も同じ版。
// 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う (mmdu02 も同じ)
export default {
  name:'M89 オークリーフ風 (ユーゴスラビア)', kind:'layered', ref:'m89yu', ...M89_PATTERN,
  // 実測: 参照から中央の透かしの帯 (y 284〜327) を除いて上下をつなぎ、
  // node tools/extract-palette.mjs <つないだ画像> 5 --core=3 --max-edge=600 --median=7 --chroma=3
  // 資料は最も暗い版を黒と呼ぶが、参照の布では暗い灰茶に見える
  colors:[{name:'カーキグリーン', hex:'#919874'}, {name:'ペールグリーン', hex:'#b5c7a8'}, {name:'グリーン', hex:'#6a8159'},
          {name:'ブラウンブラック', hex:'#5e5950'}, {name:'レッドブラウン', hex:'#7f5d53'}],
};

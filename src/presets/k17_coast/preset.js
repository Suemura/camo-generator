import { K17_PATTERN } from '../_shared/k17.js';

export default {
  name:'K17 沿岸警備隊型 (ベトナム)', kind:'layered', ref:'k17_coast', ...K17_PATTERN,
  // 実測: node tools/extract-palette.mjs refs/private/k17_coast.jpg 5 --core=2 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
  // 参照の面積比は灰 39 / 青 26 / 黒 17 / 淡い水色 18%。最も広い灰を海軍型のタンの版に当てる
  colors:[{name:'ブルーグレー', hex:'#5d8194'}, {name:'ブルー', hex:'#053d70'}, {name:'ブラック', hex:'#192130'}, {name:'ペールブルー', hex:'#95b4b9'}],
};

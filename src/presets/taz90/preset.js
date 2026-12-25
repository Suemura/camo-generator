import { TAZ90_PATTERN } from '../_shared/taz90.js';

// スイス軍 TAZ 90 (1993 年〜)。形状は TAZ90_PATTERN のコメントを参照。
export default {
  name:'TAZ 90 風 (スイス)', kind:'layered', ref:'taz90', ...TAZ90_PATTERN,
  // 実測: node tools/extract-palette.mjs refs/private/taz90.jpg 4 --core --max-edge=960 --median=5 --chroma=3
  // 二次資料が黒と呼ぶ版は、この布の写真では紫がかった濃紺に写る
  colors:[{name:'タン', hex:'#c1a880'}, {name:'レッドブラウン', hex:'#875855'}, {name:'ネイビー', hex:'#4b4656'}, {name:'グリーン', hex:'#808853'}],
};

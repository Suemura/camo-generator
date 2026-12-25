import { TAZ90_PATTERN } from '../_shared/taz90.js';

// TAZ 90 の後継の配色違い (Multiumfeld-Tarnmuster 16)。黒をなくし、茶とベージュに寄せた。
// Camopedia は地をタンかカーキとする。緑の塊の隙間に残る小片がタンなので、タンを地とした
export default {
  name:'MUT 16 風 (スイス)', kind:'layered', ref:'mut16', ...TAZ90_PATTERN,
  // 実測: node tools/extract-palette.mjs refs/private/mut16.jpg 4 --core --max-edge=960 --median=5 --chroma=3
  colors:[{name:'タン', hex:'#877053'}, {name:'カーキブラウン', hex:'#67523a'}, {name:'ダークブラウン', hex:'#372520'}, {name:'グリーン', hex:'#4d522e'}],
};

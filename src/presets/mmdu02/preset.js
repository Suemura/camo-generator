import { M89_PATTERN } from '../_shared/m89.js';

// セルビアの M-MDU-02。M89 の色替え (M89_PATTERN のコメント参照)。色の並びも版の対応に合わせる。
// 後継の M-MDU-10 (m10rs) は、この柄を縮めてピクセル化した別の図案
export default {
  name:'M-MDU-02 風 (セルビア)', kind:'layered', ref:'mmdu02', ...M89_PATTERN,
  // 実測: m89yu と同じ手順
  colors:[{name:'タン', hex:'#c4ae8f'}, {name:'セージグリーン', hex:'#9e977a'}, {name:'グリーン', hex:'#768066'},
          {name:'ブラウン', hex:'#8a5f4c'}, {name:'ブラック', hex:'#323037'}],
};

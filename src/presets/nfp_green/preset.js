import { NFP_PATTERN } from '../_shared/nfp.js';

// オランダ軍 NFP Green (2010 年代〜)。四角い画素を使わず、有機的な小斑の集まりだけで大・中・小の階層を作る 8 色図案。
// genSpots (多層 + clump、on + zone) と genGrowth も試した。前者はどの色にもならない地がひび割れ状につながり、
// 後者は直交する段が出る。参照は CC BY-SA 4.0 なので、目視比較と実測だけに使い、ソースマップにはしていない
export default {
  name:'NFP グリーン風 (オランダ)', kind:'mottle', ref:'nfp_green', ...NFP_PATTERN,
  // 実測: グリーンとネイビーの同じ位置の画素を組にし、6 次元の最近傍で 8 色に分け、5×5 が同じ色の画素だけの中央値を採った。
  // グリーン単独の k-means (extract-palette.mjs 8 --core=1 --max-edge=960) は 7 色までしか分かれない
  colors:[{name:'ダークグリーン', hex:'#373a35'}, {name:'ボトルグリーン', hex:'#404c3e'}, {name:'オリーブグリーン', hex:'#4e553e'}, {name:'グレー', hex:'#585b50'},
          {name:'グレーブラウン', hex:'#565445'}, {name:'レッドブラウン', hex:'#715d45'}, {name:'ピーグリーン', hex:'#6b734b'}, {name:'ライトグレー', hex:'#76786a'}],
};

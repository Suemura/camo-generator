import { NFP_PATTERN } from '../_shared/nfp.js';

// NFP Navy。グリーンの色替え (NFP_PATTERN のコメント参照)。色の並びもグリーンに対応させる。
// 明るさの順はグリーンと違う (グリーンのオリーブはネイビーでは 2 番目に暗い) が、参照どおり
export default {
  name:'NFP ネイビー風 (オランダ海軍)', kind:'mottle', ref:'nfp_navy', ...NFP_PATTERN,
  colors:[{name:'ダークネイビー', hex:'#161b2f'}, {name:'スレートブルー', hex:'#333c64'}, {name:'ネイビー', hex:'#202542'}, {name:'ネイビーブルー', hex:'#293155'},
          {name:'グレーベージュ', hex:'#787976'}, {name:'ブルー', hex:'#3d4972'}, {name:'ライトブルー', hex:'#4a5779'}, {name:'ペールブルーグレー', hex:'#636a81'}],
};

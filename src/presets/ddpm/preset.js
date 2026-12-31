import { DPM_BASE, DPM_BLACK, DPM_BROWN } from '../_shared/dpm.js';

// 英軍デザート DPM (DDPM、1990 年代〜2010 年頃)。サンド地にブラウン 1 色の 2 色構成で、実物は DPM の暗い 2 版 (茶と黒) を同じ茶で刷ったもの。
// 形は _shared/dpm.js のコメントを参照
export default {
  name: 'デザート DPM 風 (DDPM)', kind: 'layered', ref: 'ddpm', ...DPM_BASE,
  // 枝は茶の面の無い所へ寄せる (avoid)。同じ色なので、重なると見えなくなる。
  // 腕が 4 本の枝は、ほかの色に隠れないので動物の影絵に見える。3 本までにする。
  // 茶の面積は、前の版で実物のスキャンから測った 0.55 と、参照 (Uk25〜Uk30.jpg) の見え方の間の 0.51 前後になる
  marks:[
    {color:1, ripple:9, round:2, cover:.40, resize:[.6,1.4,.04], dry:14, draw:DPM_BROWN},
    {color:1, ripple:9, round:2, cover:.13, resize:[.7,1.3,.04], dry:14, avoid:0, draw:[{...DPM_BLACK[0], arms:[2,3]}, DPM_BLACK[1]]},
  ],
  // 色は、作り直す前の版で別の写真から測った値を引き継ぐ (数値だけで、図案は使っていない): node tools/extract-palette.mjs refs/ddpm.jpg 2 --core
  colors: [
    {name:'サンド',   hex:'#d5d5c9'},
    {name:'ブラウン', hex:'#7a5825'},
  ],
};

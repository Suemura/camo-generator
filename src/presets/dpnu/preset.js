import { AUSCAM_PATTERN } from '../_shared/auscam.js';

// DPNU 風 (オーストラリア海軍)。陸軍の DPCU (auscam) の図案をそのまま灰色系に替えたものなので、図案とパラメータは auscam と共有し、
// 色だけを替える。DPCU と DPNU の布地写真 (Camopedia の Australia3.jpg と Australia9.jpg) を重ねると約 0.78 倍で図案が一致する。
//   - 版と色の対応はその重なりで決めた。オリーブグリーン → ミッドブラウン (94%)、グレー → ミッドグリーン (81%)、
//     ペールグレー → サンド (75%)。ライトグレーは 44% がオレンジに重なり、オレンジに当たる色はほかに無い。
//     写真に写る面積や色味で決めると、グレーとオリーブグリーンが入れ替わる
//   - 参照ではオリーブグリーンが 2 割ほどあるが、形状を共有するため生成では 1 割に満たない
export default {
  name: 'DPNU (オーストラリア海軍)', kind: 'quilt', ref: 'dpnu', ...AUSCAM_PATTERN,
  // 実測: node tools/extract-palette.mjs refs/private/dpnu.jpg 6 --core=3 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
  colors: [
    {name:'ペールグレー',   hex:'#a7a9a9'},
    {name:'グレー',         hex:'#6d7072'},
    {name:'ライトグレー',   hex:'#888b8b'},
    {name:'オリーブグリーン', hex:'#666e63'},
    {name:'ダークグレー',   hex:'#434b55'},
  ],
};

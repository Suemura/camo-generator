import { FLECKTARN_LAYERS, M84_REMAP } from '../_shared/flecktarn.js';

export default {
  // デンマーク M/84 (1984〜2018、MultiCam ベースの M/11 に置き換え)。実物の特徴:
  //   - 3 色。ミッドオリーブが最大面積 (0.52) で、ライトグリーン (0.27) とブラック (0.21)
  //   - フレックターンと同じ「丸い小斑の融合」だが、5 版が 3 群にまとまる分だけ
  //     ひとつの色の連結塊が大きく見える。斑そのものの寸法は変えていない
  //   - **ドイツ版の地色が黒に、暗色 2 版がライトグリーンになる**。明度の割り当てが反転する
  name: 'M/84 風 (デンマーク)', kind: 'spots', ref: 'm84',
  layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
  // 実測: node tools/extract-palette.mjs refs/private/m84.jpeg 3 --core=2
  // (参照 2 枚が独立に一致する: Skjoldbro のスウォッチ #99c24d/#4f7420/#24201b と、
  //  M/84 記事自身のスウォッチ #9ac34f/#4f7420/#171d1d)
  colors: [
    {name:'ブラック',      hex:'#231e1a'},
    {name:'ミッドオリーブ', hex:'#4e741f'},
    {name:'ライトグリーン', hex:'#9bc44f'},
  ],
};

import { DPM_BASE, DPM_BROWN, DPM_GREEN } from '../_shared/dpm.js';

export default {
  // ケニア空軍の DPM 系迷彩。実物の特徴:
  //   - 青紫の地が 4 割ほど見え、緑と、それより狭い朱色の筆跡が乗る。黒の枝がその上を横切る
  //   - 緑と朱の形は英軍の DPM と同じ、丸い頭と割れた尾。黒は節のある太い枝で、先が割れる
  // → 緑と朱は _shared/dpm.js の筆致。黒は DPM_BLACK の枝だと星形が目立つので、limb の曲がる枝にする
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'ケニアブルー DPM 迷彩風 (ケニア空軍)', kind: 'layered', ref: 'kaf_dpm',
  ...DPM_BASE,
  // 見える面積は青 0.43 / 緑 0.22 / 朱 0.16 / 黒 0.19 前後になる
  marks: [
    {color: 1, ripple: 9, round: 2, cover: .34, resize: [.6, 1.4, .04], dry: 14, draw: DPM_GREEN},
    {color: 2, ripple: 9, round: 2, cover: .20, resize: [.5, 1.3, .04], dry: 14, draw: DPM_BROWN},
    {color: 3, ripple: 5, round: 2, cover: .19, resize: [.7, 1.5, .04], dry: 14, draw: [
      {ink: 'limb', n: 6, len: [160, 320], r: [13, 25], angle: [-1.2, .9], bend: .45, end: .3, lobes: .7, arms: 1.5, gap: 330, tries: 24},
      {ink: 'limb', n: 5, len: [50, 120], r: [8, 14], angle: [-1.2, .9], bend: .6, end: .3, lobes: .4, arms: .5, gap: 240}]},
  ],
  // 実測: 上着の写真 2 枚 (refs/private/kaf_dpm.png と kaf_dpm_2.png) で、色ごとに無地の部分の中央値を測った。
  // 青 #2e5096 と #304876 / 緑 #7a805e と #687346 / 朱 #b64331 と #9b3f23 / 黒 #212830 と #2d2b2e の間を採る。
  // 写真が小さく隣の色が混ざるので、緑と朱は彩度の高いほうへ寄せた
  colors: [
    {name: 'ブルー', hex: '#2e4a82'},
    {name: 'オリーブグリーン', hex: '#737d42'},
    {name: 'オレンジレッド', hex: '#b0472c'},
    {name: 'ブラック', hex: '#272a2f'},
  ],
};

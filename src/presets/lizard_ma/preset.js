export default {
  // モロッコ軍の砂漠用リザード。実物の特徴:
  //   - 赤みの砂色の地が半分ほど残り、焦げ茶の太い筆跡が右上がりに走る。端と縁が平行な短い線に割れる
  //   - 中間の茶は焦げ茶より細く、焦げ茶に寄り添って影のように見える
  // → swath を右上がりに置き、横の棒の列で縁を割る。間隔を空けて地を残す
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'デザートリザード迷彩風 (モロッコ)', kind: 'layered', ref: 'lizard_ma',
  flat: true, iso: true, plan: 8, minFrag: 12, rippleSize: [60, 30],
  patches: [],
  // 見える面積は砂 0.50 / 茶 0.15 / 焦げ茶 0.35 前後になる
  marks: [
    {color: 1, ripple: 5, round: 2, cover: .24, resize: [.75, 1.3, .03], draw: [
      {ink: 'swath', n: 7, len: [220, 520], r: [16, 32], slope: [-.45, .1], bow: [-.04, .08], tail: [.12, .3, .7], side: [1, 3, .6], rod: {r: [4, 6], len: [14, 60], gap: [6, 20]}, pitch: 3, fan: .22, gap: 330, tries: 16, force: true},
      {ink: 'swath', n: 7, len: [80, 200], r: [7, 13], slope: [-.45, .1], bow: [-.04, .08], tail: [.12, .3, .7], side: [1, 3, .6], rod: {r: [4, 6], len: [14, 60], gap: [6, 20]}, pitch: 3, fan: .22, gap: 330, tries: 16, force: true}]},
    {color: 2, ripple: 5, round: 2, cover: .36, resize: [.75, 1.3, .03], draw: [
      {ink: 'swath', n: 8.5, len: [340, 760], r: [24, 46], slope: [-.45, .1], bow: [-.04, .08], tail: [.12, .3, .7], side: [1, 3, .6], rod: {r: [4, 6], len: [14, 60], gap: [6, 20]}, pitch: 3, fan: .22, gap: 330, tries: 16, force: true},
      {ink: 'swath', n: 7, len: [100, 260], r: [7, 14], slope: [-.45, .1], bow: [-.04, .08], tail: [.12, .3, .7], side: [1, 3, .6], rod: {r: [4, 6], len: [14, 60], gap: [6, 20]}, pitch: 3, fan: .22, gap: 330, tries: 16, force: true}]},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/lizard_ma.png 4 の砂 #ba9d85 / 茶 #7b5e4a / 焦げ茶 #332012 が元。
  // 縫い目と影の混色を避けるため、ズボンの面で測った焦げ茶 #402717 と茶 #745742 の側へ寄せた
  colors: [
    {name: 'サンド', hex: '#b5977e'},
    {name: 'ブラウン', hex: '#6d4d39'},
    {name: 'ダークブラウン', hex: '#3f2719'},
  ],
};

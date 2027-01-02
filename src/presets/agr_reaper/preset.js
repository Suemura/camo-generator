export default {
  // ネリス空軍基地の敵役部隊の F-16。実物の特徴:
  //   - 白に近い灰と暗い灰が、それぞれ大きな面になる。境目だけが横長の四角で階段状に崩れる
  //   - 離れた横長の四角が、明暗の両側に少しだけ散る。実物は境目の近くに寄るが、ここでは面の中に均等に散らす
  //   - 中間の灰は機首などに少しだけ入る
  // → 大きな塊を brush で太い角片にして育て、縁の飛び地だけを小さな横長の層で足す
  // 参照は米軍の写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'アグレッサー・リーパー迷彩風 (米空軍)', kind: 'growth', ref: 'agr_reaper',
  cell: 6, growDither: 0, sizeByWidth: true,
  layers: [
    {color: 2, ratio: .42, eat: [0], min: .04, max: .12, compact: .9, drift: 1, jitter: .9, wander: .4, elongX: 1.4, brush: 2, rough: {amp: 5, w: 30, h: 22}, stratify: 3},
    {color: 2, ratio: .02, eat: [0], min: .0006, max: .0014, compact: .8, drift: 1, jitter: .6, wander: .2, elongX: 2.5, stratify: 8},
    {color: 1, ratio: .10, eat: [0], min: .006, max: .02, compact: .9, drift: 1, jitter: .9, wander: .4, elongX: 1.4, brush: 2, rough: {amp: 5, w: 20, h: 14}, stratify: 5},
    {color: 0, ratio: .02, eat: [2], min: .0004, max: .0012, compact: .8, drift: 1, jitter: .6, wander: .2, elongX: 2.5, stratify: 8},
  ],
  // 実測: 尾翼は node tools/extract-palette.mjs refs/private/agr_reaper.png 4 --core=1 --median=3 --crop=860,120,220,220 (黒は文字なので捨てる)。
  // 暗い灰は文字の影が混ざるので、胴の無地の面を k=1 --crop=870,340,60,20 で測った。中間の灰は機首側の --crop=100,420,250,90
  colors: [
    {name: 'ホワイトグレー', hex: '#c1cad0'},
    {name: 'グレー', hex: '#9e9f9c'},
    {name: 'ダークグレー', hex: '#4c4f56'},
  ],
};

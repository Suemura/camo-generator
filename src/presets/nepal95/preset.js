export default {
  // ネパール軍の 4 色迷彩。実物の特徴:
  //   - 淡いカーキの地が広く残り、深い緑・茶・黒の大きな塊が接し合う。塊の大きさは 3 色で揃う
  //   - 縁が雲のように丸く波打ち、所々で鉤形の腕が出る。M81 (woodland) のような細い枝やぎざぎざは無い
  // → limb にこぶ (lobes) を多く付けて雲形の縁にし、腕を 1〜2 本足す
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'ネパールウッドランド迷彩風 (ネパール)', kind: 'layered', ref: 'nepal95',
  flat: true, iso: true, plan: 8, minFrag: 80, rippleSize: [64, 56],
  patches: [],
  // 見える面積はカーキ 0.35 / 緑 0.21 / 茶 0.24 / 黒 0.20 前後になる
  marks: [
    {color: 1, ripple: 8, round: 4, cover: .36, resize: [.7, 1.4, .03], draw: [
      {ink: 'limb', n: 4.5, len: [260, 560], r: [42, 80], bend: .8, end: .7, lobes: 4, arms: 1.8, armR: [.4, .75], gap: 460, tries: 30}]},
    {color: 2, ripple: 8, round: 4, cover: .30, resize: [.7, 1.4, .03], draw: [
      {ink: 'limb', n: 4.5, len: [240, 520], r: [40, 76], bend: .8, end: .7, lobes: 4, arms: 1.8, armR: [.4, .75], gap: 460, tries: 30}]},
    {color: 3, ripple: 8, round: 4, cover: .20, resize: [.7, 1.4, .03], draw: [
      {ink: 'limb', n: 4.5, len: [200, 440], r: [32, 60], bend: .8, end: .7, lobes: 4, arms: 1.4, armR: [.4, .8], gap: 460, tries: 30}]},
  ],
  // 実測: 背中の写真 (refs/private/nepal95.png) を 4 色に分け、群ごとに明るい側の値を採った。
  // カーキ #a79578 / 緑 #354231 / 茶 #5b4230。カーキは無地の部分の値 #b09c7f との間を採る。
  // 黒は明るい側だと反射で浮くので、群の中央値 #3c3432 と無地の部分の値 #413b37 の間を採る
  colors: [
    {name: 'カーキ', hex: '#ab987b'},
    {name: 'ダークグリーン', hex: '#354231'},
    {name: 'ブラウン', hex: '#5b4230'},
    {name: 'ブラック', hex: '#3f3835'},
  ],
};

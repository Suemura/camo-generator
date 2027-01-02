export default {
  // リトアニア軍の森林用 4 色迷彩。実物の特徴:
  //   - くすんだ緑の地に、赤紫がかった茶と青みの灰が、縦寄りの大きなちぎれた塊で乗る。茶と灰は隣り合い、縁がぎざぎざする
  //   - 塊の縁に、淡いカーキの短い線が横向きに数本ずつ並ぶ。毛羽のように見え、面積は 2% ほどしかない
  // → limb に短い歯 (teeth) を付けて縁を崩し、小さな塊を混ぜる。カーキは茶の縁に掛かる位置 (beside) を選んで置く
  // 実物は柄の中に十字の形を隠しているが、図案をなぞらないため再現しない
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'ミシュカス迷彩風 (リトアニア)', kind: 'layered', ref: 'miskas02',
  flat: true, iso: true, plan: 8, minFrag: 20, rippleSize: [40, 34],
  patches: [],
  marks: [
    {color: 2, ripple: 9, round: 3, cover: .27, resize: [.7, 1.4, .03], draw: [
      {ink: 'limb', n: 5, len: [180, 420], r: [38, 70], angle: [1, 2.1], bend: .6, end: .7, lobes: 2, arms: 1, armR: [.35, .7], teeth: 1.5, gap: 420, tries: 30},
      {ink: 'limb', n: 9, len: [50, 130], r: [10, 22], angle: [-.8, .8], bend: .8, end: .5, lobes: 1.4, arms: .9, armR: [.4, .7], gap: 200, tries: 24, clump: .8}]},
    {color: 1, ripple: 9, round: 3, cover: .34, resize: [.7, 1.4, .03], draw: [
      {ink: 'limb', n: 4.5, len: [200, 440], r: [46, 84], angle: [1, 2.1], bend: .6, end: .7, lobes: 2, arms: 1, armR: [.35, .7], teeth: 2.5, gap: 420, tries: 30},
      {ink: 'limb', n: 9, len: [50, 130], r: [10, 22], angle: [-.8, .8], bend: .8, end: .5, lobes: 1.4, arms: .9, armR: [.4, .7], gap: 200, tries: 24, clump: .8}]},
    {color: 3, ripple: 4, round: 1, draw: [
      {ink: 'limb', n: 46, len: [34, 84], r: [4.5, 8], angle: [-.4, .6], bend: .6, end: .2, lobes: 0, arms: .5, gap: 110, tries: 24, beside: 1, lap: .35, clump: .8}]},
  ],
  // 実測: ヘルメット覆いの写真 (refs/private/miskas02.png) で、色ごとに無地の部分の中央値を測った。
  // 手前の霞で全体が白っぽいので、日陰側の値 (緑 #666550 / 茶 #5d4c4c / 灰 #5a5b60) を基準にし、
  // 緑の彩度だけ、霞の無い別の写真 (miskas02_2.png、緑 #79916b と日陰 #333f25) の間へ寄せた。カーキは縁の線を直接測った値 (#b6b3a5 と #a8a489 の間)
  colors: [
    {name: 'グリーン', hex: '#747a4e'},
    {name: 'ブラウン', hex: '#5f4b4c'},
    {name: 'スレートグレー', hex: '#50545a'},
    {name: 'カーキ', hex: '#b2ae90'},
  ],
};

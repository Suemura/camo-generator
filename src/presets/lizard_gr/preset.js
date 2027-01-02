export default {
  // ギリシャ軍のリザード迷彩。実物の特徴:
  //   - 緑と茶の筆跡が横にほぼ隙間なく重なり、地のカーキは細長い舌の形で覗く。いちばん広いのは緑
  //   - 筆跡は途中で太さが変わり、先が細い舌に割れる。縁に細かい点はほとんど散らない
  // → swath の横の棒の列 (side) を減らし、波打ち (ripple) を強めて舌を作る。最後にカーキの細い筆跡を少し戻す
  // lizard (TAP47) より暗く、縞が太くて詰まっている。lizard_sy (シリア) と違い、色は重ね刷りにならない
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'グリークリザード迷彩風 (ギリシャ)', kind: 'layered', ref: 'lizard_gr',
  flat: true, iso: true, plan: 8, minFrag: 12, rippleSize: [56, 22],
  patches: [],
  // cover は後の版に覆われる分を含む。見える面積はカーキ 0.24 / 茶 0.32 / 緑 0.44 前後になる
  marks: [
    {color: 1, ripple: 6, round: 2, cover: .62, resize: [.75, 1.3, .03], draw: [
      {ink: 'swath', n: 12, len: [260, 620], r: [20, 42], slope: [-.28, .14], bow: [-.04, .08], tail: [.12, .3, .7], side: [0, 2, .4], rod: {r: [4, 6], len: [14, 60], gap: [6, 20]}, pitch: 3, fan: .22, gap: 330, tries: 16, force: true},
      {ink: 'swath', n: 14, len: [110, 260], r: [7, 14], slope: [-.28, .14], bow: [-.04, .08], tail: [.12, .3, .7], side: [0, 1, .3], rod: {r: [4, 6], len: [14, 60], gap: [6, 20]}, pitch: 3, fan: .22, gap: 330, tries: 16, force: true}]},
    {color: 2, ripple: 6, round: 2, cover: .46, resize: [.75, 1.3, .03], draw: [
      {ink: 'swath', n: 12, len: [260, 680], r: [18, 38], slope: [-.28, .14], bow: [-.04, .08], tail: [.12, .3, .7], side: [0, 2, .4], rod: {r: [4, 6], len: [14, 60], gap: [6, 20]}, pitch: 3, fan: .22, gap: 330, tries: 16, force: true},
      {ink: 'swath', n: 16, len: [110, 280], r: [6, 13], slope: [-.28, .14], bow: [-.04, .08], tail: [.12, .3, .7], side: [0, 1, .3], rod: {r: [4, 6], len: [14, 60], gap: [6, 20]}, pitch: 3, fan: .22, gap: 330, tries: 16, force: true}]},
    {color: 0, ripple: 4, round: 2, cover: .05, resize: [.75, 1.3, .03], draw: [
      {ink: 'swath', n: 14, len: [90, 240], r: [6, 12], slope: [-.28, .14], bow: [-.04, .08], tail: [.12, .3, .7], side: [0, 1, .3], rod: {r: [4, 6], len: [14, 60], gap: [6, 20]}, pitch: 3, fan: .22, gap: 200, tries: 16, force: true}]},
  ],
  // 実測: 上着の写真 (refs/private/lizard_gr_2.png) で、色ごとに画素を分け、明るい側の値を採った。
  // 緑 #253020 / 茶 #4a351b / カーキ #867b48。写真が暗く写っているので、3 色とも 1.15 倍に明るくした
  colors: [
    {name: 'カーキ', hex: '#9a8d53'},
    {name: 'ブラウン', hex: '#553d1f'},
    {name: 'ダークグリーン', hex: '#2b3725'},
  ],
};

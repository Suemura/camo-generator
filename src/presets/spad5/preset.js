export default {
  // 第一次大戦末期のフランス機の上面塗装 (スパッド XIII など)。実物の特徴:
  //   - 淡い緑・緑・焦げ茶・ベージュが、胴を輪切りにするような縦長の大きな面で並ぶ。黒は小さく、数が少ない
  //   - 境目はゆるい曲線で硬い。面の大きさは揃い、細かい斑は無い
  // → 低周波の場を色ごとに切って重ねる。黒だけ場の粒を小さくし、離れた塊にする
  // 参照はスミソニアンの公開画像 (CC0) で、目視比較と実測にだけ使う
  name: 'フレンチ 5 色迷彩風 (フランス、第一次大戦の航空機)', kind: 'layered', ref: 'spad5',
  flat: true, iso: true, plan: 8, minFrag: 300, oct: 3, round: 12, warp: [90, 80],
  // 見える面積は、淡い緑 0.29 / 緑 0.23 / 焦げ茶 0.21 / ベージュ 0.18 / 黒 0.09 前後になる
  patches: [
    {color: 3, size: [330, 410], cover: .36, zone: 0, rough: .2},
    {color: 1, size: [330, 410], cover: .36, zone: 0, rough: .2},
    {color: 2, size: [330, 410], cover: .24, zone: 0, rough: .2},
    {color: 4, size: [330, 330], cover: .09, zone: 0, rough: .2},
  ],
  marks: [],
  // 実測: node tools/extract-palette.mjs refs/private/spad5_2.png 5 --core=2 --median=5 --crop=600,320,260,260
  // (残る 1 色は背景と数字の縁の混色なので捨てる)。黒は同じ手順の spad5.png 5 --median=7 --crop=120,380,520,300
  colors: [
    {name: 'ライトグリーン', hex: '#afab6e'},
    {name: 'グリーン', hex: '#3c6e42'},
    {name: 'ダークブラウン', hex: '#51453b'},
    {name: 'ベージュ', hex: '#897b5e'},
    {name: 'ブラック', hex: '#171712'},
  ],
};

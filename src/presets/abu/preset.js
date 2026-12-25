export default {
  // ABU (米空軍 Airman Battle Uniform、USAF Digital Tiger Stripe)。実物の特徴:
  //   - ベトナム戦争期のタイガーストライプの構造を、縦横の階段だけで描く。斜めの線も丸みも無い
  //   - 横に流れる太い緑の帯の間を、タンとグレーの細いほつれが埋める。帯の端は 1〜2 セルの幅まで細る
  //   - スレートブルーは細い幹と楔だけで、緑との差はごく小さい。タンの細い縁取りを伴う
  // ソース図案: Wikimedia Commons「ABU camouflage.jpg」(TravisAF、パブリックドメイン) の原寸 2592x1944。
  //   傾き (約 11.7 度) を戻し、暗い隅と右端の皺を外して、1 値 = 1 セルにまとめる:
  //   node tools/gen-src.mjs refs/private/abu.jpg src/core/abusrc.js 4 ABU --turn=-11.7
  //     --crop=315,482,2080,1521 --median=9 --blur=2 --flatten=400 --chroma=5
  //     --palette=#ada799,#737d77,#525c56,#4b5858 --dark=24 --frag=500 --cell=13
  // cells 128: 512px で 1 セル 4px。参照の短辺に入るセル数 (約 140) に近く、実物比較で縮尺が揃う
  // patchR 25: 単位はセル。緑の帯の太さ (約 20 セル) より大きく、512px に 18 枚入る
  // slopeLock: ほつれは右上がり。反転で傾きが逆になると流れが折れる
  // spread: ソースは 160x117 セルで 1 リピートに満たない。同じ幹と扇の反復を減らす。
  //   0.5 より 0.7 のほうが、シードごとの緑の面積比の振れも小さい
  // frac はソース図案の実測面積比
  name: 'ABU デジタルタイガーストライプ風 (米空軍)', kind: 'quilt', src: 'abu', ref: 'abu',
  cells: 128, patchR: 25, slopeLock: true, spread: 0.7, fragCells: 2,
  frac: [0.225, 0.310, 0.402, 0.063], divw: [1, 1, 1, 1],
  // 実測: node tools/extract-palette.mjs refs/private/abu.jpg 4 --crop=1000,700,800,800 --max-edge=800 --core=3 --median=9 --blur=3 --chroma=5
  //   写真全体で測ると緑とスレートブルーが明るさのムラに埋もれるので、明るさの揃った中央だけで測る
  colors: [
    {name:'タン',               hex:'#b9b8a7'},
    {name:'グレー',             hex:'#868d87'},
    {name:'フォリッジグリーン', hex:'#646f69'},
    {name:'スレートブルー',     hex:'#5d6868'},
  ],
};

export default {
  // スペイン陸軍の M59 rocoso。実物の特徴 (参照の一辺 600px を 9 色に色分けして測った値):
  //   - Camopedia は白を「重ね刷り」と書くが、参照の布では一番上の飛沫ではなく、地色を刷っていない布の抜きに見える。白に緑が載ると黄緑、赤が載ると橙に、下から明るく透ける
  //     → 白の版を先に置き、緑・赤・黒を半透明の版として重ねる (overprint)
  //   - 白の抜きは 2 種類。向きの揃った横長の短い線が群れて並び、少数の大きい抜きは赤に掛かる (赤の 2 割弱が橙)
  //     → brush と limb の 2 版。赤は大きい抜きに掛かる位置へ寄せる (beside)
  //   - 赤は太い塊が縦横につながる。緑は赤とほとんど重ならない (緑の版の 6%) → 緑を赤の後に置いて避けさせる (avoid)
  //   - 黒は太い胴から丸い指を何本も出し、面積の 3 割が赤に掛かって紫がかる → limb + beside
  //   - 緑は小さめの三角に近い塊で、先が尖る → 太く短い fang
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'M59 ロコソ風 (スペイン)', kind:'layered', ref:'m59es',
  // 実測: node tools/extract-palette.mjs refs/private/m59es.jpg 10 --core=2 --max-edge=600 --median=5 --chroma=3
  // (残る 2 つはタンの明部と境目の混色なので捨てる)。緑と赤の重なりは狭くて独立しないため、内側の 14×10px だけを
  // k=1 --median=3 --crop=132,440,14,10 で測った
  colors:[{name:'タン', hex:'#daaf8e'}, {name:'オフホワイト', hex:'#fdfbea'}, {name:'オリーブグリーン', hex:'#ada469'}, {name:'ライム', hex:'#cadd6d'},
          {name:'レッドブラウン', hex:'#b07463'}, {name:'オレンジ', hex:'#d67f62'}, {name:'ブラウン', hex:'#a98972'},
          {name:'チャコールグリーン', hex:'#767b6e'}, {name:'チャコールブラウン', hex:'#756965'}],
  // 面積比の実測 (透かしと折り目を除く): タン 0.45 / 白 0.04 / 緑 0.11 / 黄緑 0.005 / 赤 0.16 / 橙 0.04 / 緑+赤 0.01 / 黒 0.13 / 黒+赤 0.055。
  // cover は後の版に覆われる分を含む
  overprint:[[1, 2, 3], [1, 4, 5], [2, 5, 5], [2, 4, 6], [4, 7, 8], [5, 7, 8], [6, 7, 8]],
  flat:true, iso:true, plan:8, minFrag:45, rippleSize:[90,80],
  patches:[],
  marks:[
    {color:1, ripple:1.5, round:1, cover:.046, draw:[
      {ink:'brush', n:44, len:[40,120], r:[8,13], slope:[-.22,.06], lobes:0, bow:.06, gap:90, clump:1.8, tries:14}]},
    {color:1, ripple:4, round:3, cover:.05, draw:[
      {ink:'limb', n:4, len:[90,200], r:[22,40], bend:.6, end:.6, lobes:1, arms:.6, gap:480, tries:20}]},
    {color:4, ripple:7, round:9, cover:.27, draw:[
      {ink:'limb', n:3.2, len:[420,720], r:[44,66], bend:.6, end:.9, lobes:1.4, arms:1.8, armR:[.55,.9], gap:520, tries:40, beside:1}]},
    {color:2, ripple:6, round:5, cover:.145, avoid:2, draw:[
      {ink:'fang', n:6.5, len:[120,230], r:[44,66], arms:[1,2], slope:[-.6,.6], steep:.5, body:.6, gap:380, tries:40}]},
    {color:7, ripple:6, round:10, cover:.19, draw:[
      {ink:'limb', n:2.2, len:[340,520], r:[46,70], bend:.45, end:.7, lobes:1, arms:5, armR:[.34,.5], gap:600, tries:40, beside:2}]},
  ],
};

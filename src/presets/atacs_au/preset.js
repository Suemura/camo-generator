export default {
  // A-TACS AU (米国 Digital Concealment Systems、2009)。商用の図案なので、特徴の再現にとどめ、図案は写さない (ソースマップも作らない)。
  // 実物の特徴と、それを担う仕組みは genFlakes の説明を参照
  name:'A-TACS AU 風 (米国)', kind:'flakes', ref:'atacs_au',
  view:600, least:260, minFrag:3,
  // 段の面積比 (steps と tint) は、参照を最も近い既定色に振り分けた割合に合わせる。最暗色は 2%、最明色は 1% ほどしかない。
  // 崖 (cliff.amp) は、焦げ茶と明るい砂色が直に接する線が長く続かない高さに抑える。上げると輪郭だけが目立ち、ぼけた濃淡に見えない
  fields:[[210, 1], [95, .5], [40, .14]], warp:[210, 70], cliff:{cell:250, k:1.6, amp:.42},
  flakes:[
    {r:[11, 18], pitch:.62, p:1, speck:.05},
    {r:[6, 11], pitch:1, p:.8, speck:.055},
    {r:[3, 6], pitch:1.7, p:.35, speck:.07},
  ],
  steps:[.02, .15, .195, .14, .19, .125, .065, .01],
  tint:{color:4, area:.105, from:2, to:4, cell:130, speck:.12},
  // 実測: node tools/extract-palette.mjs refs/private/atacs_au.jpg 8 --max-edge=600 --median=3 --chroma=2.5 --core=1 (透かしの黄は除く)。
  // 最も暗い色と明るい色は面積が小さく分かれないので、範囲 395,255,30,25 と 135,205,20,15 の中央値
  colors:[{name:'ダークブラウン', hex:'#564a39'}, {name:'ブラウン', hex:'#685c4b'}, {name:'グレーブラウン', hex:'#7e735f'}, {name:'カーキブラウン', hex:'#897e63'}, {name:'オリーブ', hex:'#8e8763'},
    {name:'ダークタン', hex:'#a89a7a'}, {name:'タン', hex:'#beb193'}, {name:'ライトタン', hex:'#d7caab'}, {name:'オフホワイト', hex:'#ebe2c5'}],
};

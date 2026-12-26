export default {
  // A-TACS AU (米国 Digital Concealment Systems、2009)。商用の図案なので、特徴の再現にとどめ、図案は写さない (ソースマップも作らない)。
  // 実物の特徴と、それを担う仕組みは genFlakes の説明を参照
  name:'A-TACS AU 風 (米国)', kind:'flakes', ref:'atacs_au',
  view:600, least:260, minFrag:3,
  fields:[[210, 1], [95, .55], [40, .22]], warp:[210, 70], cliff:{cell:250, k:1.6, amp:1},
  flakes:[
    {r:[13, 21], pitch:.62, p:1, speck:.06},
    {r:[7, 13], pitch:1, p:.8, speck:.07},
    {r:[3, 6], pitch:1.7, p:.35, speck:.09},
  ],
  steps:[.07, .15, .18, .12, .17, .11, .085, .025],
  tint:{color:4, area:.09, from:2, to:4, cell:130, speck:.12},
  // 実測: node tools/extract-palette.mjs refs/private/atacs_au.jpg 8 --max-edge=600 --median=3 --chroma=2.5 --core=1 (透かしの黄は除く)。
  // 最も暗い色と明るい色は面積が小さく分かれないので、範囲 395,255,30,25 と 135,205,20,15 の中央値
  colors:[{name:'ダークブラウン', hex:'#564a39'}, {name:'ブラウン', hex:'#685c4b'}, {name:'グレーブラウン', hex:'#7e735f'}, {name:'カーキブラウン', hex:'#897e63'}, {name:'オリーブ', hex:'#8e8763'},
    {name:'ダークタン', hex:'#a89a7a'}, {name:'タン', hex:'#beb193'}, {name:'ライトタン', hex:'#d7caab'}, {name:'オフホワイト', hex:'#ebe2c5'}],
};

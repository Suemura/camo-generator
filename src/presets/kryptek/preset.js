// クリプテック・ハイランダー (米国 Kryptek、2012 年頃)。商用の図案なので、特徴の再現にとどめ、図案は写さない (ソースマップも作らない)。
// 実物の特徴と、それを担う仕組みは genScales の説明を参照。寸法は du (参照 444px 幅 = 1024 du)
export default {
  name:'クリプテック・ハイランダー風 (米国)', kind:'scales', ref:'kryptek',
  // 実測: node tools/extract-palette.mjs refs/private/kryptek.jpg 7 --max-edge=446 --median=3 --chroma=2 --core=1 (余白の白は除く)。
  // オリーブとマルーンは地や線と混ざって分かれないので、範囲 150,200,14,10 と 232,250,6,6 の中央値。線の黒と淡い色は細くて測れず、
  // 焦げ茶と地の白から一段ずつ離した判断値
  colors:[{name:'カーキ', hex:'#928569'}, {name:'オフホワイト', hex:'#c4bbaf'}, {name:'オリーブ', hex:'#6f6a4a'}, {name:'ダークブラウン', hex:'#44352c'},
    {name:'マルーン', hex:'#4b3328'}, {name:'ブラック', hex:'#2c2522'}, {name:'ペールタン', hex:'#d8d0c2'}],
  fog:{chain:[3, 2, 0, 1], share:[.2, .27, .23, .3], fields:[[330, .8], [120, .8], [58, .55]]},
  mesh:{cell:20, grow:85, R:[250, 370], gap:440, jitter:.34, line:1.3, holes:1.15, dark:5, light:6, lean:.02,
    fill:[{color:4, over:.36}, {color:5, over:.42}], glow:{color:6, reach:.6, step:.6}},
};

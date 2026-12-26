// オーストラリア陸軍の AMCU (2014〜)。マルチカムの骨格に DPCU の配色を載せた図案。寸法は du (512px・scale 1 で 1024 du 四方)。
// 識別点と再現:
//   - 色面の縁はどれも硬く、マルチカムのような溶ける階調が目立たない → flat
//   - 砂色の地に、黄緑・黄土・赤茶の横長の面が段違いに重なり、端が横へ尖る → clod を主に、sweep で流れをつなぐ
//   - 暗い灰緑は、丸いこぶの連なる短い芋虫形と、そばの小さな豆 → bean と、小さな dot
//   - 淡い桃色は、横に並ぶ丸い塊で最後に刷られる → bean
//   - 斜めに立つ細い灰緑の筋がまばらに入る → 縦の sweep
export default {
  name:'AMCU 風 (オーストラリア陸軍)', kind:'layered', ref:'amcu', flat:true, minFrag:20, round:4,
  // 実測: node tools/extract-palette.mjs refs/private/amcu.jpg 8 --core=2 --max-edge=600 --median=5 --chroma=2
  // (透かしの黄と、版の境目の混色 2 色は捨てる。ピンクは小さく、同じ手順を k=7 --chroma=3 --crop=0,0,600,280 で測った値)
  // 面積比の目標は同じ測り方の画素数から: サンド 30 / 緑 19 / 黄土 23 / 赤茶 14 / 灰緑 10 / ピンク 4%
  colors:[{name:'サンド', hex:'#bcae83'}, {name:'イエローグリーン', hex:'#9c9557'}, {name:'オーカー', hex:'#988044'},
    {name:'レッドブラウン', hex:'#957653'}, {name:'ダークグレーグリーン', hex:'#6e6d5a'}, {name:'ペールピンク', hex:'#b8a074'}],
  patches:[
    {color:1, size:[330,250], cover:.34, zone:-.6, rough:.5},
    {color:2, size:[400,170], cover:.34, zone:.9, rough:.52},
  ],
  marks:[
    {color:3, ripple:5, cover:.20, draw:[
      {ink:'clod', n:13, k:[2,3], len:[70,170], r:[12,24], sat:[0,1], gap:220},
      {ink:'fang', n:7, len:[130,230], r:[13,22], arms:[2,3], body:.7, slope:[-.4,.4], steep:.1, fork:.3, gap:200},
      {ink:'sweep', n:7, len:[110,220], r:[9,16], angle:[-.35,.35], bend:.4, wave:.2, gap:200}]},
    {color:1, ripple:4, draw:[{ink:'sweep', n:8, len:[110,220], r:[12,20], angle:[-.35,.35], bend:.4, wave:.2, gap:200}, {ink:'sweep', n:3, len:[160,260], r:[16,28], angle:[-1.5,-1.1], bend:.3, wave:.2, gap:340}]},
    {color:0, ripple:4, draw:[{ink:'clod', n:8, k:[1,3], len:[70,170], r:[10,20], sat:[0,1], gap:240}, {ink:'sweep', n:7, len:[100,220], r:[7,13], angle:[-.35,.35], bend:.4, wave:.2, gap:200}]},
    {color:4, ripple:2, cover:.10, draw:[
      {ink:'bean', n:17, k:[3,6], r:[15,22], angle:[-.3,.2], bend:.6, tail:.18, gap:210, clump:.5},
      {ink:'sweep', n:2, len:[150,240], r:[7,11], angle:[-1.5,-1], bend:.4, wave:.2, gap:480},
      {ink:'dot', n:9, r:[11,17], gap:130}]},
    {color:5, ripple:2, cover:.045, draw:[{ink:'bean', n:6, k:[2,4], r:[21,30], angle:[-.3,.3], bend:.3, gap:260, clump:.8}, {ink:'dot', n:3, r:[15,22], gap:160, clump:.8}]},
  ],
};

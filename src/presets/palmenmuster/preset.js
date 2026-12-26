// 椰子の葉迷彩 (Palmenmuster) の緑の面 (ドイツ 1940〜1942)。名称は戦後の収集家が付けたもの。寸法は du (参照 555px 幅 = 1024 du)。
// 識別点と再現:
//   - 縁が丸く波打つ大きな塊の中に、笹の葉が放射状に重なる束が離れて置かれる → frond (葉は vein で暗緑に刷る)
//   - 橙茶と黄緑の横長の塊は、縁が細く尖った毛にほつれ、互いに差し込む → flame を細かく短くする。黄緑の一部は毛が無く、片側だけが丸く波打つ → bank
//   - 暗緑の小さな楕円と、横長の短い毛が群れて散る → 大小の混ざる spray と、dot・leaf を粗密の場に乗せる
// 縁の毛。saegezahn76 の炎より細く短く、ほとんど曲げない
const HAIR = {len:[8,40], pitch:[8,15], width:[6,11], curl:.2, notch:.9, fork:.1};

export default {
  name:'パルメンムスター風 (ドイツ)', kind:'layered', ref:'palmenmuster',
  // 実測: node tools/extract-palette.mjs refs/private/palmenmuster.jpg 3 --max-edge=555 --median=3 --core=2 --chroma=4
  // Camopedia は、この布が実物か複製かを明記していない
  colors:[{name:'ダークグリーン', hex:'#3f4a36'}, {name:'オレンジブラウン', hex:'#8c7b40'}, {name:'ライトグリーン', hex:'#8b985f'}],
  flat:true, plan:8, minFrag:6,
  patches:[],
  marks:[
    {color:1, ripple:4, round:4, cover:.40, flame:HAIR, draw:[
      {ink:'clod', n:8, k:[2,4], len:[110,270], r:[20,42], sat:[0,1], gap:240, tries:24}]},
    {color:2, ripple:4, round:4, cover:.20, flame:HAIR, draw:[
      {ink:'clod', n:7, k:[1,3], len:[90,210], r:[14,32], sat:[0,1], gap:240, tries:24}]},
    {color:2, ripple:6, round:3, cover:.055, draw:[{ink:'bank', n:4, len:[120,240], r:[13,24], gap:260, tries:24}]},
    {color:1, ripple:1, round:0, draw:[{ink:'leaf', n:50, len:[16,46], r:[4,8], gap:50, tries:8, clump:-.8}]},
    {color:2, ripple:1, round:0, draw:[{ink:'leaf', n:34, len:[16,44], r:[4,8], gap:50, tries:8, clump:-.4}]},
    {color:0, ripple:3, round:0, draw:[
      {ink:'spray', n:15, n0:[10,26], len:[110,240], wide:[50,120], r:[4,12], gap:150, tries:12, clump:1},
      {ink:'dot', n:40, r:[5,14], gap:60, tries:8, clump:1.8},
      {ink:'leaf', n:120, len:[14,50], r:[4,9], gap:34, tries:8, clump:1.8}]},
    {color:1, ripple:0, round:2, cover:.085, resize:[.6,1.25,.03], bare:{w:10, vary:8, shift:[2,2]}, vein:{color:0}, draw:[
      {ink:'frond', n:1.2, hubs:[2,2], R:[80,100], cores:[2,3], leaves:[8,12], long:[.35,.75], blade:[4,7.5], tilt:[-.6,0], gap:600, tries:30}]},
    {color:2, ripple:0, round:2, cover:.065, resize:[.6,1.25,.03], vein:{color:0}, draw:[
      {ink:'frond', n:1.2, hubs:[1,2], R:[80,100], cores:[2,3], leaves:[8,12], long:[.35,.75], blade:[4,7.5], tilt:[-.6,0], gap:600, tries:60, beside:6, lap:.35}]},
  ],
};

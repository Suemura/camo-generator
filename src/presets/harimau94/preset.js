// マレーシア軍の M94、通称ハリマウ・ブラン (虎縞)。ウッドランドの 4 色のまま、黒を横縞にした図案。寸法は du (参照 600px 幅 = 1024 du)。
// 識別点と再現:
//   - 黒は、両端が細く尖る横長の縞。ゆるく波打ち、上下に間隔を空けて並ぶ → stripe (この図案のために足した筆)
//   - 茶・緑・カーキは M81 風の大きな面を横に伸ばした形で、縁はゆるく波打ち、丸い入江がある → 段違いに積んだ横長の clod
//   - 縁は滑らかで、タイガーストライプのような毛羽や細い筋は無い
export default {
  name:'ハリマウ・ブラン風 (マレーシア)', kind:'layered', ref:'harimau94',
  // 実測: node tools/extract-palette.mjs refs/private/harimau94_2.jpg 4 --crop=277,578,445,481 --max-edge=481 --median=3 --chroma=2 --core=2 (現物の上着の前身頃)
  // 形の参照にした布の写真 (harimau94.jpg) は光で白く飛び、黒が紫がかった灰に写っている。着用写真や現物の上着よりずっと淡いので、色には使わない
  colors:[{name:'グリーン', hex:'#384f34'}, {name:'カーキ', hex:'#ab9e7d'}, {name:'ブラウン', hex:'#5c483c'}, {name:'ブラック', hex:'#28292c'}],
  flat:true, plan:8, minFrag:60, rippleSize:[90,60],
  patches:[],
  marks:[
    {color:1, ripple:8, round:5, cover:.33, resize:[.5,1.3], draw:[
      {ink:'clod', n:3.4, k:[2,4], len:[200,420], r:[30,54], sat:[0,0], gap:420, tries:30}]},
    {color:2, ripple:8, round:5, cover:.40, resize:[.5,1.3], draw:[
      {ink:'clod', n:3.4, k:[2,4], len:[200,440], r:[30,54], sat:[0,0], gap:400, tries:40, beside:0, lap:.35},
      {ink:'brush', n:2, len:[180,340], r:[34,54], slope:[-.3,.3], branch:.8, lobes:1.6, gap:360, tries:30}]},
    {color:3, ripple:3, round:2, cover:.24, resize:[.6,1.2], draw:[
      {ink:'stripe', n:5.4, len:[420,860], r:[24,42], slope:[-.12,.3], gap:330, tries:40, clear:20}]},
  ],
};

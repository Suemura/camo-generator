// MM-14 海軍型 (ウクライナ、2017 年に確認。Wikimedia Commons の分類名は MM-16F)。資料は陸軍の MM-14 の配色違いとするが、形状は共有しない:
// 着用写真では黒に近い版が 15% ほどあり、横長の塊にもなる。MM-14 (mm14) の最暗色は 3% の鎖だけなので、色替えではこの塊が出ない。
// 2 枚の布を重ねても、図案が一致する位置は見つからなかった。
//   - 紺が地で、淡い青と灰青緑の横長の塊が載る → 層の並びと刷る順は mm14 を土台にし、比率・塊の大きさ・横への伸びを参照に寄せる
//   - 最暗色は塊と、対角に伸びる鎖の 2 種類 → 成長の層と chain の層
export default {
  name:'MM-14 海軍型 (ウクライナ)', kind:'growth', ref:'mm14_navy',
  cell:4, growDither:0, growClean:true, sizeByWidth:true,
  layers:[
    {color:1, ratio:.32, eat:[0], brush:2, min:.005, max:.026, compact:.45, drift:.8, elongX:1.2, jitter:1.2, wander:.5, stratify:4},
    {color:2, ratio:.21, eat:[0,1], brush:2, min:.002, max:.016, compact:.45, drift:.8, elongX:1.2, jitter:1.2, wander:.5, stratify:5},
    {color:3, ratio:.12, eat:[0,1,2], brush:2, min:.002, max:.012, compact:.45, drift:.8, elongX:1.2, jitter:1.2, wander:.5, stratify:5},
    {color:1, ratio:.04, eat:[0,2,3], brush:2, min:.0003, max:.003, compact:.45, drift:.8, elongX:2.5, jitter:1.2, wander:.5},
    {color:2, ratio:.025, eat:[0,1], brush:2, min:.0004, max:.002, compact:.45, drift:.8, elongX:1.2, jitter:1.2, wander:.5},
    {color:0, ratio:.03, eat:[1,2,3], brush:2, min:.0004, max:.002, compact:.45, drift:.8, elongX:1.2, jitter:1.2, wander:.5},
    {color:3, ratio:.022, eat:[0,1,2], chain:true, min:.003, max:.006},
    {color:3, ratio:.006, eat:[0,1,2], brush:2, min:.0004, max:.0007},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/mm16f_a.jpg 4 --core=2 --max-edge=3240 --median=5 --chroma=2.5 --flatten=150 --crop=200,650,470,500
  // 日なたの上着を、しわの陰影をならして測った。Camopedia の写真 (mm14_navy.jpg) は日陰で青が強く出るので使わない
  colors:[{name:'ネイビーブルー', hex:'#253752'}, {name:'ペールブルーグレー', hex:'#8ea4bf'}, {name:'ブルーグレー', hex:'#56708d'}, {name:'ブラック', hex:'#18202b'}],
};

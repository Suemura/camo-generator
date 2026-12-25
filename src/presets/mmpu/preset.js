// MMPU (オーストラリア海軍、2021〜)。マルチカム系の海軍専用図案。実物の特徴:
//   - 灰の地が、紫がかった淡い灰と暗い灰へ滑らかに移る → 地の patches 2 枚に階調を付ける
//   - 横長の小斑が全面に密に載り、暗い灰とオリーブと炭色が群れになる。マルチカムのような大きい焦茶の枝やクリームの塊は無い
//     → 短い brush と dot を、個数を増やして 3 色で重ねる
//   - 斜めに立つオリーブの小枝が、まばらに入る → 細い sweep
export default {
  name:'MMPU (オーストラリア海軍)', kind:'layered', ref:'mmpu',
  // 実測: node tools/extract-palette.mjs refs/private/mmpu.jpg 8 --core=2 --max-edge=600 --median=5 --chroma=2
  // (透かしの黄と、オリーブと灰の混色は捨てる)。布の写真はわずかに黄色へ寄り、着用写真では全体が青みの灰に見えるが、基準になる色が写っていないので補正しない
  colors:[{name:'グレー', hex:'#707072'}, {name:'ダークグレー', hex:'#515152'}, {name:'ライトグレー', hex:'#9a9392'}, {name:'ペールグレー', hex:'#aea39d'},
    {name:'オリーブ', hex:'#5f5d4a'}, {name:'チャコールグレー', hex:'#444341'}],
  patches:[
    {color:2, size:[420,170], cover:.52, zone:1.1, rough:.55, soft:[.05,.4,60], to:3, tone:1, ramp:[.1,.6,1]},
    {color:1, size:[360,150], cover:.22, zone:-1.2, rough:.5, soft:[-.1,.25,80], to:0, tone:0, ramp:[.1,.6,.8]},
  ],
  marks:[
    {color:0, to:1, tone:0, ramp:[0,.5,.5], ripple:8, draw:[{ink:'brush', n:34, len:[80,210], r:[11,20], slope:[-.18,.18], branch:.6, gap:140}]},
    {color:3, to:2, tone:0, ramp:[0,.5,.6], ripple:8, draw:[{ink:'brush', n:16, len:[80,200], r:[11,20], slope:[-.18,.18], branch:.4, gap:180}]},
    {color:4, ripple:7, draw:[
      {ink:'brush', n:34, len:[45,120], r:[12,20], slope:[-.15,.15], branch:.2, gap:130, clump:1.4},
      {ink:'dot', n:22, r:[9,17], gap:90, clump:1.4}]},
    {color:1, ripple:7, draw:[
      {ink:'brush', n:46, len:[55,160], r:[11,19], slope:[-.15,.15], branch:.4, gap:110, clump:.8},
      {ink:'dot', n:18, r:[9,16], gap:90, clump:.8}]},
    {color:5, ripple:7, draw:[
      {ink:'brush', n:26, len:[45,120], r:[11,18], slope:[-.15,.15], branch:.3, gap:140, clump:1.1},
      {ink:'dot', n:14, r:[9,16], gap:90, clump:1.1}]},
    {color:4, to:1, tone:0, ramp:[0,.5,.6], ripple:2, draw:[{ink:'sweep', n:2, len:[180,300], r:[7,11], angle:[-1.5,-.7], bend:.2, wave:.1, gap:480}]},
  ],
};

// マルチカム風 (Crye Precision MultiCam)。図案の複製ではなく特徴の手続き再現 (ソースマップは作らない)。
// 寸法は du (512px・scale 1.0 で 1024 du 四方)。参照の布 (幅およそ 45cm) の 1200px 換算と同じ縮尺
export default {
  name:'マルチカム風', kind:'layered', ref:'multicam',
  // 参照 (ripstop の正面写真) は紫かぶりとフラッシュの黒浮きがあり、そのまま k-means すると全色が灰紫になる。
  // 版ごとの平坦部の中央値を取り、焦茶とクリームを基準にチャンネル別の一次補正
  // (R*1.408-67.2, G*1.25-39.5, B*1.115-46.4) を掛けた値。係数は焦茶 rgb(101,82,90) → #4b3f36、
  // クリーム rgb(199,198,212) → #d5d0be の 2 点で決まる。この 2 色は実測ではなく判断値で、白いシーツの写った別写真と
  // 米陸軍 MultiCam 旗の色を参考にした。緑は補正後も青緑に残るため、別写真の実測値 rgb(105,111,93) と平均した
  colors:[
    {name:'オリーブ', hex:'#93906d'}, {name:'ブラウン', hex:'#827259'}, {name:'ペールグリーン', hex:'#abb095'},
    {name:'タン', hex:'#c3b39d'}, {name:'ダークグリーン', hex:'#647a61'}, {name:'ダークブラウン', hex:'#4b3f36'},
    {name:'クリーム', hex:'#d5d0be'}],
  // 地 (index 0 のオリーブの上に、下から順に重ねる)。
  // zone: 共有の大きな場との相関 (茶は正、淡色・緑は負 → 茶の広い面と淡色の広い面に分かれる)
  // soft: [硬→軟の切替域, 溶け幅]。同じ輪郭が片側はくっきり、片側は溶ける実物の縁を作る
  // ramp: 面の中での color → to の移り変わり [開始, 終了, 最大比]
  patches:[
    {color:1, size:[420,200], cover:.46, zone:1.5,  rough:.55, soft:[-.05,.35,90],  to:3, tone:1, ramp:[.22,.6,.5]},
    {color:2, size:[420,190], cover:.20, zone:-1.3, soft:[-.25,.15,110], to:0, tone:0, ramp:[.1,.5,.5]},
    {color:0, size:[230,95],  cover:.07, zone:0,    rough:.6,  soft:[.15,.45,30],   to:2, tone:1, ramp:[.1,.5,.6]},
    {color:3, size:[300,120], cover:.14, zone:-1.1, rough:.55, soft:[.05,.4,60],    to:2, tone:0, ramp:[.05,.45,.7]},
    // 緑の斑は輪郭が硬いまま中身がオリーブへ抜ける。マルチカムで最も目立つ階調
    {color:4, size:[360,170], cover:.23, zone:-.5,  rough:.55, soft:[.2,.5,40],     to:0, tone:0, ramp:[-.12,.3,.85]},
  ],
  // 図形 (下から順)。n: 1024 du 四方あたりの個数、gap: 望ましい間隔、clump: 粗密への追従、ripple: 輪郭の揺れ
  marks:[
    {color:3, to:2, tone:0, ramp:[0,.4,.7], ripple:9, draw:[{ink:'brush', n:8, len:[45,110], r:[8,15], slope:[-.5,.5], gap:160}]},
    {color:1, ripple:9, draw:[{ink:'dot', n:4, r:[6,11], gap:160}, {ink:'leaf', n:5, len:[40,100], r:[7,12], gap:160}]},
    // オリーブの茎は茶の面を縦に割り、クリームの点が沿って並ぶ
    {color:0, to:2, tone:1, ramp:[0,.5,.4], ripple:2, draw:[{ink:'stalk', n:4.5, len:[150,270], r:[8,14], gap:300, onBrown:true, beaded:true}]},
    {color:0, to:2, tone:1, ramp:[0,.5,.4], ripple:5, draw:[{ink:'leaf', n:14, len:[50,140], r:[7,13], gap:160, onBrown:true}]},
    {color:4, to:0, tone:0, ramp:[0,.5,.5], ripple:1.5, draw:[{ink:'stalk', n:5, len:[130,240], r:[6,9], gap:300}]},
    {color:4, to:0, tone:0, ramp:[0,.5,.5], ripple:5, draw:[{ink:'leaf', n:13, len:[45,120], r:[7,13], gap:160}]},
    {color:5, ripple:8, draw:[
      {ink:'brush', n:7, len:[160,260], r:[15,21], branch:.45, steep:true, gap:290, clump:1.1},
      {ink:'brush', n:12, len:[65,130], r:[12,18], gap:180, clump:1.1},
      {ink:'row', n:3, r:[9,18], gap:150, clump:1.1},
      {ink:'dot', n:7, r:[8,16], gap:110, clump:1.1}]},
    {color:6, ripple:8, avoid:6, beads:{r:[9,16]}, draw:[
      {ink:'brush', n:2.3, len:[200,300], r:[21,30], branch:1.5, bow:.13, lobes:1.6, gap:480},
      {ink:'brush', n:5, len:[70,130], r:[15,22], branch:.3, slope:[-.2,.45], lobes:1.3, gap:240, clump:.9},
      {ink:'dot', n:9, r:[10,17], gap:120, clump:.9}]},
  ],
};

// OCP 風 (Scorpion W2、米陸軍 2015〜)。マルチカムの兄弟図案で、縦の茎を持たず、階調が布を貫く縞になる。
// 緑の面は縦縞 (オリーブ↔緑)、茶の面は横縞 (茶↔セージ) に移り、2 方向の階調が硬い輪郭で切り替わるのが識別点。
// 寸法は du で、縦リピート 25.25in ≒ 1710 du の実寸合わせ (1 du = 0.375mm)。縞の周期・版の面積比・斑の寸法は
// Commons の全幅スウォッチの実測。このスウォッチは横に約 1.37 倍伸びた画像なので、布写真と重ねて縦横比を戻した
export default {
  name:'OCP 風 (スコーピオン W2)', kind:'layered', ref:'ocp',
  // 布の写真 2 枚 (Commons「OCP Pattern (SECAF visit (cropped)).jpeg」「OCP SW2.jpg」) の、階調の途中を除いた
  // 平坦部の中央値の平均。後者は黒浮きがあるため、焦茶とクリームの 2 点で前者に合わせてから平均した。
  // 全幅スウォッチは配色が様式化されていてセージの版を欠くので、色には使わない
  colors:[
    {name:'オリーブ', hex:'#99946f'}, {name:'ブラウン', hex:'#775944'}, {name:'ライトセージ', hex:'#aca996'},
    {name:'タン', hex:'#c6b4a2'}, {name:'ダークグリーン', hex:'#5b644b'}, {name:'バークブラウン', hex:'#342b2c'},
    {name:'ダーククリーム', hex:'#c0baad'}],
  // 縞。len: 間隔、sway: [うねりの波長, 蛇行の強さ, 所々で弱める強さ]。tone 2 から順にこの縞を指す
  bands:[
    {axis:'x', len:900, sway:[1500,.45,1.8]},
    {axis:'x', len:620, sway:[1300,.45,1.8]},
    {axis:'y', len:860, sway:[1700,.35,1.5]},
    {axis:'y', len:480, sway:[1300,.35,1.5]},
  ],
  // 細かい輪郭 (oct / round) と横向きのほつれ (comb: [ずらし幅, 横, 縦の波長])。warp を小さくしマーブル状の巻きを避ける
  oct:6, round:3, warp:[34,26],
  comb:[70,110,24],
  base:{to:4, tone:2, ramp:[.45,.75,1]},
  // 下から: 緑 / 茶 (→セージ) / タン (→茶、淡い帯に寄せる) / 茶の欠片 / オリーブの欠片 / 緑の欠片。
  // 同じ系統を別の縞で 2 度重ね、階調どうしが硬い縁で隣り合う所を作る
  patches:[
    {color:4, size:[330,200], cover:.27, zone:0, rough:.64, to:0, tone:3, ramp:[.55,.9,1]},
    {color:1, size:[420,190], cover:.46, zone:.7, rough:.64, to:2, tone:4, ramp:[.5,.85,1]},
    {color:3, size:[230,95],  cover:.12, zone:.4, rough:.66, band:[2,.6], to:1, tone:5, ramp:[.3,.8,.9]},
    {color:1, size:[180,80],  cover:.05, zone:0, rough:.66, to:2, tone:5, ramp:[.5,.9,.8]},
    {color:0, size:[170,80],  cover:.09, zone:0, rough:.66, to:4, tone:2, ramp:[.6,.95,.8]},
    {color:4, size:[170,80],  cover:.09, zone:0, rough:.66, to:0, tone:3, ramp:[.5,.9,1]},
  ],
  rippleSize:[36,26],
  // 焦茶とクリームは短い太筆を段違いに積んだ塊 + 散る点。同じ粗密の場に寄せ、2 色が近くに集まる
  marks:[
    {color:5, ripple:10, draw:[
      {ink:'clod', n:5, k:[1,3], len:[70,135], r:[16,26], sat:[1,5], gap:290, clump:1.7},
      {ink:'clod', n:14, k:[1,2], len:[36,80], r:[11,19], sat:[0,3], gap:150, clump:1.7},
      {ink:'dot', n:9, r:[6,11], gap:80, clump:2}]},
    {color:6, ripple:10, avoid:0, draw:[
      {ink:'clod', n:3.8, k:[2,3], len:[85,150], r:[18,28], sat:[1,5], gap:380, clump:1.7},
      {ink:'clod', n:7, k:[1,2], len:[38,85], r:[13,20], sat:[1,3], gap:190, clump:1.7},
      {ink:'dot', n:8, r:[6,11], gap:80, clump:2}]},
  ],
};

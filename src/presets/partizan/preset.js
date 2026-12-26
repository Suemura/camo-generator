// ロシアの SS-Leto (夏)。迷彩服の名前からパルチザンと呼ばれる (2004 年頃〜)。樫の葉迷彩 (eichenlaub) の系統で、寸法は du (参照 350px 幅 = 1024 du)。
// 識別点と再現:
//   - 緑の地が広く空き、塊は群れて集まる → どの版も clump を強くし、同じ粗密の場に乗せる
//   - 砂色の塊の縁が、短い角張った歯で細かく切れ込む → frill の len を短く密に植える
//   - 砂色を灰茶、その外を暗緑が囲む。縁取りの幅は場所で大きく変わる → rims
//   - 密な所では砂色に灰茶の楕円が並んで穴のように見える → on で砂色の内側に置く
//   - 緑の上に、砂色の芯を持つ小さな輪と、暗い楕円が散る → 小さな dot と rims
export default {
  name:'パルチザン風 (ロシア)', kind:'layered', ref:'partizan',
  // 実測: node tools/extract-palette.mjs refs/private/partizan.jpg 5 --max-edge=350 --median=3 --core=1
  // (残る 1 色 #c5ad8b は砂色と灰茶の混色なので捨てる)。参照が小さく、細い縁取りは隣と混ざっている
  colors:[{name:'グリーン', hex:'#7c9a7c'}, {name:'ブラックグリーン', hex:'#404c48'}, {name:'グレーブラウン', hex:'#666a64'}, {name:'サンド', hex:'#e6cbab'}],
  flat:true, iso:true, plan:8, minFrag:26,
  patches:[],
  marks:[
    {color:1, ripple:2, round:2, cover:.36, draw:[
      {ink:'limb', n:6, len:[170,380], r:[34,64], bend:.9, end:.8, lobes:2.4, arms:2.2, gap:260, tries:30, clump:3},
      {ink:'dot', n:6, r:[16,27], gap:150, tries:20}],
     frill:[{r:[11,20], step:2.6, out:[.1,.7]}]},
    {color:2, ripple:2, round:2, cover:.25, draw:[
      {ink:'limb', n:9, len:[120,300], r:[24,48], bend:.9, end:.8, lobes:2.2, arms:1.6, gap:220, tries:36, clump:1.5, beside:0, lap:1}],
     frill:[{r:[9,17], step:2.8, out:[.1,.6]}]},
    {color:3, ripple:0, round:1, cover:.225, rims:[{color:1, w:15, vary:24}, {color:2, w:8, vary:20}], draw:[
      {ink:'limb', n:19, len:[90,230], r:[10,24], bend:1, end:.7, lobes:2, arms:2.8, gap:150, tries:40, clump:.8, beside:1, lap:1},
      {ink:'dot', n:15, r:[9,17], gap:110, tries:24}],
     frill:[{r:[6,11], step:2.1, len:[7,24], tip:[.7,1], lean:.5, calm:.15}]},
    {color:2, on:2, ink:'dot', r:[9,16], cell:44, p:.8, margin:4, ripple:1},
  ],
};

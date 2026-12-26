// ロシアの SS-Leto (夏)。迷彩服の名前からパルチザンと呼ばれる (2004 年頃〜)。樫の葉迷彩 (eichenlaub) の系統で、寸法は du (参照 350px 幅 = 1024 du)。
// 識別点と再現:
//   - 緑の地が広く空き、塊は群れて集まる → どの版も clump を強くし、同じ粗密の場に乗せる
//   - 砂色の塊の縁が、短い角張った歯で細かく切れ込む → frill の len を、太い段と細かい段の 2 つで植える
//   - 砂色を茶、その外を暗緑が囲む。縁取りの幅は場所で大きく変わる → rims
//   - 密な所では砂色に茶の楕円が並んで穴のように見える → on で砂色の内側に置く
//   - 緑の上に、砂色の芯を持つ小さな輪と、暗い楕円が散る → 小さな dot と rims。細い三日月形の線も混ぜる → sweep
export default {
  name:'パルチザン風 (ロシア)', kind:'layered', ref:'partizan_3',
  // 実測: node tools/extract-palette.mjs refs/private/partizan_3.jpg 5 --max-edge=300 --median=3 --core=1
  // (図案が平らに写った画像。残る 1 色 #8e7748 は砂色と茶の境目の混色なので捨てる)
  // 面積比は、最も近い既定色に振り分けて 緑 38 / 黒緑 12 / 茶 29 / 砂 21%
  // 布の写真 (partizan.jpg) は光で淡く青みに寄り、着用写真よりずっと薄く見えるので、色には使わない
  colors:[{name:'グリーン', hex:'#596b37'}, {name:'ブラックグリーン', hex:'#2c301e'}, {name:'ブラウン', hex:'#4d4231'}, {name:'サンド', hex:'#ba914b'}],
  flat:true, iso:true, plan:8, minFrag:26,
  patches:[],
  marks:[
    {color:1, ripple:2, round:2, cover:.24, draw:[
      {ink:'limb', n:6, len:[170,380], r:[34,64], bend:.9, end:.8, lobes:2.4, arms:2.2, gap:260, tries:30, clump:3},
      {ink:'dot', n:6, r:[16,27], gap:150, tries:20}],
     frill:[{r:[11,20], step:2.6, out:[.1,.7]}]},
    {color:2, ripple:2, round:2, cover:.33, draw:[
      {ink:'limb', n:9, len:[120,300], r:[24,48], bend:.9, end:.8, lobes:2.2, arms:1.6, gap:220, tries:36, clump:1.5, beside:0, lap:1}],
     frill:[{r:[9,17], step:2.8, out:[.1,.6]}]},
    // 緑に浮く細い三日月形の線
    {color:2, ripple:0, round:0, draw:[{ink:'sweep', n:5, len:[60,130], r:[3,5], angle:[-.9,.9], bend:1.3, wave:.25, gap:300, tries:24, clump:-1}]},
    // 砂色。歯は太い枝状の段と、その上の細かい段の 2 つ。1 段だけだと丸い波に見える
    {color:3, ripple:0, round:0, cover:.225, rims:[{color:1, w:9, vary:26}, {color:2, w:3, vary:22}], draw:[
      {ink:'limb', n:19, len:[90,230], r:[9,21], bend:1, end:.7, lobes:2, arms:2.8, gap:150, tries:40, clump:.8, beside:1, lap:1},
      {ink:'dot', n:15, r:[7,17], gap:110, tries:24}],
     frill:[{r:[6,10], step:2.7, len:[12,40], tip:[.45,.8], lean:1.1, calm:.25}, {r:[3,5], step:2.4, len:[7,18], tip:[.4,.8], lean:1, calm:.4}]},
    {color:2, on:3, ink:'dot', r:[9,16], cell:44, p:.8, margin:4, ripple:1},
  ],
};

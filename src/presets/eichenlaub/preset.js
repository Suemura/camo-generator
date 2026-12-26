// 樫の葉 (Eichenlaubmuster) の夏面 (ドイツ 1941〜1945)。寸法は du (参照のタイル 316px = 1024 du)。
// 識別点と再現:
//   - 茶の地が最も広く、塊のない所が大きく空く → どの版も clump を強くし、同じ粗密の場に集める
//   - 緑の塊は、小さな丸い葉が寄り集まった形で、間から下の暗色がのぞく → 細く枝の多い胴に、大小の円を植える (limb + frill)
//   - 塊の下に、暗緑と黒の面がずれて重なる → 下の版に掛かる位置へ寄せる (beside)
//   - 塊の中に黒い楕円が散る → on
//   - 茶の地には、暗緑の輪で縁取られた緑の斑と、黒い斑がまばらに散る (B 型の「輪つき」) → 小さな dot と rims
export default {
  name:'アイヒェンラウプムスター風 (ドイツ)', kind:'layered', ref:'eichenlaub_3',
  // 実測: node tools/extract-palette.mjs refs/private/eichenlaub_3.jpg 5 --max-edge=316 --median=3 --core=1
  // (図案が平らに写ったタイル画像。残る 1 色 #5a5331 は茶と緑の境目の混色なので捨てる)
  // 面積比は、最も近い既定色に振り分けて 茶 34 / 暗緑 34 / 黒 16 / 緑 17%。暗緑には茶や緑の境目の混色が入るので、茶は 4 割を目安にする
  // 布の接写 (eichenlaub.jpg) は塊の多い所だけが写り、茶の地が実際より狭く見えるので、割合には使わない
  colors:[{name:'ブラウン', hex:'#725940'}, {name:'ダークグリーン', hex:'#494c2b'}, {name:'ブラックグリーン', hex:'#2c2e1e'}, {name:'グリーン', hex:'#666e3c'}],
  flat:true, iso:true, plan:8, minFrag:14,
  patches:[],
  marks:[
    {color:1, ripple:2, round:1, cover:.30, draw:[
      {ink:'limb', n:9, len:[100,260], r:[22,46], bend:1, end:.8, lobes:2.4, arms:2, gap:200, tries:30, clump:2.5}],
     frill:[{r:[6,12], step:2.6, out:[.3,1.1]}]},
    {color:2, ripple:2, round:0, cover:.27, draw:[
      {ink:'limb', n:13, len:[90,230], r:[16,34], bend:1, end:.7, lobes:2.4, arms:2.4, gap:170, tries:36, clump:2.5, beside:0, lap:.7},
      {ink:'dot', n:60, r:[5,10], gap:50, tries:24}],
     frill:[{r:[5,10], step:2.7, out:[.4,1.3]}]},
    {color:3, ripple:0, round:0, cover:.25, rims:[{color:1, w:4, vary:9}], draw:[
      {ink:'limb', n:34, len:[50,130], r:[10,18], bend:1.2, end:.8, lobes:2.6, arms:3.2, armR:[.7,1.1], gap:88, tries:44, clump:3.5, beside:1, lap:.8},
      {ink:'dot', n:42, r:[6,11], gap:58, tries:24, clump:-.3}],
     frill:[{r:[6,11], step:2.9, out:[.5,1.5]}]},
    {color:2, on:2, ink:'dot', r:[6,11], cell:38, p:.6, margin:1, ripple:3},
  ],
};

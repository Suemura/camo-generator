export default {
  // 東ドイツの Flächentarn (通称 Blumentarn / Kartoffelmuster)。実物の特徴:
  //   - 茶の大きな塊は腕を伸ばしてつながり、淡緑は太くまとまった塊、青緑は小さい塊。どれも向きは揃わない → limb
  //   - どの塊も縁が細かくちぎれる。外側は大小の丸い粒、粒の間は鋭い切れ込み。少しだけ離れた粒もある → frill
  //   - 淡緑は茶と縁を接して並び、境目に地の細い線が所々のぞく (版ずれ) → beside と bare
  //   - 青緑はほとんどが地の上に単独で載る → avoid
  // 参照は権利表記の無い布地写真と CC BY-SA の写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'フレッヒェンタルン風 (東ドイツ)', kind:'layered', ref:'flachentarn58',
  // 実測: node tools/extract-palette.mjs refs/private/flachentarn58.jpg 5 --max-edge=800 --core=3 --median=7 --chroma=3
  // (5 つ目は中央の透かしの黄色なので捨てる)。別の布の写真 (Commons) では地が灰色 #b1b0a9、青緑が #4b7774 に寄る
  colors:[{name:'グレーベージュ', hex:'#b4a29a'}, {name:'カーキブラウン', hex:'#9f8260'}, {name:'ペールグリーン', hex:'#88977c'}, {name:'ブルーグリーン', hex:'#336852'}],
  // 面積比の実測 (参照 / Commons の写真): 地 0.32 / 0.34、茶 0.39 / 0.37、淡緑 0.22 / 0.20、青緑 0.07 / 0.09。茶の cover は淡緑に覆われる分を含む
  // 参照 (600px 幅) を 512px とみなした寸法。frill は大きなうねり・丸い粒・細かい粒の 3 段
  flat:true, iso:true, plan:8, minFrag:24,
  patches:[],
  marks:[
    {color:1, ripple:0, round:1, cover:.46, draw:[
      {ink:'limb', n:6, len:[280,520], r:[40,68], bend:.9, end:.8, lobes:1.6, arms:2, gap:380, tries:24}],
     frill:[{r:[24,44], step:1.6, out:[-.7,.4]}, {r:[10,20], step:1.35, out:[-.4,.65], drop:.012}, {r:[5,9], step:1.4, out:[-.1,.75], drop:.03}]},
    {color:2, ripple:0, round:1, cover:.225, bare:{w:0, vary:14, shift:[3,-2]}, draw:[
      {ink:'limb', n:3, len:[170,330], r:[54,84], bend:.8, end:.9, lobes:1.6, arms:.7, gap:480, tries:24, beside:0}],
     frill:[{r:[24,40], step:1.6, out:[-.7,.3]}, {r:[10,18], step:1.35, out:[-.4,.65], drop:.012}, {r:[5,9], step:1.4, out:[-.1,.75], drop:.03}]},
    {color:3, ripple:0, round:1, cover:.08, avoid:[0,1], bare:{w:0, vary:14, shift:[-2,2]}, draw:[
      {ink:'limb', n:2.6, len:[130,250], r:[26,42], bend:.7, end:.9, lobes:1.6, arms:.8, gap:560, tries:60}],
     frill:[{r:[18,28], step:1.6, out:[-.6,.5]}, {r:[9,17], step:1.35, out:[-.3,.75], drop:.02}, {r:[5,8], step:1.4, out:[0,.8], drop:.05}]},
  ],
};

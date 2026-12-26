// ハンガリーの「葉柄」(levélmintás) の 2 番目の図案・緑版 (通称 Leaf II)。実物の特徴:
//   - 塊の縁が、カシワの葉のように短い歯で切れ込む。歯は先が丸く、間隔・長さ・傾きが不揃いで、深く裂けた所と浅い所が入れ替わる → frill の len
//   - 明るい緑と青緑がどちらも広くつながり、入り組む → 緑を地にして、枝状の青緑を面積の 6 割弱まで重ねる
//   - 赤紫の茶と橙寄りのカーキの塊が離れて散り、まわりに緑の縁がのぞく → avoid と apart、bare
//   - カーキだけは切れ込みが浅い。ただし所々に尖った張り出しがある → 短い歯と、まばらな太い歯
//   - 塊は少し伸び、向きは揃わない → limb
// 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
export default {
  name:'ハンガリー リーフ II 風', kind:'layered', ref:'leaf70hu',
  // 実測: node tools/extract-palette.mjs refs/private/leaf70hu.jpg 5 --max-edge=600 --core=3 --median=7 --chroma=3
  // (5 つ目 #93837c は版の境目と透かしの混色なので捨てる。k=4 だと透かしの影が茶に混ざる)
  colors:[{name:'ライトグリーン', hex:'#7ea886'}, {name:'ブルーグリーン', hex:'#5d8f7a'}, {name:'パープルブラウン', hex:'#ab787c'}, {name:'カーキ', hex:'#f9cf98'}],
  // 面積比の実測 (gen-src.mjs に同じ前処理、混色を除いて按分): 緑 0.31、青緑 0.34、茶 0.16、カーキ 0.19。青緑の cover は上の 2 色に覆われる分を含む
  // 参照 (600px 幅) を 512px とみなした寸法。frill は葉の裂片にあたる太い歯・細かい歯の 2 段。3 段以上にすると海岸線に見える
  // apart は歯を植える前の胴どうしの距離なので、向かい合う歯の長さを見込んで広めに取る
  flat:true, iso:true, plan:8, minFrag:110,
  patches:[],
  marks:[
    {color:1, ripple:0, round:2, cover:.58, draw:[
      {ink:'limb', n:11, len:[190,400], r:[23,50], bend:1, end:.8, lobes:2.2, arms:2.8, gap:290, tries:24}],
     frill:[{r:[13,24], step:2.6, len:[10,56], tip:[.5,.8], lean:.8, calm:.3}, {r:[6,11], step:2.3, len:[12,40], tip:[.55,.85], lean:.8, calm:.4}]},
    {color:2, ripple:0, round:1, cover:.17, bare:{w:7, vary:26, shift:[3,-3]}, draw:[
      {ink:'limb', n:6.6, len:[160,320], r:[26,46], bend:1, end:.5, lobes:2.4, arms:2, gap:430, tries:40, clear:16}],
     frill:[{r:[11,20], step:2.6, len:[14,56], tip:[.45,.7], lean:.9, calm:.25}, {r:[5,9], step:2.2, len:[12,40], tip:[.5,.75], lean:1, calm:.45}]},
    {color:3, ripple:0, round:1.5, cover:.18, avoid:[1], bare:{w:2, vary:22, shift:[-3,3]}, draw:[
      {ink:'limb', n:3, len:[180,320], r:[40,72], bend:1.1, end:.5, lobes:2, arms:1.3, gap:560, tries:48, clear:20, apart:36},
      {ink:'limb', n:5, len:[60,130], r:[13,26], bend:.8, end:.4, lobes:1.6, arms:.8, gap:300, tries:48, clear:20, apart:36}],
     frill:[{r:[12,22], step:3.2, len:[8,48], tip:[.2,.5], lean:.9, calm:.1}, {r:[6,11], step:2.6, len:[4,20], tip:[.4,.7], lean:.9, calm:.15}]},
  ],
};

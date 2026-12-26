// 台湾の海軍陸戦隊のデジタル虎斑迷彩 (2017)。識別点と再現:
//   - 暗い緑・紫がかった灰・焦げ茶が横長の面で入り組む。明るさの差は小さく、境目は 1〜3 セルの粒で溶け合う
//     → 緑を地にして横へ伸ばして育て、growDither で縁を崩す
//   - 明るいクリーム色の細い線が、面の境目に沿って横へ走り、右下がりに階段状に折れる。途切れて粒になる → ridge
//   - 線の間隔はゆるくそろい、線のまわりに 1〜2 セルの粒が散る → ridge の row と speck
export default {
  name:'海軍陸戦隊 デジタル虎斑風 (台湾)', kind:'growth', ref:'rocmc17',
  cell:4, growDither:3, sizeByWidth:true,
  layers:[
    {color:1, ratio:.50, eat:[0], min:.008, max:.032, compact:.2, drift:1.6, jitter:1.6, wander:.6, elongX:2.2, rough:{amp:4, w:14, h:7}, stratify:6},
    {color:2, ratio:.235, eat:[0,1], min:.004, max:.020, compact:.2, drift:1.6, jitter:1.6, wander:.6, elongX:2, rough:{amp:4, w:14, h:7}, stratify:6},
    {color:0, ratio:.035, eat:[1,2], min:.0006, max:.004, compact:.2, drift:1.6, jitter:1.6, wander:.6, elongX:1.8, stratify:8},
  ],
  ridge:{color:3, row:9, len:[10, 64], space:.4, thick:[.6, 2.4], slope:.3, sway:.5, snap:.3, gap:.045, speck:.26},
  // 実測: 布の拡大写真 (rocmc17_3) と制服の写真 (rocmc17_2) を同じ手順で測った平均。前者は青みに、後者は室内の照明で黄みに寄っているので、平均して偏りを打ち消す
  //   node tools/extract-palette.mjs refs/private/rocmc17_3.png 4 --max-edge=512 --median=5 --chroma=3 --core=1 → #4e5d4e #3e3d47 #4c3b3f #e8dabc
  //   node tools/extract-palette.mjs refs/private/rocmc17_2.jpg 4 --max-edge=600 --median=5 --chroma=3 --core=1 → #51603f #655541 #dcc68a (最も暗い #29291f は影と混ざって紫みが消えるので使わず、パープルグレーは前者だけの値)
  // 形の参照にした布の写真 (rocmc17.png) は明るく写りすぎていて、ほかの写真より緑が灰みに、暗い面が淡く見えるので、色には使わない
  colors:[{name:'ダークグリーン', hex:'#505e46'}, {name:'ダークパープルグレー', hex:'#3e3d47'}, {name:'ダークブラウン', hex:'#584840'}, {name:'クリーム', hex:'#e2d0a3'}],
};

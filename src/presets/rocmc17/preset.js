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
  // 実測: node tools/extract-palette.mjs refs/private/rocmc17.png 5 --max-edge=600 --median=5 --chroma=4 --core=1 --flatten=200 (透かしの黄は除く)。
  // 布の拡大写真で、制服の写真 (rocmc17_2) はこれよりずっと暗く、緑も濃い。撮り方の差とみて、図案の全体が写る布の値を採る
  colors:[{name:'ダークグリーン', hex:'#606350'}, {name:'ダークパープルグレー', hex:'#5b5655'}, {name:'ダークブラウン', hex:'#6f5f55'}, {name:'クリーム', hex:'#f7f2d1'}],
};

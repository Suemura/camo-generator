// スロバキア軍の vz. 2007 (通称 Kocky = 立方体) の森林型。参照は 600px に約 60 セル。識別点と再現:
//   - セルが大きく、正方形と横長の長方形がはっきり見える → cell 8
//   - 茶と明るい緑がほぼ同量で、横長の面が段々に重なる → 茶を地にし、緑を elongX で横へ伸ばす
//   - 暗い灰色は、緑と茶の境に付く横に短い角片。1〜2 セルの粒も散る → 大小 2 段
//   - 桃色がかった淡色は、細い横棒・L 字・離れた 1 セル → まとまった塊・横へ伸びる細い鎖・1〜2 セルの粒の 3 段
export default {
  name:'vz. 2007 Kocky 風 (スロバキア)', kind:'growth', ref:'kocky07',
  cell:8, growDither:0, sizeByWidth:true,
  layers:[
    {color:1, ratio:.41, eat:[0], min:.010, max:.045, compact:.4, drift:1.4, jitter:1.6, wander:.5, elongX:2.2, rough:{amp:4, w:9, h:4}, stratify:4},
    {color:1, ratio:.055, eat:[0], min:.0006, max:.003, compact:.3, drift:1.4, jitter:1.5, wander:.6, elongX:1.8, stratify:7},
    {color:2, ratio:.100, eat:[0,1], seedNear:1, min:.0010, max:.0040, compact:.3, drift:1.6, jitter:1.5, wander:.6, elongX:1.7, stratify:8},
    {color:2, ratio:.034, eat:[0,1], min:.0003, max:.0008, compact:.5, drift:1, jitter:1.4, wander:.6, elongX:1.2, stratify:11},
    {color:3, ratio:.055, eat:[0,1,2], seedNear:1, min:.0012, max:.0045, compact:.7, drift:2, jitter:1.6, wander:.7, elongX:1.5, stratify:6},
    {color:3, ratio:.040, eat:[0,1,2], min:.0008, max:.0020, compact:-.2, drift:2.6, jitter:1.2, wander:.4, elongX:2.6, stratify:8},
    {color:3, ratio:.030, eat:[0,1,2], min:.0003, max:.0007, compact:.2, drift:1, jitter:1.4, wander:.6, stratify:11},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/kocky07.jpg 5 --max-edge=600 --median=5 --chroma=3 --core=2 --flatten=200
  // (緑の明部として割れた #a1a87c は除く)
  colors:[{name:'ブラウン', hex:'#9f8a7b'}, {name:'グリーン', hex:'#97a468'}, {name:'グレー', hex:'#7b7983'}, {name:'ペールピンク', hex:'#dac9c3'}],
};

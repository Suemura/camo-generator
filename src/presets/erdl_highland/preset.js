export default {
  // ERDL の褐色優勢 (highland) 版。lowland と同じ版を刷り色だけ替えたもの (黄緑 → ライトタン、
  // 茶は赤みが強い) で輪郭は一致する。形状パラメータは erdl と同値に保つこと
  name: 'ERDL 風 (highland)', kind: 'quilt', src: 'erdl', ref: 'erdl_highland',
  kBase: 1.0, patchR: 155, organic: true, topLayer: 3,
  frac: [0.210, 0.321, 0.302, 0.167], divw: [1, 1, 1, 2.4],
  // 実測: node tools/extract-palette.mjs refs/private/erdl_highland.png 4 --max-edge=1100 --core=2
  colors: [
    {name:'ライトタン', hex:'#9c8f6f'},
    {name:'ブラウン',   hex:'#5f5345'},
    {name:'グリーン',   hex:'#4c5f49'},
    {name:'ブラック',   hex:'#393d3c'},
  ],
};

export default {
  name: 'MARPAT ウッドランド', kind: 'growth', ref: 'marpat',
  cell: 4, growDither: 1,
  layers: [
    {color: 1, ratio: 0.44, eat: [0], min: 0.006, max: 0.028, compact: 1.2, drift: 2.2, jitter: 1.3, wander: 0.4, stratify: 5},
    {color: 2, ratio: 0.24, eat: [0,1], seedNear: 1, min: 0.002, max: 0.016, compact: 1.6, drift: 1.2, jitter: 1.2, wander: 0.35},
    {color: 3, ratio: 0.17, eat: [0,1,2], seedNear: 2, min: 0.004, max: 0.022, compact: 1.2, drift: 2.7, jitter: 0.9, wander: 0.32},
  ],
  growSpeckle: [
    {on: 1, dot: 0, density: 0.06}, {on: 0, dot: 1, density: 0.05},
    {on: 2, dot: 3, density: 0.05}, {on: 3, dot: 2, density: 0.04},
  ],
  colors: [
    {name:'タン',       hex:'#7e6a58'},
    {name:'ライトグリーン', hex:'#5d6656'},
    {name:'ダークグリーン', hex:'#454c40'},
    {name:'ブラウンブラック', hex:'#32323a'},
  ],
};

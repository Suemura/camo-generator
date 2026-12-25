export default {
  name: 'MARPAT デザート', kind: 'growth', ref: 'marpat_desert',
  cell: 4, growDither: 1,
  layers: [
    {color: 1, ratio: 0.40, eat: [0], min: 0.004, max: 0.02, compact: 1.2, drift: 2.0, jitter: 1.3, wander: 0.4, stratify: 6},
    {color: 2, ratio: 0.20, eat: [0,1], seedNear: 1, min: 0.0015, max: 0.01, compact: 1.5, drift: 1.3, jitter: 1.2, wander: 0.35},
    {color: 3, ratio: 0.08, eat: [0,1,2], seedNear: 2, min: 0.001, max: 0.006, compact: 1.3, drift: 2.0, jitter: 1.0, wander: 0.4},
  ],
  growSpeckle: [
    {on: 1, dot: 0, density: 0.06}, {on: 0, dot: 1, density: 0.05},
    {on: 2, dot: 3, density: 0.05}, {on: 3, dot: 2, density: 0.05},
  ],
  colors: [
    {name:'ライトサンド', hex:'#9e9e8d'},
    {name:'サンド',     hex:'#8c8873'},
    {name:'ブラウン',    hex:'#7a6749'},
    {name:'ダークブラウン', hex:'#63462d'},
  ],
};

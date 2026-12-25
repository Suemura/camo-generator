export default {
  name: 'UCP (ACU)', kind: 'growth', ref: 'ucp',
  cell: 5, growDither: 1,
  layers: [
    {color: 1, ratio: 0.30, eat: [0], min: 0.004, max: 0.02, compact: 1.4, drift: 1.6, jitter: 1.1, wander: 0.3, elongX: 2.0, stratify: 5},
    {color: 2, ratio: 0.36, eat: [0,1], min: 0.004, max: 0.022, compact: 1.4, drift: 1.6, jitter: 1.1, wander: 0.3, elongX: 2.0, stratify: 5},
  ],
  growSpeckle: [
    {on: 1, dot: 0, density: 0.05}, {on: 2, dot: 1, density: 0.05},
    {on: 0, dot: 2, density: 0.03},
  ],
  colors: [
    {name:'デザートサンド', hex:'#d1cfab'},
    {name:'アーバングレー', hex:'#9ca88b'},
    {name:'フォリッジグリーン', hex:'#798d72'},
  ],
};

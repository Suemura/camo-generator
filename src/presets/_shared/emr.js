export const EMR_LAYERS = [
  {color: 1, ratio: 0.52, eat: [0], min: 0.0003, max: 0.0015, compact: 1.3, drift: 1.2, jitter: 1.2, wander: 0.25, elongY: 1.8, stratify: 6},
  {color: 2, ratio: 0.15, eat: [0,1], seedNear: 1, min: 0.0002, max: 0.0009, compact: 1.4, drift: 1.0, jitter: 1.0, wander: 0.22, elongY: 1.8},
  {color: 3, ratio: 0.06, eat: [1,2], seedNear: 2, min: 0.00012, max: 0.0005, compact: 1.5, drift: 1.0, jitter: 1.0, wander: 0.22, elongY: 1.8},
];

export const EMR_SPECKLE = [
  {on: 1, dot: 0, density: 0.10}, {on: 0, dot: 1, density: 0.10},
  {on: 2, dot: 1, density: 0.07}, {on: 3, dot: 1, density: 0.06},
];

/* 07 式の版構成 2 種。通用と荒漠、海洋と林地と城市がそれぞれ同一図案の配色替えなので参照で共有する。
   通用型と海洋型は互いの色替えではない (各層の意図は PRESETS.pla07 / pla07_ocean のコメント)。
   **この配列を変えると共有している全プリセットの生成結果が変わる**。下の EMR_LAYERS も同じ */
export const PLA07_LAYERS = [
  {color: 1, ratio: 0.545, eat: [0], min: 0.0025, max: 0.009, compact: 1.7, drift: 1.6, jitter: 1.1, wander: 0.25, stratify: 5},
  {color: 3, ratio: 0.11, eat: [1], seedNear: 1, min: 0.001, max: 0.004, compact: 1.6, drift: 1.4, jitter: 1.0, wander: 0.25},
  {color: 2, ratio: 0.11, eat: [0,1], seedNear: 1, min: 0.0008, max: 0.0035, compact: 1.4, drift: 2.6, jitter: 1.0, wander: 0.30},
];

export const PLA07_SPECKLE = [
  {on: 1, dot: 0, density: 0.05}, {on: 0, dot: 1, density: 0.04},
  {on: 3, dot: 1, density: 0.04}, {on: 2, dot: 0, density: 0.03},
];

export const PLA07_OCEAN_LAYERS = [
  {color: 1, ratio: 0.33, eat: [0], min: 0.004, max: 0.02, compact: 1.2, drift: 2.4, jitter: 1.2, wander: 0.4, stratify: 5},
  {color: 2, ratio: 0.16, eat: [0], min: 0.0004, max: 0.003, compact: 1.3, drift: 1.8, jitter: 1.1, wander: 0.3, stratify: 8},
  {color: 3, ratio: 0.12, eat: [0,1], seedNear: 1, min: 0.003, max: 0.012, compact: 1.5, drift: 1.4, jitter: 1.0, wander: 0.25},
];

export const PLA07_OCEAN_SPECKLE = [
  {on: 1, dot: 0, density: 0.09}, {on: 0, dot: 1, density: 0.06},
  {on: 2, dot: 0, density: 0.04}, {on: 3, dot: 1, density: 0.08},
];

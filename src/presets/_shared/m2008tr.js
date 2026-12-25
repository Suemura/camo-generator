/* M2008 (Nano) の図案。雪上型は乾燥地型の色替えではないが、白い島が乾燥地型のカーキの島と重なるので、ここまでの版を共有する
   (重ね合わせの根拠は nano_snow の preset.js)。各層の意図は m2008tr の preset.js のコメント。
   **この配列を変えると共有している全プリセットの生成結果が変わる** */
export const M2008_GRID = {
  cell: 2, growDither: 0, growClean: true, sizeByWidth: true,
  flowField: {angle: 0.08, sway: 0.2, waves: 3},
};

export const M2008_LAYERS = [
  {color: 2, ratio: 0.176, eat: [0], brush: 3, min: 0.003, max: 0.022, compact: 0.8, drift: 0.8, jitter: 1.2, wander: 0.4, stratify: 4, flow: 3.6, rough: {amp: 9, w: 40, h: 14},
    fray: {smooth: 1, gap: 4, size: 2, walk: 8, notch: 0.5, loose: 0.15, in: 0.06, hole: 2, reach: 8}},
  {color: 2, ratio: 0.015, eat: [0], brush: 2, min: 0.0001, max: 0.0010, compact: 0.6, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 4},
  {color: 1, ratio: 0.115, eat: [0], brush: 3, min: 0.012, max: 0.034, compact: 0.8, drift: 0.8, jitter: 1.2, wander: 0.4, stratify: 3, flow: 3.6, rim: 3, rough: {amp: 9, w: 40, h: 14}},
  {color: 3, ratio: 0.115, eat: [0], brush: 3, min: 0.012, max: 0.034, compact: 0.8, drift: 0.8, jitter: 1.2, wander: 0.4, stratify: 3, flow: 3.6, rim: 3, rough: {amp: 9, w: 40, h: 14}},
  {color: 4, ratio: 0.095, eat: [0], brush: 3, min: 0.006, max: 0.026, compact: 0.8, drift: 0.8, jitter: 1.2, wander: 0.4, stratify: 4, flow: 3.6, rim: 3, rough: {amp: 9, w: 40, h: 14}},
  {color: 0, ratio: 0.025, eat: [1,3,4], brush: 3, min: 0.0015, max: 0.006, compact: 0.5, drift: 1.0, jitter: 1.4, wander: 0.4, stratify: 3, flow: 7},
  {color: 1, ratio: 0.012, eat: [0], brush: 2, min: 0.0002, max: 0.002, compact: 0.6, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 3, rim: 2,
    fray: {smooth: 1, gap: 3, size: 2, walk: 9, notch: 0.5, loose: 0.15, in: 0.2, hole: 2, reach: 12}},
  {color: 3, ratio: 0.012, eat: [0], brush: 2, min: 0.0002, max: 0.002, compact: 0.6, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 3, rim: 2,
    fray: {smooth: 1, gap: 3, size: 2, walk: 9, notch: 0.5, loose: 0.15, in: 0.2, hole: 2, reach: 12}},
  {color: 4, ratio: 0.012, eat: [0], brush: 2, min: 0.0002, max: 0.002, compact: 0.6, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 3, rim: 2,
    fray: {smooth: 1, gap: 3, size: 2, walk: 9, notch: 0.5, loose: 0.15, in: 0.2, hole: 2, reach: 12}},
  {color: 1, ratio: 0.020, eat: [0], brush: 2, min: 0.00006, max: 0.0009, compact: 0.5, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 3, rim: 1},
  {color: 0, ratio: 0.017, eat: [1,3,4], brush: 2, min: 0.00006, max: 0.0008, compact: 0.5, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 4},
];

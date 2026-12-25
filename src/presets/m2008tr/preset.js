export default {
  // トルコ軍の M2008 (通称 nano) の乾燥地配色。実物の特徴 (布地写真 2 枚 = Camopedia の Turkey9 と Turkey22。どちらも一辺 600px。
  // 中央の透かしを除いて実測):
  //   - 面積比は緑 / カーキ / 赤褐色 = 40 / 41 / 19% と 51 / 30 / 19%。写る範囲で緑とカーキが 10pt 入れ替わるので、中間に合わせる
  //   - 地色はカーキと説明されるが、つながって見えるのは緑で、カーキは大きくても画面の 6% の島に分かれる → 緑を index 0 に置く
  //   - カーキの縁も細かく崩れる。fray は同じ色の全体に掛かるので、1 色のまま重ねると太って島がつながり、画面の 4 割弱の塊になる
  //     → 3 つの版に分けて育て、fray を版ごとに 1 回ずつ掛けてから、remap で 1 色へ戻す
  //   - 赤褐色の輪郭は 86〜89% が緑に接し、カーキにはほとんど触れない → 赤褐色を先に刷り、カーキは rim でよける
  //   - 塊は横長の帯で、わずかに右上がり → flow は水平に近い角度で、場所による振れは小さく
  //   - 塊の内部は平らで、縁だけが幅 2〜4px の細かい粒と切れ込みに崩れる。粒は布では角が丸い → cell 2 の 2 セル角片を連ねる fray
  //   - カーキの島の内側にも、横に細長い緑の切れ目が入る → 緑を細い筋で刷り戻してから縁を崩す
  name: 'M2008 Nano 風 (トルコ)', kind: 'growth', ref: 'm2008tr',
  cell: 2, growDither: 0, growClean: true, sizeByWidth: true,
  flowField: {angle: 0.08, sway: 0.2, waves: 3},
  remap: [0, 1, 2, 1, 1],
  layers: [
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
  ],
  // 実測: node tools/extract-palette.mjs refs/private/m2008tr.jpg 3 --max-edge=600 --core=2 --median=3 --chroma=4
  // 透かしの上下だけを切り出して測っても、どの色も差は各成分 6 以内
  colors: [
    {name:'オリーブグリーン', hex:'#96907c'},
    {name:'カーキ',           hex:'#c4b093'},
    {name:'レッドブラウン',   hex:'#9f8178'},
  ],
};

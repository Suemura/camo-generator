import { M2008_GRID, M2008_LAYERS } from '../_shared/m2008tr.js';

// 褐色の粒が載る帯。粒の下の色 (薄い灰) を先に刷っておき、粒の版はこの上だけに育てる
const BAND = {color: 7, brush: 3, compact: 0.7, drift: 1, jitter: 1.4, wander: 0.4, stratify: 4, flow: 5.5, rough: {amp: 9, w: 40, h: 14}};
// 褐色の粒。apart で同じ色の塊から 1 セル離し、間に下の色を残す
const GRAIN = {color: 6, brush: 2, apart: 1, jitter: 1.4, wander: 0.5};

export default {
  // トルコ軍の M2008 (通称 nano) の雪上配色。布地写真 (一辺 600px、中央の透かしを除く) で測った実物の特徴:
  //   - 白い島は乾燥地型 (m2008tr) のカーキの島と同じ形: 白とカーキの版を重ねると、鏡像・180 度回転なしの向きで相関が 0.70 と 0.73 になる
  //     (乾燥地型の写真 2 枚それぞれ。鏡像と 180 度回転の最良値は 0.30〜0.50)。島の中の横長の切れ目まで重なる
  //     → 乾燥地型の版 (M2008_LAYERS) をそのまま下地にし、カーキの 3 版を白にする
  //   - 残りの版は対応しない。乾燥地型の緑は褐色 36 / 薄い灰 28 / 濃い灰 25 / 白 11% に、赤褐色は薄い灰 58 / 濃い灰 30% に分かれ、
  //     色数も 1 つ多い → 色替え (remap) では作れない。緑と赤褐色を薄い灰にまとめ、濃い灰と褐色を上に刷り足す
  //   - 濃い灰は横長の塊で、縁に丸い突起が並ぶ → 細かめの rough と、粗い角片の fray
  //   - 褐色は、白い島の縁に沿って横へ連なる帯の中で、大小の粒に崩れる。粒の間には薄い灰と白がのぞき、ごく少数が帯の外へ散る
  //     → 帯 (color 7) を先に置き、大きい塊 → 中 → 小の順に粒で埋める。地の上で粒を直接育てると、つながって太い塊に戻る
  //   - 面積比は白 26 / 薄い灰 30 / 濃い灰 22 / 褐色 21% (白の折り皺が薄い灰に数えられるので、白は実際にはもう少し多い)
  // 薄い灰には、さらに淡い所がある。皺の陰影と分けられないので独立した色にしない
  name: 'Nano 雪上型風 (トルコ)', kind: 'growth', ref: 'nano_snow',
  ...M2008_GRID,
  // 0 = 乾燥地型の緑、1 / 3 / 4 = カーキ、2 = 赤褐色、5 = 濃い灰、6 = 褐色、7 = 褐色の帯の下地、8 = 帯の中の白
  remap: [1, 0, 1, 0, 0, 2, 3, 1, 0],
  layers: [
    ...M2008_LAYERS,
    {color: 5, ratio: 0.235, eat: [0,2], brush: 3, min: 0.006, max: 0.026, compact: 0.8, drift: 0.8, jitter: 1.2, wander: 0.4, stratify: 4, flow: 2.6, rough: {amp: 11, w: 22, h: 14},
      fray: {smooth: 2, gap: 6, size: 3, walk: 5, notch: 0.5, reach: 6}},
    {...BAND, ratio: 0.16, eat: [0], min: 0.007, max: 0.024},
    {...BAND, ratio: 0.12, eat: [0,1,3,4], min: 0.005, max: 0.018},
    {color: 8, ratio: 0.055, eat: [7], brush: 2, min: 0.0002, max: 0.0015, compact: 0.6, drift: 1, jitter: 1.4, wander: 0.4, flow: 3},
    {color: 6, ratio: 0.074, eat: [7,8], brush: 2, min: 0.0010, max: 0.005, compact: 0.6, drift: 1.1, jitter: 1.4, wander: 0.5, flow: 3,
      fray: {gap: 3, size: 2, walk: 4, notch: 0.5, in: 0.3, hole: 2, reach: 8}},
    {...GRAIN, ratio: 0.058, eat: [7,8], min: 0.0001, max: 0.0006, compact: 0.9, drift: 1, flow: 1.5},
    {...GRAIN, ratio: 0.074, eat: [7,8], min: 0.00005, max: 0.00018, compact: 1.2, drift: 0.8, jitter: 1.2, flow: 1.5},
    {...GRAIN, ratio: 0.031, eat: [0,1,2,3,4,5,7,8], seedNear: 7, min: 0.00004, max: 0.0002, compact: 1, drift: 1, wander: 0.4, flow: 2},
    {...GRAIN, ratio: 0.0035, eat: [0,1,2,3,4,5], apart: 3, min: 0.00005, max: 0.00016, compact: 1.2, drift: 1, wander: 0.4, flow: 3},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/nano_snow.jpg 4 --max-edge=600 --core=2 --median=3
  // 透かしの上下だけを切り出して測っても、どの色も差は各成分 6 以内。白がわずかに青紫へ寄るが、
  // 写真の色かぶりか布の色かを確かめる手がかりが無いので、補正せず実測値のまま使う
  colors: [
    {name:'ホワイト',     hex:'#d5d2dd'},
    {name:'ライトグレー', hex:'#a4a5b5'},
    {name:'ダークグレー', hex:'#82879b'},
    {name:'ブラウン',     hex:'#6e4838'},
  ],
};

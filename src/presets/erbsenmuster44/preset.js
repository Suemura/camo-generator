export default {
  // ドイツ 1944 年 3 月の Erbsenmuster (通称 pea dot / dot 44)。オーストリアの 1957 年版とは別図案。実物の特徴:
  //   - 茶の地に、暗緑・淡色・緑の大きな塊。塊の中は一様で、縁は細かくぎざつく → 重ねて融合させる patch 層 + fill + rough
  //   - その全面に、ほぼ同じ大きさの小斑が 1 つずつ離れて並ぶ → 間隔を正に取った 1 層
  //   - 斑は必ず下の塊と違う色で、塊が替わる所で色の組み合わせも替わる → on
  //   - 同じ色の斑が続く面がある (淡色ばかりの面、暗緑ばかりの面) → zone
  // 形は refs/private/erbsenmuster44.jpg (高さを 512px に揃えた値)、色は実物布地の写真 erbsenmuster44_2.png から採る。
  // 前者は描き起こし画像で色が濃く、後者は 4 倍ほど寄った写真で塊の全体が写らないため
  name: 'エルプセンムスター 44 風 (ドイツ)', kind: 'spots', ref: 'erbsenmuster44',
  // 塊の frac は重なりを含む塗り量で、可視面積ではない。斑の寸法・重みは参照の連結成分を数えた値
  // (等価半径 p10/50/90 = 6.5 / 8.3 / 10.5px、斑の面積比 0.30)。可視面積比は 地 0.41 / 暗緑 0.28 / 淡色 0.21 / 緑 0.10
  layers: [
    {color: 1, patch: true, frac: 0.60, r: [16, 34], elong: [0.10, 0.36], lobe: [0.08, 0.22], wobble: 0.10, rough: 0.05, gap: -0.68,
     clump: {cell: 256, thr: 0.53, soft: 0.10, field: 0}},
    {color: 2, patch: true, frac: 0.23, r: [15, 30], elong: [0.10, 0.36], lobe: [0.08, 0.22], wobble: 0.10, rough: 0.05, gap: -0.68,
     clump: {cell: 200, thr: 0.62, soft: 0.10, field: 1}},
    {color: 3, patch: true, frac: 0.14, r: [12, 26], elong: [0.10, 0.36], lobe: [0.08, 0.22], wobble: 0.10, rough: 0.05, gap: -0.6,
     clump: {cell: 200, thr: 0.62, soft: 0.08, field: 2}},
    {fill: 500, frac: 0.39, r: [6.3, 10.6], elong: [0.08, 0.28], lobe: [0.02, 0.08], wobble: 0.05, rough: 0.035, gap: 0.05, orient: Math.PI/2, orientJitter: 0.8,
     on: {0: {1: .36, 2: .50, 3: .14}, 1: {0: .31, 2: .35, 3: .34}, 2: {0: .48, 1: .43, 3: .09}, 3: {0: .55, 1: .41, 2: .05}},
     zone: {cell: 120, gain: 5}},
  ],
  minFrag: 30,
  // 実測: 布地の写真から透かしの帯 (y 275〜330) を除いてつなぎ、
  // node tools/extract-palette.mjs <結合画像> 4 --median=7 --chroma=3 --core --max-edge=600
  // 文献は 5 色 (緑が 2 段) とするが、参照 2 枚とも k を増やしても増えるのは布の明暗だけで、緑は 1 つしか分かれない
  colors: [
    {name:'ダークブラウン', hex:'#5c4d44'},
    {name:'ダークグリーン', hex:'#334243'},
    {name:'ライトブラウン', hex:'#a48a79'},
    {name:'グリーン', hex:'#7d8066'},
  ],
};

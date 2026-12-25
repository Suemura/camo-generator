export default {
  // CADPAT の乾燥地型。cadpat (温帯林型) とは別の図案で、配色替えでは作れない。
  // 実物の特徴 (布の写真 600px。1 セル約 8.35px で 71×71 セルに落として数えた値):
  //   - 3 色。サンドとモーブが広い面で入り組み、ダークブラウンは離れた小片。面積比 0.49 / 0.40 / 0.11
  //     → 温帯林型の 4 色を重ねる層構成ではなく、地 + 大きな塊 1 層 + 小片 1 層にする
  //   - モーブの最大の塊は 1700 セルを超え、布の端まで続く。着用写真では縦に長く連なる
  //     → min / max を温帯林型の 15〜23 倍にし、elongY を付ける。円く育つのを rough で崩す
  //   - 2 色の境目は 1 セルずつほつれ、離れた 1〜2 セルの粒が両側に散る。粒は面の内側にもある
  //     → fray (size 1) と、サンド・モーブそれぞれの細かい層
  //   - ダークブラウンの小片は 50〜130 セルが中心で、縁が角張って枝を出す。サンドにもモーブにも同じくらい接する
  //     → compact を下げ、どちらの色も食う。1〜8 セルの点を別の層で足す
  //   - 境目の点描 (growDither) は、ほつれが細かいノイズに変わるので使わない
  // 参照は権利表記の無い布の写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name: 'CADPAT AR 風 (カナダ)', kind: 'growth', ref: 'cadpat_ar',
  cell: 4, growDither: 0, sizeByWidth: true,
  layers: [
    {color: 1, ratio: 0.44, eat: [0], min: 0.035, max: 0.095, compact: 0.9, drift: 0.8, elongY: 0.8, jitter: 1.2, wander: 0.4, stratify: 3, rough: {amp: 7, w: 22, h: 30},
      fray: {gap: 2, size: 1, walk: 4, notch: 0.5, loose: 0.5, in: 0.5, hole: 1, reach: 7}},
    {color: 0, ratio: 0.022, eat: [1], min: 0.00012, max: 0.0008, compact: 0.4, jitter: 1.5, elongX: 0.5},
    {color: 1, ratio: 0.034, eat: [0], min: 0.00006, max: 0.0008, compact: 0.4, jitter: 1.5, elongX: 0.5},
    {color: 2, ratio: 0.108, eat: [0,1], min: 0.0018, max: 0.0080, compact: 0.45, drift: 1.6, elongY: 0.5, jitter: 1.2, wander: 0.5, stratify: 5, rough: {amp: 7, w: 7, h: 9},
      fray: {gap: 4, size: 1, walk: 3, notch: 0.4, loose: 0.3, in: 0.15, hole: 1, reach: 4, holeColors: [0,1]}},
    {color: 2, ratio: 0.009, eat: [0,1], min: 0.00006, max: 0.0005, compact: 0.4, jitter: 1.5},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/cadpat_ar.jpg 3 --max-edge=600 --median=5 --chroma=3 --core=2
  // 室内の写真で赤みに寄っているが、基準にできる無彩色が無いので補正しない
  colors: [
    {name:'サンド',       hex:'#b09474'},
    {name:'モーブブラウン', hex:'#947160'},
    {name:'ダークブラウン', hex:'#683f2e'},
  ],
};

export default {
  // M-MDU-10 (セルビア、2010〜)。M-MDU-02 の柄を縮めて崩し、ピクセル化した図案。
  // 実物の特徴 (refs/private/m10rs.jpg = 布地のスウォッチ 600px を、中央の透かしを除いて実測):
  //   - 色は 5 版。緑が明暗 2 つある。面積比 カーキ 14 / ライトグリーン 23 / グリーン 20 / ブラウン 25 / ブラック 18%
  //   - 塊は大きく (ブラウンとブラックの最大の塊は画面の約 1 割)、内部は詰まっている。明るい版から順に重なり、
  //     ブラックはブラウンの上にも載る → 明るい順に大きい層を刷る
  //   - 縁だけが一辺 12px の角片に崩れる。縁に接した凹凸が主で、離れた角片は塊のすぐ外に少数。滑らかな区間は短い
  //     → fray の size 5 / walk 5 で角片を連ね、gap 5 で崩れの間隔を詰め、loose は少なめ
  //   - 塊の内側の縁寄りに、角片より一回り小さい (7〜9px) 明るい点が抜ける。グリーンの上にあるブラウンでも
  //     点はカーキかライトグリーンが多い → hole 3 / holeColors [0,1]
  //   - 輪郭の凹凸は角片の幅より細かくずれて重なる → 角片 = 5 セル、穴 = 3 セルになる cell 2。
  //     cell 3 でも形は出るが、512px 基準の倍率でセルが割り切れない幅 (画面のプレビュー 768px) だけ格子数が変わり、
  //     プレビューと 1024px の書き出しが別の絵になる
  //   - 塊の輪郭は円や楕円にならず、横に流れながら枝分かれと湾入を繰り返す → rough (横長のむら) で成長を偏らせる
  //   - 大きな塊のほかに、角片十数個分の小さい塊が混じる → 版ごとに小さい層を先に刷る。
  //     大きい層の fray は小さい塊の縁にも角片を足すが、切れ込みは入れない (塊が裂けないように)
  name: 'M-MDU-10 (セルビア)', kind: 'growth', ref: 'm10rs',
  cell: 2, growDither: 0, growClean: true, sizeByWidth: true,
  layers: [
    {color: 1, ratio: 0.750, eat: [0], brush: 5, min: 0.003, max: 0.080, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4, stratify: 4, rough: {amp: 9, w: 46, h: 26},
      fray: {smooth: 1, gap: 5, size: 5, walk: 5, notch: 0.45, loose: 0.2, in: 0.35, hole: 5, reach: 9}},
    {color: 2, ratio: 0.020, eat: [0,1], brush: 5, min: 0.001, max: 0.005, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4},
    {color: 2, ratio: 0.400, eat: [0,1], brush: 5, min: 0.003, max: 0.080, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4, stratify: 4, rough: {amp: 9, w: 46, h: 26},
      fray: {smooth: 1, gap: 5, size: 5, walk: 5, notch: 0.45, loose: 0.2, in: 0.35, hole: 3, reach: 9}},
    {color: 3, ratio: 0.018, eat: [0,1,2], brush: 5, min: 0.001, max: 0.005, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4},
    {color: 3, ratio: 0.295, eat: [0,1,2], brush: 5, min: 0.004, max: 0.100, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4, stratify: 3, rough: {amp: 9, w: 46, h: 26},
      fray: {smooth: 1, gap: 5, size: 5, walk: 5, notch: 0.45, loose: 0.2, in: 0.35, hole: 3, holeColors: [0,1], reach: 9}},
    {color: 4, ratio: 0.012, eat: [0,1,2,3], brush: 5, min: 0.001, max: 0.005, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4},
    {color: 4, ratio: 0.150, eat: [0,1,2,3], brush: 5, min: 0.004, max: 0.100, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4, stratify: 3, rough: {amp: 9, w: 46, h: 26},
      fray: {smooth: 1, gap: 5, size: 5, walk: 5, notch: 0.45, loose: 0.2, in: 0.35, hole: 3, holeColors: [0,1], reach: 9}},
  ],
  // 色は布地写真の実測: node tools/extract-palette.mjs refs/private/m10rs.jpg 6 --max-edge=600 --blur=2 --chroma=2.5 --core=2
  // k=6 のうち 1 つは黄色い透かし文字のクラスタなので捨てる
  colors: [
    {name:'カーキ',         hex:'#7e7a61'},
    {name:'ライトグリーン', hex:'#6d7257'},
    {name:'グリーン',       hex:'#535b46'},
    {name:'ブラウン',       hex:'#4d3c35'},
    {name:'ブラック',       hex:'#313130'},
  ],
};

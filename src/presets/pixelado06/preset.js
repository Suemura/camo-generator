export default {
  // コロンビア陸軍のデジタル迷彩。実物の特徴:
  //   - 緑の地に、茶・黒・淡いカーキの塊が乗る。塊の芯は詰まっていて、縁だけが 1 セルの粒に崩れて散る
  //   - 淡いカーキの塊の中に黒と緑の粒が入り、黒の塊のまわりには離れた粒が広く飛ぶ
  // → 塊は大きめに育て、fray で縁と内側を 1 セルの粒に崩す
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'ピクセラード迷彩風 (コロンビア)', kind: 'growth', ref: 'pixelado06',
  cell: 5, growDither: 0, sizeByWidth: true,
  // 見える面積は緑 0.43 / 茶 0.15 / 黒 0.21 / カーキ 0.21 前後になる
  layers: [
    {color: 1, ratio: .29, eat: [0], min: .008, max: .03, compact: .3, drift: 1.2, jitter: 1.6, wander: .7, elongX: 1.3, rough: {amp: 5, w: 10, h: 8}, stratify: 4, fray: {gap: 3, size: 1, walk: 3, notch: .4, loose: .4, in: .1, hole: 1, reach: 4}},
    {color: 2, ratio: .27, eat: [0, 1], min: .008, max: .026, compact: .1, drift: 1.2, jitter: 1.6, wander: .7, elongX: 1.2, rough: {amp: 6, w: 8, h: 8}, stratify: 4, fray: {gap: 2, size: 1, walk: 3, notch: .4, loose: 1.1, in: .4, hole: 1, reach: 7}},
    {color: 3, ratio: .21, eat: [0, 1, 2], min: .006, max: .024, compact: .1, drift: 1.2, jitter: 1.6, wander: .7, elongX: 1.2, rough: {amp: 6, w: 8, h: 8}, stratify: 4, fray: {gap: 2, size: 1, walk: 3, notch: .4, loose: 1, in: .7, hole: 1, reach: 6, holeColors: [2, 2, 0]}},
  ],
  // 実測: 上着の写真 (refs/private/pixelado06.png の 110,160,140,180)。明るい側の値は緑 #535e2f / 茶 #614930 / 黒 #2e3321 / カーキ #9c9672。
  // 1 セルが 2〜3 画素しか無く隣の色が混ざるので、カーキは明るいほうへ、黒は暗いほうへ、茶は赤いほうへ少し離した
  colors: [
    {name: 'グリーン', hex: '#55663a'},
    {name: 'ブラウン', hex: '#6b4a37'},
    {name: 'ブラック', hex: '#232a22'},
    {name: 'カーキ', hex: '#aea77f'},
  ],
};

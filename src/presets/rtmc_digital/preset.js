export default {
  // タイ海兵隊のデジタル迷彩。実物の特徴:
  //   - 青みの強い緑が地で、茶・紺・淡い灰緑の塊が横に流れる。どの塊も横長で、左右の端が段になって細る
  //   - 淡い灰緑は他より小さく、そのまわりに 1〜3 個の角片が離れて散る
  // → 横長の成長 (elongX) を強め、むらの場も横長にする。最後に小さな横棒と粒を足す
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'タイマリーンデジタル迷彩風 (タイ海兵隊)', kind: 'growth', ref: 'rtmc_digital',
  cell: 5, growDither: 0, sizeByWidth: true,
  // 見える面積は緑 0.37 / 茶 0.27 / 紺 0.22 / 灰緑 0.14 前後になる
  layers: [
    {color: 1, ratio: .46, eat: [0], min: .012, max: .05, compact: .2, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.2, rough: {amp: 6, w: 14, h: 7}, stratify: 3},
    {color: 2, ratio: .20, eat: [0, 1], min: .005, max: .022, compact: .1, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.2, rough: {amp: 6, w: 12, h: 6}, stratify: 4},
    {color: 3, ratio: .13, eat: [0, 1], min: .004, max: .016, compact: 0, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.4, rough: {amp: 6, w: 10, h: 5}, stratify: 4},
    {color: 0, ratio: .03, eat: [1], min: .0004, max: .002, compact: 0, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2, stratify: 8},
    {color: 2, ratio: .02, eat: [0, 1], min: .0004, max: .002, compact: 0, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.4, stratify: 8},
    {color: 3, ratio: .015, eat: [0, 1], min: .0001, max: .0008, compact: 0, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2, stratify: 10},
  ],
  // 実測: 背中の日なたの写真 (refs/private/rtmc_digital.png の 480,330,150,150)。明るい側の値は
  // 緑 #385e43 / 茶 #645842 / 紺 #303e45 / 灰緑 #94a07f。緑は影が混ざって鈍るので、日なたの面に合わせて彩度を上げた
  colors: [
    {name: 'ティールグリーン', hex: '#2f6b4c'},
    {name: 'ブラウン', hex: '#665641'},
    {name: 'ネイビー', hex: '#2b3a47'},
    {name: 'ペールグリーン', hex: '#98a183'},
  ],
};

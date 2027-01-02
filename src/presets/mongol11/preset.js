export default {
  // モンゴル軍の乾燥地用デジタル迷彩。実物の特徴:
  //   - 赤みの薄茶の地が半分ほど残り、黒茶の横長の塊が散る。角片は大きめで、縁に横棒がはみ出す
  //   - 中間の茶は黒茶より淡い横長の塊で、黒茶と重なる所では影のように見える。塊の中に地色の横棒が抜ける
  // → 茶を先に置き、黒茶を重ねてから、地色の横棒で抜く
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'モンゴルアリッドデジタル迷彩風 (モンゴル)', kind: 'growth', ref: 'mongol11',
  cell: 7, growDither: 0, sizeByWidth: true,
  // 見える面積は薄茶 0.50 / 茶 0.21 / 黒茶 0.29 前後になる
  layers: [
    {color: 1, ratio: .34, eat: [0], min: .004, max: .02, compact: .2, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.2, rough: {amp: 5, w: 10, h: 6}, stratify: 5},
    {color: 2, ratio: .27, eat: [0, 1], min: .006, max: .03, compact: .1, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.4, rough: {amp: 6, w: 10, h: 5}, stratify: 4},
    {color: 2, ratio: .05, eat: [0, 1], min: .0005, max: .003, compact: 0, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.4, stratify: 8},
    {color: 0, ratio: .05, eat: [1, 2], min: .0004, max: .003, compact: 0, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.4, stratify: 9},
  ],
  // 実測: 帽子の写真 (refs/private/mongol11.png の 200,60,350,200)。明るい側の値は薄茶 #a38676 / 茶 #6b5043 / 黒茶 #2b2421
  colors: [
    {name: 'ライトブラウン', hex: '#a58673'},
    {name: 'ブラウン', hex: '#68503f'},
    {name: 'ブラックブラウン', hex: '#2d2623'},
  ],
};

export default {
  // エストニア軍のデジタル迷彩。実物の特徴:
  //   - デジタル迷彩の中では角片が大きい。明るい黄緑とオリーブが大きく噛み合い、その上に赤錆色と黒紫の塊が乗る
  //   - 赤錆色の塊は大きく、中に黄緑の角片が 2〜3 個抜ける。黒紫は横長の短い帯
  // → セルを 8 にして brush 2 で育て、縁の段も大きくする
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'ESTDCU 迷彩風 (エストニア)', kind: 'growth', ref: 'estdcu06',
  cell: 8, growDither: 0, sizeByWidth: true,
  // 見える面積は黄緑 0.30 / オリーブ 0.39 / 黒紫 0.18 / 赤錆 0.13 前後になる
  layers: [
    {color: 1, ratio: .64, eat: [0], min: .01, max: .05, compact: .3, drift: 1.2, jitter: 1.6, wander: .7, elongX: 1.3, brush: 2, rough: {amp: 5, w: 10, h: 8}, stratify: 4},
    {color: 3, ratio: .15, eat: [0, 1], min: .015, max: .04, compact: .5, drift: 1.2, jitter: 1.6, wander: .7, elongX: 1.2, brush: 2, rough: {amp: 5, w: 8, h: 8}, stratify: 2},
    {color: 2, ratio: .15, eat: [0, 1], min: .004, max: .014, compact: .2, drift: 1.2, jitter: 1.6, wander: .7, elongX: 1.6, brush: 2, rough: {amp: 5, w: 8, h: 6}, stratify: 4},
    {color: 0, ratio: .05, eat: [1, 3], min: .0008, max: .003, compact: .2, drift: 1.2, jitter: 1.6, wander: .7, elongX: 1.2, brush: 2, stratify: 7},
    {color: 2, ratio: .03, eat: [0, 1, 3], min: .0008, max: .002, compact: .2, drift: 1.2, jitter: 1.6, wander: .7, elongX: 1.4, brush: 2, stratify: 6},
  ],
  // 実測: ヘルメット覆いの写真 (refs/private/estdcu06_2.png) と肩の写真 (estdcu06.png)。
  // 肩の写真は露出が明るすぎる (オリーブ #c0aa85 / 赤 #d69485 / 黒紫 #90747b) ので、色相だけを使い、明るさはヘルメットの写真に合わせて下げた
  colors: [
    {name: 'イエローグリーン', hex: '#b9c066'},
    {name: 'オリーブ', hex: '#7d7747'},
    {name: 'ブラックパープル', hex: '#4d424b'},
    {name: 'ラスト', hex: '#a8604f'},
  ],
};

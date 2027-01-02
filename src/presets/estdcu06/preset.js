export default {
  // エストニア軍のデジタル迷彩。実物の特徴:
  //   - デジタル迷彩の中では角片が大きい。淡い黄緑とオリーブが大きく噛み合い、その上に赤錆色と黒紫の塊が乗る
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
  // ヘルメットの無地の部分は黄緑 #cfcd9e / オリーブ #ae9a79 / 黒紫 #635866。赤錆は肩にしか無いので、両方に写るオリーブ (肩 #c0aa85) の比で #d69485 を #c28678 に直した。
  // どちらも露出が明るく白っぽいので、4 色とも RGB から 50 を引いて 1.1 倍し、白っぽさを抜いた
  colors: [
    {name: 'イエローグリーン', hex: '#adab77'},
    {name: 'オリーブ', hex: '#88724e'},
    {name: 'ブラックパープル', hex: '#362a39'},
    {name: 'ラスト', hex: '#9e5d4d'},
  ],
};

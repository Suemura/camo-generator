export default {
  // カザフスタン軍の乾燥地用デジタル迷彩。実物の特徴:
  //   - 角片が細かく、灰みの淡いタンと暗い灰が横縞のように流れる。離れて見ると灰色がかる
  //   - くすんだ緑が暗い灰に寄り添い、暗い面の中で少しだけ色みを出す
  // → 細かいセルで横長の成長を強め、むらの場の高さを低くして横縞にする。いちばん広い暗い灰を地にする
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'カザフアリッドデジタル迷彩風 (カザフスタン)', kind: 'growth', ref: 'kaz_arid08',
  cell: 4, growDither: 0, sizeByWidth: true,
  // 見える面積は灰 0.58 / 緑 0.17 / タン 0.25 前後になる
  layers: [
    {color: 1, ratio: .26, eat: [0], min: .002, max: .012, compact: 0, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.8, rough: {amp: 6, w: 10, h: 5}, stratify: 7},
    {color: 2, ratio: .24, eat: [0, 1], min: .002, max: .014, compact: -.2, drift: 1.2, jitter: 1.6, wander: .7, elongX: 3, rough: {amp: 7, w: 10, h: 4}, stratify: 6},
    {color: 2, ratio: .04, eat: [0, 1], min: .0002, max: .0012, compact: 0, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.6, stratify: 12},
    {color: 0, ratio: .04, eat: [1, 2], min: .0002, max: .0012, compact: 0, drift: 1.2, jitter: 1.6, wander: .7, elongX: 2.8, stratify: 12},
  ],
  // 実測: ひざの日なたの写真 (refs/private/kaz_arid08.png) で、無地の部分を測ると灰 #8d8d86 / 緑 #a49c87 / タン #c7bcb9。
  // 手前の霞と日差しで白っぽいので、3 色とも RGB から 70 を引いて 1.25 倍し、白っぽさを抜いた。
  // 日陰の全身写真 (kaz_arid08_2.png の灰 #282623 / 緑 #443d34 / タン #695d55) でも、3 色の明るさの順は同じ
  colors: [
    {name: 'ダークグレー', hex: '#474740'},
    {name: 'グレーグリーン', hex: '#766c51'},
    {name: 'グレータン', hex: '#a19490'},
  ],
};

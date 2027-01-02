export default {
  // 北アフリカのマッキ C.202 フォルゴーレ。実物の特徴:
  //   - 砂色の地が 9 割近くを占め、緑の小さな塊が互いに離れて散る。塊どうしはほとんど触れない
  //   - 塊は短い胴に丸いこぶと短い腕が付いたアメーバ形。向きは揃わない
  //   - 吹き付けなので、縁がごく細くにじむ
  // → 短い limb を広い間隔で置き、縁だけを spray で少し崩す
  // 参照はスミソニアンの公開画像 (CC0) で、目視比較と実測にだけ使う
  name: 'フォルゴーレ迷彩風 (イタリア、北アフリカの戦闘機)', kind: 'layered', ref: 'folgore41',
  flat: true, iso: true, plan: 8, minFrag: 20, rippleSize: [60, 50],
  patches: [],
  marks: [
    {color: 1, ripple: 3, round: 6, cover: .13, spray: [1, 4], draw: [
      {ink: 'limb', n: 11, len: [80, 170], r: [24, 38], bend: .9, end: .75, lobes: 1.6, arms: 1.4, armR: [.6, .95], gap: 290, tries: 40}]},
  ],
  // 実測: 照明の当たり方が揃った面を選んで色ごとに k=1 で測った。
  //   node tools/extract-palette.mjs refs/private/folgore41.png 1 --crop=600,400,80,60 (砂色) / 1080,520,30,40 (緑)
  colors: [
    {name: 'サンド', hex: '#b19d7d'},
    {name: 'オリーブグリーン', hex: '#5f624b'},
  ],
};

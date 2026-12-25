// ブルガリア スプリンター 1979 風。ドイツのスプリンター系の派生だが、画面の「分割」ではなく地色に離れた塊が並ぶ。識別点:
//   - 紫茶と暗緑の多角形がほとんど触れない。隙間は一定幅の溝ではなく、先端がかすめる所から広い地色まで変わる
//   - 塊は横長に折れた非凸形で、長い直線の辺、鋭い先端、切り欠きを持つ。大きさの差が大きい (実測で最大と最小が 4 倍強)
//   - 縦に波打つ短い線が、狭い隙間で列をなして続く。塊の上には出ず、暗緑の版で刷られている
// → genShards の islands (離れた塊) と waves (波形の雨線)。genSplinter は辺が短く、塊の間に地色を残せない
// 参照は権利表記の無い布地写真なので、目視比較と実測にだけ使い、ソース図案は作らない
export default {
  name: 'ブルガリア スプリンター 1979 風', kind: 'shards', ref: 'splinter79bg',
  // 参照の 600px を 450px で描く寸法 (画面に約 1.3 倍の範囲)。edge は実物の辺 60〜150px を三角形 1〜2 個で作る長さ
  edge: 50, jit: 0.6, flip: 0.3, minA: 0.12, minH: 0.45,
  // 塊の実測面積比は 紫茶 0.29 / 暗緑 0.20 (残り 0.51 が雨線を含む地色)。
  //   node tools/gen-src.mjs refs/private/splinter79bg.jpg /dev/null 3 X --median=7 --chroma=3 --blur=1.5
  // frac は隙間を引っ込める前の値なので、減る分を足してある
  islands: [
    {color: 1, frac: 0.315, size: [4, 24], long: 2.6},
    {color: 2, frac: 0.215, size: [3, 16], long: 2.4},
  ],
  skew: 1.5, lean: 1.1, compact: 0.45,
  gap: [3, 9],
  // 実測 (node tools/analyze-rain.mjs ref): 列の間隔 15px・長さの中央値 23px・縦の隙間 6〜10px を 0.75 倍した値。
  // 波は拡大して読んだ。周期 18〜20px・振幅 1.5px 前後
  waves: {color: 2, spacing: 11.3, len: 16, gap: 5, thick: 2, amp: 1.15, period: 14.5, jitter: 0.3, floor: 7},
  // 実測: node tools/extract-palette.mjs refs/private/splinter79bg.jpg 3 --median=5 --chroma=3 --core --max-edge=600
  // 写真は下側ほど暗い (暗緑は上半分 #54563f、下半分 #404636) ので、全面の中央値を採る。
  // 雨線は細く混色するので、同じ版の塊の内部で測った値を使う
  colors: [
    {name:'タン',             hex:'#b7a586'},
    {name:'パープルブラウン', hex:'#7b625d'},
    {name:'ダークグリーン',   hex:'#52543e'},
  ],
};

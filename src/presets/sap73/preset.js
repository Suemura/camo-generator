// 南アフリカ警察 (SAP) 2nd パターン風。識別点:
//   - 淡い桃色寄りのカーキの地が画面の半分ほど残る
//   - 赤茶は角の尖った葉や破片のような中くらいの塊。辺は内側へえぐれ、所々で手足のように伸びる
//   - 緑は草の葉の束。根元は塗り潰しに近く、葉の形の抜きが入り、先は細い刃と線にほどける。束の中では向きが揃う
//   - 緑と赤茶は互いに避けず、重なりは暗い茶緑になる。緑の周りに細かい点の飛沫がある
// → genSheaf。1st パターンの「汚れ」と「風車」の形は、この改訂版には無いので作らない
// 参照は権利表記の無い布地写真なので、目視比較と実測にだけ使い、ソース図案は作らない
export default {
  name: '南アフリカ警察 2nd パターン風', kind: 'sheaf', ref: 'sap73', view: 600,
  // 面積比の実測 (node tools/gen-src.mjs refs/private/sap73.jpg /dev/null 4 X --median=5 --chroma=3):
  // 地 0.485 / 赤茶だけ 0.217 / 緑だけ 0.201 / 重なり 0.097。版ごとでは赤茶 0.31・緑 0.30 で、重なりは両者の積とほぼ同じ。
  // 緑の frac は細線と点描を除いた値なので、その分だけ引いてある
  shard: {pitch: 125, frac: 0.31, r: [26, 62], corners: [5, 8], long: [1, 2.6], dent: [0.05, 0.24], bulge: 0.14, pair: 0.4, horn: 0.25},
  sheaf: {pitch: 170, frac: 0.29, spine: [65, 135], fan: 0.7, bend: [0.3, 1.3],
    root: {n: [7, 10], len: [65, 120], w: [28, 60], rag: 0.4}, slit: {n: [4, 7], len: [22, 60], w: [5, 15]},
    blade: {n: [6, 10], len: [60, 150], w: [3, 15]}, hair: {n: [5, 9], len: [35, 100], w: [1.3, 3]},
    speck: {n: [1, 2], dots: [60, 150], size: [18, 38], r: [0.7, 1.1]}},
  // 実測: node tools/extract-palette.mjs refs/private/sap73.jpg 4 --median=5 --chroma=3 --core --max-edge=600
  // 重なりは、全面で測ると版の境目や透かしの画素が混ざって明るく出る。広く重なっている右下だけを切り出して測る:
  //   node tools/extract-palette.mjs refs/private/sap73.jpg 3 --median=5 --chroma=3 --core=2 --max-edge=600 --crop=480,500,120,60
  // 布ごとの色差が大きい図案で、公的な色番号は見つからなかった
  colors: [
    {name: 'カーキ',                 hex: '#c3a68a'},
    {name: 'レッドブラウン',         hex: '#95675f'},
    {name: 'グリーン',               hex: '#6f7e4e'},
    {name: 'ダークオリーブブラウン', hex: '#695948'},
  ],
};

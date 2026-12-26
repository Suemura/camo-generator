// ザイールの豹柄風。識別点 (布地写真で確認):
//   - 途切れた輪・C 字・小さな塊が、間隔の揃った密な並びで画面を埋める。閉じた輪は少なく、つぶれた形で向きが場所ごとにゆるく揃う
//   - 地は赤茶の大きな面とカーキの面に分かれる。カーキの面では輪の中が赤茶、赤茶の面では一部の輪の中がカーキになる
//   - 赤茶は斑の版から少しずれ、輪の片側や切れ目からはみ出す。斑の縁は細かくぎざつく
// → kind: 'rosettes' (genRosettes)。genSpots には切れ目のある輪の形が無く、genCells は区画を塗りつぶすだけで輪にならない
// 参照は権利表記の無い布地写真なので、目視比較と実測にだけ使い、ソース図案は作らない
export default {
  name: 'ザイール レオパード風', kind: 'rosettes', ref: 'leopard_zr',
  // 単位は参照の 600px を 512 とする寸法。参照は 600×600 に斑が 140〜170 個 (縁で切れたものを含む)。
  // r: 斑の間隔、small: 小さな塊の割合、aspect: 持ち場の長短比。flow は向きの場 (angle は度、sway / jitter は π に対する比)
  r: 36, small: 0.2, relax: 3, aspect: [1.1, 2], flow: {cell: 210, angle: 0, sway: 0.45, jitter: 0.3},
  // stroke: 輪の線の太さ (参照の 20px 前後)。slit: 細い輪でも中に残す筋の幅。forms: [閉じた輪, C 字, 半分の弧]、残りは 2 つに割れた輪
  stroke: [11.5, 16.5], gap: 8, minGap: 5, slit: 6, wild: 0.15, vary: 0.14, forms: [0.06, 0.52, 0.24],
  // rag: 縁のぎざの周期と振幅。edge: 輪郭のゆるいうねり
  rag: {cell: 4.4, amp: 1.5}, edge: 5,
  // 実測面積比 赤茶 0.37 / カーキ 0.18 / 斑 0.45 (別の布 leopard_zr_2 は 0.43 / 0.18 / 0.39):
  //   node tools/gen-src.mjs refs/private/leopard_zr.jpg /dev/null 3 X --median=5 --chroma=3
  // share: 赤茶の面の割合。floor / ceil はカーキの面・赤茶の面での偏りの上限
  zone: {cell: [320, 400], share: 0.52, gain: 3.4, floor: 0.32, ceil: 0.5},
  // shift: 赤茶の版のずれ。bare: 赤茶の面で中がカーキになる輪の割合
  brown: {cell: 26, amp: 2.6, dig: 2.4, shift: 11, bare: 0.25, grow: 4, soft: 6, fill: 2, rag: 0.22},
  minFrag: 26,
  // 実測: node tools/extract-palette.mjs refs/private/leopard_zr.jpg 3 --median=5 --chroma=3 --core --max-edge=600
  // 中央の透かしを避けて上半分・下半分だけで測っても、各成分の差は照明ムラの範囲 (赤茶 #af8169 / #b38d7a) に収まる。
  // 斑は黒と説明されるが、写真では灰色まで明るい。公式の色番号は見つからない
  colors: [
    {name:'レッドブラウン', hex:'#b18772'},
    {name:'カーキグリーン', hex:'#c3ca99'},
    {name:'ダークグレー',   hex:'#81827e'},
  ],
};

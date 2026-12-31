export default {
  // 英空軍の昼間戦闘機の上面塗装。実物の特徴:
  //   - 緑と青みの灰の 2 色だけ。どちらも幅の広い帯で、ほぼ同じ面積を占める
  //   - 帯は機体を斜めに横切り、曲がりながらつながる。縁は長い曲線で、細かい凹凸が無い
  // → 低周波の場を 1 枚だけ切る。縦に長い場 (size) を warp で曲げ、round を大きくして角を丸める
  // 参照はスミソニアンの公開画像 (CC0) で、目視比較と実測にだけ使う
  name: 'デイファイター迷彩風 (英国、第二次大戦の戦闘機)', kind: 'layered', ref: 'dayfighter41',
  flat: true, iso: true, plan: 8, minFrag: 300, oct: 3, round: 14, warp: [60, 130],
  patches: [{color: 1, size: [330, 560], cover: .52, zone: 0, rough: .18}],
  marks: [],
  // 実測: node tools/extract-palette.mjs refs/private/dayfighter41_2.png 3 --core=2 --median=5 --crop=430,170,650,180
  // (ハリケーン IIC の胴体。残る 1 色は排気管なので捨てる。スピットファイアの写真は照明が黄色く、緑が寄るので使わない)
  colors: [
    {name: 'オーシャングレー', hex: '#8ea3a9'},
    {name: 'ダークグリーン', hex: '#656e50'},
  ],
};

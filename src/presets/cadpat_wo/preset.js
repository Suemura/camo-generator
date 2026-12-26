export default {
  // CADPAT の冬季型。cadpat (温帯林型) とは別の図案で、配色替えでは作れない。
  // 実物の特徴 (着用写真のズボン。1 セル約 14.5px で 64×40 セルに落として数えた値):
  //   - 白地にグレー 1 色だけ。グレーの面積は 0.165 (布の折れ目の陰を少し含む) → 温帯林型の 4 色の層構成は使わない
  //   - 塊は 25〜100 セルが面積の 7 割弱。互いに離れ、縦に長い (縦の境目が横の 1.17 倍) → min / max を小さく、elongY を付け、
  //     塊の層どうしを apart で離す。apart 無しでは隣がつながって 100 セルを超える (fray の歯と粒は apart を見ないので増やしすぎない)
  //   - 縁は 1 セルずつ段と歯になり、角だけで触れるセルや小さな穴もある → rough と fray (size 1)
  //   - 塊の間に 1〜4 セルの粒が点々と散る → 細かい層を別に置く
  //   - 境目の点描 (growDither) は、段の角を崩してノイズに見えるので使わない
  // 参照はソース図案にせず、目視比較と実測にだけ使う
  name: 'CADPAT WO 風 (カナダ)', kind: 'growth', ref: 'cadpat_wo',
  cell: 4, growDither: 0, sizeByWidth: true,
  layers: [
    {color: 1, ratio: 0.110, eat: [0], min: 0.0020, max: 0.0040, compact: 0.8, drift: 1.2, elongY: 1.0, jitter: 1.2, wander: 0.4, stratify: 5, apart: 3, rough: {amp: 6, w: 7, h: 9},
      fray: {gap: 4, size: 1, walk: 1, notch: 0.4, loose: 0.25, hole: 1, reach: 3}},
    {color: 1, ratio: 0.040, eat: [0], min: 0.0004, max: 0.0014, compact: 0.6, drift: 1.2, elongY: 1.2, jitter: 1.2, wander: 0.5, stratify: 5, apart: 3,
      fray: {gap: 2, size: 1, walk: 1, notch: 0.4, loose: 0.2, reach: 3}},
    {color: 1, ratio: 0.008, eat: [0], min: 0.00006, max: 0.0005, compact: 0.4, jitter: 1.5, stratify: 11},
  ],
  // 実測: 参照の写真は日陰で青いので、グレーと、すぐ隣の白い布の中央値の比 (5 か所の中央値 0.541 / 0.550 / 0.584) を白に掛けた。
  // 白そのものの明るさは判断値。ほかの雪上迷彩の白と同じ値だと、カラーライブラリで別の迷彩の色として表示されるのでずらしてある
  colors: [
    {name:'ホワイト', hex:'#f2f2f2'},
    {name:'グレー',   hex:'#83858d'},
  ],
};

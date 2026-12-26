export default {
  // 米海兵隊の雪上用の外衣 (Disruptive Overwhite)。marpat (ウッドランド) とは別の図案で、HyperStealth が関わった。
  // 実物の特徴 (上着の背中の写真。1 セル約 5.4px で 118×170 セルに落として数えた値):
  //   - 白地に、グレーの塊と、ごく淡いグレーの塊。面積比は 0.77 / 0.11 / 0.10 / 0.02 (折り目の陰になる右端を除く)
  //   - グレーの塊の左と下の縁にだけ、1 セル幅の濃いグレーが付く。塊に開いた穴では、穴の右上の縁に付く。
  //     雪の陰のように見える。右と上の縁には、淡いグレーが途切れながら付く → growShade を向きを変えて 2 回
  //   - グレーの塊は 100〜360 セルが面積の半分。数セル角の穴が開き、まわりに小片が並ぶ → fray の hole 5 と loose
  //   - 輪郭は 2〜5 セルの直線が折れてつながり、1 セルの毛羽は無い → brush で角片ごとに育てる。境目の点描 (growDither) は使わない
  // 影の幅はどのスケールでも 1 セルなので、塊が小さくなる大きいスケールほど濃いグレーの割合が増える
  // 参照は権利表記の無い写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name: '海兵隊 雪上型風 (米国)', kind: 'growth', ref: 'marpat_snow',
  cell: 4, growDither: 0, sizeByWidth: true,
  layers: [
    {color: 1, ratio: 0.085, eat: [0], min: 0.0010, max: 0.0070, compact: 0.6, drift: 1.0, elongX: 0.5, jitter: 1.4, wander: 0.5, stratify: 6, brush: 2, rough: {amp: 5, w: 9, h: 9},
      fray: {gap: 3, size: 2, walk: 2, notch: 0.5, loose: 0.4, in: 0.2, hole: 2, reach: 5}},
    {color: 1, ratio: 0.018, eat: [0], min: 0.0002, max: 0.0008, compact: 0.4, jitter: 1.5, stratify: 7, brush: 2},
    {color: 2, ratio: 0.082, eat: [0,1], min: 0.008, max: 0.022, compact: 0.8, drift: 1.2, elongY: 0.5, jitter: 1.2, wander: 0.4, stratify: 3, brush: 3, rough: {amp: 7, w: 10, h: 12},
      fray: {gap: 5, size: 3, walk: 3, notch: 0.45, loose: 0.3, in: 0.25, hole: 5, reach: 8}},
    {color: 2, ratio: 0.027, eat: [0,1], min: 0.0003, max: 0.0018, compact: 0.6, jitter: 1.4, stratify: 6, brush: 3},
  ],
  growShade: [
    {of: 2, on: [0,1], color: 1, dx: 1, dy: -1, keep: 0.65, run: 5},
    {of: 2, on: [0,1], color: 3, dx: -1, dy: 1, keep: 0.9, run: 6},
  ],
  // 実測: 上着の写真 (refs/private/marpat_snow.jpg) で、各色とすぐ隣の白い布の中央値の比を取り、白に掛けた。
  // ライトグレーは差が小さいので、布の接写 (marpat_snow_3.jpg) の比も合わせた中央値。白そのものの明るさは判断値で、
  // ほかの雪上迷彩の白とずらしてある (同じ値だと、カラーライブラリで別の迷彩の色として表示される)
  colors: [
    {name:'ホワイト',    hex:'#f7f7f7'},
    {name:'ライトグレー', hex:'#e8e9e7'},
    {name:'グレー',      hex:'#c6c7c9'},
    {name:'ダークグレー', hex:'#726e6c'},
  ],
};

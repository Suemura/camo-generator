export default {
  // ロシア連邦保安庁 国境警備局の北極圏用ピクセル迷彩 (灰色の配色)。実物の特徴 (refs/private/fsb_arctic.png = 布の写真 600x600。
  // 版ごとの代表の明るさと照明のむらを交互に推定し、透かしと左下の襞を除いて実測):
  //   - 4 色。照明を割り戻した明度は 4 つの山に分かれる。3 色に見えるのは、2 番目に明るい緑みの灰が地に近いため。
  //     面積比は 淡灰 39 / グレーグリーン 25 / ブルーグレー 24 / 暗灰 12%
  //   - 淡灰の地が大きく残り、グレーグリーンは角張った塊と細片で地に広がる → 大・小の 2 粒度
  //   - ブルーグレーは横に広がる塊 (自己相関は横が縦より長く続く) で、残りはグレーグリーンの縁に付く小片
  //     → 大きい層だけ elongX を強くし、小片は seedNear で寄せる
  //   - 暗灰は 13〜80 セルの小さな塊が互いに離れて散り、下の 3 色のどれにも載る (大きいものは 100 セル前後)
  //     → 最後に刷り、apart で離す。大小 2 層で大きさの幅を出す
  //   - 輪郭は粗い直交階段で点描が無い。段は 1 セルだが突起は 2 セル幅ある → growDither 0, growClean, brush 2
  // 1 段は約 4px (幅 600px に 150 セル)。cell を偶数にするため 4 とし、512px に 128 セルで少し粗い
  // 青みのある配色 (refs/private/fsb_arctic_blue.png) は、写真の色が赤みに寄っていて実測に使えないので入れない
  name: '国境警備局 北極圏デジタル風 (ロシア)', kind: 'growth', ref: 'fsb_arctic',
  cell: 4, growDither: 0, growClean: true, sizeByWidth: true,
  layers: [
    {color: 1, ratio: 0.245, eat: [0], brush: 2, min: 0.006, max: 0.020, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7, elongX: 0.5, rough: {amp: 4, w: 10, h: 7}, stratify: 4},
    {color: 2, ratio: 0.170, eat: [0,1], brush: 2, min: 0.012, max: 0.035, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7, elongX: 1.6, rough: {amp: 5, w: 12, h: 6}, stratify: 3},
    {color: 1, ratio: 0.115, eat: [0], brush: 2, min: 0.001, max: 0.005, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7, elongX: 0.4, stratify: 6},
    {color: 2, ratio: 0.100, eat: [0,1], brush: 2, min: 0.0008, max: 0.004, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7, elongX: 0.8, seedNear: 1},
    {color: 3, ratio: 0.045, eat: [0,1,2], brush: 2, min: 0.005, max: 0.0085, compact: 0.4, drift: 1.8, jitter: 1.2, wander: 0.7, elongX: 0.5, apart: 5, stratify: 3},
    {color: 3, ratio: 0.074, eat: [0,1,2], brush: 2, min: 0.0012, max: 0.0045, compact: 0.4, drift: 1.8, jitter: 1.2, wander: 0.7, elongX: 0.3, apart: 4, stratify: 6},
    {color: 1, ratio: 0.008, eat: [0], min: 0.00012, max: 0.0003, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/fsb_arctic.png 4 --max-edge=600 --median=5 --core=2 --crop=130,40,430,235
  // 光がよく当たる中央上の範囲で、透かしの手前まで。全面で測ると周辺減光で地が 2 つに割れる
  colors: [
    {name: 'ライトグレー',   hex: '#a0a8a7'},
    {name: 'グレーグリーン', hex: '#929b9a'},
    {name: 'ブルーグレー',   hex: '#7b8789'},
    {name: 'ダークグレー',   hex: '#5a5e62'},
  ],
};

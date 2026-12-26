export default {
  // ロシア連邦保安庁 国境警備局の北極圏用ピクセル迷彩 (白地に水色と灰の配色)。
  // この迷彩には青みのある版と灰色の版があるが、灰色の版は布の写真 1 枚 (refs/private/fsb_arctic.png) でしか確かめられない。
  // 部隊の着用写真・製品写真・展示写真 (ナグルスコエ基地の「ラトニク・アルクチカ」など) はどれも白地に水色と灰なので、こちらに合わせる。
  // 実物の特徴 (形は refs/private/fsb_arctic_blue.png = 布の写真。面積比は照明のむらを割り戻して実測):
  //   - 3 色。面積比は 白 57 / 水色 25 / 灰 17% (灰は皺の影を拾って多めに出る)
  //   - 水色は横に広がる塊で、腕と湾がある → elongX と rough。大きさの幅は大小 2 層で出す
  //   - 灰は水色の塊に寄り添い、縦に連なる → seedNear と elongY。どちらにも付かない小片が少し散る
  //   - 輪郭は粗い直交階段で点描が無い。段は 1 セルだが突起は 2 セル幅ある → growDither 0, growClean, brush 2
  // 1 段の大きさは布の写真 2 枚 (寄りと引き) の間を採り、512px に 128 セル
  name: '国境警備局 北極圏デジタル風 (ロシア)', kind: 'growth', ref: 'fsb_arctic_blue',
  cell: 4, growDither: 0, growClean: true, sizeByWidth: true,
  layers: [
    {color: 1, ratio: 0.205, eat: [0], brush: 2, min: 0.010, max: 0.030, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7, elongX: 1.0, rough: {amp: 6, w: 12, h: 8}, stratify: 4},
    {color: 1, ratio: 0.095, eat: [0], brush: 2, min: 0.0015, max: 0.007, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7, elongX: 0.6, stratify: 5},
    {color: 2, ratio: 0.080, eat: [0,1], brush: 2, seedNear: 1, min: 0.004, max: 0.010, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7, elongY: 0.4, rough: {amp: 6, w: 8, h: 12}},
    {color: 2, ratio: 0.045, eat: [0,1], brush: 2, seedNear: 1, min: 0.001, max: 0.004, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7},
    {color: 1, ratio: 0.012, eat: [0], brush: 2, min: 0.00012, max: 0.0005, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7},
    {color: 2, ratio: 0.022, eat: [0,1], brush: 2, min: 0.0006, max: 0.0025, compact: 0.15, drift: 1.2, jitter: 1.4, wander: 0.7, stratify: 5},
  ],
  // 写真ごとに色かぶりが違う (布の写真は赤、日陰の写真は青) ので、場所ごとの白地で割り、白地を #eef0ee にそろえてから版を分けた。
  //   - 水色: 布の写真 #b2d6e6 / #abcedd、着用写真 #bbdbe7 / #a0d1e5 / #bfe2e9、製品写真 #c1d7de。斑が小さい写真はにじんで薄く出るので、大きい斑の写った 4 か所の中ほど
  //   - 灰: 布の写真 #a4aaab / #aaadae。着用写真では皺の影と分けられない
  // 白地の明るさは判断値 (白い紙の上の製品写真でも、布は紙よりわずかに暗い)
  colors: [
    {name: 'ホワイト',     hex: '#eef0ee'},
    {name: 'アイスブルー', hex: '#b0d4e4'},
    {name: 'グレー',       hex: '#a8abab'},
  ],
};

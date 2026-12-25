export default {
  // トーロス (ロシア Tactic-9 の商用図案)。ベリョースカ (KLMK) と同じ図案を白地に灰 1 色で刷った雪上版。
  //   - 根拠: 写真 (refs/private/toros.jpg) から取り出した灰の塊は、ベリョースカの布の写真 (Commons「Камуфляж Берёзка.jpg」) の一部分に、
  //     回転なし・0.57 倍で重なる (相関 0.68。鏡像では 0.37)。つまりこの写真は同じ図案に寄って撮ったもの
  //   - それでも berezka の層は使わない。丸くまとまった塊に 1 セルの突起が付くだけで、寄って見るこの版では葉に見えない
  // 参照の特徴と再現 (1 段 = 約 12px / 幅 600px = 50 セル。影の誤検出を除いた面積比は地 78.5 / 灰 21.5%):
  //   - 塊は先の尖った葉形で、向きは場所ごとに違う → flow を flowField で大きく振り、drift で先を細らせる
  //   - 葉が 2〜3 枚、枝でつながるように寄り添い、間に 1 セル幅の切れ目が通る → 大きい葉を離して置き (apart 3)、
  //     小さい葉をその隣に 1 セル空けて添える (seedReach + apart 1。keepGap で切れ目を角片に埋めさせない)。どれにも付かない葉も少し置く
  //     apart はセル数で固定なので、これより広げると高いスケールで置き場が無くなり、灰の面積が半分まで減る
  //   - 輪郭は清潔な階段で、点描も針穴も無い。段は 1 セルだが、葉先や突起は 2 セル幅ある → growDither 0, growClean, brush 2。
  //     brush 1 では葉先が 1 セル幅の線になって伸びる
  //   - 縁は湾と切れ込みが多い (周長 / 面積 0.85) → compact 0
  name: 'トーロス風 (ロシア)', kind: 'growth', ref: 'toros',
  cell: 10, growDither: 0, growClean: true, sizeByWidth: true,
  flowField: {angle: 0.9, sway: 1.4, waves: 3},
  layers: [
    {color: 1, ratio: 0.120, eat: [0], brush: 2, min: 0.027, max: 0.031, compact: 0, drift: 1.6, jitter: 1.0, wander: 0.5, flow: 2.2, stratify: 2, apart: 3, keepGap: true},
    {color: 1, ratio: 0.065, eat: [0], brush: 2, seedNear: 1, seedReach: 3, apart: 1, keepGap: true, min: 0.010, max: 0.018, compact: 0, drift: 1.6, jitter: 1.0, wander: 0.5, flow: 2.2},
    {color: 1, ratio: 0.028, eat: [0], brush: 2, min: 0.015, max: 0.015, compact: 0, drift: 1.6, jitter: 1.0, wander: 0.5, flow: 2.2, apart: 3, keepGap: true},
  ],
  // 布の見え方は写真で大きく違うので、3 つの写真で「灰 ÷ 白地」の比 (線形の明るさ) を測り、その相乗平均 0.47 を採った:
  //   - メーカー (Tactic-9) が自社サイトに載せていた柄見本 (Internet Archive、2017 年): 0.69。白地は中立の白で、灰はわずかに寒色
  //   - 布の写真 (Vitaly Kuzmin。Camopedia の Russia66 はこの写真の切り抜き): 0.19〜0.29。皺の影と強い階調で、灰が暗く出る
  //   - 雪の上で着た写真 (販売店): 0.53。画像が粗く、にじみで薄く出る
  // 白地の明るさは判断値。どの写真でも布は白く見えるので、皺の影で灰に写った値 (#cacaca) は使わない
  colors: [
    {name: 'ホワイト', hex: '#f0f1f1'},
    {name: 'グレー',   hex: '#abacad'},
  ],
};

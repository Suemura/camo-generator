export default {
  // ソ連の TTsKO (1984 に量産開始)。1944 年の TTsMKK (ttsmkk44) とは別の図案で、輪郭に階段は無い。配色違いが多いので参照の布 1 種に合わせる。
  // 実物の特徴 (参照の一辺 600px を色分けして測った値):
  //   - 赤褐色は幅 34px (広い所で 55px) の曲がった帯。横へ太さの変わらない枝を出して画面を貫き、短く切れた帯も混ざる。
  //     先は丸く、縁にこぶが並ぶ → limb の長短 2 種 + armR (枝も幹に近い太さ)
  //   - 緑は最大の面で、広くつながる → 地の上に大きな塊 (patches) で敷く
  //   - カーキは布の地だが、丸い塊に分かれて残り、赤褐色の輪郭の 4 割弱が接する。緑の塗り残しだけに任せると
  //     赤褐色と離れるので、一部を地色の塊として緑の上に置き、赤褐色をそこへ掛かる位置に刷る (beside)
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'TTsKO 風 (ソ連 1984)', kind:'layered', ref:'ttsko84',
  // 実測: 参照から中央の透かしの帯 (y 300〜343) を除いて上下をつなぎ、
  // node tools/extract-palette.mjs <つないだ画像> 3 --core=3 --max-edge=600 --median=9 --chroma=5
  colors:[{name:'カーキ', hex:'#b0af8d'}, {name:'オリーブグリーン', hex:'#807f6a'}, {name:'レッドブラウン', hex:'#a28b75'}],
  // 面積比の実測 (透かしを除く): カーキ 0.18 / 緑 0.46 / 赤褐色 0.35。緑とカーキの cover は、上に載る色に覆われる分を含む
  flat:true, iso:true, plan:8, minFrag:500, warp:[60,60], round:16, oct:3, rippleSize:[50,46],
  patches:[{color:1, cover:.86, size:[220,220], zone:0, rough:.6}],
  marks:[
    {color:0, ripple:6, round:9, cover:.19, draw:[
      {ink:'limb', n:5, len:[140,300], r:[36,64], bend:.6, end:.7, lobes:1.6, arms:.9, armR:[.4,.8], gap:460, tries:20}]},
    {color:2, ripple:7, round:8, cover:.345, draw:[
      {ink:'limb', n:3.6, len:[560,900], r:[29,38], bend:.5, end:.95, lobes:1.5, arms:3, armR:[.75,1], gap:420, tries:40, beside:0},
      {ink:'limb', n:5, len:[120,240], r:[30,40], bend:.5, end:.95, lobes:1.5, arms:.7, armR:[.75,1], gap:340, tries:60, beside:0}]},
  ],
};

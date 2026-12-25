export default {
  // フィリピンの 7 色の筆跡迷彩 (1970 年代)。緑が強い布と赤が強い布があり、赤が強い布に合わせた。実物の特徴と、それを担う版:
  //   - 藤色・オリーブ・緑の大きな面が、右上がりの斜めにそろって画面を埋める。縁は滑らかで、片端が尖るものが混じる → petal
  //   - 面と面の境は、地のカーキが細く抜ける所と、版が少し重なって濃い帯になる所が入れ替わる → halo と trap
  //   - 焦げ茶の筆跡は 1 本ごとに毛の筋が見え、端が櫛状の細線に掠れる。面の中にも地が細く抜ける → swipe と gash
  //   - 黒に近い茶の塊は、片端が細かい粒に崩れて散る。中に緑の小判形が載る → petal の crumb と pill
  //   - 赤茶の小判形が独立して乗り、片側だけに地が細くのぞく → 小さい petal と bare
  //   - 面の縁の近くに、飛沫の群れが付く → spray
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'フィリピン 7 色ブラッシュストローク風', kind:'layered', ref:'brush77ph',
  // 実測: 照明のむらが大きく、k-means ではカーキとオリーブの明部が 1 つにまとまるので、参照を 5px のメディアンでならし、色ごとに目視で選んだ 7〜10 点の
  // Lab 値 (色度 2.5 倍) に最も近い版へ全画素を分け、輪郭から 5px 以上内側の中央値を採った (中央の透かしの範囲を除く)。
  // 文献は 7 色とするが、参照の布で分けられるのは 6 色と、藤色とオリーブの重なりだけ。重なりは細い帯なので、
  //   node tools/extract-palette.mjs refs/private/brush77ph.jpg 1 --median=3 --max-edge=600 --crop=176,79,6,6 (暗い所) と --crop=510,422,5,5 (明るい所) の平均
  colors:[{name:'カーキ', hex:'#e3d2ba'}, {name:'モーブ', hex:'#c09da1'}, {name:'オリーブ', hex:'#aba084'}, {name:'グリーン', hex:'#708469'},
          {name:'レッドブラウン', hex:'#84605c'}, {name:'ダークブラウン', hex:'#6a5d5c'}, {name:'重なりモーブ', hex:'#9c827a'}],
  // 寸法: 図形が大きいので、参照の一辺の約 1.3 倍の範囲が 1 画面 (512px・scale 1.0) に入る大きさにした
  // 面積比の実測: カーキ 0.12 / 藤色 0.16 / オリーブ 0.28 / 緑 0.13 / 赤茶 0.14 / 黒に近い茶 0.17。cover は後の版に覆われる分を含む
  flat:true, iso:true, plan:8, minFrag:7, rippleSize:[150,120],
  patches:[],
  marks:[
    {color:1, ripple:2, round:2, cover:.56, resize:[.8,1.3], vein:{color:0}, draw:[
      {ink:'petal', n:4.6, len:[400,700], r:[120,180], angle:[-1.3,-.2], end:[.35,.7], point:.6, bow:.2, gash:7, gap:480, tries:24}]},
    {color:2, ripple:2, round:2, cover:.49, resize:[.8,1.3], halo:11, trap:{w:13, colors:{1:6}}, draw:[
      {ink:'petal', n:4.4, len:[360,680], r:[90,150], angle:[-1.4,-.1], end:[.35,.75], point:.4, bow:.2, gap:460, tries:24, beside:0}]},
    {color:3, ripple:2, round:2, cover:.185, resize:[.8,1.25], halo:9, trap:{w:14, colors:{1:4}}, draw:[
      {ink:'petal', n:2.4, len:[420,720], r:[55,115], angle:[-1.25,-.6], end:[.3,.7], point:.3, bow:.18, gap:560, tries:24}]},
    // 藤色の中の、オリーブの短い刷毛目
    {color:2, ripple:0, round:.4, cover:.014, resize:[.8,1.2], hair:true, fine:5.5, avoid:[1,2], draw:[
      {ink:'swipe', n:3, len:[110,170], wide:[80,130], angle:[-1.1,0], bend:[.1,.3], r:[4,6], pitch:2.6, fray:[.3,.3], gap:420, tries:24, beside:0, lap:1}]},
    // 横へ払った弧と、上が櫛状にほつれて下が尖る盾形
    {color:4, ripple:0, round:.4, cover:.12, resize:[.8,1.2], hair:true, fine:5.5, vein:{color:0}, draw:[
      {ink:'swipe', n:1, len:[460,680], wide:[130,190], angle:[.1,.6], bend:[.6,1.1], r:[5,6], fray:[.14,.05], tip:.3, gash:28, gap:700, tries:24},
      {ink:'swipe', n:1.3, len:[230,330], wide:[170,240], angle:[-1.9,-1.2], bend:[.05,.2], r:[5,6], fray:[.35,.03], tip:.7, gap:700, tries:24}]},
    // 片端が粒に崩れる塊
    {color:5, ripple:0, round:.4, cover:.1, resize:[.8,1.2], hair:true, fine:5.5, avoid:4, vein:{color:3}, draw:[
      {ink:'petal', n:1.7, len:[260,440], r:[75,110], angle:[-1,-.4], end:[.3,.6], point:.85, bow:.16, crumb:{n:620, r:[3,5.5], reach:1.25}, pill:{p:.7, len:[110,200], r:[26,38]}, gap:640, tries:24}]},
    // 縦に払った弧。片側の毛先が 1 本ずつ離れる
    {color:5, ripple:0, round:.4, cover:.08, resize:[.8,1.2], hair:true, fine:5.5, avoid:5, vein:{color:0}, draw:[
      {ink:'swipe', n:1.4, len:[560,820], wide:[120,180], angle:[-1.9,-1.1], bend:[.5,1], r:[4,5], pitch:1.5, fray:[.2,.4], loose:.32, gash:10, gap:640, tries:24}]},
    // 独立した小判形
    {color:4, ripple:1.5, round:3, cover:.022, resize:[.8,1.2], avoid:[4,5,6], bare:{w:-1, vary:0, shift:[5,3]}, draw:[
      {ink:'petal', n:1.3, len:[90,280], r:[24,46], angle:[-1.7,-.5], end:[.6,.9], point:.4, bow:.05, gap:600, tries:30}]},
    // 飛沫
    {color:4, ripple:0, round:.4, cover:.014, resize:[.9,1.1], hair:true, fine:5.5, avoid:[4,5,6], draw:[
      {ink:'spray', n:7, n0:[30,70], len:[110,230], wide:[60,120], r:[2.8,5], gap:360, tries:24, beside:1}]},
    {color:3, ripple:0, round:.4, cover:.006, resize:[.9,1.1], hair:true, fine:5.5, avoid:[4,5,6,2], draw:[
      {ink:'spray', n:3.5, n0:[30,60], len:[110,220], wide:[50,90], r:[2.8,5], gap:420, tries:24}]},
  ],
};

export default {
  // チェコ軍の vz.95 森林版。米国の ERDL に影響を受けた 4 色図案だが、ERDL (erdl) が横へ流れるのに対し、こちらは縦に噛み合う別図案。
  // 実物の特徴 (参照 3 枚を同じ縮尺にそろえ、色分けして測った値):
  //   - オリーブと茶がほぼ半々の広い面を作り、上下へ尖って縦に噛み合う → 縦長のノイズの面 (patches) の上に、
  //     縦向きの細い筆 (sweep) を両方の色で足し引きして尖りを作る
  //   - 明緑は鹿の角のように枝分かれし、ほとんどがオリーブの面の上に載る → sweep の fork + onBrown (patches の面の上を選ぶ)
  //   - 黒は幅 60px 前後の幹から、少し細い枝を何本も出して長くつながる。明緑とはほぼ接しない → limb の armR + avoid
  //   - 明緑と黒の縁には 25〜30px おきの丸いこぶが並び、茶とオリーブの境はもっと滑らか → rippleSize と ripple の差
  // 刷り順は、ČOS 108001-2 / 108017 を参照した記事ではオリーブ、茶、明緑、黒。地を茶にしているのは onBrown が見る面を
  // オリーブにするためで、2 色は面を分け合うだけなので見た目は変わらない
  // 参照は権利表記の無い布地写真と CC BY-SA 4.0 の写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'vz.95 風 (チェコ)', kind:'layered', ref:'vz95',
  // 実測: vz95.jpg は露出が明るすぎて黒も灰色に写るので使わず、1995〜2007 年の配色と説明された Commons の写真の左側で測った
  //   node tools/extract-palette.mjs refs/private/vz95_2.jpg 4 --crop=0,152,1135,1429 --core=3 --median=7 --chroma=3 --max-edge=700
  colors:[{name:'ブラウン', hex:'#5a4e3a'}, {name:'オリーブグリーン', hex:'#787243'}, {name:'ライトグリーン', hex:'#9ea657'}, {name:'ブラック', hex:'#202725'}],
  // 面積比の実測 (布の写っている範囲が最も広い写真 / vz95.jpg): 茶 0.39 / 0.31、オリーブ 0.30 / 0.34、明緑 0.11 / 0.11、黒 0.20 / 0.25。
  // 寸法は vz95.jpg の一辺 (約 23cm) を 512px とみなす
  flat:true, iso:true, plan:8, minFrag:900, warp:[60,60], round:14, oct:2, rippleSize:[44,44],
  patches:[{color:1, cover:.485, size:[300,460], zone:0, rough:.4}],
  marks:[
    {color:1, ripple:6, round:8, cover:.15, draw:[
      {ink:'sweep', n:4, len:[260,460], r:[34,62], angle:[1.35,1.8], bend:.35, wave:.35, fork:.9, spread:.7, gap:420, tries:24}]},
    {color:0, ripple:6, round:8, cover:.1, draw:[
      {ink:'sweep', n:3.4, len:[220,440], r:[34,62], angle:[1.35,1.8], bend:.35, wave:.35, fork:.9, spread:.7, gap:460, tries:24}]},
    {color:2, ripple:10, round:5, cover:.115, draw:[
      {ink:'sweep', n:2.2, len:[360,560], r:[23,35], angle:[0,3.14], bend:.6, wave:.5, fork:3.4, spread:1.1, gap:560, tries:80, onBrown:true}]},
    {color:3, ripple:10, round:5, cover:.21, avoid:2, draw:[
      {ink:'limb', n:1.6, len:[640,980], r:[36,50], bend:.26, end:.7, lobes:1.2, arms:5, armR:[.55,.85], gap:640, tries:100}]},
  ],
};

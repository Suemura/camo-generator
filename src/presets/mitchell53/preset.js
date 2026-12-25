// ミッチェルの雲の縁。半径 15〜35px (512px・scale 1.0) の弧が並ぶ
const MITCHELL_ARCS = [{r:[30,70], step:1.3, out:[-.55,.1]}];

export default {
  // 米海兵隊の Mitchell (クラウド面)。1953 年型シェルターハーフと 1959 年型ヘルメットカバーの片面。裏の葉の面は wineleaf53。
  // 実物の特徴 (参照の一辺 600px を色分けして測った値):
  //   - どの色も、大小の円弧が連なる入道雲の形。外へは丸く、弧と弧の間は鋭く切れ込む → limb の胴に大きな粒の frill を植える
  //   - 地の淡緑はほとんど隠れ、雲の隙間に内側へ反った小片で残る。焦茶も多くが下に敷かれて同じ形で残る → 焦茶を先に広く敷く
  //   - 赤茶とオーカーで面積の 6 割。どちらが上に載る所もある → 小さめの赤茶・オーカーを最後にもう一度刷る
  //   - 色の境に、地の明るい細線が所々のぞく → halo。後刷りの 2 版は同じ色の上にも載るので付けない (塊の中に線だけが浮く)
  // 実物は雲の重なりがわずかに濃く透けるが、織り目の明暗と同程度なので独立した色にはしない
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'ミッチェル風 (米海兵隊 1953 クラウド面)', kind:'layered', ref:'mitchell53',
  // 実測: 照明のむらで k-means が赤茶を明暗 2 つに割るので、参照を 9px のメディアンでならし、色ごとに選んだ
  // 7〜16 点の Lab 値 (色度 2.5 倍) に最も近い版へ全画素を分け、輪郭から 5px 以上内側の中央値を採った (中央の透かしの帯 y 278〜325 を除く)
  colors:[{name:'ペールグリーン', hex:'#aba587'}, {name:'ダークブラウン', hex:'#705a4b'}, {name:'ペールタン', hex:'#bba87a'}, {name:'レッドブラウン', hex:'#94704b'}, {name:'オーカー', hex:'#ac9260'}, {name:'ライトブラウン', hex:'#a28768'}],
  // 面積比の実測: 淡緑 0.05 / 焦茶 0.07 / タン 0.10 / 赤茶 0.30 / オーカー 0.32 / 薄茶 0.17。cover は後の版に覆われる分を含む
  flat:true, iso:true, plan:8, minFrag:500,
  patches:[],
  marks:[
    {color:1, ripple:0, round:3, cover:.6, frill:MITCHELL_ARCS, draw:[
      {ink:'limb', n:9, len:[200,420], r:[56,90], bend:.8, end:.9, lobes:1.5, arms:.8, gap:300, tries:24}]},
    {color:2, ripple:0, round:3, cover:.46, halo:3, frill:MITCHELL_ARCS, draw:[
      {ink:'limb', n:5, len:[160,340], r:[56,90], bend:.8, end:.9, lobes:1.5, arms:.8, gap:380, tries:24}]},
    {color:3, ripple:0, round:3, cover:.47, halo:3, frill:MITCHELL_ARCS, draw:[
      {ink:'limb', n:6, len:[200,440], r:[50,84], bend:.8, end:.9, lobes:1.5, arms:.8, gap:360, tries:24}]},
    {color:4, ripple:0, round:3, cover:.33, halo:3, frill:MITCHELL_ARCS, draw:[
      {ink:'limb', n:5, len:[200,420], r:[50,84], bend:.8, end:.9, lobes:1.5, arms:.8, gap:400, tries:24}]},
    // 薄茶は赤茶に掛かることが多い
    {color:5, ripple:0, round:3, cover:.21, halo:3, frill:MITCHELL_ARCS, draw:[
      {ink:'limb', n:4, len:[160,340], r:[42,68], bend:.8, end:.9, lobes:1.5, arms:.8, gap:440, tries:24, beside:2}]},
    {color:3, ripple:0, round:3, cover:.08, avoid:2, frill:MITCHELL_ARCS, draw:[
      {ink:'limb', n:2, len:[120,260], r:[42,64], bend:.8, end:.9, lobes:1.5, arms:.8, gap:560, tries:24, beside:4}]},
    {color:4, ripple:0, round:3, cover:.08, avoid:[3,5], frill:MITCHELL_ARCS, draw:[
      {ink:'limb', n:2, len:[140,280], r:[42,64], bend:.8, end:.9, lobes:1.5, arms:.8, gap:560, tries:24, beside:4}]},
  ],
};

// BME 風 (フランス 2024、Bariolage multi-environnement)。参照は CC BY-SA 4.0 の図なので、目視比較と実測だけに使い、
// ソースマップにはしていない。寸法は参照の 1 辺 (960px) を 1024 du とみなした値。識別点と再現:
//   - 地だけがベージュの濃淡でゆるやかに移り、上に載る版はどれも平塗り → base と、向きの曲がる幅広の帯 1 本 (bands)
//   - 青緑と茶の横長の塊が互いに重なり、右上がりの細い枝が群れる → 茶 → 青緑 → 細い茶の 3 回に分けて刷り、同じ粗密の場に寄せる
//   - 白い短い筆と点が最上層に散る
//   - 紫の細い茎だけが縦に近く、2〜3 本ずつ並ぶ → 横向きの塊の下に刷る
//   - 直線の辺を持つ淡い三角片が、まばらに混じる → tri
export default {
  name:'BME 風 (フランス)', kind:'layered', ref:'bme',
  // 実測: 参照は図なので、版の色は画素の最頻値。地は階調の両端で、地の画素を明るさ順に並べた 5% と 95% の点。
  // 参照には平塗りの灰緑がもう 1 色 (#b0b4ad) ある。中間 index を使える 7 色に収めるため、グレーグリーンとホワイトを
  // 3:1 で混ぜて作る (計算上 #b0b4ab)。ramp:[-2,-1,.25] は場の値によらず常に 0.25 になる
  colors:[{name:'ライトベージュ', hex:'#d5cdca'}, {name:'ダークベージュ', hex:'#9c9492'}, {name:'グレーグリーン', hex:'#969b8f'},
    {name:'ブルーグリーン', hex:'#62817d'}, {name:'ブラウン', hex:'#6f4c48'}, {name:'ホワイト', hex:'#ffffff'}, {name:'パープル', hex:'#8e798a'}],
  base:{to:1, tone:2, ramp:[.08,.95,1]},
  bands:[{axis:'y', len:1000, sway:[900,1.1,.7]}],
  patches:[{color:2, to:5, tone:0, ramp:[-2,-1,.25], size:[560,240], cover:.25, zone:.8, rough:.42}],
  oct:4, round:6, rippleSize:[62,34],
  marks:[
    {color:2, ripple:6, round:5, cover:.045, draw:[
      {ink:'brush', n:3.5, len:[180,340], r:[15,25], slope:[-.35,.15], branch:.6, lobes:.6, gap:360}]},
    {color:6, ripple:3, draw:[{ink:'sweep', n:5.5, len:[160,300], r:[11,14], angle:[.7,1.3], bend:.5, wave:.15, gap:170, clump:1.6}]},
    {color:4, ripple:6, round:4, cover:.13, draw:[
      {ink:'brush', n:4, len:[380,640], r:[28,42], slope:[-.35,.12], branch:2, lobes:.7, gap:380, clump:1.3},
      {ink:'brush', n:4, len:[150,280], r:[12,20], slope:[-.4,.2], branch:1, lobes:.5, gap:260, clump:1.3}]},
    {color:3, ripple:6, round:5, cover:.19, draw:[
      {ink:'brush', n:3.2, len:[300,480], r:[36,54], slope:[-.3,.2], branch:2.4, lobes:1.3, gap:400, clump:1.3, beside:2},
      {ink:'brush', n:5, len:[130,280], r:[13,22], slope:[-.35,.15], branch:.6, lobes:.5, gap:250, clump:.8}]},
    {color:4, ripple:5, draw:[
      {ink:'brush', n:10, len:[110,300], r:[10,18], slope:[-.4,.15], branch:.9, lobes:.5, gap:180, clump:1.3},
      {ink:'dot', n:7, r:[10,16], gap:130, clump:1.3}]},
    {color:5, ripple:7, cover:.042, draw:[
      {ink:'brush', n:3.5, len:[130,250], r:[13,25], slope:[-.4,.3], branch:1, lobes:.7, gap:330},
      {ink:'dot', n:7, r:[9,16], gap:150}]},
    {color:0, ripple:0, round:0, avoid:[4,5], draw:[{ink:'tri', n:4, r:[32,42], gap:420}]},
  ],
};

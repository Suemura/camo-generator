// VSR-93 風 (ロシア 1993)。明るいタンの地を、縦に伸びる緑の塊が覆い、その上に茶の枝分かれした塊が載る 3 色図案。
// 参照は権利不明と CC BY-SA 4.0 の写真なので、目視比較と実測だけに使い、ソースマップにはしていない。識別点と再現:
//   - どの版も縦に長く、上端が左へ傾くものが多い → 筆の運び (sweep) を縦向き (angle は 1.57 が真下) に使う
//   - 緑は隣とつながって広い面になり、間にタンが縦の帯として残る → 太い筆を重ねて刷る (fork で縁に湾と腕を作る)
//   - 緑の広い面の中に、先の尖った小さいタンの島が並ぶ → 緑の上から地色を細い筆で抜く
//   - 茶は途中で二股に分かれ、先が細る。大きい塊の間を小さい片がつなぎ、上下に連なって見える
export default {
  name:'VSR-93 風 (ロシア)', kind:'layered', ref:'vsr93',
  // 実測: 中央の透かし (y 284〜330) を除いた参照に対して
  //   node tools/extract-palette.mjs <除いた参照> 3 --core --max-edge=600 --median=7 --chroma=3
  colors:[{name:'タン', hex:'#bab396'}, {name:'グリーン', hex:'#90a075'}, {name:'ブラウン', hex:'#947e72'}],
  // 面積比の実測 (緑と茶の境でタンに化けた縁を除く): タン 0.34 / 緑 0.54 / 茶 0.12
  flat:true, iso:true, minFrag:150,
  // rippleSize / ripple: 縁に細かいこぶが連なる。寸法は参照のこぶの間隔に合わせ、縦に少し伸ばす
  rippleSize:[40,52],
  patches:[],
  // 緑の cover は、後から抜くタンの島と茶に覆われる分を含む
  marks:[
    {color:1, ripple:14, round:4, cover:.655, draw:[
      {ink:'sweep', n:22, len:[230,470], r:[32,60], angle:[1.1,1.8], bend:.6, wave:.55, fork:1.2, spread:1, gap:230, tries:20}]},
    {color:0, ripple:11, round:3, draw:[
      {ink:'sweep', n:14, len:[90,190], r:[16,26], angle:[.95,1.5], bend:.4, wave:.4, fork:.4, gap:210, tries:20}]},
    {color:2, ripple:14, round:3, cover:.122, draw:[
      {ink:'sweep', n:8, len:[180,320], r:[19,32], angle:[1,1.75], bend:.6, wave:.65, fork:1.7, spread:1.4, gap:250, tries:20},
      {ink:'sweep', n:6, len:[70,140], r:[13,20], angle:[.9,1.9], bend:.6, wave:.7, fork:.5, gap:200}]},
  ],
};

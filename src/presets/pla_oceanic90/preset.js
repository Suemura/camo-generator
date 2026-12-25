// 海洋ウッドランド (中国海軍陸戦隊、1990 年代半ば)。実物の特徴 (参照の面積比: 淡色 24 / オリーブ 38 / 青 21 / 黒褐色 17%):
//   - M81 の細かい枝や切れ込みが無く、輪郭が滑らかで先の丸い舌が横へ伸びる → M81 の図案は使わず、弱い ripple と強い round の筆で作る
//   - 青は少数の大きな塊で、横の舌を持つ。オリーブに覆われる → 最初に置く
//   - 黒褐色は長くうねる帯と、離れた丸い斑の 2 種類で、最上層に載る
//   - 淡色の細長い抜きがオリーブと青の中に残る → 地色の短い sweep を後から刷る
export default {
  name:'海洋ウッドランド (中国海軍陸戦隊)', kind:'layered', ref:'pla_oceanic90',
  // 実測: node tools/extract-palette.mjs refs/private/pla_oceanic90.jpg 5 --core=2 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
  colors:[{name:'オフホワイト', hex:'#e1d8d9'}, {name:'オリーブグリーン', hex:'#4b5339'}, {name:'ブルー', hex:'#466374'}, {name:'ブラウンブラック', hex:'#3f3537'}],
  flat:true, iso:true, plan:8, minFrag:300, rippleSize:[120,100], patches:[],
  marks:[
    {color:2, ripple:5, round:10, cover:.43, draw:[
      {ink:'limb', n:2.6, len:[230,380], r:[80,120], bend:.7, end:.8, lobes:.9, arms:1.6, armR:[.3,.5], gap:520, tries:40},
      {ink:'sweep', n:1.5, len:[300,430], r:[30,46], angle:[-.2,.2], bend:.4, wave:.2, gap:460, tries:40}]},
    {color:1, ripple:5, round:10, cover:.46, draw:[
      {ink:'sweep', n:6.5, len:[380,660], r:[42,68], angle:[-.22,.22], bend:.7, wave:.4, fork:1.8, spread:.8, gap:330, tries:40},
      {ink:'limb', n:2.5, len:[90,180], r:[36,52], bend:.7, end:.9, lobes:1, gap:380, tries:30}]},
    {color:0, ripple:4, round:7, cover:.05, draw:[
      {ink:'sweep', n:3.5, len:[150,280], r:[18,30], angle:[-.25,.25], bend:.6, wave:.3, fork:.6, gap:420, tries:30}]},
    {color:3, ripple:4, round:9, cover:.17, draw:[
      {ink:'sweep', n:2.6, len:[520,820], r:[32,46], angle:[-.2,.4], bend:.8, wave:.3, fork:.9, spread:.8, gap:480, tries:40},
      {ink:'limb', n:2, len:[30,80], r:[40,54], bend:.4, end:1, lobes:.4, gap:430, tries:30}]},
  ],
};

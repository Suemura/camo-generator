// ブラジル陸軍のラジャーダ (1980 年代〜)。ポルトガルのリザードの系統だが、m64pt と図案は違う。寸法は du (参照 700px 幅 = 1024 du)。
// 識別点と再現:
//   - 赤茶と緑の太い筆跡が、縦から右下がりの斜めに流れて重なる。地は離れた島になって残る
//   - m64pt と違い、毛の筋は真下ではなく筆の進む向きにそろう → broom ではなく swipe
//   - 筆跡の片側と終わりが、先の尖った短い毛に割れる。面の中にも細い抜けが群れる → fray と gash
//   - 2 色が重なった所は、緑が茶色に寄ったオリーブになる。差は小さい → overprint
//   - 緑には、縁の滑らかな丸い舌と枝もある → limb
// 面の中の抜け。中ほどが太く両端が尖る切れ込みで、長さと太さが不ぞろい
const SLIT = {len:[16, 95], r:[1.6, 5.4]};

export default {
  name:'ラジャーダ風 (ブラジル陸軍)', kind:'layered', ref:'rajada86',
  // 実測: node tools/extract-palette.mjs refs/private/rajada86.jpg 4 --max-edge=700 --median=7 --chroma=2 --core=2 --flatten=60
  // 布の左と下に影があり、平坦化しないと緑と重なりの差が影の差に埋もれる。平坦化した写真では、赤茶の輪郭が緑の下へ続き、
  // 重なった所だけが茶色に寄るのが読める。文献は 3 色とする
  colors:[{name:'ペールグレーグリーン', hex:'#959a93'}, {name:'マルーン', hex:'#6c4e50'}, {name:'グリーン', hex:'#5f6f5b'}, {name:'ダークオリーブ', hex:'#5f6156'}],
  flat:true, iso:true, plan:8, minFrag:12, rippleSize:[46,40], overprint:[[1, 2, 3]],
  patches:[],
  marks:[
    {color:1, ripple:2, round:1.2, cover:.57, resize:[.5,1.2], hair:true, fine:6, vein:{color:0}, draw:[
      {ink:'swipe', n:4.6, len:[280,520], wide:[160,250], angle:[.5,1.6], oneway:true, bend:[.05,.45], r:[7,9.5], pitch:1.35, fray:[.12,.4], tip:.4, loose:.12, gash:9, slit:SLIT, gap:300, tries:30},
      {ink:'swipe', n:3, len:[260,460], wide:[90,150], angle:[0,.6], oneway:true, bend:[.05,.4], r:[6.5,9], pitch:1.4, fray:[.15,.6], tip:.3, loose:.3, gash:5, slit:SLIT, gap:300, tries:30},
      {ink:'swipe', n:5, len:[70,150], wide:[36,80], angle:[.4,1.5], bend:[.05,.4], r:[6,8], pitch:1.5, fray:[.3,.5], tip:.3, gap:200, tries:30}]},
    {color:2, ripple:2, round:1.2, cover:.68, resize:[.5,1.2], hair:true, fine:6, vein:{color:0}, draw:[
      {ink:'swipe', n:5, len:[280,520], wide:[170,270], angle:[.5,1.7], oneway:true, bend:[.05,.45], r:[7,9.5], pitch:1.35, fray:[.12,.4], tip:.4, loose:.12, gash:8, slit:SLIT, gap:300, tries:30},
      {ink:'swipe', n:4, len:[150,300], wide:[60,120], angle:[-.7,.5], bend:[.1,.7], r:[6.5,9], pitch:1.5, fray:[.15,.5], tip:.35, gash:3, slit:SLIT, gap:260, tries:30},
      {ink:'limb', n:3, len:[130,260], r:[22,38], bend:.9, end:.6, lobes:1.6, arms:1.8, gap:300, tries:30},
      {ink:'swipe', n:4, len:[70,150], wide:[36,80], angle:[.4,1.6], bend:[.05,.4], r:[6,8], pitch:1.5, fray:[.3,.5], tip:.3, gap:200, tries:30}]},
  ],
};

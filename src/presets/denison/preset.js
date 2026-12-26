// 英国空挺部隊のデニソン・スモック (1941 年末〜) の、筆跡迷彩。戦時型を元にする (1959 年型は縁が細かく掠れ、色も重ならない別の図案)。寸法は du。識別点と再現:
//   - 赤茶は、左右に折り返しながら身頃を下る長い一筆。まっすぐ引く所が長く、折り返しは短い。片側の縁から平行な毛の筋に掠れる → meander
//   - 緑は、太い一筆と、縁の滑らかな大きい面 → meander と petal
//   - 赤茶が緑に重なった所は、両方が透けて焦げ茶になる → overprint
// 配置と大きさは、1942 年製の未使用品の写真 (denison_6) に合わせた。身頃の幅ほどが 1 画面 (512px・scale 1) に入る
export default {
  name:'デニソン・スモック風 (英国)', kind:'layered', ref:'denison_6',
  // 実測: node tools/extract-palette.mjs refs/private/denison_6.jpg 6 --crop=270,90,490,600 --max-edge=600 --median=5 --chroma=2.5 --core=2
  // (未使用品なので、褪せが少ない。緑と地の境目の混色 #9b8b62 と、床の #e2dbd3 は除く)
  colors:[{name:'カーキ', hex:'#b4a16b'}, {name:'グリーン', hex:'#5e664a'}, {name:'レッドブラウン', hex:'#6a523f'}, {name:'ダークブラウン', hex:'#4a4236'}],
  flat:true, iso:true, plan:8, minFrag:4, rippleSize:[190,150], overprint:[[1,2,3]],
  patches:[],
  marks:[
    {color:1, ripple:7, round:2, cover:.20, resize:[.6,1.2], draw:[
      {ink:'petal', n:2.6, len:[280,500], r:[70,115], angle:[0,3.14], end:[.4,.8], point:.35, bow:.2, lobe:[.5,1.2], gap:520, tries:24}]},
    // 毛 1 束が細いので、ripple で輪郭を揺らすと面の内側まで削れて網目になる。揺らさない
    {color:1, ripple:0, round:.6, cover:.36, resize:[.85,1.12], hair:true, fine:4, draw:[
      {ink:'meander', n:1.2, len:[1000,1800], wide:[170,260], swing:[.5,1], wave:[1500,2400], r:[4.6,5.6], pitch:1.35, dry:3, dryLen:[240,560], depth:[.15,.45], fray:[20,60], gap:760, tries:30}]},
    // 赤茶は、左右に折り返しながら身頃を下る長い一筆。向きが右下がりと左下がりに交互に変わる
    {color:2, ripple:0, round:.6, cover:.40, resize:[.85,1.12], hair:true, fine:4, draw:[
      {ink:'meander', n:1.15, len:[1900,3000], wide:[150,235], angle:[.8,2.35], swing:[.75,1.2], wave:[1300,2100], r:[4,5], pitch:1.35, dry:6, dryLen:[240,680], depth:[.2,.65], fray:[20,90], gap:760, tries:30}]},
  ],
};

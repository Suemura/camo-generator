// 英国空挺部隊のデニソン・スモック (1941 年末〜) の、筆跡迷彩。戦時型を元にする (1959 年型は縁が細かく掠れ、色も重ならない別の図案)。寸法は du。識別点と再現:
//   - 赤茶は、身頃を斜めに横切る長い一筆。弧を描いて続き、片側の縁と途中が平行な毛の筋に割れる → 長い swipe (loose と gash)
//   - 緑は、縁の滑らかな大きい面と、太い筆跡 → petal と、短めの swipe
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
    {color:1, ripple:7, round:2, cover:.44, resize:[.5,1.25], draw:[
      {ink:'petal', n:3.4, len:[360,640], r:[76,120], angle:[.2,1.3], end:[.35,.7], point:.45, bow:.2, lobe:[.5,1.2], gap:460, tries:24}]},
    {color:1, ripple:3, round:.8, cover:.16, resize:[.4,1.2], hair:true, fine:4, vein:{color:0}, draw:[
      {ink:'swipe', n:1.8, len:[380,640], wide:[110,190], angle:[.2,1.1], bend:[.4,1], r:[4,5.2], even:.45, fray:[.03,.16], loose:.16, gash:3, gap:560, tries:24}]},
    // 茶は、身頃を横切る長い一筆。弧を描いて続き、片側と途中が毛の筋に割れる
    {color:2, ripple:4, round:.8, cover:.37, resize:[.4,1.25], hair:true, fine:4, vein:{color:0}, draw:[
      {ink:'swipe', n:2.1, len:[900,1500], wide:[120,190], angle:[.2,1.1], bend:[.8,1.7], r:[4,5.2], even:.45, fray:[.02,.1], loose:.26, gash:7, gap:520, tries:30}]},
    {color:2, ripple:0, round:.4, cover:.05, resize:[.4,1.25], hair:true, fine:4, draw:[
      {ink:'swipe', n:1.2, len:[320,560], wide:[70,120], angle:[.5,1.5], bend:[.2,.7], r:[3.4,4.4], even:.45, fray:[.05,.4], loose:.35, gap:620, tries:24}]},
  ],
};

// 英国空挺部隊のデニソン・スモック (1941 年末〜) の、手描きの筆跡迷彩。寸法は du。識別点と再現:
//   - 緑と赤茶の、幅の広い筆跡が大きく交差する。縁は片側が滑らかな大きい弧で、角も残る → petal を大きく、少数だけ置く
//   - 筆の端が、平行な細い毛の筋に長く掠れる。筋は筆の進む向きにそろう → swipe の fray と loose を大きくする
//   - 赤茶が緑に重なった所は、両方が透けて暗い → overprint
//   - 塊の中にも、地が細く抜ける筋がある → gash
// 参照は布の接写で、全体の配置は読めない。戦時中の着用写真で、筆跡 1 本が身頃の半分ほどの幅になることを確かめ、
// 参照の一辺の約 1.6 倍の範囲が 1 画面 (512px・scale 1) に入る大きさにした
export default {
  name:'デニソン・スモック風 (英国)', kind:'layered', ref:'denison',
  // 実測: 織りの白い糸で全体が明るく写り、k-means では版より明暗で割れるので、版ごとの平坦部の中央値を取った
  // (範囲は x,y,w,h。カーキ 120,520,40,30 / 緑 260,520,80,50 / 赤茶 530,280,50,40 / 重なり 150,110,60,40)
  colors:[{name:'カーキ', hex:'#c6b98e'}, {name:'グリーン', hex:'#82856a'}, {name:'レッドブラウン', hex:'#957469'}, {name:'ダークブラウン', hex:'#876b61'}],
  flat:true, iso:true, plan:8, minFrag:4, rippleSize:[190,150], overprint:[[1,2,3]],
  patches:[],
  marks:[
    {color:1, ripple:5, round:3, cover:.55, resize:[.4,1.3], draw:[
      {ink:'petal', n:3, len:[440,800], r:[110,170], angle:[-1.9,-.6], end:[.45,.85], point:.35, bow:.16, lobe:[.5,1.2], gap:620, tries:24}]},
    {color:1, ripple:0, round:.4, cover:.10, resize:[.4,1.2], hair:true, fine:4, draw:[
      {ink:'swipe', n:1.7, len:[420,680], wide:[130,220], angle:[.3,.9], bend:[.15,.5], r:[3.6,4.6], pitch:1.7, even:.45, fray:[.3,.75], loose:.35, gap:640, tries:24}]},
    {color:2, ripple:0, round:.4, cover:.33, resize:[.4,1.25], hair:true, fine:4, vein:{color:0}, draw:[
      {ink:'swipe', n:2.6, len:[520,860], wide:[150,250], angle:[-.9,.7], bend:[.15,.6], r:[4,5], even:.45, fray:[.12,.6], loose:.25, gash:14, gap:560, tries:24}]},
    // 短く払った筆跡。端まで毛の筋が残る
    {color:2, ripple:0, round:.4, cover:.07, resize:[.4,1.25], hair:true, fine:4, draw:[
      {ink:'swipe', n:1.5, len:[260,440], wide:[110,190], angle:[-1.8,-1], bend:[.1,.5], r:[4,5], even:.45, fray:[.1,.45], loose:.2, gap:640, tries:24}]},
  ],
};

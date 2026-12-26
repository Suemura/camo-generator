// 英国空挺部隊のデニソン・スモック (1941 年末〜) の、筆跡迷彩。戦時型を元にする (1959 年型は縁が細かく掠れ、色も重ならない別の図案)。寸法は du。識別点と再現:
//   - 緑と赤茶の、端の尖った太い筆跡が大きく交差する。1 本の幅は胸ポケットほどで、縁は滑らかな弧 → petal
//   - 所々で、筆の端が平行な毛の筋に掠れる → 少数の swipe
//   - 赤茶が緑に重なった所は、両方が透けて暗い → overprint
//   - 塊の中にも、地が細く抜ける筋がある → gash
// 配置と大きさは服全体の写真 (denison_4 / denison_5) に合わせた。身頃の幅の 7 割ほどが 1 画面 (512px・scale 1) に入る
export default {
  name:'デニソン・スモック風 (英国)', kind:'layered', ref:'denison_4',
  // 実測: 80 年前の布で、褪せ方も写真の照明も 1 点ごとに大きく違うため、3 系統を版ごとの平らな所の中央値で測り、平均した (node の sharp で中央値フィルタ後)
  //   布の接写 3 枚 (denison / _2 / _3、織りの白い糸で明るく写る) の平均: カーキ #c8b887 緑 #8c8f6e 赤茶 #ab8072 重なり #897067
  //   豪戦争記念館の 1944 年製 (denison_4): #9b895b #76704b #6f5f43 #605a44
  //   競売の Silberston 製 (denison_5、暖色の照明): #90682b #6e5a2d #5a361e #5c4330
  colors:[{name:'カーキ', hex:'#a68e5a'}, {name:'グリーン', hex:'#7b734d'}, {name:'レッドブラウン', hex:'#7c5c46'}, {name:'ダークブラウン', hex:'#6c5a49'}],
  flat:true, iso:true, plan:8, minFrag:4, rippleSize:[190,150], overprint:[[1,2,3]],
  patches:[],
  marks:[
    {color:1, ripple:8, round:2, cover:.50, resize:[.5,1.25], draw:[
      {ink:'petal', n:7, len:[280,540], r:[64,112], angle:[-1.9,-.6], end:[.3,.7], point:.6, bow:.2, lobe:[.5,1.2], gap:360, tries:24}]},
    {color:1, ripple:0, round:.4, cover:.05, resize:[.4,1.2], hair:true, fine:4, draw:[
      {ink:'swipe', n:2.4, len:[220,380], wide:[60,110], angle:[.3,.9], bend:[.15,.5], r:[3.2,4.2], pitch:1.5, even:.45, fray:[.1,.5], loose:.25, gap:460, tries:24}]},
    {color:2, ripple:8, round:2, cover:.29, resize:[.5,1.25], draw:[
      {ink:'petal', n:5, len:[320,600], r:[54,96], angle:[-.9,.5], end:[.3,.65], point:.6, bow:.2, lobe:[.3,.8], gap:400, tries:24}]},
    {color:2, ripple:0, round:.4, cover:.10, resize:[.4,1.25], hair:true, fine:4, vein:{color:0}, draw:[
      {ink:'swipe', n:3.4, len:[280,480], wide:[70,130], angle:[-1,.7], bend:[.15,.6], r:[3.4,4.4], even:.45, fray:[.05,.4], loose:.18, gash:7, gap:420, tries:24}]},
  ],
};

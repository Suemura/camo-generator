// マルチカム・アルパイン風 (Crye Precision MultiCam Alpine)。図案の複製ではなく特徴の手続き再現 (ソースマップは作らない)。
// multicam の色替えではない。参照をマルチカムの布写真に重ねると、焦茶の筆致は同じ位置・同じ形で濃い灰に当たる
// (重なる範囲の IoU 0.64) が、地の茶・オリーブ・タン・クリームはどれも白と灰の両方に散り、版が対応しない。
// 地は細かい輪郭に描き直されているので、patches も marks も専用に持つ。
// 寸法は multicam と同じ du (布の実寸で同じ縮尺)。参照の 1px が約 2.5 du なので、比べるときは scale 2.44 (1000×634) に合わせる
export default {
  name:'マルチカム・アルパイン風', kind:'layered', ref:'multicam_alpine',
  // 参照はデータ画像で色かぶりが無い。平坦部の最頻値で、ホワイトは面積の約 4 割、グレーは濃い筆致の内側の値。
  // 面の濃淡はすべてホワイトとライトグレーの間にあり、独立した中間の版は無い (明るさの分布に山が 3 つしか出ない)
  colors:[{name:'ホワイト', hex:'#fffffb'}, {name:'ライトグレー', hex:'#c8c9cd'}, {name:'グレー', hex:'#aaabb1'}],
  // 灰の面は、左右方向に白へ抜ける。間隔の違う縞を版ごとに使い分け、隣り合う面の階調の位置をずらす。
  // 白の大きい抜けだけは上下方向に灰へ移る (axis:'y')。全部を左右にそろえると、階調の境目が縦の筋に見える
  // sway を弱くすると縞が布の上下を貫いて見え、強くすると階調が渦を巻く
  bands:[
    {axis:'x', len:620, sway:[560,.8,1.5]},
    {axis:'x', len:470, sway:[480,.8,1.5]},
    {axis:'x', len:540, sway:[520,.8,1.5]},
    {axis:'y', len:520, sway:[560,.6,1.4]},
  ],
  // 輪郭は横へほつれるが先は丸い (multicam の地より細かい)
  oct:6, round:4, warp:[55,34], comb:[18,120,38],
  // 下から: 灰の広い面 / 白の抜け / 灰の中くらいの面 / 白の小片 / 灰の小片。硬い輪郭のまま中身だけが白へ溶ける
  patches:[
    {color:1, size:[420,240], cover:.66, zone:0, rough:.62, to:0, tone:2, ramp:[-.06,1.08,.96]},
    {color:0, size:[340,120], cover:.20, zone:0, rough:.66, to:1, tone:5, ramp:[.5,1,.4]},
    {color:1, size:[290,130], cover:.26, zone:0, rough:.64, to:0, tone:3, ramp:[-.06,1.08,.96]},
    {color:0, size:[190,64],  cover:.17, zone:0, rough:.67, to:1, tone:4, ramp:[.6,1,.35]},
    {color:1, size:[130,60],  cover:.09, zone:0, rough:.66, to:0, tone:4, ramp:[.15,1.05,.92]},
  ],
  rippleSize:[48,34],
  // 白と淡い灰の茎・点は地に紛れる程度に細く、濃い灰は multicam の焦茶にあたる筆致・斜めの小枝・点で、参照の塊の大きさに合わせて焦茶より 1〜3 割ほど小さい
  marks:[
    {color:0, ripple:4, draw:[{ink:'stalk', n:2.4, len:[110,200], r:[4,7], gap:300}, {ink:'dot', n:12, r:[4,8], gap:80}]},
    {color:1, to:0, tone:3, ramp:[.4,1,.6], ripple:4, draw:[
      {ink:'stalk', n:1.6, len:[100,190], r:[5,8], gap:300}, {ink:'brush', n:1.6, len:[30,60], r:[6,9], slope:[-4,-2.2], lobes:0, bow:0, gap:300},
      {ink:'leaf', n:9, len:[40,110], r:[5,10], gap:140}, {ink:'dot', n:8, r:[5,10], gap:90}]},
    {color:2, ripple:6, draw:[
      {ink:'brush', n:3.4, len:[130,230], r:[11,17], branch:.8, steep:true, gap:330, clump:.8},
      {ink:'brush', n:1.5, len:[20,34], r:[9,13], slope:[-4.5,-2.5], lobes:0, bow:0, gap:400},
      {ink:'brush', n:14, len:[45,110], r:[10,15], branch:.2, gap:150, clump:.8},
      {ink:'dot', n:19, r:[8,14], gap:80, clump:.8}]},
  ],
};

// 樫の葉 (Eichenlaubmuster) の B 型・夏面 (ドイツ 1941〜1945)。寸法は du (参照 700px 幅 = 1024 du)。
// 識別点と再現:
//   - 緑の塊の縁が、樫の葉のように丸く浅く張り出す → 枝のある胴に、大小の円を植える (frill)
//   - 塊を茶の太い帯が囲み、その外側を細い暗線が縁取る。帯の幅は場所で変わり、所々で消える → rims
//   - 地は暗い灰と紫茶の広い面に分かれる → 灰を地にし、紫茶を patches で敷く
//   - 緑の上に、縁の波打つ暗緑の塊と楕円が載り、一部は中が茶に抜けて輪になる (B 型の「輪つき」) → on で内側に茶を置く
export default {
  name:'アイヒェンラウプムスター風 (ドイツ)', kind:'layered', ref:'eichenlaub',
  // 実測: 布の陰影が強く k-means では灰と暗緑が分かれないので、版ごとの平坦部の中央値を取った
  // (範囲は x,y,w,h。灰 170,200,60,50 / 紫茶 420,100,110,30 / 暗緑 600,545,50,50 / 茶 310,615,40,30 / 緑 480,440,70,50)
  colors:[{name:'ダークグレー', hex:'#4b4e4c'}, {name:'モーヴブラウン', hex:'#685b53'}, {name:'ブラックグリーン', hex:'#393f38'},
    {name:'ブラウン', hex:'#4c483e'}, {name:'グリーン', hex:'#5d6947'}],
  flat:true, iso:true, plan:8, minFrag:60,
  patches:[{color:1, size:[420,300], cover:.42, zone:.8, rough:.45}],
  marks:[
    {color:4, ripple:0, round:2.5, cover:.50, rims:[{color:2, w:32, vary:34}, {color:3, w:24, vary:36}], draw:[
      {ink:'limb', n:9, len:[150,340], r:[22,46], bend:1.1, end:.9, lobes:2.6, arms:2.8, armR:[.6,1], gap:290, tries:30, clump:.5}],
     frill:[{r:[13,28], step:2.1, out:[.35,1.1]}, {r:[8,13], step:3.2, out:[.2,.8]}]},
    {color:2, ripple:3, round:3, cover:.125, draw:[
      {ink:'limb', n:4.5, len:[70,190], r:[18,32], bend:.8, end:.9, lobes:2.4, arms:1.2, armR:[.7,1], gap:280, tries:40, beside:0, lap:.8},
      {ink:'dot', n:5, r:[26,42], gap:260, tries:30, beside:0, lap:.9}],
     frill:[{r:[12,22], step:3.6, out:[0,.5]}]},
    {color:3, on:1, ink:'dot', r:[16,27], cell:96, p:.7, margin:9, ripple:1},
  ],
};

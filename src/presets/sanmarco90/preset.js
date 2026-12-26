// イタリア海軍サン・マルコ海兵連隊の 5 色迷彩 (1990 年頃〜)。寸法は du (参照 600px 幅 = 1024 du)。識別点と再現:
//   - どの色の縁も、スプレーを吹いたように細かい粒へ散ってぼける。ぼけの幅は場所で変わり、はっきりした縁も残る → spray
//   - 赤茶が最も広く、黄土とオリーブの大きな塊が斜めに入り組む → 赤茶を地にし、枝のある塊を斜めに重ねる
//   - 黒は離れた塊で、短く太い腕を数本出す → limb の arms
//   - 淡い灰色は小さな丸い塊と細い筋で、最も粒が散る → dot と sweep。spray を強くする
export default {
  name:'サン・マルコ海兵連隊風 (イタリア)', kind:'layered', ref:'sanmarco90',
  // 実測: node tools/extract-palette.mjs refs/private/sanmarco90.jpg 5 --max-edge=600 --median=5 --chroma=2 --core=2
  colors:[{name:'レッドブラウン', hex:'#9c6a54'}, {name:'オーカー', hex:'#d9b27c'}, {name:'オリーブグリーン', hex:'#757248'}, {name:'ブラック', hex:'#3e353b'}, {name:'ペールグレー', hex:'#d2c0ac'}],
  flat:true, iso:true, plan:8, mist:2.4,
  patches:[],
  marks:[
    {color:2, ripple:9, round:2, cover:.34, spray:[5,30], draw:[
      {ink:'limb', n:5, len:[220,440], r:[36,66], bend:.9, end:.5, lobes:2, arms:2, gap:340, tries:24}]},
    {color:1, ripple:9, round:2, cover:.29, spray:[6,32], draw:[
      {ink:'limb', n:4, len:[280,540], r:[34,66], bend:.8, end:.4, lobes:2, arms:2, gap:400, tries:30, beside:0}]},
    {color:3, ripple:8, round:1, cover:.095, spray:[4,14], draw:[
      {ink:'limb', n:2.6, len:[150,280], r:[26,44], bend:.8, end:.7, lobes:2.2, arms:3.4, armR:[.45,.7], gap:520, tries:40}]},
    {color:4, ripple:10, round:1, cover:.075, spray:[8,28], draw:[
      {ink:'limb', n:3, len:[70,190], r:[18,36], bend:1, end:.6, lobes:2, arms:.8, gap:330, tries:30},
      {ink:'dot', n:2.5, r:[22,36], gap:330, tries:30},
      {ink:'dot', n:4, r:[8,16], gap:260, tries:20}]},
  ],
};

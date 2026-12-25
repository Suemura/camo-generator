export default {
  // チェコスロバキアの vz.60 のうち、通称 mlok (サラマンダー) の柄。同じ vz.60 の「針」(jehličí) とは別の図案。
  // 布見本と上着の写真を見ると、地・黒・緑・茶の 4 色ではなく、黄が 2 色 (明るい黄と砂色) ある 5 色。実物の特徴:
  //   - 黒が半分弱を占め、つながって他の色を囲む。緑の塊には、先の尖った黒が食い込む → 黒を地とし、緑の上から黒で抜く
  //   - 砂色は右上がりのうねる帯で、多くは緑に接する → sweep を緑へ寄せて置く (beside)
  //   - 明るい黄は帯よりまとまった塊で、輪郭の半分弱が砂色に接する → 砂色と向きを変えた太い sweep を寄せる
  //   - 茶は砂色の内側にだけ、縁から離れた細長い島として載る → on: 1 の小斑。島の無い帯もある
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'vz.60 Mlok 風 (チェコスロバキア)', kind:'layered', ref:'vz60',
  // 実測: 参照から中央の透かしの帯 (y 284〜327) を除いて上下をつなぎ、
  // node tools/extract-palette.mjs <つないだ画像> 5 --core=3 --max-edge=600 --median=9 --chroma=10
  // chroma が 7 以下だと黒が照明のムラで 2 つに割れ、黄の 2 色が 1 つにまとまる
  colors:[{name:'ブラック', hex:'#3d2f32'}, {name:'オリーブグリーン', hex:'#747d46'}, {name:'サンドイエロー', hex:'#e0bd70'}, {name:'ペールイエロー', hex:'#d7d179'}, {name:'タン', hex:'#cb976c'}],
  // 面積比の実測 (布見本 / 上着の写真): 黒 0.47 / 0.49、緑 0.23 / 0.20、砂色 0.17 / 0.16、明るい黄 0.09 / 0.12、茶 0.04 / 0.03。
  // cover は、上に載る色に覆われる分を含む。茶の least は、×0.7 や細長い画像で砂色の帯が細くなり、島が収まらず消えるのを防ぐ。rim は島の周りに必ず残す砂色の幅
  flat:true, iso:true, plan:8, minFrag:900, rippleSize:[180,150],
  patches:[],
  marks:[
    {color:1, ripple:20, round:9, cover:.355, draw:[
      {ink:'limb', n:3.4, len:[420,680], r:[74,112], bend:.7, end:.35, lobes:.8, arms:2.6, armR:[.4,.75], gap:560, tries:24}]},
    {color:2, ripple:18, round:7, cover:.24, draw:[
      {ink:'sweep', n:3.2, len:[420,680], r:[48,68], angle:[-1.05,-.2], bend:1.1, wave:.8, fork:.7, gap:480, tries:30, beside:0},
      {ink:'sweep', n:1.2, len:[110,200], r:[46,62], angle:[-1.1,-.25], bend:.6, wave:.5, fork:.3, gap:460, tries:24}]},
    {color:3, ripple:20, round:7, cover:.11, draw:[
      {ink:'sweep', n:1.6, len:[280,460], r:[62,90], angle:[-.3,.6], bend:.9, wave:.7, fork:1, gap:560, tries:60, beside:1}]},
    {color:0, ripple:14, round:5, avoid:[1,2], draw:[
      {ink:'limb', n:3, len:[200,340], r:[36,56], bend:.8, end:.08, lobes:.6, arms:2, armR:[.4,.7], gap:440, tries:40, beside:0}]},
    {color:4, on:1, ink:'brush', cell:78, jitter:.45, p:1, margin:3, least:.024, rim:11, len:[60,130], r:[22,38], slope:[-1.8,-.3], bow:.05, lobes:.4, ripple:3, round:3},
  ],
};

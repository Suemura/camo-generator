// WAVEPAT 風 (韓国海兵隊 2010、물결무늬)。参照は布地の写真 (refs/private/wavepat.jpg、600px 角) で、目視比較と実測だけに使う。
// 再現する特徴 (参照を照明むらを除いて 4 色に分け、102 セル角の格子に直して測った値):
//   - 1 セルは約 5.8px → 512px に 102 セル。輪郭はセル単位で硬い → cell 5、growDither 0。
//     偶数の 4 / 6 では 128 / 85 セルになり実物から離れる。奇数なので、アプリの既定 (基準寸法 768px) では 96 セルになる
//   - 面積比は黒 0.36 / 緑 0.18 / サンド 0.20 / ライトタン 0.26。黒が最も大きくつながる → 黒を index 0 の地にする
//   - 塊も筋も斜めに流れ、向きは場所で緩やかに変わる。17 セル角の窓で測ると約 7 割が右上がり (最大約 50 度) で、
//     残りはほぼ水平、右下がりは少ない → 全層が 1 つの flowField を共有し、右上がりを中心に振る
//   - ライトタンの大きな面に、サンドの細い筋が 1〜3 セルおきに並んで波紋になる → 大きな面を先に置き、
//     その上だけに強い flow の筋を刷る。apart で隣の筋と離さないと、筋が接して太い塊に戻る
//   - 波紋の外は、短く流れる塊と 1〜2 セルの粒が 4 色とも細かく入り組む → 小さい塊と粒の層を後から重ねる
// 実物の柄に混じる海兵隊の紋章は再現しない
export default {
  name:'WAVEPAT 風 (韓国海兵隊 2010)', kind:'growth', ref:'wavepat',
  cell:5, growDither:0, sizeByWidth:true,
  flowField:{angle:.55, sway:.75, waves:3},
  layers:[
    {color:1, ratio:.27, eat:[0], min:.002, max:.012, compact:.3, drift:.6, jitter:1.2, wander:.3, flow:1.6, stratify:6},
    {color:3, ratio:.24, eat:[0,1], min:.025, max:.05, compact:.6, drift:.6, jitter:.8, wander:.3, flow:1.4, stratify:2},
    // 波紋の筋。濃い筋は少しだけ混ぜる
    {color:2, ratio:.09, eat:[3], min:.0006, max:.0022, compact:0, drift:.6, jitter:.8, wander:.3, flow:9, apart:1},
    {color:1, ratio:.012, eat:[3], min:.0004, max:.001, compact:0, drift:.6, jitter:.8, wander:.3, flow:9, apart:1},
    // 波紋の外の小さい塊
    {color:3, ratio:.12, eat:[0,1], min:.0008, max:.006, compact:.3, drift:.6, jitter:1.2, wander:.3, flow:2},
    {color:1, ratio:.045, eat:[0], min:.0003, max:.0016, compact:.3, drift:.6, jitter:1.2, wander:.3, flow:2},
    {color:2, ratio:.085, eat:[0,1], min:.0003, max:.0016, compact:.1, drift:.6, jitter:1.2, wander:.3, flow:3, apart:1},
    {color:0, ratio:.02, eat:[1,3], min:.0004, max:.002, compact:.2, drift:.6, jitter:.8, wander:.3, flow:4},
    // 粒
    {color:2, ratio:.02, eat:[0,1,3], min:.0001, max:.0002},
    {color:3, ratio:.012, eat:[0,1,2], min:.0001, max:.0002},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/wavepat.jpg 5 --max-edge=600 --core=1 --median=3 --chroma=2 --crop=0,326,600,274
  // 透かしより下だけで測る (上半分は布のしわで明暗が大きく振れる)。5 つのうち #a6a5a6 は、しわの影に入ったライトタンなので使わない
  colors:[{name:'ブラック', hex:'#5d6165'}, {name:'オリーブグリーン', hex:'#6e736b'}, {name:'サンド', hex:'#7f8480'}, {name:'ライトタン', hex:'#c0c1c2'}],
};

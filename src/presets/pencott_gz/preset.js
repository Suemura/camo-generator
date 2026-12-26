// ペンコット・グリーンゾーン (英国 Hyde Definition、2009)。商用の図案なので、特徴の再現にとどめ、図案は写さない (ソースマップも作らない)。
// 実物の特徴と、それを担う仕組み:
//   - 使う色は緑・焦げ茶・黄土・白の 4 色だけ。面には「無地」と「2 色の細かい粒を混ぜた網点」の 2 種類があり、網点は遠目に中間色に見える
//     → 成長させる値を面の種類とみなし、最後に screen で無地か網点に置き換える
//   - 面の輪郭は、粒 3〜5 個ぶんの角片で段になる → cell は粒の大きさ、brush を角片の大きさにする
//   - 向きの偏りが無く、大中小の塊が入り混じる → elong は使わず、同じ種類を大小 2 段に分ける
//   - 白の無地は小さな角片だけで、網点の塊の縁に付く → 最後に seedNear で置く
// 面の種類: 0 黄土+白、1 緑、2 焦げ茶、3 黄土、4 白、5 緑+焦げ茶、6 焦げ茶+黄土、7 焦げ茶+白
const GROW = {jitter:1.5, wander:.6, drift:1.3};
export default {
  name:'ペンコット・グリーンゾーン風 (英国)', kind:'growth', ref:'pencott_gz',
  cell:2, growDither:0, sizeByWidth:true,
  layers:[
    {color:5, ratio:.27, eat:[0], brush:4, min:.0025, max:.010, compact:0, ...GROW, stratify:6},
    {color:6, ratio:.15, eat:[0,5], brush:4, min:.0010, max:.005, compact:0, ...GROW, stratify:7},
    {color:1, ratio:.15, eat:[0,5,6], brush:4, seedNear:5, min:.0004, max:.0028, compact:.4, ...GROW, stratify:9},
    {color:2, ratio:.18, eat:[0,1,5,6], brush:4, seedNear:5, min:.0005, max:.0035, compact:.4, ...GROW, stratify:9},
    {color:3, ratio:.13, eat:[0,6], brush:4, min:.0004, max:.0025, compact:.4, ...GROW, stratify:10},
    {color:7, ratio:.055, eat:[0,2,3,6], brush:3, seedNear:2, min:.0004, max:.0028, compact:0, ...GROW, stratify:7},
    {color:1, ratio:.045, eat:[0,2,3,6], brush:4, min:.00012, max:.0004, compact:1, ...GROW, stratify:16},
    {color:2, ratio:.03, eat:[0,1,3,5], brush:4, min:.00012, max:.0004, compact:1, ...GROW, stratify:14},
    {color:4, ratio:.022, eat:[0,3,7], brush:3, seedNear:7, min:.00008, max:.0003, compact:1, ...GROW, stratify:12},
  ],
  screen:[[2, 3, .27], [0], [1], [2], [3], [0, 1, .48], [1, 2, .5], [1, 3, .42]],
  // 実測: node tools/extract-palette.mjs refs/private/pencott_gz.jpg 6 --max-edge=600 --chroma=2 --core=1
  // (透かしの黄と、緑と焦げ茶の粒が混ざった #4d4e22 は除く)。図案の粒が画像の 1.5px ほどなので、どの色も隣と少し混ざっている
  colors:[{name:'グリーン', hex:'#688e3f'}, {name:'ダークブラウン', hex:'#463427'}, {name:'オーカー', hex:'#a08741'}, {name:'オフホワイト', hex:'#dfd4c0'}],
};

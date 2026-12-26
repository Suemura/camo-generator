// ラトビア軍の WoodLatPat (M20、2020)。実物の特徴と、それを担う仕組み (長さは参照 450px 幅を 512px に揃えた px):
//   - 大小の三角形と、辺の少ない不揃いな多角形が隙間なく敷き詰まる。M90 と違い、長い帯が塊を縫う構造は無い
//     → genShards の fill だけで敷き、三角形 1〜4 枚ずつの小さい図形にする
//   - 焦げ茶には、細長い楔や針のような片が混じる → 焦げ茶だけ短い帯 (bands) を持たせ、三角形の最小高さ (minH) を下げる
//   - 緑の図形の一部は、片側の縁から黄色の細かい粒が入って移り変わる → fade
// 布に入っている「NBS」の文字は再現しない。参照は権利表記の無い写真なので、目視比較と実測にだけ使う
export default {
  name:'WoodLatPat 風 (ラトビア)', kind:'shards', ref:'woodlatpat20',
  edge:28, jit:.75, flip:.45, minA:.08, minH:.22, maxL:2.6, passes:8, smooth:0, touch:.6, compact:.35, repel:.9,
  bands:[{color:0, frac:.27, len:[.6, 2.6], seg:[1, 2.4], turn:[20, 90]}],
  fill:[
    {color:1, frac:.29, size:[1.5, 6]},
    {color:2, frac:.19, size:[1.2, 5]},
    {color:3, frac:.15, size:[1, 3]},
    {color:4, frac:.10, size:[.8, 2.4]},
  ],
  fade:{color:1, to:4, share:.45, reach:[.7, 1.25], grain:1.3},
  // 実測: node tools/extract-palette.mjs refs/private/woodlatpat20.jpg 5 --max-edge=450 --median=3 --core=1 --chroma=2 (混色の #7c5d34 は除く)。
  // 黄は明暗 2 つが 1 つにまとまるので、範囲 132,358,8,16 (暗い方) と 28,335,8,10・122,285,6,8 の平均 (明るい方) の中央値
  colors:[{name:'ブラウン', hex:'#795343'}, {name:'グリーン', hex:'#938b3d'}, {name:'オーカー', hex:'#c7974f'}, {name:'イエロー', hex:'#dbc363'}, {name:'ペールイエロー', hex:'#eeda83'}],
};

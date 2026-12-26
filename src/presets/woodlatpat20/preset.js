// ラトビア軍の WoodLatPat (M20、2020)。実物の特徴と、それを担う仕組み (長さは参照 450px 幅を 512px に揃えた px):
//   - 大小の三角形と、辺の少ない不揃いな多角形が隙間なく敷き詰まる。M90 と違い、長い帯が塊を縫う構造は無い
//     → genShards の fill だけで敷き、三角形 1〜4 枚ずつの小さい図形にする
//   - 焦げ茶には、細長い楔や針のような片が混じる → 焦げ茶だけ短い帯 (bands) を持たせ、三角形の最小高さ (minH) を下げる
//   - 緑の図形の一部は、片側の縁から淡い石色の細かい粒が入って移り変わる → fade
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
  // 実測: Joint-Forces の現物写真 2 点を版ごとに測った平均。1 枚は赤紫に、もう 1 枚は黄緑に寄っているので、平均して照明の偏りを打ち消す
  //   node tools/extract-palette.mjs refs/private/woodlatpat20_3.jpg 7 --crop=60,60,780,500 --max-edge=780 --median=7 --chroma=2.5 --core=2
  //     → #503b3d #636751 #9a7970 #aea08d #d6cebd (境目の混色 #796065 と、緑に粒が入った所の #8c937b は除く)
  //   woodlatpat20_4.jpg は影で版が分かれないので、平らな所の中央値 #5c534f #656e59 #8a7e68 #99967a #b6b598
  //     (範囲 x,y,w,h: 焦げ茶 470,340,40,30 / 緑 463,306,30,13 / 茶 516,433,23,30 / 石色 496,396,40,10 / 淡い石色 595,446,13,11 ほか)
  // 形の参照にした布の写真 (woodlatpat20.jpg) は照明で全体が黄色くかぶっている。別の写真はどれも灰みの緑と石色なので、色には使わない
  colors:[{name:'ダークブラウン', hex:'#564746'}, {name:'グリーン', hex:'#646b55'}, {name:'ブラウン', hex:'#927c6c'}, {name:'ストーン', hex:'#a49b84'}, {name:'ペールストーン', hex:'#c6c2ab'}],
};

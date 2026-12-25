export default {
  // 航空自衛隊のデジタル迷彩。5 色のピクセル迷彩。
  // 実物の特徴 (refs/private/jasdf_digital.jpg = 布地の写真 600x600。皺の陰影を推定して除き、中央の透かしを外して実測):
  //   - 面積比 ライトグレー 51 / ブルーグレー 21 / グレー 18 / レッドブラウン 6 / ブラウンブラック 3%。
  //     明るい灰の地が画面全体で 1 つに繋がり、残り 4 版が載る → 地を index 0 に置く
  //   - ブルーグレーとグレーは 10〜100 セルの塊が密に並び、互いにも接する (境界の約 1/4)。画面を覆う塊は無い
  //     → グレー → ブルーグレーの順に大・中の 2 粒度で刷り、後のブルーグレーだけグレーも食う。stratify で偏りを抑える
  //   - この 2 版の輪郭は、段は 1 セルでも形は 2 セル以上の太さの角片でできていて、内側に針穴がほとんど無い
  //     → brush: 2。1 セルずつ育てると同じ凹凸の深さで 1 セルの穴と毛羽が並び、布より細かく見える
  //   - レッドブラウンとブラウンブラックは少数のまとまった塊 (大きいもので 40〜100 セル) で、下の 3 版のどれにも載るが、
  //     互いには一度も触れない → 最後の版として eat: [0,1,2] で刷り、rim で互いを 2〜3 セル離す
  //   - 地には 1〜5 セルの欠片と 1 セルの点が散る。輪郭は 1 セル単位で硬いので growDither は 0
  //   - 写真の幅 600px に 91 セル (1 セル = 6.6px) → cell 6 で 512px に 85 セル。min / max の 0.00014 が 1 セルに当たる
  name: '空自デジタル迷彩 (航空自衛隊)', kind: 'growth', ref: 'jasdf_digital',
  cell: 6, growDither: 0, sizeByWidth: true,
  layers: [
    {color: 2, ratio: 0.122, eat: [0], brush: 2, min: 0.007, max: 0.015, compact: 0.3, drift: 1.4, jitter: 1.2, wander: 0.7, stratify: 4},
    {color: 1, ratio: 0.102, eat: [0,2], brush: 2, min: 0.004, max: 0.0105, compact: 0.3, drift: 1.4, jitter: 1.2, wander: 0.7, stratify: 4},
    {color: 2, ratio: 0.106, eat: [0], brush: 2, min: 0.0012, max: 0.005, compact: 0, drift: 1.4, jitter: 1.2, wander: 0.7, stratify: 6},
    {color: 1, ratio: 0.112, eat: [0,2], brush: 2, min: 0.0008, max: 0.004, compact: 0, drift: 1.4, jitter: 1.2, wander: 0.7, stratify: 8},
    {color: 3, ratio: 0.050, eat: [0,1,2], rim: 3, min: 0.006, max: 0.012, compact: 0.8, drift: 1.2, jitter: 1.0, wander: 0.7, stratify: 3},
    {color: 4, ratio: 0.026, eat: [0,1,2], rim: 3, min: 0.005, max: 0.0077, compact: 0.7, drift: 1.2, jitter: 1.0, wander: 0.7, stratify: 3},
    {color: 3, ratio: 0.013, eat: [0,1,2], rim: 2, min: 0.0004, max: 0.0025, compact: 0.8, drift: 1.4, jitter: 1.0},
    {color: 4, ratio: 0.006, eat: [0,1,2], rim: 2, min: 0.0012, max: 0.003, compact: 1.0, drift: 1.2, jitter: 1.0},
    {color: 1, ratio: 0.010, eat: [0], min: 0.00025, max: 0.0007, compact: 1.0, drift: 1.0, jitter: 1.3},
    {color: 2, ratio: 0.010, eat: [0], min: 0.00025, max: 0.0007, compact: 1.0, drift: 1.0, jitter: 1.3},
    {color: 1, ratio: 0.0035, eat: [0], rim: 1, min: 0.0001, max: 0.0001},
    {color: 2, ratio: 0.0025, eat: [0], rim: 1, min: 0.0001, max: 0.0001},
  ],
  // 実測: 参照から透かしの帯 (y 280〜332) を切り落として上下をつなぎ、
  //   node tools/extract-palette.mjs <切り落とした画像> 5 --core --median=5 --chroma=5 --max-edge=600
  // 切り落とさないと透かしの黄色が 1 クラスタを占める。--chroma が 5 より弱いと皺の陰影で地が 2 つに割れ、
  // 3% のブラウンブラックが出ない
  colors: [
    {name:'ライトグレー',     hex:'#959294'},
    {name:'ブルーグレー',     hex:'#40505b'},
    {name:'グレー',         hex:'#636069'},
    {name:'レッドブラウン',   hex:'#654438'},
    {name:'ブラウンブラック', hex:'#362c31'},
  ],
};

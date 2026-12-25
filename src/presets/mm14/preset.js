export default {
  // MM-14 (ウクライナ、2014〜)。5 色のピクセル迷彩。参照は布地写真 (refs/private/mm14.jpg)。再現する特徴:
  //   - 褐色寄りの緑が地 (約 45%)。その上にライトベージュとライトグリーンの大きな塊 (各約 20%) と、
  //     青みのスワンプグリーンの塊 (約 10%) が独立に載り、どの塊も地に直接触れる。
  //     明度順の入れ子ではない: ぼけた写真を画素単位で隣接集計するとベージュと地の間に中間色が挟まって見えるが、
  //     境界から離れた画素どうしで比べるとベージュの隣の 3 割以上は地
  //   - 輪郭の段は写真幅 736px に対し約 7px (→ cell 5) と細かいが、穴や孤立点は 2〜3 セル角の正方形で、
  //     1 セルの点描は無い → brush: 2 と growClean、ディザ・スペックル無し
  //   - 塊は横に広がり縁がぎざつく → compact を低く、elongX。ベージュは塊のほかに横に走る細い筋を持つ (elongX 2.5 の層)
  //   - 塊の中に地色の角穴、ベージュの中にライトグリーンの角片が入る → 後から小さい層で刷り戻す
  //   - ダークグレーは約 3% と少なく、対角に伸びる階段状の鎖と孤立した角片に分かれ、下の色を選ばず載る
  //     → chain の層と、2 セル角の小片の層
  name: 'MM-14 (ウクライナ)', kind: 'growth', ref: 'mm14',
  cell: 5, growDither: 0, growClean: true,
  layers: [
    {color: 3, ratio: 0.210, eat: [0], brush: 2, min: 0.006, max: 0.040, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5, stratify: 3},
    {color: 2, ratio: 0.235, eat: [0,3], brush: 2, min: 0.004, max: 0.040, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5, stratify: 4},
    {color: 2, ratio: 0.030, eat: [0], brush: 2, min: 0.0004, max: 0.003, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5},
    {color: 1, ratio: 0.205, eat: [0,2,3], brush: 2, min: 0.004, max: 0.040, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5, stratify: 4},
    {color: 1, ratio: 0.035, eat: [0,2,3], brush: 2, min: 0.0004, max: 0.004, compact: 0.45, drift: 0.8, elongX: 2.5, jitter: 1.2, wander: 0.5},
    {color: 2, ratio: 0.020, eat: [1], brush: 2, min: 0.0004, max: 0.002, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5},
    {color: 0, ratio: 0.035, eat: [1,2,3], brush: 2, min: 0.0004, max: 0.002, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5},
    {color: 4, ratio: 0.024, eat: [0,1,2,3], chain: true, min: 0.003, max: 0.006},
    {color: 4, ratio: 0.005, eat: [0,1,2,3], brush: 2, min: 0.0004, max: 0.0007},
  ],
  // 色は参照写真の実測: node tools/extract-palette.mjs refs/private/mm14.jpg 8 --chroma=2.5 --median=5 --core=2 --max-edge=992
  // 明るい方から 3 色と、地の緑が割れたクラスタのうち内部画素が最も多いものを採る。ダークグレーだけは折り目の影に沈んだ地色と混ざるので、
  // --flatten=150 を足して影を分けた最暗色を採る。色名は規格の Pantone 5 色の呼称を明度順に対応させた
  colors: [
    {name:'グレーグリーン',   hex:'#656a52'},
    {name:'ライトベージュ',   hex:'#b0b090'},
    {name:'ライトグリーン',   hex:'#959976'},
    {name:'スワンプグリーン', hex:'#7c886f'},
    {name:'ダークグレー',     hex:'#474d3c'},
  ],
};

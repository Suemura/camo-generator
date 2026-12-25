export default {
  // ローデシアン・ブラッシュストローク (1965〜1980)。実物の特徴:
  //   - 太い刷毛で斜めに掃いた大ぶりな筆跡。タイガーストライプより縞が太く短く、
  //     端は尖らず丸みを持つ。地色 (サンド) が広く見える
  //   - 筆跡の縁はドライブラシのかすれで毛先状に割れ、飛沫が飛ぶ。この筆致が識別の核で、
  //     ノイズ閾値では原理的に出せない → 局所形状がソース図案そのものになるクイルトを使う
  //   - グリーンをブラウンの上に重ね刷りした箇所が暗いオリーブになる。面積比 13.5% で、
  //     この 4 値目が無いとブラウン面が広がりすぎて「茶色い迷彩」に見える (k=3 で確認)
  name: 'ローデシアン・ブラッシュストローク風', kind: 'quilt', src: 'brushstroke', ref: 'brushstroke',
  // ソース図案の生成:
  //   node tools/gen-src.mjs refs/private/brushstroke.jpg src/core/brushstrokesrc.js 4 BRUSHSTROKE
  //   (参照はフラットなスウォッチなので --blur / --flatten は不要。--resize も掛けない:
  //    960×508 の中身は 480×254 の 1 リピートを 2×2 に敷いたもので、原寸のまま使うと
  //    パッチ窓をタイル境界にまたがせても図案が連続する)
  // slopeLock: 筆跡が斜めに走るため、mx·my = -1 のパッチで傾きが反転すると隣接パッチで
  //   「く」の字に折れて長距離の流れが消える (tigerstripe と同じ理由)
  // kBase 1.0 / patchR 130: kBase は「ソースもパッチ半径 (R = patchR/k) も同じ比で縮める」
  //   ズーム操作なので、図案とパッチの大小関係は patchR 側で決まる。1.0 = ソースを等倍参照
  //   する値で、これより上げると間引きで毛先のかすれ (ソース上 1〜2px) が落ちる。1 未満は
  //   最近傍の拡大階段が出る。R = 130 で 512px あたり 11 枚。色比フィードバック (divw) が
  //   働くには 10 枚以上が要る (v30) ので、これが patchR の上限側の制約になる
  //   (v34 の再現度スコアで kBase 1.2/patchR 155 = 86.0 → 1.0/130 = 91.5)
  // fineDetail: ドライブラシの毛先・掠れ・飛沫を後処理から守る (v34)
  kBase: 1.0, patchR: 130, organic: true, slopeLock: true, fineDetail: true,
  // frac はソース図案の実測面積比 (tools/gen-src.mjs の出力)
  frac: [0.311, 0.257, 0.298, 0.135], divw: [1, 1, 1, 1],
  // 実測: node tools/extract-palette.mjs refs/private/brushstroke.jpg 4 --max-edge=960 --core=2
  //   既定の --max-edge=256 では毛先のかすれが周囲と混色して 4 色とも中間色に寄るため原寸で測る
  colors: [
    {name:'サンド',         hex:'#cab17b'},
    {name:'グリーン',       hex:'#686947'},
    {name:'ブラウン',       hex:'#775539'},
    {name:'ダークオリーブ', hex:'#5a5b3b'},
  ],
};

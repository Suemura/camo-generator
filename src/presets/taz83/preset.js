export default {
  // TAZ 83 (スイス、通称アルペンフラージュ)。実物の特徴:
  //   - 6 色。タンの地に緑・赤・赤茶の斑、大きな黒、白の小斑
  //   - 赤がほかのどの森林迷彩より鮮やかで、緑・黒と直接ぶつかる
  //   - 緑・赤・赤茶の斑は下端だけが櫛の歯のように毛羽立つ。黒は毛羽が無く、下端が指状に垂れる
  //   - 白は小さな豆形。面積は 2% に満たないが、2〜3 個ずつ固まって目を引く
  // Issue #57 の「地 + genSpots」の 2 層は採らない: 櫛歯の縁と、垂れ下がる黒は解析形状の斑では出ない
  name: 'TAZ 83 アルペンフラージュ風', kind: 'quilt', src: 'taz83', ref: 'taz83',
  // ソース図案: Wikimedia Commons「Alpenflage pants - front (14439007577).jpg」(Andrew Toskin、CC BY 2.0)。
  // CC0 の TAZ-83 fullsize.jpg は雨具で、白の版が読み取れず皺と退色も強いので使わない (docs/01「参照画像」)。
  //   1. ズボンの布片 4 枚 (写真の右腰・左右の腿・右脛) には同じ図案の別の部分が写っている。ポケットと縫い目を
  //      避けて切り出し、SIFT の対応点で重ね、織りの向きを垂直に直して 790x1500px の 1 枚につなぐ
  //   2. Lab で 6 版へ割り当て (版ごとの中央値で初期化した k-means)、版の境の混色が作る細い縁取りを
  //      幅で落とし、0.9 倍の色分け画像 taz83_map.png にする
  //   3. node tools/gen-src.mjs refs/private/taz83_map.png src/core/taz83src.js 6 TAZ83
  // kBase 1.25: 512px に片脚の幅ほどの範囲が入り、黒の大きな塊が 3〜4 個見える。
  //   1.4 を超えると scale 1 でも多数決ミップが働いて櫛歯が潰れる
  // patchR 160: 220 だと同じ塊が鏡像で並んで見え、130 だと黒が細切れになる
  // upright: 櫛歯と黒の垂れの向きをそろえる
  // fragK 0.5: 既定の欠片除去だと scale 3 で白が半減する (0.017 → 0.008)。白と赤の小斑を残す
  kBase: 1.25, patchR: 160, organic: true, upright: true, fragK: 0.5,
  // frac はソース図案の実測面積比。divw: 白と赤茶は面積が小さく、重み 1 では候補選択で負けて痩せる
  frac: [0.016, 0.228, 0.179, 0.174, 0.099, 0.304], divw: [6, 1, 1, 1, 1.4, 1],
  // 実測: つないだ写真から外周の欠けを除いた範囲 (refs/private/taz83.png) に対して
  //   node tools/extract-palette.mjs refs/private/taz83.png 6 --core --blur=1.5 --max-edge=950
  // 「白」は実物でも黄緑寄りの淡色
  colors: [
    {name:'ホワイト',       hex:'#bee8ab'},
    {name:'タン',           hex:'#b49450'},
    {name:'グリーン',       hex:'#346f38'},
    {name:'レッド',         hex:'#ba2336'},
    {name:'レッドブラウン', hex:'#7b3833'},
    {name:'ブラック',       hex:'#363538'},
  ],
};

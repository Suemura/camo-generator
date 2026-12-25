export default {
  // wz.93 Pantera (ポーランド軍、1993 年〜)。実物の特徴:
  //   - カーキとダークグリーンの大きな面の上に、ブラウンとブラックの独立した塊が載る 4 色
  //   - ブラックは塊ごとに形が違う: 鉤形に折れ曲がる枝、瘤が連なる山形、横枝の出る縦長の塊
  //   - ブラウンは内側にカーキの窓が抜けた塊と、途中に突起のある横長の塊
  //   - 輪郭は丸く膨らんだ指状。DPM の筆致 (尖った先端・掠れ) は無い
  name: 'wz.93 パンテラ風', kind: 'quilt', src: 'wz93', ref: 'wz93',
  // ソース図案は米陸軍の写真 (パブリックドメイン) に写る 2 人の背中から起こす。Commons の布見本・
  // 作図はどれも CC BY-SA で、起こしたマップが派生物になるため目視比較と実測にだけ使う。
  //   写真: https://commons.wikimedia.org/wiki/File:Battle_Group_Poland_US_National_Guard_citizen_soldiers_teach_active_threat_response_(6904272).jpg
  //   1. 線形 RGB の log(R/G)・log(B/G)・明度で 4 版に分類し、照明成分 (滑らかな場) と交互に推定する
  //   2. 半径 7px のオープニングで残らない細い縁 (版と版の混色) を最寄りの版へ吸収する
  //   3. 図案は縦に反復するので、同じモチーフの間隔が一定になる 3 次多項式で背中の丸みを伸ばす。
  //      横の縮尺は布見本で測ったモチーフ長とリピート長の比に合わせる
  //   4. 2 人ぶんを重なる範囲で継ぎ、肩線で欠ける所と縦 1400px までを 1 リピート隣から埋める
  //   5. node tools/gen-src.mjs refs/private/wz93_map.png src/core/wz93src.js 4 WZ93 --resize=800
  // kBase 1.2: 512px に縦 1.4 リピートが入る
  // patchR 220: ブラウンの塊がパッチに丸ごと収まる。150〜200 では塊が切れて継ぎ目の欠片が増える
  // topLayer 3: ブラックは塊の形が識別点なので、丸ごと刷ってパッチの輪郭で切らせない
  kBase: 1.2, patchR: 220, organic: true, topLayer: 3,
  // frac はソース図案の実測面積比 (tools/gen-src.mjs の出力)。別作者の作図 (Wz. 93 Pantera.png) の
  // 実測 [0.406, 0.130, 0.323, 0.141] とも 1pt 以内で一致する
  frac: [0.410, 0.123, 0.324, 0.143], divw: [1, 1, 1, 1],
  // 実測: node tools/extract-palette.mjs refs/private/wz93.jpg 4 --max-edge=700 --median=9 --chroma=3 --core=6
  //   (布の接写 WZ.93 Pantera.jpg。織り目の明暗が強く、RGB のままだと 4 色とも明度で割れる)
  colors: [
    {name:'カーキ',         hex:'#747558'},
    {name:'ブラウン',       hex:'#503e2b'},
    {name:'ダークグリーン', hex:'#35422e'},
    {name:'ブラック',       hex:'#1e2022'},
  ],
};

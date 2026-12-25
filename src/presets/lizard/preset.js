export default {
  // フランス軍リザード TAP47 (1950 年代〜1980 年代)。タイガーストライプの原型。実物の特徴:
  //   - 水平寄りに長く伸びる筆跡。ブラッシュストロークより細く、地色の比率が小さい
  //   - 刷毛の毛先が分かれた跡が縞の内部を櫛状に走り、端では点状の飛沫になる
  //   - ブラウンをカーキ地に刷った部分とグリーンの上に刷った部分で明度が違う (重ね刷り)。
  //     この 2 種のブラウンを 1 色に潰すと平板になるため 4 値で扱う
  name: 'リザード (TAP47) 風', kind: 'quilt', src: 'lizard', ref: 'lizard',
  // ソース図案の生成:
  //   node tools/gen-src.mjs refs/private/lizard.png src/core/lizardsrc.js 4 LIZARD --resize=1200
  //   (参照は 11202×5000 と巨大なので縮小する。1200 で 47KB / frac は 1600 と 0.3pt 差、
  //    1600 は 75KB。飛沫の残り具合が同等なので小さい方を採る)
  //   k=3 は不可: グリーンが消えてブラウンが 2 クラスタに割れる
  // slopeLock: tigerstripe と同じ。水平寄りの長い流れを隣接パッチ間で保つ
  // kBase 1.15 / patchR 145: 縞幅は 15〜40px と tigerstripe と同オーダーだが、tigerstripe の
  //   patchR 120 では 1 パッチに縞が 2〜3 本しか入らず、長い水平の流れがパッチ境界で途切れて
  //   短くちぎれた縞に見えた。R = 145/1.15 ≈ 126 (512px あたり 11 枚) で流れが繋がる。
  //   kBase をこれ以上上げると多数決ミップマップが飛沫 (1〜2px) を落とす。1 未満は最近傍で階段化する
  // fineDetail: 刷毛目 (ストローク内部を櫛状に走る細線) と端の飛沫を後処理から守る (v34)
  kBase: 1.15, patchR: 145, organic: true, slopeLock: true, fineDetail: true,
  frac: [0.283, 0.261, 0.229, 0.227], divw: [1, 1, 1, 1],
  // 実測: node tools/extract-palette.mjs refs/private/lizard.png 4 --max-edge=1200 --core=2
  colors: [
    {name:'ライトカーキ',   hex:'#b9b18c'},
    {name:'ブラウン',       hex:'#90664c'},
    {name:'グリーン',       hex:'#6d7348'},
    {name:'ダークブラウン', hex:'#76523c'},
  ],
};

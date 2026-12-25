export default {
  // ドイツ WWII スプリンター (Splittertarnmuster、1931 年制定・1945 年まで)。実物の特徴:
  //   - 3 色。ライトタン地をグリーンとブラウンの多角形が分割する。破片は小ぶりで数が多い
  //   - 全面に細い縦の破線 (雨線 / Regenmuster) が重なる。1938 年以降のテント幕・スモックの識別点で、
  //     遠距離で多角形の輪郭を溶かすために足された版
  // リファレンスは refs/private/splinter.webp。ソース図案は持たず genSplinter で手続き生成する
  name: 'スプリンター風 (Splittertarn)', kind: 'splinter', ref: 'splinter',
  // cellR 14: 参照画像 (750px タイル) を 512px に合わせたときの 1 破片の差し渡し 27〜40px を、
  // merge 0.5 による 1〜3 セルの統合で作る寸法
  cellR: 14, jitter: 1.5, wtVar: 0.9, merge: 0.5,
  // 実測: node tools/gen-src.mjs refs/private/splinter.webp /dev/null 3 SP (量子化面積比)
  frac: [0.274, 0.311, 0.415],
  minFrag: 70,
  // 雨線は実物と同じくグリーンの版 (color 1)。spacing / len / gap は参照画像を 512px 換算した見え方に
  // 合わせた値 (線間隔 8px・線長 8〜24px・縦の間隔 16px・太さ 1px)。density 0.65 で列を間引き、
  // 全面を均一に覆わず「所々に降っている」濃淡を作る (0.45 では実物より疎、0.7 超で全面が縞に見える)
  rain: {color: 1, spacing: 8, len: 16, gap: 16, thick: 1, density: 0.65, jitter: 0.9},
  // 実測: node tools/extract-palette.mjs refs/private/splinter.webp 4 --core=2
  // (k=4 の 4 クラスタ目は参照画像の透かし文字で内部画素 0。実インクは 3 色)
  colors: [
    {name:'ライトタン', hex:'#dbb78c'},
    {name:'グリーン',   hex:'#9f9d70'},
    {name:'ブラウン',   hex:'#876246'},
  ],
};

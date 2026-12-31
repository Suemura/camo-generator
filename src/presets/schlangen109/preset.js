export default {
  // イタリア北部に送られた Bf 109 G-6 の塗装。実物の特徴:
  //   - 暗い緑の地に、砂色の太い線がくねって走る。S 字・鉤・Y 字があり、所々でつながって輪に近い形になる
  //   - 線は途中で太さが変わり、端は細めに丸く終わる
  //   - 砂色は面積の 4 割弱。線の間の緑は広くつながる
  // → limb を細く長くし、こぶを減らして枝を 1 本前後だけ付ける
  // 参照はスミソニアンの公開画像 (CC0) で、目視比較と実測にだけ使う
  name: 'ミアンダー迷彩風 (ドイツ、第二次大戦の戦闘機)', kind: 'layered', ref: 'schlangen109',
  flat: true, iso: true, plan: 8, minFrag: 60, rippleSize: [70, 60],
  patches: [],
  marks: [
    {color: 1, ripple: 3, round: 5, cover: .38, draw: [
      {ink: 'limb', n: 15, len: [260, 620], r: [15, 25], bend: .75, end: .45, lobes: .35, arms: .7, armR: [.6, .9], gap: 220, tries: 50, clear: 8}]},
  ],
  // 実測: 砂色は node tools/extract-palette.mjs refs/private/schlangen109.png 3 --core=1 --median=3 --crop=780,60,330,110。
  // 緑は光沢が強く、反射した所が灰色に割れるので、反射の無い面だけを k=1 --crop=1060,75,20,15 で測った
  colors: [
    {name: 'ダークグリーン', hex: '#2b4535'},
    {name: 'サンド', hex: '#b29f7a'},
  ],
};

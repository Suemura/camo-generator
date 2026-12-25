export default {
  // ドイツの Platanenmuster (1937〜) の夏面。名称は戦後の収集家が付けたもの。実物の特徴:
  //   - 赤みのある地に、太い腕を伸ばした緑の塊。分岐も腕の先も丸い → 円を数珠つなぎにして溶かす (arm + fuse)
  //   - 茶色の縁は隣の塊とつながり、上側が太く下側が細い → 層全体の輪郭から広げ、上へずらす (halo.shift)
  //   - 最上層の暗色は長短比 1.3〜2.2 の楕円。向きはばらばらで、2〜3 個がくっついた物が混ざる
  //   - 暗色の一部は楕円が集まった大きな塊になり、中に明るい楕円が抜けている → mass
  // 参照は CC BY-SA なので、ソース図案は作らず目視比較とパレット実測にだけ使う
  name: 'プラタナス迷彩風 夏面 (ドイツ 1937)', kind: 'spots', ref: 'platanenmuster',
  // 寸法は参照 (500px 幅) を 512px とみなした値。frac は後の版に覆われる分を含む
  layers: [
    {color: 2, frac: 0.32, r: [32, 48], lobe: 0.08, fuse: 28, gap: 24,
     arm: {n: [1, 8], r: [0.42, 0.85], step: [0.65, 0.95], fork: 0.4}, halo: {color: 1, width: [12, 24], shift: [-2, -8]}},
    {color: 3, frac: 0.28, r: [18, 25], aspect: [1.3, 2.2], lobe: 0.03, fuse: 5, gap: 6,
     arm: {n: [-4, 2], r: [0.8, 1.1], step: [0.65, 0.95]}, mass: {n: 1, r: [44, 54], cores: 3, rim: 11, hole: [15, 19]}},
  ],
  minFrag: 60,
  // 実測: node tools/extract-palette.mjs refs/private/platanenmuster.jpg 4 --core=3 --max-edge=681 --median=7 --chroma=3
  colors: [
    {name:'レッドブラウン', hex:'#ad6252'},
    {name:'ブラウン',      hex:'#8a5a2c'},
    {name:'グリーン',      hex:'#87874c'},
    {name:'ダークパープル', hex:'#523742'},
  ],
};

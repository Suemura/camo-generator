export default {
  // チェコスロバキア人民軍の Jehličí (針) / Oblaky (雲)。実物の特徴:
  //   - 灰緑の地に、褐色の細い縦線が密に並ぶ。東ドイツの Strichtarn より細く短く、本数が多い
  //   - 線は中ほどが太く、両端が針のように尖る → taper
  //   - 線の下に、水染みのようにふちの入り組んだ濃淡がうっすら刷られている → under
  // 参照は権利表記の無い布地写真 (Camopedia) なので、目視比較と実測にだけ使う
  name: 'イェフリチー迷彩風 (チェコスロバキア 1963)', kind: 'rain', ref: 'jehlici63',
  // 実測 (node tools/analyze-rain.mjs ref <切り出し> --flatten=60 --blur=1、600px 幅 → 512 換算 0.853 倍):
  //   幅 4.7 / 長さ 中央 46・上位 10% 67 / 最近傍の列間隔 10 / 面積比 0.21 / 傾き 3° (上端が左)
  spacing: 10, len: 42, gap: 12, minGap: 5, thick: 4.2,
  lenVar: 0.45, thickVar: 0.15, tilt: 2.5, tiltVar: 2.5, laneJit: 0.5, dashJit: 0.3, density: 0.9,
  taper: 0.3, color: 2,
  under: {color: 1, cell: 60, cover: 0.36},
  // 実測: node tools/extract-palette.mjs <透かしより上の切り出し> 3 --core=1 --max-edge=600 --blur=1.2 --flatten=60
  colors: [
    {name: 'グレーグリーン', hex: '#9b998b'},
    {name: 'ミッドグレーグリーン', hex: '#8c887b'},
    {name: 'ブラウン', hex: '#6c615a'},
  ],
};

// wz.68 Moro 風 (ポーランド陸軍、通称 worm)。細かい虫食い状の短線が全面を埋める 2 色図案。識別点:
//   - 短線は縦 (布の経糸方向) にそろい、少し波打ち、所々で隣とつながったり二股に分かれたりする
//   - 線と地の幅がほぼ等しく、濃淡の差も小さいので、遠目には無地に見える
// 寸法の単位はピッチ (縞の間隔)。線幅・線の長さ・面積比は接写 (Commons の Nadruk MORA WP WLąd、1 ピッチ約 37px) と
// 布の全体写真 (Camopedia の Poland19、1 ピッチ約 6px) の 2 値化で測った値に合わせた。暗色の面積比は 2 枚とも 0.40〜0.42。
// どちらの写真にも物差しが無いため、512px あたりの本数 (pitch) は図案の読みやすさで決めている
export default {
  name:'wz.68 Moro 風 (ポーランド)', kind:'worm', ref:'moro68',
  // 実測: refs/private/moro68_2.jpg の x140 y330 幅440 高250 (透かしと縫い目を避けた範囲) を切り出し、
  // node tools/extract-palette.mjs <切り出し> 2 --max-edge=600 --core=1
  // 陸軍版の色は「灰緑の地に暗灰 / 暗緑の斑」と説明され (Camopedia、Spider's Web)、この写真と合う。
  // 接写は全体が青く転び、同じ撮影者の空軍・海軍版でも黒が灰色に浮くので、色の根拠にしない
  colors:[{name:'グレーグリーン', hex:'#c3c2b7'}, {name:'ダークグレー', hex:'#626359'}],
  pitch:10, dark:.42, line:.43, wide:1.3, len:.95, lump:.3, rough:.64, minCells:5, sway:2.6, wave:5,
};

export default {
  // 東ドイツ NVA シュトリヒタルン (Strichtarn、1965〜1990、通称レインパターン)。実物の特徴:
  //   - 2 色のみ。グレーベージュの地に、赤茶の細く短い縦ダッシュを 1 方向へ密に刷る (暗色比 ≈ 19%)
  //   - ダッシュは縦の列に緩く揃い、同じ列の上下は接触しない。傾きは僅かに左へ寄ってほぼ平行、端は丸い
  // → kind: 'rain' (genRain) を選ぶ理由: 図案の要素が「無地 + 独立した短線」だけで、ブロブ系
  //   (クイルト / 斑点) やセル分割 (成長 / スプリンター) の構造が無い。genSplinter の雨線 applyRain
  //   に最も近いが、太さ・傾き・列内非重複・丸端が要るので専用の生成関数にした
  // → ソース図案を作らない理由: 参照が CC BY-SA 3.0 の写真で、量子化マップの同梱は share-alike の
  //   派生物になる (docs/04-add-preset.md §1)。参照は目視比較・寸法実測・パレット実測にのみ使う
  // リファレンスは refs/private/strichtarn.jpg (Wikimedia Commons「Strichtarn.JPG」1024×768) と
  // 傍証の refs/private/rain_pattern.jpg (同「Rain pattern.jpg」再描画スウォッチ。寸法根拠には使わない)
  name: 'シュトリヒタルン風 (東ドイツ)', kind: 'rain', ref: 'strichtarn',
  // 寸法は写真の清浄部 (皺・影・ポケットを除いた 700×430 の切り出し) を 2 値化して連結成分で実測し、
  // render.mjs --compare と同じ「1024×768 を 512×512 に cover」の 0.667 倍で換算した値
  // (tools/analyze-rain.mjs --flatten=150 --blur=1.5。皺で切れた短い成分は q50 以上で読む):
  //   幅 中央 10.9px → thick 7、長さ 中央 ≈ 100px (q75 126) → len 67 / lenVar 0.5、
  //   列中心間隔 中央 24px → spacing 16、同一列の縦隙間 中央 37px → gap 30 / minGap 12 (長い成分 q90 158px → 105 を出すためセル高を確保し、隙間の下限で非接触を保つ)、
  //   傾き 中央 −2.5° (q10〜q90 で −7〜+3°) → tilt −2.5 / tiltVar 3
  spacing: 16, len: 67, gap: 30, minGap: 12, thick: 7,
  lenVar: 0.5, thickVar: 0.2, tilt: -2.5, tiltVar: 3,
  // laneJit 0.3: 列の x ずれ。dashJit 0.15: 列内の個別ずれ (大きいと隣列と融合する)
  laneJit: 0.3, dashJit: 0.15,
  // density: セル採用率。ダッシュ成分の面積比 (参照 0.19〜0.20) に合わせて決める
  density: 0.86,
  // 実測: node tools/extract-palette.mjs refs/private/strichtarn_crop2.jpg 2 --max-edge=1024 --core=2
  // (Rain pattern.jpg の k=2 実測 #a69887 / #735e4c とほぼ一致)
  colors: [
    {name:'グレーベージュ', hex:'#a69986'},
    {name:'レッドブラウン', hex:'#755a45'},
  ],
};

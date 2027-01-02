export default {
  // アラスカの敵役部隊の F-16。実物の特徴:
  //   - 明るい灰・青みの灰・黒に近い紺の 3 色。どれも大きな面で、胴に沿って前後へ流れる
  //   - 縁は滑らかな長い曲線。暗い面は胴から翼へつながって輪郭を断ち切る
  // → 横長の場を 2 枚切って重ねる。暗い面を後に刷る
  // 参照は米軍の写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'アグレッサー・アークティック迷彩風 (米空軍)', kind: 'layered', ref: 'agr_arctic',
  flat: true, iso: true, plan: 8, minFrag: 300, oct: 3, round: 12, warp: [90, 40],
  // 見える面積は、明るい灰 0.38 / 青灰 0.34 / 紺 0.28 前後になる
  patches: [
    {color: 1, size: [560, 260], cover: .48, zone: 0, rough: .22},
    {color: 2, size: [560, 260], cover: .28, zone: 0, rough: .22},
  ],
  marks: [],
  // 実測: 飛行中の写真 1 枚から、同じ向きに光が当たる面を選んで測った。
  //   node tools/extract-palette.mjs refs/private/agr_arctic.png 1 --crop=680,320,40,20 (明るい灰) / 920,330,40,20 (青灰)。
  // 紺は同じ画像の 4 --core=1 --median=5 --crop=520,280,600,100
  colors: [
    {name: 'ライトグレー', hex: '#919389'},
    {name: 'ブルーグレー', hex: '#596669'},
    {name: 'ダークネイビー', hex: '#01122c'},
  ],
};

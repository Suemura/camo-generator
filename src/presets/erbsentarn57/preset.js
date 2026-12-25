export default {
  // オーストリア連邦軍 Kampfanzug 57 の初版 (1957〜)。実物の特徴:
  //   - 滑らかでやや横長の楕円斑。単独の楕円と、2〜3 個が浅いくびれで溶け合った塊が混ざる → lobes
  //   - 斑どうしの重なりに、どちらの版とも違う濃さが見える → overprint。色を独立させるので配色を変えても残る
  //   - 暗い楕円を緑が輪のように囲む箇所が点在する → 一部の斑だけの halo (p)
  // 参照は CC BY-SA と権利不明の画像なので、ソース図案は作らず目視比較とパレット実測にだけ使う
  name: 'エルプセンタルン M57 風 (オーストリア)', kind: 'spots', ref: 'erbsentarn57',
  // r は「512px・scale 1.0」基準。参照 (500px 幅) を 512px に揃えた塊の等価半径の中央値は 23〜33px。
  // frac は後の版に覆われる分を含む。参照の可視面積比 (重なりは近い版に算入) は
  // 地 0.26 / 緑 0.18 / グレーグリーン 0.19 / 藤色 0.13 / えび茶 0.24
  // clump は使わない: 参照 1 枚では地が偏って見えるが、広く写る布では一様で、掛けると大きな空白ができる
  layers: [
    {color: 2, frac: 0.265, r: [23, 40], elong: [0.08, 0.28], lobe: [0.02, 0.10], wobble: 0.04, gap: -0.1, over: 0.6, orient: 0, orientJitter: 0.7,
     lobes: {n: [0, 1], r: [0.5, 0.85]}},
    {color: 1, frac: 0.215, r: [24, 42], elong: [0.12, 0.34], lobe: [0.02, 0.10], wobble: 0.04, gap: 0, over: 0.6, orient: 0, orientJitter: 0.6,
     lobes: {n: [0, 1], r: [0.5, 0.8]}},
    {color: 3, frac: 0.16, r: [22, 36], elong: [0.08, 0.28], lobe: [0.02, 0.10], wobble: 0.04, gap: 0.1, over: 0.6, orient: 0, orientJitter: 0.7,
     lobes: {n: [-1, 2], r: [0.45, 0.8]}},
    {color: 4, frac: 0.24, r: [21, 34], elong: [0.08, 0.30], lobe: [0.02, 0.10], wobble: 0.04, gap: 0, over: 0.6, orient: 0, orientJitter: 0.7,
     lobes: {n: [-1, 2], r: [0.5, 0.9]}, halo: {color: 1, grow: 0.8, p: 0.07}},
  ],
  // [版, 版, 重なりの色]
  overprint: [[1, 2, 5], [3, 4, 6]],
  minFrag: 60,
  // 実測: node tools/extract-palette.mjs refs/private/erbsentarn57.jpg 6 --core=3 --max-edge=681 --median=9 --chroma=3
  // (緑の重なりも k=6 で独立したクラスタに分かれる)。重なりブラウンは面積が小さく藤色に吸収されるため、
  // 藤色とえび茶が重なる左上の 100×100px (原点 70,95) を切り出し、k=6 --core=2 --median=9 --chroma=2 で測った。
  // 文献の色数は斑 3 色だが、グレーグリーンは地の上に単独でも現れるので版として扱う
  colors: [
    {name:'ピンクグレー', hex:'#8b7066'},
    {name:'ピーグリーン', hex:'#646450'},
    {name:'グレーグリーン', hex:'#675f54'},
    {name:'モーブブラウン', hex:'#5e4f49'},
    {name:'ダークマルーン', hex:'#494039'},
    {name:'重なりグリーン', hex:'#535445'},
    {name:'重なりブラウン', hex:'#524741'},
  ],
};

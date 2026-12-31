export default {
  // エクアドル軍の「レッドタイガー」。実物の特徴:
  //   - ベトナム戦争期のタイガーストライプと同じ、黒縞とその縁の爪状のフリンジ。緑の面に細い淡色の線が走る
  //   - カーキの代わりに鮮やかな赤が入る。赤は緑の面に沿う短い筆跡で、淡い黄緑が縁取る
  // → 図案は tigerstripe と共有し、配色だけを変える (参照の布は写真なのでソース図案は作らない)
  name: 'レッドタイガー風 (エクアドル)', kind: 'quilt', src: 'tigerstripe', ref: 'tigerstripe_ec',
  kBase: 0.95, patchR: 120, organic: true, slopeLock: true, fineDetail: true,
  frac: [0.07, 0.15, 0.34, 0.44], divw: [1, 2.5, 1.5, 2],
  // 実測: node tools/extract-palette.mjs refs/private/tigerstripe_ec.jpg 6 --core=2 --max-edge=600 --median=5 --chroma=3 (残る 2 つは透かしと混色)
  colors: [
    {name: 'ペールグリーン', hex: '#d4e1ad'},
    {name: 'レッド', hex: '#d4717a'},
    {name: 'グリーン', hex: '#779179'},
    {name: 'ブラック', hex: '#646d74'},
  ],
};

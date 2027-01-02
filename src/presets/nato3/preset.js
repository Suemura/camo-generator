export default {
  // 米・独・仏の車両に共通する 3 色の塗装。実物の特徴:
  //   - 緑の地に、茶の幅広い帯と、それより細い黒の帯がうねりながら横切る。1 本が車体の面をまたぐほど大きい
  //   - 帯の端は丸く、縁はゆるく波打つ。色の境目は硬い
  //   - 茶と黒は接する所も多い。M81 (woodland) のような細い枝や小さな飛び地は無い
  // → genLayered の limb を、こぶと腕を少なく、太く長くして置く。黒は茶の上に刷る
  // 参照は米軍の写真 (パブリックドメイン) で、目視比較にだけ使う
  name: 'NATO 3 色迷彩風 (1980 年代〜の車両)', kind: 'layered', ref: 'nato3',
  flat: true, iso: true, plan: 8, minFrag: 200, rippleSize: [90, 80],
  patches: [],
  marks: [
    // cover は後の版に覆われる分を含む。見える面積は緑 0.45 / 茶 0.31 / 黒 0.24 前後になる
    {color: 1, ripple: 6, round: 12, cover: .42, resize: [.7, 1.4, .03], draw: [
      {ink: 'limb', n: 3.2, len: [480, 900], r: [62, 105], bend: .75, end: .8, lobes: 1.1, arms: 1.1, armR: [.6, .95], gap: 620, tries: 40}]},
    {color: 2, ripple: 6, round: 12, cover: .24, resize: [.7, 1.4, .03], draw: [
      {ink: 'limb', n: 2.7, len: [340, 660], r: [50, 88], bend: .8, end: .8, lobes: 1, arms: 1.3, armR: [.6, 1], gap: 600, tries: 40}]},
  ],
  // 公的な色番号の値 (FS 34094 / 30051 / 37030)。カラーライブラリの既存の色で代表させる。
  // 手に入った写真は夕方と日陰のもので、色が青みや黄みに寄り、実測には使えなかった
  colors: [
    {name: 'グリーン', hex: '#4f5444'},
    {name: 'ブラウン', hex: '#5b4d45'},
    {name: 'ブラック', hex: '#363738'},
  ],
};

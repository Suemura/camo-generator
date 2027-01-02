export default {
  // エジプト軍の 2 色迷彩。実物の特徴:
  //   - 黄褐色の地に、焦げ茶に近い黒の塊が島のように離れて散る。牛の模様に見える
  //   - 塊は横か右上がりに少し長い。縁に角ばった出っ張りがあり、手のひらほどの大きさで揃う
  // → limb を短く太くし、こぶ (lobes) を増やして角を作る。塊どうしは clear で離す
  // 参照は米軍の公開写真 (パブリックドメイン) で、目視比較と実測にだけ使う
  name: 'サンドパターン迷彩風 (エジプト)', kind: 'layered', ref: 'sand_eg',
  flat: true, iso: true, plan: 8, minFrag: 80, rippleSize: [46, 40],
  patches: [],
  marks: [
    {color: 1, ripple: 9, round: 2, cover: .27, resize: [.7, 1.4, .03], draw: [
      {ink: 'limb', n: 9, len: [80, 190], r: [26, 46], angle: [-.55, .35], bend: .45, end: .7, lobes: 3.2, arms: .35, armR: [.5, .8], gap: 240, tries: 40, clear: 16}]},
  ],
  // 実測: 日なたの背中の写真 (refs/private/sand_eg.png) を 2 色に分け、明るい側の値を採った (地 #cbaa7a / 塊 #392b25)。
  // 塊は影を含まない中央値 #23150b と合わせて間を採った。接写 (sand_eg_2.png) は夕日で橙に寄っているので使わない
  colors: [
    {name: 'サンド', hex: '#c9a573'},
    {name: 'ブラックブラウン', hex: '#2b1c13'},
  ],
};

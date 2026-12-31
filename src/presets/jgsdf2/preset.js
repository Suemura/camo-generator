export default {
  // 陸上自衛隊 迷彩 2 型 (1991〜)。実物の特徴と、それを担う部品:
  //   - 緑の地に、こぶと短い腕の付いた丸みのある斑が、右上がりに流れて並ぶ。カーキどうしはつながって網のようになる → limb (angle)
  //   - 緑の丸い粒が、カーキの細い目地を残して寄り集まる所がある → cobble と twin
  //   - 黒は、丸い粒が寄り集まった塊。まわりに離れた粒が残り、塊の中に穴が開くこともある。識別の核 → grape
  // 図案はソース図案を持たず、すべて計算で描く。参照は権利表記の無い布の写真 (Camopedia の Japan4 / Japan5 / Japan12.jpg) なので、
  // 目視比較にだけ使い、輪郭や配置は写していない
  name: '陸自迷彩 2 型風', kind: 'layered', ref: 'jgsdf2',
  // 面積比は作り直す前の版 (布の写真の実測: タン 0.24 / 緑 0.47 / 茶 0.19 / 黒 0.11) を目安に、
  // 参照 3 枚で広く見えるカーキと茶をやや増やした。cover は後の版に覆われる分を含む
  flat:true, iso:true, plan:8, minFrag:24, rippleSize:[56,44],
  patches:[{color:1, size:[400,300], cover:1, zone:0}],
  marks:[
    {color:0, ripple:6, round:4, cover:.36, resize:[.6,1.4,.04], twin:{color:1}, draw:[
      {ink:'limb', n:20, len:[80,240], r:[13,27], angle:[-1,-.1], bend:.9, lobes:2.4, arms:2, armR:[.5,1], end:.8, gap:190, tries:20},
      {ink:'cobble', n:2.4, k:[5,14], r:[9,25], seam:7, gap:420}]},
    {color:2, ripple:6, round:4, cover:.26, resize:[.6,1.4,.04], avoid:0, draw:[
      {ink:'limb', n:9, len:[80,210], r:[16,33], angle:[-1,-.1], bend:.8, lobes:2.4, arms:1.8, armR:[.5,1], end:.8, gap:260, tries:20},
      {ink:'limb', n:16, len:[20,80], r:[10,18], angle:[-1,-.1], lobes:1.5, end:.9, gap:150}]},
    {color:3, ripple:3, round:3, cover:.12, resize:[.6,1.4,.04], draw:[
      {ink:'grape', n:2.6, k:[10,20], r:[14,25], sat:[1,5], slant:[-.8,0], gap:480, tries:24},
      {ink:'grape', n:5, k:[2,6], r:[13,22], sat:[0,2], slant:[-1,.2], gap:330, tries:24}]},
  ],
  // 色は、作り直す前の版で別の写真から測った値を引き継ぐ (数値だけで、図案は使っていない):
  //   node tools/extract-palette.mjs refs/jgsdf2.jpg 4 --core --flatten=80
  colors: [
    {name:'タン',      hex:'#8d8b7f'},
    {name:'グリーン',   hex:'#5e775c'},
    {name:'ブラウン',   hex:'#74524e'},
    {name:'ブラック',   hex:'#46444b'},
  ],
};

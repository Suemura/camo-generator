export default {
  // TAZ 83 (スイス、通称アルペンフラージュ)。実物の特徴と、それを担う部品:
  //   - 6 色。タンの地に緑・赤・赤茶の斑、大きな黒、白の小斑
  //   - 赤茶は、緑と赤の版が重なった所 → overprint
  //   - 緑と赤の斑は、下端だけが櫛の歯のように毛羽立つ → saw
  //   - 黒は毛羽が無く、うねって横へ渡る太い塊の下側が、指のように垂れ下がる → drape
  //   - 白は小さな豆形で、2〜3 個ずつ固まる → bean
  // 図案はソース図案を持たず、すべて計算で描く。参照は権利表記の無い布の写真 (Camopedia の Swiss1 / Swiss2 / Swiss6.jpg) なので、
  // 目視比較にだけ使い、輪郭や配置は写していない
  name: 'TAZ 83 アルペンフラージュ風', kind: 'layered', ref: 'taz83',
  // 面積比の目安は、作り直す前の版で布の写真から測った 白 0.016 / タン 0.23 / 緑 0.18 / 赤 0.17 / 赤茶 0.10 / 黒 0.30。cover は後の版に覆われる分を含む
  flat:true, iso:true, plan:8, minFrag:16, rippleSize:[80,60], overprint:[[2,3,4]],
  patches:[{color:1, size:[400,300], cover:1, zone:0}],
  marks:[
    {color:2, ripple:6, round:4, cover:.36, saw:[{dir:1, len:[4,34], pitch:9, gate:[-.15,.1]}], draw:[
      {ink:'clod', n:3.5, k:[2,4], len:[90,190], r:[28,46], sat:[0,1], gap:400, tries:24},
      {ink:'limb', n:7, len:[110,230], r:[26,44], bend:.7, lobes:3, arms:2.2, armR:[.5,.9], end:.7, gap:300, tries:20}]},
    {color:3, ripple:6, round:4, cover:.35, saw:[{dir:1, len:[4,34], pitch:9, gate:[-.15,.1]}], draw:[
      {ink:'clod', n:3.5, k:[2,4], len:[90,190], r:[28,46], sat:[0,1], gap:400, tries:24},
      {ink:'limb', n:7, len:[110,230], r:[26,44], bend:.7, lobes:3, arms:2.2, armR:[.5,.9], end:.7, gap:300, tries:20}]},
    {color:0, ripple:2, round:2, cover:.024, draw:[{ink:'bean', n:13, k:[2,5], r:[5,10], angle:[-1.5,1.5], bend:.8, gap:150, clump:2}]},
    {color:5, ripple:6, round:4, cover:.30, resize:[.7,1.3], draw:[
      {ink:'drape', n:3.6, len:[190,390], r:[22,44], drop:[15,105], dr:[13,26], pitch:[50,120], leg:[60,170], gap:400, tries:24},
      {ink:'limb', n:5, len:[90,190], r:[17,32], angle:[1.2,1.9], bend:.35, lobes:1, gap:260}]},
  ],
  // 色は、作り直す前の版で別の布の写真 (継ぎ合わせたもの) から測った値を引き継ぐ (数値だけで、図案は使っていない)。
  //   node tools/extract-palette.mjs refs/private/taz83.png 6 --core --blur=1.5 --max-edge=950
  // 「白」は実物でも黄緑寄りの淡色
  colors: [
    {name:'ホワイト',       hex:'#bee8ab'},
    {name:'タン',           hex:'#b49450'},
    {name:'グリーン',       hex:'#346f38'},
    {name:'レッド',         hex:'#ba2336'},
    {name:'レッドブラウン', hex:'#7b3833'},
    {name:'ブラック',       hex:'#363538'},
  ],
};

export default {
  // エクアドル軍の「レッドタイガー」。実物の特徴:
  //   - 黒縞はタイガーストライプより短く、枝分かれが多く、間に小さい破片が挟まる → tiger を長短 2 種
  //   - カーキの代わりに鮮やかな赤が入る。赤は緑の面に沿う短い筆跡で、片側を淡い黄緑が縁取る → plume と bare
  //   - 淡い黄緑の細線の束が、小さく密に扇形に開く → twin。タイガーストライプと違い、黒縞の縁に淡い線は付かない
  // 参照は権利表記の無い布の写真 (Camopedia の Ecuador1.jpg / Ecuador6.jpg) なので、目視比較と実測にだけ使い、ソース図案は作らない
  name: 'レッドタイガー風 (エクアドル)', kind: 'layered', ref: 'tigerstripe_ec',
  // 実測: node tools/extract-palette.mjs refs/private/tigerstripe_ec.jpg 6 --core=2 --max-edge=600 --median=5 --chroma=3 (残る 2 つは透かしと混色)
  colors: [
    {name: 'ペールグリーン', hex: '#d4e1ad'},
    {name: 'レッド', hex: '#d4717a'},
    {name: 'グリーン', hex: '#779179'},
    {name: 'ブラック', hex: '#646d74'},
  ],
  // 面積比の実測 (Ecuador1.jpg): 淡色 0.09 / 赤 0.10 / 緑 0.37 / 黒 0.44。cover は後の版に覆われる分を含む
  flat:true, plan:8, minFrag:4, rippleSize:[40,26], order:[1,0],
  patches:[{color:2, size:[400,200], cover:1, zone:0}],
  marks:[
    {color:1, ripple:.8, round:.6, cover:.16, resize:[.6,1.3], hair:true, fine:3.5, avoid:1, twin:{color:0}, bare:{w:.5, vary:2.5, shift:[-2,-3]}, draw:[
      {ink:'plume', n:26, span:[130,300], thick:[40,100], angle:[-.3,.2], slant:[.05,.5], fan:1.1, curl:1, n0:[9,17], len:[50,120], r:[4,14], fine:[.5,2.5,6], gap:170, tries:20}]},
    {color:3, ripple:2, round:1, cover:.43, resize:[.6,1.3], draw:[
      {ink:'tiger', n:15, len:[300,680], r:[22,42], slope:[-.14,.28], wave:[14,34], tufts:7, claw:[35,90,5,11], fork:4, gap:210, tries:24},
      {ink:'tiger', n:12, len:[110,240], r:[14,26], slope:[-.3,.3], wave:[4,14], tufts:4, claw:[25,60,4,8], fork:3, gap:150, tries:24}]},
  ],
};

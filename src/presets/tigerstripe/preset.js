export default {
  // タイガーストライプ (ベトナム戦争期、1960 年代〜)。実物の特徴と、それを担う版:
  //   - 黒い縞が横へ緩くうねり、太さを変えながら先を長く細らせる。斜めの枝が隣の縞へ伸びて噛み合う → tiger と fork
  //   - 黒縞の縁と両端に、流れの向きへ寝た爪がまとまって生える。識別の核 → tiger の tufts。
  //     爪は 1 群の中で向きがそろい、群と群の間は滑らか。全周へ均等に植えるとムカデに見える
  //   - 縞の間の緑には、カーキの筆跡と淡い細線が斜めに束になり、束の中で少しずつ扇形に開く → plume と twin
  //   - 黒縞とカーキの筆跡の片側だけに、淡い線が細くのぞく → bare。base の淡色を抜き、shift で片側へ寄せる
  // 参照は、米陸軍州兵が撮影した写真 (パブリックドメイン。colors.json の source)。図案はソース図案を持たず、すべて計算で描く。
  // 写真はピントが甘く袖の一部しか写らないので、縞の長さと面積比は南ベトナムの柄を写したエクアドルの布 (Camopedia、権利表記なし) との目視比較で決めた
  name: 'タイガーストライプ風', kind: 'layered', ref: 'tigerstripe',
  // 実測: 写真は布の一部で明暗差が大きく、k-means では緑の明部と暗部が 2 色に割れる。日の当たる所から色ごとに選んだ範囲の中央値を平均した
  //   node tools/extract-palette.mjs refs/private/tigerstripe.jpg 1 --max-edge=430 --crop=X,Y,W,H
  //   ライトカーキ 52,66,12,6 / 200,207,10,5 / 66,222,8,8、カーキ 37,236,8,10、グリーン 87,163,10,8 / 110,45,14,8 / 10,340,14,10、ブラック 120,95,30,20
  colors: [
    {name:'ライトカーキ', hex:'#ada595'},
    {name:'カーキ',     hex:'#6f6350'},
    {name:'グリーン',    hex:'#626f53'},
    {name:'ブラック',    hex:'#2c2d2f'},
  ],
  // cover は後の版に覆われる分を含む。黒 0.45 はエクアドルの布の 0.45〜0.5 に合わせた。
  // order: 刷り順は筆跡が先、配置は黒が先。筆跡を黒の無い所へ寄せる (avoid) ため
  flat:true, plan:8, minFrag:4, rippleSize:[40,26], order:[1,0],
  patches:[{color:2, size:[400,200], cover:1, zone:0}],
  marks:[
    {color:1, ripple:.8, round:.6, cover:.21, resize:[.6,1.3], hair:true, fine:3.5, avoid:1, twin:{color:0}, bare:{w:1, vary:2.5, shift:[-2,-4]}, draw:[
      {ink:'plume', n:11, span:[220,460], thick:[50,130], angle:[-.25,.25], slant:[.1,.6], fan:.9, curl:.9, n0:[14,24], len:[70,170], r:[4,15], fine:[.45,2.5,6], gap:250, tries:20}]},
    {color:3, ripple:1.6, round:1, cover:.44, resize:[.6,1.3], bare:{w:1, vary:3.5, shift:[2,4]}, draw:[
      {ink:'tiger', n:9, len:[520,1200], r:[26,50], slope:[-.12,.2], wave:[12,40], tufts:9, claw:[45,125,6,13], fork:2, gap:300, tries:24}]},
  ],
};

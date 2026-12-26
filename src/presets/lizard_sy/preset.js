export default {
  // シリア軍のエリート部隊 (空挺・コマンド) が着た赤いリザード。実物の特徴 (参照の一辺 600px を 4 色に色分けして測った値):
  //   - 赤と緑の太い刷毛縞が横に流れる。紡錘形で、途中で太さが変わり、ゆるく上へ膨らむ弧を描く
  //   - 緑の縁と端は、縞の流れと平行な短い棒 (長さ 15〜40px・太さ 6px 前後) の列に崩れる。赤は粒が寄り集まって崩れ、隙間に下の色が覗く
  //     → 1 本を「背骨 + 太さの変わる胴 + 背骨に沿う棒の列」で描く (swath)
  //   - 2 色が重なった所は暗い赤茶になり、赤と同じかそれ以上の面積を占める → 半透明の版 (overprint)
  // lizard (TAP47) の配色替えにはしない。縞がずっと太く、棒の列も TAP47 の櫛状の刷毛目と形が違う。
  // m64pt の broom は毛がすべて真下を向くので、弧に沿って曲がる縞の掠れを作れない。
  // 実物には縞が横向きの布と縦向きの布がある。Camopedia と ICUS が主流とする横向きに合わせる。
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'レッドリザード風 (シリア)', kind:'layered', ref:'lizard_sy',
  // 実測: node tools/extract-palette.mjs refs/private/lizard_sy.jpg 4 --core=2 --max-edge=600 --median=7 --chroma=3
  // (refs/private/lizard_sy.jpg は Camopedia の Syria2.jpg、横縞の布)
  // 布ごとの色差が大きい (赤は赤紫寄り〜朱色寄り、緑は灰緑〜草色)。横縞の布の値を採る
  colors:[{name:'グレー', hex:'#ccc9bf'}, {name:'レッド', hex:'#e34e64'}, {name:'グリーン', hex:'#536761'}, {name:'ダークレッドブラウン', hex:'#7e4654'}],
  flat:true, iso:true, plan:8, minFrag:14, rippleSize:[46,28],
  // 面積比の実測 (透かしの帯を除く): 地 0.17 / 赤 0.25 / 緑 0.18 / 重なり 0.40。cover はそれぞれ重なりを含む。
  // 赤い版は参照 3 枚とも 0.64 前後でそろい、緑の版は 0.43〜0.60 とばらつく
  overprint:[[1, 2, 3]],
  patches:[],
  // 版ごとに、太い縞と、その間を埋める細い縞の 2 種。面積は縞ごとの拡大縮小 (resize) で合わせる
  // (輪郭の太らせで合わせると、棒の隙間が埋まる)
  marks:[
    {color:2, ripple:1.8, round:2, cover:.565, resize:[.75,1.3,.03], draw:[
      {ink:'swath', n:7.5, len:[480,1000], r:[44,80], slope:[-.3,.3], bow:[-.03,.12], tail:[.14,.36,.65], side:[4,9,.8], rod:{r:[4.6,6.2], len:[34,88], gap:[10,22]}, pitch:3.2, fan:.22, gap:380, tries:14, force:true},
      {ink:'swath', n:4, len:[260,560], r:[14,30], slope:[-.3,.3], bow:[-.03,.12], tail:[.2,.4,.7], side:[2,5,.8], rod:{r:[4.6,6.2], len:[30,76], gap:[10,22]}, pitch:3.2, fan:.15, gap:380, tries:14, force:true}]},
    {color:1, ripple:4, round:2, cover:.645, resize:[.75,1.3,.03], draw:[
      {ink:'swath', n:7.5, len:[560,1100], r:[50,90], slope:[-.3,.3], bow:[-.03,.12], tail:[.08,.22,.7], side:[1,4,.75], rod:{r:[5.5,8.5], len:[8,34], gap:[3,14]}, pitch:2, fan:.3, gap:380, tries:14, force:true},
      {ink:'swath', n:4, len:[220,480], r:[16,34], slope:[-.35,.35], bow:[-.03,.12], tail:[.15,.35,.8], side:[1,3,.6], rod:{r:[5,8], len:[8,30], gap:[3,14]}, pitch:2, fan:.3, gap:380, tries:14, force:true}]},
  ],
};

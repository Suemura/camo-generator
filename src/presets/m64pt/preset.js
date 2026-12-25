export default {
  // ポルトガル軍の縦リザード (M1964、通称 M1963)。実物の特徴 (参照の一辺 600px を 4 色に色分けして測った値):
  //   - 赤褐色と緑の筆跡が縦に走り、赤褐色を中心に右下がりの太い帯も横切る。どちらも毛の筋はほぼ真下を向き、
  //     帯の掠れも縦に垂れる → 平筆を下へ引いた跡 (broom)。縦の縞と斜めの帯は、筆の幅と上端の傾きだけで描き分ける
  //   - 縁は、引き始めが滑らかで、引き終わりと片側の横縁だけが細い指と短い線に割れる → broom の fray / dash / fringe
  //   - 2 色が重なった所は暗い茶になり、下の縞の形が透けて見える → 半透明の版 (overprint)
  // 太さ: 地の幅 52px、赤褐色 102px、緑 71px (横方向の長さの加重中央値)。TAP47 (lizard) を 90 度回すと、この 1/2〜1/3 で細かすぎる。
  // 半分のスケールにすると太さは近づくが、ソースの拡大で輪郭が階段になり、毛の向きも縞と一緒に曲がる。
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'M1964 縦リザード風 (ポルトガル)', kind:'layered', ref:'m64pt',
  // 実測: node tools/extract-palette.mjs refs/private/m64pt.jpg 4 --core=2 --max-edge=600 --median=7 --chroma=3
  // (中央の透かしの帯 y 281〜320 を除いた版ごとの中央値とは、どの色も RGB 各 3 以内で一致する)。
  // 文献では地は「ペールグリーン」だが、参照の布は黄みの砂色なので実測に従う
  colors:[{name:'サンド', hex:'#dbc38f'}, {name:'レッドブラウン', hex:'#935f58'}, {name:'グリーン', hex:'#7d7662'}, {name:'ダークブラウン', hex:'#71544c'}],
  flat:true, iso:true, minFrag:16, rippleSize:[60,60],
  // 面積比の実測 (透かしの帯を除く): 地 0.31 / 赤褐色 0.19 / 緑 0.24 / 重なり 0.26。cover はそれぞれ重なりを含む
  overprint:[[1, 2, 3]],
  patches:[],
  marks:[
    {color:2, ripple:2, round:2, cover:.5, draw:[
      {ink:'broom', n:4, wide:[110,230], len:[520,900], slant:[-1.1,1.3], r:[6,7.5], fray:[.15,.4], taper:.35, dash:.68, slit:3, fringe:.55, gap:380, tries:30},
      {ink:'broom', n:2.1, wide:[380,560], len:[170,290], slant:[.35,.75], r:[6,7.5], fray:[.3,.65], taper:.7, dash:.68, slit:3, fringe:.3, gap:420, tries:30}]},
    {color:1, ripple:2, round:2, cover:.453, draw:[
      {ink:'broom', n:2.6, wide:[420,640], len:[220,380], slant:[.4,.9], r:[6,7.5], fray:[.3,.65], taper:.7, dash:.68, slit:4, fringe:.55, gap:420, tries:30},
      {ink:'broom', n:2.8, wide:[120,240], len:[450,800], slant:[-1.1,1.3], r:[6,7.5], fray:[.15,.4], taper:.35, dash:.68, slit:3, fringe:.55, gap:380, tries:30}]},
  ],
};

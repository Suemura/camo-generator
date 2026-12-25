export default {
  // ロシアの Flora (非公式の呼び名は VSR-98、通称 Arbuz = スイカ)。実物の特徴 (参照の一辺 600px を縦横に走査した値を含む):
  //   - 黄緑の地に、暗緑が横へ長く流れる。先が細く、同じ側へ指のように分かれる → 筆の運び sweep と、こぶのある太筆 brush
  //   - 赤褐色は短い横棒が段違いに積み重なった塊で、左右へ指を出す → clod。斜めに走る帯が塊の間をつなぐ → sweep
  //   - 赤褐色の塊の中にも暗緑の島が見え、刷り順を一方に決められない → 赤褐色の後に小さい暗緑をもう一度置く
  //   - 赤褐色の境目は、暗緑と接する所と地に接する所がほぼ半々 → beside で暗緑に掛かる位置を選ぶ
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'フローラ風 (ロシア 1998)', kind:'layered', ref:'flora98',
  // 実測: 中央の透かしの帯 (y 284〜325) を除いた参照に対して
  //   node tools/extract-palette.mjs <除いた参照> 3 --core=3 --max-edge=600 --median=7 --chroma=3
  // (前処理なしでは織り目の明暗で割れ、緑と赤褐色が混ざる)
  colors:[{name:'イエローグリーン', hex:'#acb47a'}, {name:'ダークグリーン', hex:'#708073'}, {name:'レッドブラウン', hex:'#978171'}],
  // 面積比の実測: 地 0.43 / 暗緑 0.34 / 赤褐色 0.23。水平に近い境界は垂直に近い境界の 2.0 倍。
  // cover は後の版に覆われる分を含む。minFrag は筆どうしの隙間に残る地の小さい穴 (参照には無い) を消す大きさ
  flat:true, plan:8, minFrag:500, rippleSize:[56,38],
  patches:[],
  marks:[
    {color:1, ripple:11, round:7, cover:.385, draw:[
      {ink:'sweep', n:4.4, len:[420,700], r:[34,60], angle:[-.25,.3], bend:.5, wave:.35, fork:1.8, spread:.6, gap:330, tries:30},
      {ink:'brush', n:3.8, len:[300,540], r:[20,38], slope:[-.3,.3], lobes:1.2, branch:1.2, gap:330, tries:30}]},
    {color:2, ripple:11, round:7, cover:.245, draw:[
      {ink:'clod', n:3.4, len:[160,310], r:[22,40], k:[3,6], sat:[0,0], gap:420, tries:30, beside:0},
      {ink:'sweep', n:2.8, len:[230,400], r:[24,38], angle:[.1,.7], bend:.5, wave:.35, fork:1.8, spread:.6, gap:330, tries:30, beside:0}]},
    {color:1, ripple:11, round:7, cover:.07, draw:[
      {ink:'brush', n:4.5, len:[120,280], r:[16,32], slope:[-.3,.3], lobes:1.2, branch:1.2, gap:460, tries:30}]},
  ],
};

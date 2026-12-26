// 版の縁に並ぶ歯。4 つの版で共通。参照では、歯は間隔 8〜16px、長さ 10〜35px、根元の幅 5〜10px (1px = 2.13 du)。
// 実物は隣り合う 2 色が互いに歯を差し込むように見えるので、切れ込みも歯と同じくらいの長さにする (notch)。
// これ以上長くすると、口が隣の歯で塞がり、塊の内側に細い穴が残る
const FLAME = {pitch:[16,32], len:[20,68], width:[9,20], notch:1, curl:1.9, fork:.35};

export default {
  // 西ドイツの Sägezahnmuster (鋸歯柄)。1976 年の比較試験 (Truppenversuch 76) で試された 5 図案の 1 つで、不採用。
  // 実物の特徴と、それを担う仕組み:
  //   - 大きな塊の縁の全周から、炎や草の葉のように曲がって尖った歯が出る。長さ・向き・間隔は不揃いで、先が 2 股のものもある → flame
  //   - 塊の内部は平塗りで、掠れも斑点も無い → flat。隙間に残る細かい切れ端は minFrag で消す
  //   - 5 色が大きな面で画面を埋める。どの色も幅 50px 前後の太い腕を持つ → 太い limb を少数だけ置き、暗い灰を地にする
  // saw (TAZ 90) は歯が縦にしか伸びない。frill (Flächentarn) は縁が丸い粒になる。どちらでもこの縁は出ない。
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う。寸法は参照の一辺 (480px) を ×1 の 512px とみなす
  name:'ゼーゲツァーン風 (西ドイツ 1976 年試験)', kind:'layered', ref:'saegezahn76',
  // 実測: node tools/extract-palette.mjs refs/private/saegezahn76.jpg 6 --core --max-edge=600 --median=5 --chroma=2
  // 6 色目は中央の透かしの黄 (#fbfa16) なので除く
  colors:[{name:'ダークグレー', hex:'#646865'}, {name:'グレーグリーン', hex:'#92968f'}, {name:'ライトグリーン', hex:'#879973'}, {name:'ネイビー', hex:'#404b66'}, {name:'レッドブラウン', hex:'#886d6e'}],
  // 面積比の実測 (照明むらを平らにし、透かしを除いて上の 5 色に割り当て): 暗い灰 0.29 / 灰緑 0.17 / 明るい緑 0.32 / 紺 0.15 / 赤茶 0.08。
  // 色の境目のぼけは暗い灰に数えられるので、暗い灰は実際より少し多い。cover は、上に載る色に覆われる分と歯で増える分を見込んだ値
  flat:true, iso:true, plan:6, minFrag:150, rippleSize:[70,60],
  patches:[],
  marks:[
    {color:1, ripple:5, round:12, cover:.265, flame:FLAME, draw:[
      {ink:'limb', n:4, len:[260,480], r:[55,85], bend:.7, end:.7, lobes:1.6, arms:.8, armR:[.6,.9], gap:420, tries:20}]},
    // 緑は灰緑を避けて隣に置く。独立に散らすと灰緑の大半が隠れ、細い切れ端だけが残る
    {color:2, avoid:0, ripple:5, round:12, cover:.36, flame:FLAME, draw:[
      {ink:'limb', n:3, len:[380,700], r:[60,90], bend:.7, end:.7, lobes:1.6, arms:1.6, armR:[.6,1], gap:460, tries:24}]},
    {color:3, ripple:5, round:12, cover:.125, flame:FLAME, draw:[
      {ink:'limb', n:2, len:[220,420], r:[55,90], bend:.6, end:.7, lobes:1.6, arms:.8, armR:[.6,.9], gap:560, tries:24}]},
    {color:4, avoid:2, ripple:5, round:12, cover:.062, flame:FLAME, draw:[
      {ink:'limb', n:1.1, len:[260,460], r:[42,62], bend:.6, end:.7, lobes:1.6, arms:.8, armR:[.6,.9], gap:600, tries:24}]},
  ],
};

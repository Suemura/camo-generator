export default {
  // ソ連の迷彩服 MKK (1938)、通称アメーバ。カーキ地に赤褐色 1 色の版。実物の特徴:
  //   - 1 色の非常に大きな塊が、広い無地の上に離れて並ぶ → 縁どうしの間隔を見て置く (clear)
  //   - 塊は太い胴から、先の丸い突起が 7 本前後、全周へ伸びる。突起の間は奥の丸い深い湾 → amoeba と round
  //   - 縁は滑らかで、細かい揺れや小片は無い → ripple 0
  // 参照は権利表記の無い布地写真 (Camopedia) なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'MKK アメーバ風 (ソ連 1938)', kind:'layered', ref:'mkk38',
  // 実測: 中央の透かしの帯 (y 280〜325) を除いた参照に対して
  //   node tools/extract-palette.mjs <除いた参照> 2 --core=3 --median=7 --chroma=3 --max-edge=600
  colors:[{name:'カーキ', hex:'#bea164'}, {name:'レッドブラウン', hex:'#8f6f5d'}],
  // 赤褐色の面積比の実測は、参照 0.37 と別の布の写真 (Commons の Amyoba camo.jpg) 0.29。どちらも塊 1〜2 個しか写らないので間を採る。
  // 参照は塊 1 個の接写なので寸法は写真のまま使わず、着用写真で背や胸に並ぶ数 (横に 2 個ほど) から、1 辺に 2 個と決めた
  flat:true, iso:true, plan:8, minFrag:300,
  patches:[],
  marks:[
    {color:1, ripple:0, round:12, cover:.32, resize:[.4,1.25], draw:[
      {ink:'amoeba', n:3.8, len:[110,200], r:[66,86], bend:1.4, step:110, arm:[42,74], head:[38,53], bay:16, fork:.12, gap:480, tries:80, clear:12}]},
  ],
};

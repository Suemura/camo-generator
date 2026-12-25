// ワインリーフの大きな葉。n は枚数
const WINE_LEAF = (n, len=[330,460]) => ({ink:'blade', n, len, wide:[.7,.95], side:[3,4], vary:.45, tilt:[.05,.85], rib:[.5,.8], teeth:[{r:[6,15], step:2.3, out:[-.45,.3]}], gap:420, tries:40});

export default {
  // 米海兵隊の 1953 年型シェルターハーフと 1959 年型ヘルメットカバーの、葉の面。裏の雲の面は mitchell53。
  // 実物の特徴 (参照の一辺 600px を色分けして測った値) と、それを担う仕組み:
  //   - 切れ込みのある大きな葉が、縦から斜め 45 度ほどの向きで散る。全形の見える葉は長さ約 290px、幅約 200px。
  //     縁には大小の丸い歯が並ぶ → 筆致 blade の裂片と teeth
  //   - どの葉も、葉脈は中央の 1 本だけ。側脈は無い。太さは 4px 前後で、色は葉の色ごとに決まる
  //     (オリーブの葉に青緑、青緑の葉に赤茶、茶の葉に黄緑) → 版の vein。黄緑は独立した色とせず、オリーブで刷る
  //   - 小さいオレンジの葉が、茶の葉に少し重なって載る。葉脈は見えない → beside
  //   - 赤茶の小枝が地に走り、葉の下へ潜る。根元が太く、先は細い → 筆致 twig を最初に刷る
  // オリーブと青緑の上下は場所で入れ替わるので、オリーブを青緑の前後 2 回に分けて刷る
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'ワインリーフ風 (米海兵隊 1953 リーフ面)', kind:'layered', ref:'wineleaf53',
  // 実測: 2 つの緑は色が近く、照明のむらで k-means が明暗に割るので、参照を 9px のメディアンでならし、色ごとに選んだ点の Lab 値
  // (色度 2.5 倍) に最も近い版へ画素を分け、緑は葉 1 枚ごとに葉脈の色でどちらかに決めた。輪郭から 5px 以上内側
  // (細い赤茶だけ 2px) の中央値を採った (中央の透かしの帯 y 278〜325 を除く)
  colors:[{name:'ペールグリーン', hex:'#93966b'}, {name:'オリーブグリーン', hex:'#717e53'}, {name:'ブルーグリーン', hex:'#677b5b'}, {name:'ダークブラウン', hex:'#6d6f53'}, {name:'オレンジ', hex:'#a97e44'}, {name:'レッドブラウン', hex:'#926a5a'}],
  // 面積比の実測: 地 0.28 / オリーブ 0.27 / 青緑 0.25 / 茶 0.14 / オレンジ 0.04 / 赤茶 0.02。cover は後の版に覆われる分を含む
  flat:true, iso:true, plan:8, minFrag:120,
  patches:[],
  marks:[
    {color:5, ripple:0, round:0, cover:.045, resize:[.8,1.25], hair:true, draw:[
      {ink:'twig', n:2.6, len:[330,460], r:[9,13], fork:.4, gap:600, tries:30}]},
    {color:1, ripple:0, round:2, cover:.18, resize:[.85,1.2], avoid:0, vein:{color:2, r:3.4}, draw:[WINE_LEAF(2.2)]},
    {color:3, ripple:0, round:2, cover:.31, resize:[.85,1.2], avoid:[0,1], vein:{color:1, r:3.4}, draw:[WINE_LEAF(3.6, [270,380])]},
    {color:4, ripple:0, round:2, cover:.055, resize:[.85,1.2], avoid:0, draw:[
      {ink:'blade', n:2.2, len:[180,225], wide:[.75,.95], side:[2,3], vary:.45, tilt:[0,.8], teeth:[{r:[4,9], step:2.3, out:[-.45,.3]}], gap:700, tries:40, beside:2}]},
    {color:2, ripple:0, round:2, cover:.26, resize:[.85,1.2], avoid:[0,3,4], vein:{color:5, r:2.4}, draw:[WINE_LEAF(3.4)]},
    {color:1, ripple:0, round:2, cover:.17, resize:[.85,1.2], avoid:[0,1,3,4], vein:{color:2, r:3.4}, draw:[WINE_LEAF(2)]},
  ],
};

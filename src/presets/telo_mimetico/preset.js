// テロ・ミメティコ風 (イタリア M1929)。階調の無い 3 色で、輪郭が滑らかな大きい塊が右上がりに流れる。
// 識別点: 枝先・舌先が丸く、M81 のような細かいギザギザが無い / 緑の大面積へ茶の細い腕が伸びる /
// サンドは大きな島としてほぼ茶の側に乗る。寸法は du で、参照 1 辺 (1000px) = 約 700 du (画面に約 1.5 倍の範囲) に合わせた
export default {
  name:'テロ・ミメティコ風 (イタリア)', kind:'layered', ref:'telo_mimetico',
  // 実測: node tools/extract-palette.mjs refs/private/telo_mimetico.jpg 3 --core --max-edge=1000
  // 参照は戦時型の布から描き起こした平塗りのスウォッチ。面積比は茶 0.37 / 緑 0.50 / サンド 0.13
  colors:[{name:'ブラウン', hex:'#7d5a46'}, {name:'グリーン', hex:'#8d8970'}, {name:'サンド', hex:'#9c8448'}],
  flat:true, minFrag:900,
  patches:[],
  // 茶の地に緑とサンドを置き、最後に茶の腕を刷る。緑とサンドを同じ茶の上で互いに避けさせると、
  // 「サンドの島を茶が囲む」配置になる。cover は後の版に覆われる分を含む
  marks:[
    {color:1, ripple:3, round:16, cover:.61, draw:[
      {ink:'brush', n:2.8, len:[560,860], r:[70,110], slope:[-.4,-.1], branch:1, lobes:.5, gap:480},
      {ink:'brush', n:1.4, len:[260,420], r:[34,56], slope:[-.5,-.1], lobes:.5, gap:330}]},
    {color:2, ripple:3, round:10, cover:.135, avoid:0, draw:[
      {ink:'brush', n:3.5, len:[240,360], r:[50,70], slope:[-.5,-.05], lobes:.45, gap:460}]},
    {color:0, ripple:3, round:10, cover:.13, avoid:1, draw:[
      {ink:'brush', n:3.6, len:[280,480], r:[19,40], slope:[-.6,-.1], branch:.9, lobes:.4, gap:480}]},
  ],
};

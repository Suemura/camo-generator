export default {
  name:'陸自迷彩 1 型風', kind:'layered', ref:'jgsdf1',
  // 対象は後期の布 (Camopedia の 2nd)。初期の布は柄どうしの間に必ず地色の線が入り、形も違う。
  // 後期の布は柄がじかに接する所が多く、地色の細い線は途切れ途切れに残る (halo)。
  // 実測: refs/private/jgsdf1_3.jpg (Camopedia の Japan_comp3.jpg) の後期側から、透かしと文字を除いた 3 区画
  // (x 435〜799、y 0〜269 / 335〜479 / 515〜598) を縦につなぎ、
  // node tools/extract-palette.mjs <つないだ画像> 4 --core=2 --max-edge=700 --median=5 --chroma=3
  // jgsdf1.jpg (透かしを除く) の同じ測り方は 9b9f9d / 42605b / 6a5053 / 4f4c4a。全体に暗く、地の緑みも出ないので使わない。
  // 暗色は収集家の呼び名がマホガニーブラウンだが、どちらの写真でもほぼ無彩色なので、実測値に合う名前にする
  // 面積比 (jgsdf1.jpg と上の画像の平均): 地 0.38 / 緑 0.21 / 赤茶 0.145 / チャコール 0.27
  colors:[{name:'ペールグレーグリーン', hex:'#b2b6ad'}, {name:'グリーン', hex:'#546d66'}, {name:'レッドブラウン', hex:'#7b564f'}, {name:'チャコールグレー', hex:'#515150'}],
  flat:true, plan:8, minFrag:220, rippleSize:[62,50],
  patches:[],
  // 版ごとに「太い胴から腕が出る塊」と「曲がった帯」を混ぜる。塊だけでは同じ形の繰り返しに見え、帯だけでは広い面が出ない。
  // 後の版は先の版を避けて置く (avoid)。重ねると腕が他の色の塊を横切り、縁を接して並ぶ実物の配置にならない。
  // チャコールを最後に刷るのは、腕の間に緑や赤茶が挟まって見える実物に合わせるため
  marks:[
    {color:1, ripple:7, round:3, cover:.275, draw:[
      {ink:'fang', n:3.8, len:[320,520], r:[32,58], arms:[2,4], slope:[-.35,.35], steep:.3, fork:.35, body:.5, hook:1, gap:420},
      {ink:'fang', n:4.6, len:[280,480], r:[20,36], arms:[2,3], slope:[-.4,.4], steep:.2, fork:.3, body:.85, hook:1.5, gap:380}]},
    {color:2, ripple:7, round:3, cover:.185, halo:6, avoid:0, draw:[
      {ink:'fang', n:3.4, len:[280,460], r:[36,60], arms:[2,4], slope:[-.35,.35], steep:.2, fork:.25, body:.5, hook:1, gap:420, tries:40},
      {ink:'fang', n:3.4, len:[160,340], r:[18,32], arms:[1,3], slope:[-.4,.4], body:.8, hook:1.2, gap:380, tries:40}]},
    {color:3, ripple:7, round:3, cover:.265, halo:6, avoid:[0,1], draw:[
      {ink:'fang', n:3.6, len:[320,500], r:[46,76], arms:[3,4], slope:[-.3,.3], steep:.3, fork:.2, body:.45, hook:1, gap:420, tries:60},
      {ink:'fang', n:3.4, len:[260,440], r:[24,40], arms:[2,3], slope:[-.4,.4], steep:.2, fork:.2, body:.85, hook:1.5, gap:380, tries:60}]},
  ],
};

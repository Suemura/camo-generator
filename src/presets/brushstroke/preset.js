export default {
  // ローデシアン・ブラッシュストローク (1965〜1980)。実物の特徴と、それを担う部品:
  //   - 茶と緑の大きな面。縁は滑らかで、太さを変えながら曲がる → rake の塊
  //   - 面の端が、1 本ずつ離れた長い毛先に割れる。毛先は平行に曲がり、間に地が広く見える。識別の核 → rake の comb
  //   - 塊から離れて平行に走る毛の束が、別の色の面を横切る → stray
  //   - 緑の版は茶の上に重ね刷りされ、毛先が面を横切る所まで暗いオリーブになる → overprint
  // 参照は権利表記の無い布の写真 2 枚 (Camopedia の Rhodesia1.jpg / Rhodesia4.jpg) なので、目視比較と実測にだけ使い、ソース図案は作らない
  name: 'ローデシアン・ブラッシュストローク風', kind: 'layered', ref: 'brushstroke',
  // 実測: 2 枚を同じ条件で測り、色ごとに平均した (残る 2 つは透かしと混色)。サンドは 2 枚目で明暗の 2 つに割れるので、画素数で重み付けした
  //   node tools/extract-palette.mjs refs/private/brushstroke.jpg 6 --core=2 --max-edge=700 --median=5 --chroma=2
  colors: [
    {name:'サンド',         hex:'#d1bb98'},
    {name:'グリーン',       hex:'#617956'},
    {name:'ブラウン',       hex:'#88544d'},
    {name:'ダークオリーブ', hex:'#57604a'},
  ],
  // 面積比の実測 (2 枚の平均): サンド 0.25 / グリーン 0.30 / ブラウン 0.27 / 重なり 0.18。cover は重なりを含む。
  // 寸法: 参照の一辺 (1 着の背中の半分ほど) が 1 画面 (512px・scale 1.0) に入る大きさ
  flat:true, iso:true, plan:8, minFrag:4, rippleSize:[150,120],
  // グリーンをブラウンに重ね刷りした所を、独立した 4 色目にする。この色が無いと「茶色い迷彩」に見える
  overprint:[[2,1,3]],
  patches:[],
  marks:[
    {color:2, ripple:2, round:1, cover:.46, resize:[.4,1.3], hair:true, fine:4, draw:[
      {ink:'rake', n:3, len:[380,760], r:[75,125], angle:[-1.1,.4], bend:1.1, comb:[230,430], hairs:[5,9.5], pitch:23, both:.4, stray:.4, gap:520, tries:24}]},
    {color:1, ripple:2, round:1, cover:.47, resize:[.4,1.3], hair:true, fine:4, draw:[
      {ink:'rake', n:3, len:[360,700], r:[70,120], angle:[-1.2,.2], bend:1.1, comb:[260,500], hairs:[5,10], pitch:23, both:.7, stray:.8, gap:520, tries:24, beside:0, lap:.02}]},
  ],
};

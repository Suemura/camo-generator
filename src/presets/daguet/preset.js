export default {
  // フランスの砂漠迷彩 (通称ダゲ)。CCE の砂漠版とされるが、CCE の枝状の黒にあたる版が無く、形も大きいので、CCE の図案 (cce) は使わない。
  // 実物の特徴 (数値は Commons の図 daguet3.png の実測。布の写真 daguet.jpg と同じ形が写っていて、それより広い範囲が見える):
  //   - 3 色。明るいベージュが半分以上を占め、何も無い広い帯が残る。面積比 0.56 / 0.18 / 0.26
  //   - 暗いベージュと茶は、画面の幅を超える横長の帯。水平に近い境目が垂直に近い境目の 1.9 倍ある
  //     → 長い brush と、先の細る sweep を、傾きを抑えて重ねる
  //   - 茶の縁の 4 割強は暗いベージュに接し、2 色の帯が上下に寄り添う → beside。ただし帯の端で重なることが多く、接する割合は 3 割前後にとどまる
  //   - 帯の縁に、くちばし形の明るい抜きが食い込む → 帯の後に、地色の短い sweep を縁へ寄せて刷る
  //   - 縁は細かく波打つが、枝も掠れも無い → 小さい rippleSize と弱い丸め
  // 横長のノイズの面 (patches) では作れない。タイルの幅に 2 周期を下回る横の波長を入れられず、帯が縦へ太って塊になる。
  // 寸法は、布の写真 (daguet.jpg) の一辺を ×1 の約 300px とみなす。写真どおりの倍率では帯が 2〜3 本しか入らない
  name:'ダゲ風 (フランス)', kind:'layered', ref:'daguet',
  // 実測: node tools/extract-palette.mjs refs/private/daguet3.png 3 --core=2
  // 布の写真は橙か灰に色が被るので、「公式の色」と説明された Commons の図 (CC0) で測った。茶は着用写真 (#5d3f37) とも近い
  colors:[{name:'ライトベージュ', hex:'#d3b18e'}, {name:'ダークベージュ', hex:'#a29275'}, {name:'ブラウン', hex:'#5b3d3a'}],
  flat:true, iso:true, plan:8, minFrag:900, rippleSize:[44,32],
  patches:[],
  marks:[
    {color:1, ripple:10, round:3, cover:.275, draw:[
      {ink:'brush', n:1.4, len:[840,1140], r:[62,92], slope:[-.06,.06], bow:.06, lobes:.7, gap:560, tries:60},
      {ink:'sweep', n:.8, len:[520,820], r:[74,104], angle:[-.1,.1], bend:.35, wave:.2, fork:.6, spread:.6, gap:560, tries:60}]},
    {color:0, ripple:10, round:3, cover:.035, draw:[
      {ink:'sweep', n:1.8, len:[150,260], r:[32,50], angle:[-.25,.25], bend:.5, wave:.4, fork:.8, spread:.9, gap:400, tries:80, beside:0}]},
    {color:2, ripple:10, round:3, cover:.285, draw:[
      {ink:'sweep', n:1.6, len:[620,920], r:[66,98], angle:[-.12,.12], bend:.4, wave:.2, fork:1, spread:.6, gap:560, tries:60, beside:0},
      {ink:'brush', n:1.5, len:[760,1080], r:[46,76], slope:[-.1,.1], bow:.12, lobes:.5, gap:560, tries:60, beside:0}]},
    {color:0, ripple:10, round:3, cover:.035, draw:[
      {ink:'sweep', n:2, len:[150,260], r:[34,52], angle:[-.25,.25], bend:.5, wave:.4, fork:.8, spread:.9, gap:400, tries:80, beside:2}]},
  ],
};

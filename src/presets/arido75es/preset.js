export default {
  // スペイン領サハラの砂漠用 (árido)。m59es と同じ「アメーバ」系統だが、版は別物: 2 枚の参照の版ごとの形を、縮尺 0.5〜2・90° ごとの回転・裏返し・
  // 平行移動で総当たりに重ねても、一致度は無関係な向きと差が無い。図案を共有せず、刷り重ねの作り方だけを m59es に倣う。
  // 実物の特徴 (参照の一辺 600px を色分けして測った値。1px = 1.7 du):
  //   - 黄色は最上層の飛沫ではなく、最初に刷った版に見える。赤茶の下では橙、黄土の下では芥子色に透け、赤茶と黄土の輪郭は途切れない
  //     → 黄色を先に置き、後の版を overprint で重ねる。向きの揃った横長の短い線の群れ (長さ 40〜70px) と、大きい塊 (幅 200px まで) の 2 版
  //   - 赤茶と黄土は、太い胴の片側から先の丸い指が 3〜4 本、同じ向きへ並んで出る。指の間は奥の丸い湾 → glove。
  //     赤茶は胴が縦に近く、上下に並ぶとつながる。黄土は胴が横に近く、指が上か下へ長く伸びる → angle を版ごとに変える
  //   - 赤茶の 3 割強が黄色に掛かる → beside で黄色の大きい塊へ寄せる。黄土とは面積どおりの偶然の重なりなので、寄せも避けもしない
  //   - 緑は両端の尖った三日月形で、離れて散る。黄土が上に掛かり、赤茶とはほぼ重ならない → 胴を曲げた fang。赤茶に避けさせる (avoid)
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
  name:'アリド風 (スペイン 1975 年頃)', kind:'layered', ref:'arido75es',
  // 実測: node tools/extract-palette.mjs refs/private/arido75es.jpg 8 --core=2 --max-edge=600 --median=5 --chroma=3 --flatten=250
  // (左右で明るさが違うので平坦化する。しないと地色が 2 つに割れる)。緑と黄土の重なりは狭くて独立しないため、内側だけを
  // k=1 --median=3 --crop=104,46,14,10 で測った。公的な色番号は見つからなかった
  colors:[{name:'サンド', hex:'#fbd7b8'}, {name:'イエロー', hex:'#ffda78'}, {name:'イエローグリーン', hex:'#beb352'},
          {name:'レッドブラウン', hex:'#d27158'}, {name:'オレンジ', hex:'#e18b61'}, {name:'オーカー', hex:'#d09453'},
          {name:'マスタード', hex:'#ddb061'}, {name:'ブリックブラウン', hex:'#c3715b'}, {name:'オリーブオーカー', hex:'#b68f45'}],
  // 面積比の実測 (透かしの範囲を除く): 地 0.42 / 黄 0.07 / 緑 0.08 / 赤茶 0.10 / 橙 0.08 / 黄土 0.11 / 芥子 0.06 / 赤茶+黄土 0.06 / 緑+黄土 0.02。
  // 芥子は輪郭の混色を拾って多めに出ている。cover は後の版に覆われる分を含む
  overprint:[[1, 5, 6], [2, 5, 8], [1, 3, 4], [6, 3, 7], [5, 3, 7], [8, 3, 7]],
  flat:true, iso:true, plan:8, minFrag:45, rippleSize:[90,80],
  patches:[],
  marks:[
    {color:1, ripple:1.5, round:2, cover:.055, draw:[
      {ink:'brush', n:22, len:[50,130], r:[11,16], slope:[-.18,.06], lobes:0, bow:.06, gap:100, clump:1.8, tries:14}]},
    {color:1, ripple:4, round:4, cover:.125, draw:[
      {ink:'brush', n:3.8, len:[190,340], r:[24,38], slope:[-.35,.2], lobes:.9, bow:.12, branch:1, gap:420, tries:20}]},
    {color:2, ripple:3, round:4, cover:.105, draw:[
      {ink:'fang', n:4, len:[180,240], r:[42,56], arms:[0,1], slope:[-.6,.6], steep:.5, body:.7, hook:2.4, gap:420, tries:30}]},
    {color:5, ripple:4, round:8, cover:.24, draw:[
      {ink:'glove', n:2.8, len:[260,420], r:[46,64], angle:[-.6,1.2], bend:.8, finger:[60,200], fr:[19,28], bay:[34,70], lean:.4, drip:.6, gap:560, tries:40}]},
    {color:3, ripple:4, round:8, cover:.24, avoid:2, draw:[
      {ink:'glove', n:2.9, len:[320,520], r:[44,62], angle:[.8,2.3], bend:1.1, finger:[60,160], fr:[18,27], bay:[34,70], lean:.6, drip:.6, gap:560, tries:40, beside:1}]},
  ],
};

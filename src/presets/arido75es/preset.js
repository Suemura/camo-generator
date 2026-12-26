export default {
  // スペイン領サハラの砂漠用 (árido)。m59es と同じ「アメーバ」系統だが、版は別物: 2 枚の参照の版ごとの形を、縮尺 0.5〜2・90° ごとの回転・裏返し・
  // 平行移動で総当たりに重ねても、一致度は無関係な向きと差が無い。図案を共有せず、刷り重ねの作り方だけを m59es に倣う。
  // 実物の特徴 (参照の一辺 600px を色分けして測った値。1px = 1.7 du):
  //   - 黄色は最上層の飛沫ではなく、最初に刷った版に見える。赤茶の下では橙、黄土の下では芥子色に透け、赤茶と黄土の輪郭は途切れない
  //     → 黄色を先に刷り、後の版を overprint で重ねる。向きの揃った横長の短い線の群れと、大きい塊の 2 版
  //   - 黄色の大きい塊は赤茶・黄土の通り道にあり、赤茶の 3 割強が橙になる
  //     → 赤茶と黄土を先に置き (order)、黄色の塊をその下へ寄せる (beside / touch)。刷り順は黄色が先のまま
  //   - 赤茶は、太い胴が小刻みに折れながら縦へ階段状につながる。短く丸い指が両側へ互い違いに、斜めの向きをそろえて出る
  //     → glove を縦長の鎖と短い塊の 2 種類で置く。黄土は胴が横から斜めの、短めの塊
  //   - 緑は幅の広い三日月と三つ又の破片で、先が 2〜3 か所で尖る。黄土が上に掛かり、赤茶とはほぼ重ならない → barb + avoid
  // 寸法は実物の写真の約 0.7 倍にして、scale 1 の 1 枚に鎖と塊が何本も入るようにした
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
  // finest: 塊の太さは 35〜80 du。1 画素が 27 du を超えると、細い所がプレビューの画素に乗ったり外れたりして書き出しとずれる
  flat:true, iso:true, plan:8, finest:27, minFrag:45, rippleSize:[90,80],
  patches:[],
  order:[3, 4, 1, 0, 2],
  marks:[
    {color:1, ripple:1, round:2, cover:.05, draw:[
      {ink:'brush', n:40, len:[36,92], r:[8,11], slope:[-.18,.06], lobes:0, bow:.06, gap:75, clump:1.8, tries:14}]},
    {color:1, ripple:3, round:3, cover:.16, draw:[
      {ink:'brush', n:9, len:[130,240], r:[22,34], slope:[-.35,.2], lobes:1, bow:.12, branch:1, gap:300, tries:60, beside:4, touch:.75},
      {ink:'brush', n:4, len:[130,240], r:[22,34], slope:[-.35,.2], lobes:1, bow:.12, branch:1, gap:300, tries:60, beside:3, touch:.6}]},
    {color:2, ripple:1.5, round:2, cover:.095, avoid:4, draw:[
      {ink:'barb', n:10, len:[150,220], r:[27,38], arc:[1.3,2.5], spur:.6, gap:300, tries:30}]},
    {color:5, ripple:2, round:4, cover:.245, draw:[
      {ink:'glove', n:6.5, len:[200,420], r:[30,42], angle:[-.4,1.2], zig:[.4,1], finger:[.8,1.5], fr:[18,24], bay:[14,26], twin:.25, gap:400, tries:40}]},
    {color:3, ripple:2, round:4, cover:.24, draw:[
      {ink:'glove', n:3.2, len:[420,760], r:[28,41], angle:[1,2.14], zig:[.35,.9], finger:[.9,1.7], fr:[17,22], bay:[16,30], twin:.35, gap:420, tries:40},
      {ink:'glove', n:2, len:[130,260], r:[28,41], angle:[.8,2.3], zig:[.35,.9], finger:[.9,1.7], fr:[17,22], bay:[16,30], twin:.4, gap:420, tries:40}]},
  ],
};

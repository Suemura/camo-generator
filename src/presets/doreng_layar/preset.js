// ドレン・ラヤル (インドネシア海軍、2011〜) の暗い配色。実物の特徴 (参照の面積比: 灰 35 / 濃紺 28 / 黒 23 / 灰白 15%):
//   - 極端に横長の帯が水平に重なり、縁が細かい縦のぎざぎざに崩れる → 細かいセルの成長で elongX を大きくし、rough で縁を崩す
//   - 灰白は短めの帯で、どの色の上にも載る → 最後に成長させる。実物では軍艦の側面の形をしているが、その形は再現しない
// 明るい配色もあるが、2 枚の布を重ねても図案が一致しなかったので、色替えとしては足していない
export default {
  name:'ドレン・ラヤル (インドネシア海軍)', kind:'growth', ref:'doreng_layar',
  cell:2, growDither:0, sizeByWidth:true,
  layers:[
    {color:1, ratio:.46, eat:[0], brush:2, min:.012, max:.045, compact:1.2, drift:1, elongX:16, jitter:1, wander:.2, rough:{amp:3, w:6, h:3}, stratify:5},
    {color:2, ratio:.26, eat:[0,1], brush:2, min:.006, max:.018, compact:1.2, drift:1, elongX:16, jitter:1, wander:.2, rough:{amp:3, w:6, h:3}, stratify:5},
    {color:0, ratio:.05, eat:[1,2], brush:2, min:.002, max:.006, compact:1.2, drift:1, elongX:16, jitter:1, wander:.2, rough:{amp:3, w:6, h:3}, stratify:5},
    {color:3, ratio:.14, eat:[0,1,2], brush:2, min:.002, max:.008, compact:1.4, drift:1, elongX:14, jitter:1, wander:.2, rough:{amp:3, w:5, h:3}, stratify:5},
  ],
  // 実測: node tools/extract-palette.mjs refs/private/doreng_layar.jpg 5 --core=2 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
  colors:[{name:'グレー', hex:'#434247'}, {name:'ネイビーブルー', hex:'#2b3446'}, {name:'ブラック', hex:'#28282d'}, {name:'ライトグレー', hex:'#c1bfbd'}],
};

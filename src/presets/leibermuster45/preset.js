// Leibermuster 風 (ドイツ 1945)。形状は genDrip のコメントを参照。寸法は参照布 (600×600px の布地スウォッチ) の px で、
// ×1 のキャンバス幅が参照の幅と同じ範囲になる。参照は権利表記の無い画像と CC BY-SA 3.0 の写真なので、
// 目視比較と実測だけに使い、ソースマップにはしていない
export default {
  name:'ライバームスター 45 風 (ドイツ 1945)', kind:'drip', ref:'leibermuster45',
  // 実測: node tools/extract-palette.mjs refs/private/leibermuster45_2.png <k> --core=2 --max-edge=600
  // オーカー・緑・赤・黒は k=6、重なりの焦げ茶は k=10。粒の本体と白い光は小さく内側の画素が少ないので --core=1 の k=12。
  // 粒の陰は k を増やしても独立しないため、青みの緑 (色相 125〜175°、彩度の幅 35 以上) の画素を拾い、暗い側 1/4 の中央値を採った
  colors:[{name:'オーカー', hex:'#b69c63'}, {name:'グリーン', hex:'#71814a'}, {name:'レッドブラウン', hex:'#ac5936'}, {name:'ダークブラウン', hex:'#574324'},
          {name:'ペールグリーン', hex:'#7dac7d'}, {name:'エメラルドグリーン', hex:'#44774d'}, {name:'ホワイト', hex:'#eef3e7'}, {name:'ブラック', hex:'#1c1e1b'}],
  view:600, least:230, minFrag:60,
  // 参照の見える面積比: オーカー 0.28 / 緑 0.22 / 赤 0.11 / 重なり 0.09 / 粒 (陰を含む) 0.03 / 白 0.01 / 黒 0.26。
  // plates の area は黒と粒に覆われる分と、もう一方の版との重なりを含む
  plates:[
    {area:.42, fill:.4, cell:24, bend:16, size:[125,165], tooth:[6.5,18,90]},
    {area:.27, fill:.25, cell:22, bend:16, size:[115,130], tooth:[6.5,18,90]},
  ],
  beads:{cell:19, herd:85, p:.15, r:[4.5,7], light:[1.2,3.8], shade:[1,4]},
  black:{area:.26, wob:7, room:12, tries:40, draw:[
    {shape:'arch', n:3.6, len:[120,240], leg:[20,115], r:[9,24], gap:[32,46], drip:[16,52], dr:[5,8.5], horn:.6, antler:[40,85]},
    {shape:'arch', n:4, len:[55,95], leg:[0,45], r:[7,16], gap:[22,34], drip:[10,30], dr:[4.5,7], horn:.35, antler:[18,40]},
    {shape:'stem', n:8, len:[45,110], r:[5,13]}]},
};

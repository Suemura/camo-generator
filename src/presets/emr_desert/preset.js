import { EMR_LAYERS, EMR_SPECKLE } from '../_shared/emr.js';

export default {
  // EMR デザート (ロシア、2010 年代。シリア派遣部隊が着用)。EMR と同一図案を 3 色で刷った配色替え。
  //   - 根拠: Commons の 4 色版「Russian Armed Forces EMR patten.png」(Grieferus) と 3 色版「Desert E.M.R.
  //     camouflage pattern of the Russian Armed Forces.png」(Youri BRIAND) が画素単位で重なり、
  //     版の写像は {カーキ} / {緑} / {茶 + 黒} (一致率 93%) → 4 色のまま成長させて remap で茶と黒を 1 色にまとめる
  //   - 色数は 3 色版スウォッチに従う。英語版 Wikipedia の説明文は 4 色とも読めるが、パルミラでの着用写真
  //     (Commons「Demining of Palmyra 2017 14.jpg」) で見分けられるのは砂地・淡いピンク・茶の 3 色。
  //     解像度と影のため、茶が 2 色に分かれている可能性は写真だけでは否定できない
  name: 'EMR デザート (ロシア)', kind: 'growth', ref: 'emr_desert',
  cell: 2, growDither: 1,
  layers: EMR_LAYERS, growSpeckle: EMR_SPECKLE, remap: [0, 1, 2, 2],
  // 実測: node tools/extract-palette.mjs refs/private/emr_desert.png 3 --max-edge=2880 --core=2
  colors: [
    {name:'サンド',       hex:'#cbb288'},
    {name:'ピンクブラウン', hex:'#b87f63'},
    {name:'ブラウン',     hex:'#9a6d4e'},
  ],
};

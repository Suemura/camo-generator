import { DPM_BASE, DPM_BLACK, DPM_BROWN, DPM_GREEN } from '../_shared/dpm.js';

// 英軍 DPM。形は _shared/dpm.js のコメントを参照
export default {
  name: 'DPM 風 (英国)', kind: 'layered', ref: 'dpm', ...DPM_BASE,
  // 刷り順は緑、茶、黒。cover は後の版に覆われる分を含む。見える面積はサンド 0.25 / 緑 0.25 / 茶 0.35 / 黒 0.15 前後になる。
  // 黒は、参照 (Uk18〜Uk24.jpg) で細い枝に見える太さに合わせた。0.2 まで増やすと枝が太い帯になる
  marks:[
    {color:1, ripple:9, round:2, cover:.50, resize:[.6,1.4,.04], dry:14, draw:DPM_GREEN},
    {color:2, ripple:9, round:2, cover:.41, resize:[.6,1.4,.04], dry:14, draw:DPM_BROWN},
    {color:3, ripple:5, round:2, cover:.155, resize:[.7,1.3,.04], dry:14, draw:DPM_BLACK},
  ],
  // 色は、作り直す前の版で別の写真から測った値を引き継ぐ (数値だけで、図案は使っていない):
  //   英国防省の布の接写を、--resize=800 --blur=1.5 --flatten=250 の前処理の後に 4 色へ量子化した重心
  colors: [
    {name:'サンド',     hex:'#d8a858'},
    {name:'グリーン',   hex:'#616022'},
    {name:'ブラウン',   hex:'#50311d'},
    {name:'ブラック',   hex:'#28221f'},
  ],
};

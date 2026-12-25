import { PLA07_OCEAN_LAYERS, PLA07_OCEAN_SPECKLE } from '../_shared/pla07.js';

export default {
  // 07 式 城市迷彩 (中国空軍)。林地型と同じく**海洋型**と同一図案の 4 色配色替え。
  //   - 根拠: 林地型と同じ写真で、城市型と海洋型のズボンが回転なしで重なる
  //     (画素単位の交差集計で 青→スレート 78%、白→ネイビー 87%、オリーブ→黒緑 65%)
  //   - **タン→ペールブルーグレーは目視で決めた** (集計は 32%、標本 246 画素。白とも 30% 重なり、集計では
  //     決まらない)。縦長の淡色の塊とその脇の小片が、海洋型のタンと同じ位置・同じ形にある
  //   - **明度順では対応しない**。海洋型で最明の白い塊が、城市型ではネイビーになる
  //   - Commons の「Type 07 urban」スウォッチ (灰地に茶) は、空軍の実物写真と色が違うので使わない
  name: '07 式 城市迷彩 (中国空軍)', kind: 'growth', ref: 'pla07_urban',
  cell: 5, growDither: 1,
  layers: PLA07_OCEAN_LAYERS, growSpeckle: PLA07_OCEAN_SPECKLE,
  // 実測: pla07_woodland と同じ写真・同じ補正
  colors: [
    {name:'スレートグレー',   hex:'#789099'},
    {name:'ネイビーブルー',   hex:'#0f3c65'},
    {name:'ダークグリーン',   hex:'#183138'},
    {name:'ペールブルーグレー', hex:'#c7d7d4'},
  ],
};

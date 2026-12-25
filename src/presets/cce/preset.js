import { CCE_PATTERN } from '../_shared/cce.js';

export default {
  // CCE (Camouflage Centre-Europe、フランス 1990 年代〜現用): M81 の図案を横に伸ばした派生。
  // 4 色構成も M81 と同系統なので、ソースは m81 を流用し srcAspect で横長ブロブを作る。
  // 色は M81 よりグリーンが明るく、カーキが灰味 (参照画像からの実測値)
  name: 'CCE (フランス)', kind: 'quilt', src: 'm81', ref: 'cce',
  ...CCE_PATTERN,
  colors: [
    {name:'ライトカーキ', hex:'#a29275'},
    {name:'グリーン',   hex:'#4f5c40'},
    {name:'ブラウン',    hex:'#614f3d'},
    {name:'ブラック',    hex:'#2d2d2d'},
  ],
};

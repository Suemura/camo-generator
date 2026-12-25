export default {
  // CCE (Camouflage Centre-Europe、フランス 1990 年代〜現用): M81 の図案を横に伸ばした派生。
  // 4 色構成も M81 と同系統なので、ソースは m81 を流用し srcAspect で横長ブロブを作る。
  // 色は M81 よりグリーンが明るく、カーキが灰味 (参照画像からの実測値)
  name: 'CCE (フランス)', kind: 'quilt', src: 'm81', ref: 'cce',
  // patchR は M81 と同値。パッチも srcAspect 倍の楕円になるので 1 パッチが参照するソース面積は M81 と同じ
  kBase: 0.95, patchR: 185, organic: true, srcAspect: 1.5, topLayer: 3,
  frac: [0.305, 0.254, 0.277, 0.165], divw: [1, 1, 1, 2.4],
  colors: [
    {name:'ライトカーキ', hex:'#a29275'},
    {name:'グリーン',   hex:'#4f5c40'},
    {name:'ブラウン',    hex:'#614f3d'},
    {name:'ブラック',    hex:'#2d2d2d'},
  ],
};

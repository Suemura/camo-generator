export default {
  // M05 雪型。森林型と同じ点描様式・同じ格子ピッチで、白地にダークグレー 1 版だけを刷る。
  //   - 参照 (refs/private/m05_snow.jpg) は k=4 で量子化しても中間グレーの内部画素が 0 で、版は 1 つ。
  //     Issue #60 の「白 / ライトグレー / ダークグレー」は参照と食い違うため実測の 2 色にした
  //   - 森林型の layers を remap で 2 色に写す案は面積比が合わない ([0,0,0,1] → グレー 0.30、[0,0,1,1] → 0.56。
  //     参照 0.364) うえ、塊り比も森林型のチャコールグレー (61.9) を引き継いで参照 (47.4) より強く偏る
  //     → 別 layers にして frac と clump を参照に合わせた。dots・r の分布は森林型と共有する
  name: 'M05 風 (フィンランド 雪型)', kind: 'spots', ref: 'm05_snow',
  layers: [
    {color: 1, frac: 0.37, r: [7, 38], elong: [0.22, 0.55], lobe: [0.12, 0.32], wobble: 0.12, gap: -0.42, over: 0.8,
     clump: {cell: 200, thr: 0.30, soft: 0.34, field: 0}},
  ],
  dots: {pitch: 6.6, r: 0.65},
  minFrag: 12,
  // 実測: node tools/extract-palette.mjs refs/private/m05_snow.jpg 2 --core=2 --max-edge=913 --blur=1.5
  colors: [
    {name:'ホワイト',    hex:'#fcfeec'},
    {name:'ダークグレー', hex:'#585b53'},
  ],
};

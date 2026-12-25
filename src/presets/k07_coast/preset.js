// K07 沿岸警備隊型 (ベトナム)。M81 系の 4 色の図形を横へ伸ばした布で、枝のある濃紺が最上層に載る。CCE と同じく M81 の図案を srcAspect で伸ばして作る。
//   - 参照の塊は CCE より平たい → srcAspect 1.8
//   - 水色は細長い少数の塊で 1 割しか無い → サンドの版に当て、frac を参照の面積比 (11 / 29 / 33 / 26%) に寄せる。
//     M81 のサンドはもともと 24% あるので、生成では 1 割台の半ばまでしか下がらない
export default {
  name:'K07 沿岸警備隊型 (ベトナム)', kind:'quilt', src:'m81', ref:'k07_coast',
  // M81 と同じ kBase .95 / patchR 185 では、低スケールでパッチの枚数が足りず、青やカーキが 1 割を切るシードがある。図案をやや細かくし、パッチも小さくする
  kBase:1.1, patchR:150, organic:true, srcAspect:1.8, topLayer:3,
  frac:[.10,.30,.33,.27], divw:[1,1,1,2.4],
  // 実測: node tools/extract-palette.mjs refs/private/k07_coast.jpg 5 --core=2 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
  colors:[{name:'ライトブルー', hex:'#a8f2ff'}, {name:'ブルー', hex:'#3e5ec6'}, {name:'カーキブラウン', hex:'#a39677'}, {name:'ネイビーブルー', hex:'#3d4471'}],
};

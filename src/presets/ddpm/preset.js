export default {
  // 英軍デザート DPM (DDPM、1990 年代〜2010 年頃)。実物の特徴:
  //   - サンド地にブラウン 1 色の 2 色構成。図案は DPM と同じ設計言語 (筆致状の輪郭・細長い筆跡) で、
  //     実物も DPM の 4 版のうち明 2 色をサンド、暗 2 色をブラウンにまとめて刷った派生図案
  //   - ブロブの縁がハーフトーンの点描で崩れる (布地写真では点の群れとして見える。未再現)
  // → DPM のソース図案を 4 値のまま合成し、最後に remap で {サンド, グリーン} → 0 / {ブラウン, 黒} → 1 に統合する。
  //   面積比は DPM 実測 (0.172 + 0.289) : (0.331 + 0.208) = 0.46 : 0.54 で、DDPM 実物スキャンの実測
  //   0.45 : 0.55 (node tools/gen-src.mjs refs/ddpm.jpg /dev/null 2 X --resize=800 --blur=1.0) と一致する。
  //   DDPM スキャンから直接 2 値ソースを作る案は、2 値だと同色どうしの継ぎ目にコストが無く
  //   パッチ輪郭が矩形の切断面として残る (kBase 1.1〜1.8 / patchR 185〜320 で確認) ので採らない。
  //   Issue #26 当初案の「黒 + グリーン → ブラウン」だと 0.17 : 0.83 でサンド地にならない
  name: 'デザート DPM 風 (DDPM)', kind: 'quilt', src: 'dpm', ref: 'ddpm',
  // kBase / patchR / frac / divw は合成段階が DPM そのものなので dpm と同値
  kBase: 1.5, patchR: 185, organic: true,
  frac: [0.172, 0.289, 0.331, 0.208], divw: [1, 1, 1, 2.4],
  remap: [0, 0, 1, 1],
  // 実測: node tools/extract-palette.mjs refs/ddpm.jpg 2 --core
  colors: [
    {name:'サンド',   hex:'#d5d5c9'},
    {name:'ブラウン', hex:'#7a5825'},
  ],
};

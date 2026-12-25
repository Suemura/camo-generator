/* CCE の図案。森林型 (cce) と雪上型 (cce_ze) は同じ図案の色替えなので、1 つを共有する。
   **この値を変えると両方の生成結果が変わる**。図案が同じである根拠は cce_ze のコメント */
export const CCE_PATTERN = {
  // M81 の図案を srcAspect で横に伸ばしたもの。topLayer 3 は、枝の版 (cce の黒、cce_ze の緑) を最後に刷り直して、下の版に削られないようにする。
  // frac は CCE のスウォッチの面積比
  // patchR は M81 と同値。パッチも srcAspect 倍の楕円になるので 1 パッチが参照するソース面積は M81 と同じ
  kBase: 0.95, patchR: 185, organic: true, srcAspect: 1.5, topLayer: 3,
  frac: [0.305, 0.254, 0.277, 0.165], divw: [1, 1, 1, 2.4],
};

/* CCE の図案。森林型 (cce) と雪上型 (cce_ze) は同じ図案の色替えなので、1 つを共有する。
   **この値を変えると両方の生成結果が変わる**。根拠は cce_ze のコメント */
export const CCE_PATTERN = {
  // patchR は M81 と同値。パッチも srcAspect 倍の楕円になるので 1 パッチが参照するソース面積は M81 と同じ
  kBase: 0.95, patchR: 185, organic: true, srcAspect: 1.5, topLayer: 3,
  frac: [0.305, 0.254, 0.277, 0.165], divw: [1, 1, 1, 2.4],
};

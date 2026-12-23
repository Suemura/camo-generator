// 模様の実寸校正。実寸モードの「実物大」(src/lib/pattern-size.ts) が使う。
//
// baseWidthMm は「模様スケール 1.0 のとき、キャンバスの幅が実物の布の何 mm に当たるか」。
// 生成コアの寸法はどの手法も 512px・スケール 1.0 を基準に決めてあるので、1 基準 px = baseWidthMm / 512 mm になる。
//
// 値は資料の寸法か、寸法の分かる画像の実測からだけ決める。根拠の無いプリセットは登録しない
// (登録が無ければ UI は「未校正」と表示し、実物大を選べない)。同じ図案の配色替えでも、
// 布の縮尺が同じだと確かめられないもの (M/84 系・Tibetarn・CCE など) は登録しない。
// 値を変えると、実物大で共有された URL (r=1) の模様も変わる。
import type { PresetKey } from "@/core/camo.js";

/**
 * 校正値の確度。
 * high: 仕様書のリピート寸法を、図案の中のリピート長へ直接当てた
 * medium: 寸法の分かる画像から斑やセルの大きさを測って合わせた。または 2 つの資料をつないで換算した
 * low: 参照写真に写る範囲からの概算
 */
export type CalibrationConfidence = "high" | "medium" | "low";

export interface PatternCalibration {
  baseWidthMm: number;
  confidence: CalibrationConfidence;
}

// ERDL のソース図案は縦 449px で 1 リピートする (自己相関の一致率 0.96)。M81 は ERDL を拡大した図案で、
// リピートは M81 が 27.25in (下の woodland)、倍率は 1.6 (camo.js の erdl。二次資料) → 27.25 / 1.6 = 17.03in。
// 512 × kBase 1.0 = ソース 512px → 512 / 449 × 17.03in = 493mm。
// 別資料 DTIC AD0680231 (1968、軍用生地の仕様一覧) の検索抜粋にも、迷彩ポプリンの近くに 17.5 ± 0.25in とあり
// 3% 以内で合う (原本の表は未確認なので、値には使わない)
const ERDL: PatternCalibration = { baseWidthMm: 493, confidence: "medium" };

// 米国 MARPAT の布で、幅 24.55in と分かっている平らなスウォッチ (Commons「MARPAT desert camouflage swatch, 24.55".jpg」
// 1600px → 0.390 mm/px)。色ごとの連結成分の幅と高さの最頻値から、1 セルは横 5.6px × 縦 9.4px = 2.2 × 3.7mm。
// 生成側のセルは正方形なので面積の等しい 2.8mm とし、128 セル (cell 4) で 360mm。
// 森林型も同じ値を使う: 特許 US6805957 が両者のリピートは同じと書き、海兵隊の仕様書 (MIL-PRF-IWCS 3.3.5.1) も
// 両者をまとめて 35 ± 1.5in と定めている。同特許のセル寸法 (1〜1.5mm² と 4〜5mm) は互いに食い違うため使わない
const MARPAT: PatternCalibration = { baseWidthMm: 360, confidence: "medium" };

export const PATTERN_CALIBRATION: Partial<Record<PresetKey, PatternCalibration>> = {
  // 縦リピート 27.25in = 692mm (MIL-DTL-44436B 3.6 / MIL-C-43468H 3.5、許容 +1.25 / -2.50in)。
  // ソース図案 (m81src) は 1 リピートに満たないので、180° 回して ERDL の図案 (縦 449px で 1 リピート) に重ねた。
  // 縦 1.60 倍・横 1.44 倍で一致率 0.78 が最大 → M81 の 1 リピートは m81src の 449 × 1.60 = 718px。
  // 512 × kBase 0.95 = ソース 486px → 486 / 718 × 692mm = 469mm。寸法の定めがある縦を採った
  // (横は縦より 1 割詰まって写っている可能性がある)
  woodland: { baseWidthMm: 469, confidence: "high" },
  erdl: ERDL,
  erdl_highland: ERDL,
  marpat: MARPAT,
  marpat_desert: MARPAT,
  // 独軍の納入仕様書 TL 8305-0290 (5 色) の Bild 1 は 1 リピート全体の図で、印刷時 縦 65cm・仕上がり 60cm (許容 +3cm)。
  // 図の 1px は仕上がりで 1.13mm。版ごとに「面積 ÷ 境界の長さ」(斑の太さ) を測り、512px・スケール 1.0 の
  // 生成結果 (3 シード平均) と比べると、5 版で 169 / 226 / 248 / 219 / 309mm → 幾何平均 230mm。
  // 図案そのものの複製ではなく手続き生成なので、版ごとの差が残る
  flecktarn: { baseWidthMm: 230, confidence: "medium" },
  // TL 8305-0297 (3 色) の図。原寸 160 × 65cm、仕上がり 縦 60.5cm・横 130.5cm。
  // flecktarn と同じ測り方で 緑 254 / 茶 201 / 2 版の合併 225mm → 幾何平均 226mm
  wuestentarn: { baseWidthMm: 226, confidence: "medium" },
  // 図案の寸法は du で、参照の布 (幅およそ 45cm) を 1200du に取ってある (camo.js の multicam)。
  // 幅は写真からの見積もり。基準キャンバス 1024du × 0.375mm = 384mm
  multicam: { baseWidthMm: 384, confidence: "low" },
  // 縦リピート 25.255in (GL-PD-15-04G 3.4.1.2、許容 +1.25 / -2.50in) を 1710du に取ってある (camo.js の ocp)。
  // 1du = 0.375mm、基準キャンバス 1024du = 384mm
  ocp: { baseWidthMm: 384, confidence: "high" },
};

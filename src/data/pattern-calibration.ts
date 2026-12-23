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
 * medium: 仕様書のリピート寸法や、寸法の分かる画像から換算した。どれも図案の重ね合わせ・斑の太さの比較・
 *   縦横比の補正などの推定を挟むので、縦横とも仕様書どおりとは言い切れない
 * low: 参照写真に写る範囲からの概算
 */
export type CalibrationConfidence = "medium" | "low";

export interface PatternCalibration {
  baseWidthMm: number;
  confidence: CalibrationConfidence;
}

// ERDL のソース図案は縦 449px で 1 リピートする (自己相関の一致率 0.96)。M81 は ERDL を拡大した図案で、
// リピートは M81 が 27.25in (下の woodland)、倍率は 1.6 (camo.js の erdl。二次資料) → 27.25 / 1.6 = 17.03in。
// 512 × kBase 1.0 = ソース 512px → 512 / 449 × 17.03in = 493mm。
// 1.6 倍の原典は確かめていない。
// 【原文未確認・値には不使用】DTIC AD0680231 (1968、軍用生地の仕様一覧) は、検索結果の抜粋で迷彩ポプリンの近くに
// 17.5 ± 0.25in とあり 3% 以内で合う。原本を開けず、どの行の数値かは分からない
const ERDL: PatternCalibration = { baseWidthMm: 493, confidence: "medium" };

// 砂漠型 MARPAT の平らなスウォッチ (Commons、1600px)。幅 24.55in はファイル名の値で、出所は eBay の出品画像
// (説明文は「roughly 24.5-inch wide」)。二次情報で、誰がどう測ったかは分からない。これを信じると 0.390 mm/px。
// https://commons.wikimedia.org/wiki/File:MARPAT_desert_camouflage_swatch,_24.55%22.jpg
// 色ごとの連結成分の幅と高さの最頻値から、1 セルは横 5.6px × 縦 9.4px = 2.2 × 3.7mm。
// 生成側のセルは正方形なので面積の等しい 2.8mm とし、128 セル (cell 4) で 360mm。
// 森林型も同じ値を使う: 特許 US6805957 が両者のリピートは同じと書き、海兵隊の仕様書 (MIL-PRF-IWCS 3.3.5.1) も
// 両者をまとめて 35 ± 1.5in と定めている。同特許のセル寸法 (1〜1.5mm² と 4〜5mm) は互いに食い違うため使わない。
// https://patents.google.com/patent/US6805957B1/en
// https://ciehub.info/spec/PD/PD_IWCS_2014-08-11.pdf
const MARPAT: PatternCalibration = { baseWidthMm: 360, confidence: "medium" };

export const PATTERN_CALIBRATION: Partial<Record<PresetKey, PatternCalibration>> = {
  // 縦リピート 27.25in = 692mm (MIL-DTL-44436B 3.6 / MIL-C-43468H 3.5、許容 +1.25 / -2.50in)。
  // https://everyspec.com/MIL-SPECS/MIL-SPECS-MIL-DTL/MIL-DTL-44436B_50134/
  // https://everyspec.com/MIL-SPECS/MIL-SPECS-MIL-C/MIL-C-43468H_9096/ (スキャンを文字認識で読んだ)
  // ソース図案 (m81src) は 1 リピートに満たないので、180° 回して ERDL の図案 (縦 449px で 1 リピート) に重ねた。
  // 縦 1.60 倍・横 1.44 倍で一致率 0.78 が最大 → M81 の 1 リピートは m81src の 449 × 1.60 = 718px。
  // 512 × kBase 0.95 = ソース 486px → 486 / 718 × 692mm = 469mm。寸法の定めがある縦を採った
  // (横は縦より 1 割詰まって写っている可能性がある)。リピート長が重ね合わせによる推定なので medium
  woodland: { baseWidthMm: 469, confidence: "medium" },
  erdl: ERDL,
  erdl_highland: ERDL,
  marpat: MARPAT,
  marpat_desert: MARPAT,
  // 独軍の納入仕様書 TL 8305-0290 (5 色、第 6 版) の Bild 1 は 1 リピート全体の図で、印刷時 縦 65cm・仕上がり 60cm (許容 +3cm)。
  // 図の 1px は仕上がりで 1.13mm。版ごとに「面積 ÷ 境界の長さ」(斑の太さ) を測り、512px・スケール 1.0 の
  // 生成結果 (3 シード平均) と比べると、5 版で 169 / 226 / 248 / 219 / 309mm → 幾何平均 230mm。
  // 図案そのものの複製ではなく手続き生成なので、版ごとの差が残る。
  // https://tl.baainbw.de/AG-Bund/TL/Daten/83050290.pdf
  flecktarn: { baseWidthMm: 230, confidence: "medium" },
  // TL 8305-0297 (3 色、第 6 版) の図。原寸 160 × 65cm、仕上がり 縦 60.5cm・横 130.5cm。
  // flecktarn と同じ測り方で 緑 254 / 茶 201 / 2 版の合併 225mm → 幾何平均 226mm。
  // https://tl.baainbw.de/AG-Bund/TL/Daten/83050297.pdf
  wuestentarn: { baseWidthMm: 226, confidence: "medium" },
  // 図案の寸法は du で、参照の布 (幅およそ 45cm) を 1200du に取ってある (camo.js の multicam)。
  // 幅は写真からの見積もり。基準キャンバス 1024du × 0.375mm = 384mm
  multicam: { baseWidthMm: 384, confidence: "low" },
  // 縦リピート 25.255in (GL-PD-15-04G 3.4.1.2、許容 +1.25 / -2.50in) を 1710du に取ってある (camo.js の ocp)。
  // 1du = 0.375mm、基準キャンバス 1024du = 384mm。
  // 横は、参照した全幅スウォッチの伸びを布写真との重ね合わせで戻した縦横比に依るので medium。
  // https://ciehub.info/spec/PD/GL-PD-15-04G.pdf
  ocp: { baseWidthMm: 384, confidence: "medium" },
};

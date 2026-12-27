// アプリ状態 → 生成要求。画面・書き出し・共有画像は画素数だけが違い、同じ基準寸法 ref を渡すので同じ絵になる
// (docs/02-spec.md §3.10)。生成要求を個別に組み立てると ref が抜けて絵がずれるので、必ずここを通す。
import { PRESETS } from "@/presets/generated/presets.js";
import { type GenerateRequest, previewSize, referenceSize, shareSize } from "./generate";
import type { AppState } from "./state";
import { outputPx } from "./units";

/** まず出して待ち時間を隠す粗いプレビューの長辺 */
const COARSE_EDGE = 192;
/**
 * 配置を決める計算が生成時間のほとんどを占める手法。粗いプレビューでも基準寸法で決めると
 * 本プレビューと同じだけ待つことになるので、粗いプレビューだけは絵が違ってもよいことにする
 * (ほかの手法にも m10rs のように粗い方が本プレビュー並みのものがあるが、どちらも短いので絵を揃える方を優先する)
 */
const SLOW_LAYOUT = new Set(["quilt", "layered", "splinter", "dots"]);

type Purpose = "coarse" | "preview" | "export" | "share";

export function generateRequest(s: AppState, purpose: Purpose): GenerateRequest {
  const { w, h } = outputPx(s);
  const ref = referenceSize(w, h);
  const size = {
    coarse: previewSize(w, h, COARSE_EDGE),
    preview: ref,
    export: { w, h },
    share: shareSize(w, h),
  }[purpose];
  const loose = purpose === "coarse" && SLOW_LAYOUT.has(PRESETS[s.preset].kind);
  return {
    preset: s.preset,
    seed: s.seed,
    scale: s.scale,
    tileable: s.tileable,
    w: size.w,
    h: size.h,
    ref: loose ? undefined : ref,
  };
}

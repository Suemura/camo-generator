// Node のツール用の生成コアの入口。プリセットの一覧 (gitignore された生成物) を最新にしてから読み込む。
// 静的 import だと一覧の更新より先に camo.js が読まれ、足したばかりのプリセットが見えない。
import { writeIndexes } from "./gen-presets.mjs";

writeIndexes();
export const { generate, PRESETS, registerSources, toRGBA } = await import("../src/core/camo.js");

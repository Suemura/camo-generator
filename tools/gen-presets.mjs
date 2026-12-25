// src/presets/<key>/ を走査して、全プリセットの一覧を src/presets/generated/ に書き出す。
// 一覧を git に入れると、プリセットを足す PR どうしが必ず同じ行で衝突するので、毎回ここで作る。
// 呼び出し元: vite.config.ts (dev / build / test)、tools/core.mjs (Node のツール)、prepare と typecheck。
import fs from "node:fs";
import path from "node:path";

export const presetsDir = path.resolve(import.meta.dirname, "../src/presets");
const outDir = path.join(presetsDir, "generated");
const NOTE = "// 生成物: tools/gen-presets.mjs が出力。手で編集しない。コミットしない。\n";

/**
 * プリセットのキーを表示順に返す。order.json は分割前の並びを固定したもので、追記しない
 * (追記すると、その行で衝突する)。載っていないキーは末尾にキー順で並ぶ。
 */
export function presetKeys(dir = presetsDir) {
  const found = fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory() && fs.existsSync(path.join(dir, d.name, "preset.js")))
    .map((d) => d.name)
    .sort();
  for (const key of found)
    if (!/^[a-z][a-z0-9_]*$/.test(key)) throw new Error(`プリセットのキーに使えない名前: ${key}`);
  const { presets, colors } = JSON.parse(fs.readFileSync(path.join(dir, "order.json"), "utf8"));
  const sorted = (order, keys) => [
    ...order.filter((k) => keys.includes(k)),
    ...keys.filter((k) => !order.includes(k)),
  ];
  return {
    presets: sorted(presets, found),
    colors: sorted(
      colors,
      found.filter((k) => fs.existsSync(path.join(dir, k, "colors.json"))),
    ),
  };
}

const index = (keys, file, id, head, decl, close = "}") =>
  `${NOTE}${head}${keys.map((k) => `import ${id}_${k} from "../${k}/${file}";\n`).join("")}\n${decl} {\n${keys
    .map((k) => `  ${k}: ${id}_${k},\n`)
    .join("")}${close};\n`;

export function buildIndexes({ presets, colors } = presetKeys()) {
  return {
    "presets.js": index(presets, "preset.js", "p", "", "export const PRESETS ="),
    "presets.d.ts": `${NOTE}import type { Preset } from "../../core/camo.js";\n\nexport type PresetKey =\n${presets
      .map((k) => `  | "${k}"`)
      .join("\n")};\nexport const PRESETS: Record<PresetKey, Preset>;\n`,
    "meta.ts": index(
      presets,
      "meta",
      "m",
      'import type { PresetMeta } from "@/data/presets-meta";\nimport type { PresetKey } from "./presets.js";\n',
      "export const PRESET_META: Record<PresetKey, PresetMeta> =",
    ),
    "stories.ts": index(
      presets,
      "story",
      "s",
      'import type { PresetStory } from "@/data/preset-stories";\nimport type { PresetKey } from "./presets.js";\n',
      "export const PRESET_STORIES: Record<PresetKey, PresetStory> =",
    ),
    "colors.ts": index(
      colors,
      "colors.json",
      "c",
      'import type { PresetColors } from "@/data/palette";\n',
      "export const PRESET_COLORS =",
      "} as Record<string, PresetColors>",
    ),
  };
}

/** 内容が変わったファイルだけを書く (dev サーバーの無駄な再読込と、並行実行時の書きかけの読み込みを避ける) */
export function writeIndexes() {
  fs.mkdirSync(outDir, { recursive: true });
  for (const [name, text] of Object.entries(buildIndexes())) {
    const file = path.join(outDir, name);
    if (fs.existsSync(file) && fs.readFileSync(file, "utf8") === text) continue;
    const tmp = `${file}.${process.pid}.tmp`;
    fs.writeFileSync(tmp, text);
    fs.renameSync(tmp, file);
  }
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === import.meta.filename) writeIndexes();

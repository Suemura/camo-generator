// 画面の初期バンドルに、生成コア・図案・カラーライブラリが静的 import で戻らないようにする。
// 1 か所でも静的に import すると動的 import の分割が効かなくなり、ビルドは通ったまま初回表示だけが遅くなる
import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { hasSources, PRESETS, type PresetKey } from "../src/core/camo.js";
import { needsExtraSource } from "../src/lib/generate";

const src = path.resolve(import.meta.dirname, "../src");
const IMPORT = /^(?:import|export)\s+(?!type\b)(?:[^;"']*?\sfrom\s+)?["']([^"']+)["']/gm;

function resolve(from: string, id: string) {
  if (!/^[.@]\.?\//.test(id)) return null; // npm のパッケージ
  const base = id.startsWith("@/") ? path.join(src, id.slice(2)) : path.resolve(from, "..", id);
  const found = ["", ".ts", ".tsx", "/index.ts"].find((ext) => {
    const f = base + ext;
    return fs.existsSync(f) && fs.statSync(f).isFile();
  });
  if (found === undefined) throw new Error(`${from}: ${id} が見つからない`);
  return base + found;
}

function staticImports(entry: string) {
  const seen = new Set([entry]);
  for (const file of seen) {
    if (!/\.(ts|tsx|js)$/.test(file)) continue;
    for (const [, id] of fs.readFileSync(file, "utf8").matchAll(IMPORT)) {
      const to = resolve(file, id);
      if (to) seen.add(to);
    }
  }
  return [...seen].map((f) => path.relative(src, f));
}

describe("初期バンドル", () => {
  const files = staticImports(path.join(src, "main.tsx"));
  it("着色とプリセットの値は含む (たどり方の確認)", () => {
    expect(files).toEqual(
      expect.arrayContaining([
        "core/paint.js",
        "presets/woodland/preset.js",
        "components/Shelf.tsx",
      ]),
    );
  });
  it("生成コア・図案・カラーライブラリを含まない", () => {
    const heavy =
      /^core\/(camo|\w+src)\.js$|^data\/palette|\/colors\.json$|^components\/ColorPanel\.tsx$/;
    expect(files.filter((f) => heavy.test(f))).toEqual([]);
  });
});

describe("needsExtraSource", () => {
  it("生成コアが図案を持っていないプリセットと一致する", () => {
    for (const key of Object.keys(PRESETS) as PresetKey[])
      expect(needsExtraSource(key), key).toBe(!hasSources(key));
  });
});

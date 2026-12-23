// Service Worker の取得対象の振り分けと、ビルド ID が配信物の中身だけで決まること (tools/pwa-plugin.mjs)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { classify, writeServiceWorker } from "../tools/pwa-plugin.mjs";

describe("classify", () => {
  it.each([
    ["index.html", "precache"],
    ["theme.js", "precache"],
    ["thumbs/aor1.jpg", "precache"],
    ["assets/digsrc-CZk0h_IV.js", "precache"],
    ["assets/open-sans-latin-400-normal-Bk63H6sG.woff2", "precache"],
    ["assets/open-sans-math-600-normal-DQ8cZjrd.woff2", "precache"],
    ["assets/open-sans-latin-ext-400-normal-URAvo6nN.woff2", "skip"],
    ["assets/open-sans-latin-400-normal-DKniycaP.woff", "skip"],
    ["assets/index-BfomPD0Q.js.map", "skip"],
    ["3d/jacket.glb", "lazy"],
    ["_headers", "skip"],
    ["sw.js", "skip"],
  ])("%s → %s", (file, kind) => {
    expect(classify(file)).toBe(kind);
  });
});

describe("writeServiceWorker", () => {
  const build = (files: Record<string, string>) => {
    const dist = fs.mkdtempSync(path.join(os.tmpdir(), "camo-pwa-"));
    try {
      const all = {
        "index.html": '<meta name="build-id" content="__BUILD_ID__">',
        _headers: "/*",
        "3d/a.glb": "model",
        ...files,
      };
      for (const [name, body] of Object.entries(all)) {
        fs.mkdirSync(path.dirname(path.join(dist, name)), { recursive: true });
        fs.writeFileSync(path.join(dist, name), body);
      }
      const { build } = writeServiceWorker(dist);
      const read = (f: string) => fs.readFileSync(path.join(dist, f), "utf8");
      return { build, sw: read("sw.js"), html: read("index.html") };
    } finally {
      fs.rmSync(dist, { recursive: true });
    }
  };

  it("同じ配信物なら sw.js も同じ (更新通知を出さない)、どれか変われば別のビルドになる", () => {
    const base = build({});
    expect(build({}).sw).toBe(base.sw);
    for (const changed of ["theme.js", "3d/a.glb", "_headers"]) {
      expect(build({ [changed]: "changed" }).build, changed).not.toBe(base.build);
    }
  });

  it("ビルド ID を HTML と sw.js の両方に入れ、置換漏れを残さない", () => {
    const { build: id, sw, html } = build({});
    expect(html).toContain(`content="${id}"`);
    expect(sw).toContain(`const BUILD = "${id}"`);
    expect(sw).not.toMatch(/__(BUILD|PRECACHE|LAZY)__/);
    expect(sw).toContain('["/3d/a.glb"');
  });
});

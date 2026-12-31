// 共有 URL: 見せ方まで往復する / 以前に共有された URL が同じ状態で開く
import { describe, expect, it } from "vitest";
import { editUrl, isEditUrl, patternPath, presetFromPath } from "../src/lib/pattern-url";
import { DEFAULT_STATE, parseState } from "../src/lib/state";
import { DEFAULT_VIEW, parseView, serializeView, type ViewState } from "../src/lib/view";

const open = (url: string) => {
  const { pathname, search } = new URL(url, "https://example.com");
  return {
    edit: isEditUrl({ pathname, search }),
    state: parseState(search, 0, presetFromPath(pathname)),
    view: parseView(search),
  };
};

describe("共有 URL", () => {
  const view: ViewState = {
    ...DEFAULT_VIEW,
    mode: "3d",
    model: "vehicle",
    stage: "desert",
    camera: { az: -52, el: 9, dist: 80, target: [0, 0, 0] },
  };

  it.each(["en", "ja"] as const)("柄・設定・3D の見た目が往復する (%s)", (lang) => {
    const state = { ...DEFAULT_STATE, preset: "multicam" as const, seed: 42, scale: 1.5 };
    expect(open(editUrl(state, view, lang))).toEqual({ edit: true, state, view });
  });

  it("以前の URL は、柄も設定もそのままに「拡大」で開く", () => {
    const { edit, state, view } = open("/?p=multicam&s=7&k=2&t=0");
    expect(edit).toBe(true);
    expect(state).toEqual({
      ...DEFAULT_STATE,
      preset: "multicam",
      seed: 7,
      scale: 2,
      tileable: false,
    });
    expect(view).toEqual(DEFAULT_VIEW);
    expect(open("/?s=7").state.preset).toBe("woodland");
  });

  it("柄のパスだけでも編集画面を開き、知らない柄や別のページは開かない", () => {
    expect(open("/p/multicam").edit).toBe(true);
    expect(presetFromPath("/ja/p/multicam/")).toBe("multicam");
    for (const p of ["/", "/ja", "/about", "/p/nope", "/p/constructor", "/x/p/multicam"])
      expect(open(p).edit, p).toBe(false);
    expect(patternPath("multicam", "ja")).toBe("/ja/p/multicam");
  });

  it("関係のある項目だけを書く", () => {
    expect(serializeView(DEFAULT_VIEW)).toBe("");
    expect(serializeView({ ...view, mode: "fit" })).toBe("v=fit");
    expect(serializeView({ ...DEFAULT_VIEW, mode: "3d" })).toBe("v=3d&m=mannequin&b=studio");
    const tiles = { auto: false, cols: 4, rows: 3 };
    expect(serializeView({ ...DEFAULT_VIEW, mode: "tile", tiles })).toBe("v=tile&n=4x3");
    expect(parseView("?v=tile&n=4x3").tiles).toEqual(tiles);
  });

  it("注視点を動かした視点も往復する", () => {
    const camera = { az: 170, el: -3, dist: 25, target: [4, 60, -2] as [number, number, number] };
    const v = { ...view, model: "mannequin" as const, camera };
    expect(parseView(serializeView(v))).toEqual(v);
  });

  it("不正な見せ方は既定に戻す", () => {
    expect(parseView("?v=x&m=tank&b=moon&n=0x99&a=1_2")).toEqual(DEFAULT_VIEW);
    for (const a of ["", "a_b_c", "0_91_100", "0_0_0", "0_0_100_0_101_0", "1_2_3_4", "1e3_0_100"])
      expect(parseView(`?a=${a}`).camera, a).toBeNull();
  });
});

import { describe, expect, it } from "vitest";
import { genGrowth, PRESETS } from "../../src/core/camo.js";

type Layer = { seedNear?: number; seedReach?: number; apart?: number };

describe("toros: 葉の隣に 1 セル空けて次の葉を添える (seedReach + apart)", () => {
  const P = PRESETS.toros;
  const layers = P.layers as Layer[];
  const near = layers.findIndex((l) => l.seedReach);

  /** 葉を添える層までを刷り、その層が足したセルを返す */
  const added = (patch: Layer, tileable: boolean) => {
    const at = (list: Layer[]) => {
      const q = { ...P, growClean: false, layers: list } as typeof P;
      const { grid } = genGrowth(512, 512, 1234, 1, q, { tileable });
      if (!grid) throw new Error("grid が無い");
      return grid;
    };
    const before = at(layers.slice(0, near));
    const after = at([...layers.slice(0, near), { ...layers[near], ...patch }]);
    const cells: number[] = [];
    after.cellColor.forEach((c, i) => {
      if (c !== before.cellColor[i]) cells.push(i);
    });
    return { before, cells };
  };

  it.each([true, false])("先の葉に接さず、seedReach 以内に付く (tileable: %s)", (tileable) => {
    const { before, cells } = added({}, tileable);
    const { gw, gh, cellColor } = before;
    expect(cells.length).toBeGreaterThan(gw * gh * 0.05);
    let nearest = Number.POSITIVE_INFINITY;
    for (const i of cells) {
      const [x, y] = [i % gw, Math.floor(i / gw)];
      cellColor.forEach((c, j) => {
        if (c !== 1) return;
        let dx = Math.abs((j % gw) - x);
        let dy = Math.abs(Math.floor(j / gw) - y);
        if (tileable) {
          dx = Math.min(dx, gw - dx);
          dy = Math.min(dy, gh - dy);
        }
        nearest = Math.min(nearest, dx + dy);
      });
    }
    expect(nearest).toBe(2);
  });

  it("seedReach が無いと、種が必ず接するので葉が 1 枚も付かない", () => {
    expect(added({ seedReach: undefined }, true).cells).toHaveLength(0);
  });
});

import { describe, expect, it } from "vitest";
import { genGrowth, PRESETS } from "../../src/core/camo.js";

type Layer = { seedNear?: number; seedReach?: number; apart?: number };

describe("toros: 葉の隣に 1 セル空けて次の葉を添える (seedReach + apart)", () => {
  const P = PRESETS.toros;
  const layers = P.layers as Layer[];
  const near = layers.findIndex((l) => l.seedReach);
  const reach = layers[near].seedReach as number;

  /** 葉を添える層までを刷り、その層が足した葉ごとに、ほかの葉 (同じ層の葉も含む) までの最短のマンハッタン距離を返す */
  const gaps = (patch: Layer, tileable: boolean, seed: number) => {
    const at = (list: Layer[]) => {
      const q = { ...P, growClean: false, layers: list } as typeof P;
      const { grid } = genGrowth(512, 512, seed, 1, q, { tileable });
      if (!grid) throw new Error("grid が無い");
      return grid;
    };
    const { gw, gh, cellColor: before } = at(layers.slice(0, near));
    const after = at([...layers.slice(0, near), { ...layers[near], ...patch }]).cellColor;
    const wrap = (v: number, n: number) => (tileable ? (v + n) % n : v);
    const inside = (x: number, y: number) => x >= 0 && x < gw && y >= 0 && y < gh;

    // 足したセルを 4 近傍でまとめる。apart で離れているので 1 つの塊が 1 枚の葉になる
    const leaf = new Int32Array(gw * gh).fill(-1);
    const leaves: number[][] = [];
    after.forEach((c, i) => {
      if (c === before[i] || leaf[i] >= 0) return;
      const cells = [i];
      leaf[i] = leaves.length;
      for (const j of cells) {
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1],
        ]) {
          const x = wrap((j % gw) + dx, gw);
          const y = wrap(Math.floor(j / gw) + dy, gh);
          const k = y * gw + x;
          if (!inside(x, y) || after[k] === before[k] || leaf[k] >= 0) continue;
          leaf[k] = leaves.length;
          cells.push(k);
        }
      }
      leaves.push(cells);
    });

    return leaves.map((cells, n) => {
      let best = Number.POSITIVE_INFINITY;
      after.forEach((c, j) => {
        if (c !== 1 || leaf[j] === n) return;
        for (const i of cells) {
          let dx = Math.abs((i % gw) - (j % gw));
          let dy = Math.abs(Math.floor(i / gw) - Math.floor(j / gw));
          if (tileable) {
            dx = Math.min(dx, gw - dx);
            dy = Math.min(dy, gh - dy);
          }
          best = Math.min(best, dx + dy);
        }
      });
      return best;
    });
  };
  const seeds = [1, 2, 3, 4, 5, 6, 7, 8];

  it.each([true, false])(
    "どの葉も、ほかの葉に接さず seedReach 以内にある (tileable: %s)",
    (tileable) => {
      const d = seeds.flatMap((s) => gaps({}, tileable, s));
      expect(Math.min(...d)).toBe(2);
      expect(Math.max(...d)).toBeLessThanOrEqual(reach);
      // 対照: 種を好きな位置に置くと、離れた葉が出る
      const free = { seedNear: undefined, seedReach: undefined };
      expect(Math.max(...seeds.flatMap((s) => gaps(free, tileable, s)))).toBeGreaterThan(reach);
    },
  );

  it("seedReach が無いと、種が必ず接するので葉が 1 枚も付かない", () => {
    expect(gaps({ seedReach: undefined }, true, 1234)).toHaveLength(0);
  });
});

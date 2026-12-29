// 使い込み: 布の上で起きたこと (洗い・擦れ・泥・雨・雪) の色と盛り上がり。fabric.ts が 1 行ずつ呼ぶ。
// 大きさはすべて mm で、配置は周期ノイズと割り切れる升目で決めるので、端がつながり画素数にも依らない。
import { hash2 } from "@/core/paint.js";
import { HALF, LIGHT } from "./cloth";
import { type Cells, fillRow, type Octave, octaves, repeats, smooth } from "./octave";

/** 並び順が URL の番号 (1 から)。共有 URL が変わるので、並べ替えず末尾に足す */
export const WEARS = ["washed", "worn", "mud", "rain", "snow"] as const;
export type WearKind = (typeof WEARS)[number];

type Size = { w: number; h: number };
type Row = Float32Array;

/** 1 行ぶんの結果。at(y) で更新する */
export interface WearRow {
  at(y: number): void;
  /** 載るものの色と、その濃さのむら */
  color: readonly [number, number, number];
  tone: Row;
  /** 色が載る割合。crown > 0 なら糸の山、< 0 なら谷に多く付く */
  cover: Row;
  crown: number;
  /** 染料が抜けた割合 / 濡れて暗くなる割合 / 布の凹凸が残る割合 */
  bleach: Row;
  dark: Row;
  keep: Row;
  shade: Row;
  gloss: Row;
}

/** 高さと、それを求める途中で出た値 (使い道は種類ごと) */
interface Line {
  height: Row;
  a: Row;
  b: Row;
  c: Row;
}

/** 折れじわ。ノイズが 0 を横切る線で面の傾きが切り替わり、稜線と谷になる */
const CREASES = [
  [1, 1],
  [0.55, 0.5],
  [0.3, 0.22],
  [0.16, 0.09],
] as const;

/** 升目ごとに 1 粒を置く。升からはみ出さない大きさに抑え、隣の升だけ見れば足りるようにする */
interface Drops {
  cell: number;
  /** 粒のある升の割合 */
  density: number;
  radius: (r: number) => number;
  /** 輪郭のゆがみ (0 = 円) */
  wobble: number;
  seed: number;
}

/** w×h の画像を 1 行ずつ描く。amount は 1 で標準の強さ */
export function wearPainter(
  kind: WearKind,
  w: number,
  h: number,
  layer: { tile: Size; seed: number },
  amount: number,
): WearRow {
  const { tile, seed } = layer;
  const px = { w: tile.w / w, h: tile.h / h };
  const row = () => new Float32Array(w);
  const noise = (salt: number, list: Cells) => octaves(w, h, tile, list, seed ^ salt);
  const out: WearRow = {
    at: () => {},
    color: [0, 0, 0],
    tone: row(),
    cover: row(),
    crown: 0,
    bleach: row(),
    dark: row(),
    keep: row().fill(1),
    shade: row(),
    gloss: row(),
  };

  // 傾きは決まった幅で測る。画素ごとの差にすると、画素数で陰影の強さが変わる
  const stepX = Math.max(1, Math.round(0.2 / px.w));
  const stepY = Math.min(16, Math.max(1, Math.round(0.2 / px.h)));
  // 上下の行は次の行でも使うので、計算した行を必要な本数だけ取っておく
  const lines = Array.from({ length: stepY * 2 + 1 }, () => ({
    y: Number.NaN,
    height: row(),
    a: row(),
    b: row(),
    c: row(),
  }));
  const [slopeX, slopeY] = [row(), row()];
  /** 高さ (mm) の行から傾きを求めて陰影を足し、その行を返す。draw は line を埋める */
  const relief = (y: number, draw: (v: number, line: Line) => void, gain: number): Line => {
    const at = (q: number) => {
      const line = lines[((q % lines.length) + lines.length) % lines.length];
      if (line.y !== q) {
        draw((((q % h) + h) % h) / h + 0.5 / h, line);
        line.y = q;
      }
      return line;
    };
    const [before, here, after] = [at(y - stepY).height, at(y), at(y + stepY).height];
    for (let x = 0; x < w; x++) {
      const l = here.height[x >= stepX ? x - stepX : x - stepX + w];
      const r = here.height[x + stepX < w ? x + stepX : x + stepX - w];
      const gx = (r - l) / (2 * stepX * px.w);
      const gy = (after[x] - before[x]) / (2 * stepY * px.h);
      slopeX[x] = gx;
      slopeY[x] = gy;
      const n = Math.sqrt(gx * gx + gy * gy + 1);
      out.shade[x] = gain * ((-gx * LIGHT[0] - gy * LIGHT[1] + LIGHT[2]) / (n * LIGHT[2]) - 1);
    }
    return here;
  };

  /** しわの高さ (mm) と、稜線の擦れ具合 (0..1) */
  const creases = (cell: number, salt: number) => {
    const folds = CREASES.map(([scale, amp], i) => {
      // 小さい・細長い寸法では升目が縮む。高さも実際の升目に合わせ、しわの傾きを保つ
      const size = Math.min(...[tile.w, tile.h].map((mm) => mm / repeats(mm, cell * scale, 2)));
      return {
        noise: noise(salt + i * 977, [[cell * scale, 1]]),
        amp: amp * size * 0.06 * (i % 2 ? -1 : 1),
        weight: amp,
      };
    });
    // 稜線は同じ強さで続かず、擦れた所だけ白く途切れる
    const rub = noise(salt + 71, [
      [16, 0.8],
      [4, 0.6],
      [1.2, 0.4],
    ]);
    const n = row();
    return (v: number, { height, a: crest, b: patch }: Line) => {
      height.fill(0);
      crest.fill(0);
      for (const f of folds) {
        fillRow(f.noise, v, n);
        for (let x = 0; x < w; x++) {
          const q = n[x] * n[x];
          height[x] += f.amp * Math.sqrt(q + 0.012);
          crest[x] += f.weight / (1 + q * 1800);
        }
      }
      fillRow(rub, v, patch);
      for (let x = 0; x < w; x++) crest[x] *= smooth(-0.9, 1.3, patch[x]);
    };
  };

  /** 粒。1 行に掛かる粒ごとに、列・中心からの距離 (半径 = 1)・半径を渡す */
  const drops = (d: Drops) => {
    const nx = repeats(tile.w, d.cell);
    const ny = repeats(tile.h, d.cell);
    const [cw, ch] = [tile.w / nx, tile.h / ny];
    const rnd = (i: number, j: number, k: number) => hash2(i, j, d.seed + k * 7919);
    // 標本が粗いと点滅して見えるので、画素より小さい粒は薄くする
    const visible = (r: number) => smooth(0.5, 1.5, r / Math.max(px.w, px.h));
    return (v: number, each: (x: number, dist: number, r: number, seen: number) => void) => {
      const y = v * tile.h;
      const j0 = Math.floor(y / ch);
      for (let dj = -1; dj <= 1; dj++) {
        const j = (j0 + dj + ny) % ny;
        for (let i = 0; i < nx; i++) {
          if (rnd(i, j, 0) >= d.density) continue;
          const r = d.radius(rnd(i, j, 1));
          const seen = visible(r);
          if (seen === 0) continue;
          const dy = y - (j0 + dj + 0.2 + 0.6 * rnd(i, j, 2)) * ch;
          const reach = r * (1 + d.wobble * 2.2);
          if (Math.abs(dy) >= reach) continue;
          const cx = (i + 0.2 + 0.6 * rnd(i, j, 3)) * cw;
          const [a, b, c] = [4, 5, 6].map((k) => rnd(i, j, k) * Math.PI * 2);
          const from = Math.ceil((cx - reach) / px.w - 0.5);
          const to = Math.floor((cx + reach) / px.w - 0.5);
          for (let x = from; x <= to; x++) {
            const dx = (x + 0.5) * px.w - cx;
            let edge = 1;
            if (d.wobble > 0) {
              const t = Math.atan2(dy, dx);
              edge +=
                d.wobble *
                (Math.sin(3 * t + a) + 0.75 * Math.sin(5 * t + b) + 0.45 * Math.sin(9 * t + c));
            }
            const dist = Math.hypot(dx, dy) / (r * edge);
            if (dist < 1.15) each(((x % w) + w) % w, dist, r, seen);
          }
        }
      }
    };
  };

  switch (kind) {
    case "washed": {
      // 洗いざらし: 全体に色が抜け、脱水で折れた線だけ白く擦れる
      const patches: Octave[] = noise(0x1d05, [
        [90, 0.8],
        [30, 0.5],
        [8, 0.3],
      ]);
      const fold = creases(60, 0x2a31);
      const m = row();
      out.at = (y) => {
        const v = (y + 0.5) / h;
        const { a: crest } = relief(y, fold, 0.3 * amount);
        fillRow(patches, v, m);
        for (let x = 0; x < w; x++) {
          out.bleach[x] = amount * (0.5 + 0.14 * m[x] + 0.75 * crest[x]);
        }
      };
      break;
    }
    case "worn": {
      // 擦り切れ: よく擦れる所は糸の山から色が抜け、生成りの芯が見える
      const patches: Octave[] = noise(0x3b11, [
        [110, 0.9],
        [35, 0.45],
        [9, 0.3],
        [2.5, 0.25],
      ]);
      const fold = creases(85, 0x4c17);
      const m = row();
      out.color = [184, 176, 156];
      out.crown = 1.2;
      const lo = 1.7 - 0.9 * amount;
      out.at = (y) => {
        const v = (y + 0.5) / h;
        const { a: crest } = relief(y, fold, 0.4 * amount);
        fillRow(patches, v, m);
        for (let x = 0; x < w; x++) {
          const thin = smooth(lo, lo + 0.9, m[x]);
          out.bleach[x] = amount * (0.35 + 0.12 * m[x] + 0.9 * crest[x]) + 0.4 * thin;
          out.cover[x] = 0.5 * thin + 0.25 * amount * crest[x] * crest[x];
          out.tone[x] = 0.05 * m[x];
        }
      };
      break;
    }
    case "mud": {
      // 乾いた泥: 厚く付いた塊、飛び散った粒、こすれて残った薄い膜
      const patches: Octave[] = noise(0x5e23, [
        [75, 0.9],
        [28, 0.55],
        [11, 0.4],
        [4, 0.3],
        [1.6, 0.18],
      ]);
      const lumps: Octave[] = noise(0x6f35, [
        [6, 1],
        [1.1, 0.35],
        [0.5, 0.2],
      ]);
      const splash = [
        { cell: 14, density: 0.45, r: 3.4 },
        { cell: 6, density: 0.4, r: 1 },
      ].map(({ cell, density, r }, i) =>
        drops({
          cell,
          density: Math.min(1, density * amount),
          radius: (t) => r * (0.3 + 0.7 * t * t),
          wobble: 0.08,
          seed: (seed ^ 0x7a41) + i * 311,
        }),
      );
      const lo = 0.95 + (1 - amount) * 1.2;
      out.color = [104, 80, 54];
      const draw = (v: number, { height: to, a: m, b: lump, c: spot }: Line) => {
        fillRow(patches, v, m);
        fillRow(lumps, v, lump);
        spot.fill(0);
        to.fill(0);
        for (const s of splash) {
          s(v, (x, dist, r, seen) => {
            spot[x] = Math.max(spot[x], seen * smooth(1.1, 0.88, dist));
            const dome = Math.sqrt(Math.max(0, 1 - dist * dist));
            to[x] = Math.max(to[x], seen * dome * Math.min(0.7, r * 0.35));
          });
        }
        for (let x = 0; x < w; x++) {
          const thick = smooth(lo, lo + 0.3, m[x]);
          const grain = 0.06 * lump[x] * Math.max(thick, spot[x]);
          to[x] += thick * 0.55 * (1 + 0.25 * lump[x]) + grain;
        }
      };
      out.at = (y) => {
        const { a: m, b: lump, c: spot } = relief(y, draw, 0.6);
        for (let x = 0; x < w; x++) {
          const thick = Math.max(smooth(lo, lo + 0.3, m[x]), spot[x]);
          const film = 0.42 * Math.min(1.4, amount) * smooth(lo - 1.7, lo + 0.1, m[x]);
          out.cover[x] = film + (0.94 - film) * thick;
          // 薄い膜は乾いて白っぽく、厚い所は濃い
          out.tone[x] = 0.2 * (1 - thick) + 0.07 * lump[x];
          out.keep[x] = 1 - 0.85 * thick;
        }
      };
      break;
    }
    case "rain": {
      // 雨: 染みた所は暗く沈み、はじいた水は粒のまま布の目を透かして光る
      const patches: Octave[] = noise(0x1f57, [
        [120, 0.9],
        [40, 0.5],
        [14, 0.3],
        [5, 0.12],
      ]);
      const beads = [
        { cell: 17, density: 0.5, r: 2.6 },
        { cell: 7, density: 0.45, r: 1.1 },
      ].map(({ cell, density, r }, i) =>
        drops({
          cell,
          density: Math.min(1, density * amount),
          radius: (t) => r * (0.35 + 0.65 * t * t),
          wobble: 0,
          seed: (seed ^ 0x2b63) + i * 311,
        }),
      );
      const m = row();
      const lo = 0.1 + (1 - amount) * 1.3;
      const water = (v: number, { height, a: on }: Line) => {
        height.fill(0);
        on.fill(0);
        for (const b of beads) {
          b(v, (x, dist, r, seen) => {
            if (dist >= 1) return;
            height[x] = Math.max(height[x], seen * r * 0.75 * Math.sqrt(1 - dist * dist));
            on[x] = Math.max(on[x], seen * smooth(1, 0.8, dist));
          });
        }
      };
      out.at = (y) => {
        const v = (y + 0.5) / h;
        const { a: on } = relief(y, water, 0.4);
        fillRow(patches, v, m);
        for (let x = 0; x < w; x++) {
          const wet = smooth(lo, lo + 0.4, m[x]);
          const rim = Math.exp(-(((m[x] - lo - 0.05) / 0.07) ** 2));
          out.dark[x] = Math.min(0.75, 0.42 * wet + 0.08 * rim + 0.05 * on[x]);
          out.keep[x] = 1 - 0.5 * on[x];
          const [gx, gy] = [slopeX[x], slopeY[x]];
          const n = Math.sqrt(gx * gx + gy * gy + 1);
          const glint = Math.max(0, (-gx * HALF[0] - gy * HALF[1] + HALF[2]) / n) ** 90;
          // 光は粒を抜けて、光源と反対の縁を明るくする
          const through = Math.max(0, (-gx * 0.55 - gy * 0.65) / n) ** 2;
          out.gloss[x] = on[x] * (200 * glint + 60 * through);
        }
      };
      break;
    }
    case "snow": {
      // 雪: 粉雪が織りの谷から溜まり、多い所は布の目を埋める
      const patches: Octave[] = noise(0x3d71, [
        [80, 0.8],
        [26, 0.5],
        [7, 0.35],
        [2, 0.3],
      ]);
      const powder: Octave[] = noise(0x4e83, [
        [2, 1],
        [0.6, 0.6],
      ]);
      const lo = 0.95 + (1 - amount) * 1.3;
      out.color = [232, 236, 242];
      out.crown = -1.3;
      const draw = (v: number, { height: to, a: m, b: dust }: Line) => {
        fillRow(patches, v, m);
        fillRow(powder, v, dust);
        for (let x = 0; x < w; x++) {
          to[x] = 0.4 * smooth(lo + 0.3, lo + 1.3, m[x]) * (1 + 0.25 * dust[x]);
        }
      };
      out.at = (y) => {
        const { a: m, b: dust } = relief(y, draw, 0.5);
        for (let x = 0; x < w; x++) {
          const fall = smooth(lo - 0.6, lo + 1.1, m[x] + 0.18 * dust[x]);
          out.cover[x] = Math.min(0.95, 0.12 * Math.min(1, amount) + 0.9 * fall);
          out.tone[x] = 0.025 * dust[x];
          out.keep[x] = 1 - 0.75 * fall;
        }
      };
      break;
    }
  }
  return out;
}

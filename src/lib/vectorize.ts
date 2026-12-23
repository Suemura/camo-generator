// index マップ → 輪郭の SVG (docs/02-spec.md §2.3)。
// 色ごとに独立に輪郭を取って単純化すると、2 色が共有する境界が別々にずれて隙間が出る。そこで画素の角を頂点とする
// 境界グラフを作り、分岐点 (3 色以上が接する角・キャンバス端) で区切った弧を 1 度だけ単純化して両側の色で共有する。
import type { GenResult } from "@/core/camo.js";

export interface ContourOptions {
  /** 単純化の許容誤差 (px)。直線を画素化した階段の振れ (±0.5px) を 1 本の線分に戻せる大きさにする */
  tolerance?: number;
  /** 並べて使うマップ。向かい合う端で同じ境界の位置を揃える */
  tileable?: boolean;
}

export const DEFAULT_TOLERANCE = 0.75;

const OUTSIDE = 255;
/** 端を挟んで同じ境界とみなす段差の上限 (px) */
const SEAM_MAX_STEP = 4;
/** 直線とみなす最短の長さ (辺数) と、当てはめた線からの最大のずれ (px)。直線の階段は ±0.5px に収まる */
const STRAIGHT_MIN_EDGES = 16;
const STRAIGHT_MAX_ERROR = 0.5;
/** 線分の当てはめで頂点を動かせる上限 (px)。鋭角の先端が飛び出すのを防ぐ */
const MAX_VERTEX_SHIFT = 1;
/** 幅がこれ以下の先端 (px) は画素の角を頂点に固定する。固定しないと 1px 幅の線が三角に痩せて面積が半分になる */
const TIP_MAX_WIDTH = 2;
/** 単純化で面の面積がこの割合を超えて変わったら、その輪郭は画素の角のまま出す。細い帯や小さい島が潰れるのを防ぐ */
const MAX_AREA_CHANGE = 0.25;

class IntBuffer {
  data = new Int32Array(1 << 12);
  length = 0;
  push(v: number) {
    if (this.length === this.data.length) {
      const next = new Int32Array(this.data.length * 2);
      next.set(this.data);
      this.data = next;
    }
    this.data[this.length++] = v;
  }
}

/**
 * タイルの左右 (上下) 端に達する境界の位置合わせ。斜めの境界が端を横切ると画素化で両端の位置が数 px ずれるため、
 * 同じ 2 色の境界を組にして中点へ寄せる。返り値は 2 倍座標 (辺 a / 辺 b の位置 → 移動先)
 */
function matchSeam(n: number, at: (side: 0 | 1, i: number) => number) {
  const breaks = ([0, 1] as const).map((side) => {
    const out: number[] = [];
    for (let i = 1; i < n; i++) if (at(side, i - 1) !== at(side, i)) out.push(i);
    return out;
  });
  const moved = [new Map<number, number>(), new Map<number, number>()];
  const pos = [0, 0];
  while (pos[0] < breaks[0].length && pos[1] < breaks[1].length) {
    const a = breaks[0][pos[0]];
    const b = breaks[1][pos[1]];
    if (a === b) {
      pos[0]++;
      pos[1]++;
      continue;
    }
    const near = a < b ? 0 : 1;
    const lo = Math.min(a, b);
    const hi = Math.max(a, b);
    const next = breaks[near][pos[near] + 1] ?? n;
    if (
      hi - lo <= SEAM_MAX_STEP &&
      next > hi && // 間に別の境界があれば対応が一意でない
      at(0, a - 1) === at(1, b - 1) &&
      at(0, a) === at(1, b)
    ) {
      moved[0].set(a, a + b);
      moved[1].set(b, a + b);
      pos[0]++;
      pos[1]++;
    } else pos[near]++;
  }
  return moved;
}

/**
 * 点列 (2 倍座標) を単純化し、1/10 px の整数座標で out に足す。fixed の点は動かさず頂点に残す。
 * closed は xs[n] に始点の複製を持つ閉路
 */
function simplify(
  xs: Int32Array,
  ys: Int32Array,
  fixed: Uint8Array,
  n: number,
  closed: boolean,
  tol: number,
  out: IntBuffer,
) {
  // Douglas-Peucker で頂点を選ぶ (距離は 2 倍座標)
  const keep: number[] = [];
  const split = (from: number, to: number) => {
    const stack = [from, to];
    while (stack.length) {
      const b = stack.pop() as number;
      const a = stack.pop() as number;
      const ax = xs[a];
      const ay = ys[a];
      const dx = xs[b] - ax;
      const dy = ys[b] - ay;
      const len = Math.hypot(dx, dy);
      let best = tol * 2;
      let at = -1;
      for (let i = a + 1; i < b; i++) {
        const px = xs[i] - ax;
        const py = ys[i] - ay;
        const d = len ? Math.abs(px * dy - py * dx) / len : Math.hypot(px, py);
        if (d > best) {
          best = d;
          at = i;
        }
      }
      if (at < 0 || isStraight(xs, ys, fixed, a, b)) keep.push(a);
      else stack.push(at, b, a, at); // 前半を先に処理して昇順を保つ
    }
  };
  const last = closed ? n : n - 1;
  const far = closed ? farthest(xs, ys, n, 0) : 0;
  let from = 0;
  for (let i = 1; i <= last; i++) {
    if (i !== last && i !== far && !fixed[i]) continue;
    split(from, i);
    from = i;
  }
  if (!closed) keep.push(last);

  // 区間ごとに最小二乗の直線を当て、隣り合う直線の交点を頂点にする。階段の途中の点をそのまま結ぶより
  // 傾きが正しく、画素化で欠けた角も戻る。弧の両端 (分岐点) は動かさない
  const segments = closed ? keep.length : keep.length - 1;
  const lines: Line[] = [];
  for (let s = 0; s < segments; s++) {
    lines.push(fitLine(xs, ys, keep[s], s + 1 < keep.length ? keep[s + 1] : n));
  }
  for (let v = 0; v < keep.length; v++) {
    let x = xs[keep[v]];
    let y = ys[keep[v]];
    if (!fixed[keep[v]] && (closed || (v > 0 && v < keep.length - 1))) {
      const [px, py, pdx, pdy] = lines[(v + segments - 1) % segments];
      const [qx, qy, qdx, qdy] = lines[v];
      const cross = pdx * qdy - pdy * qdx;
      const t = ((qx - px) * qdy - (qy - py) * qdx) / cross;
      const ix = px + t * pdx;
      const iy = py + t * pdy;
      if (Math.hypot(ix - x, iy - y) <= MAX_VERTEX_SHIFT * 2) {
        x = ix;
        y = iy;
      }
    }
    out.push(Math.round(x * 5));
    out.push(Math.round(y * 5));
  }
}

type Line = [x: number, y: number, dx: number, dy: number];

/** 画素化した 1 本の直線か。弦からの距離だけで見ると、階段の端どうしを結んだ弦が傾いて長い直線が細切れになる */
function isStraight(xs: Int32Array, ys: Int32Array, fixed: Uint8Array, a: number, b: number) {
  if (b - a < STRAIGHT_MIN_EDGES) return false;
  const [x, y, dx, dy] = fitLine(xs, ys, a, b);
  for (let i = a; i <= b; i++) {
    if (fixed[i]) continue;
    if (Math.abs((xs[i] - x) * dy - (ys[i] - y) * dx) > STRAIGHT_MAX_ERROR * 2) return false;
  }
  return true;
}

function farthest(xs: Int32Array, ys: Int32Array, n: number, from: number): number {
  let best = -1;
  let at = from;
  for (let i = 0; i < n; i++) {
    const d = (xs[i] - xs[from]) ** 2 + (ys[i] - ys[from]) ** 2;
    if (d > best) {
      best = d;
      at = i;
    }
  }
  return at;
}

/** 区間 a..b の点に当てた直線 [通過点 x, y, 方向 x, y]。両端の点は角の丸まりを含むので、足りるときは除く */
function fitLine(xs: Int32Array, ys: Int32Array, a: number, b: number): Line {
  if (b - a < 4) {
    return [xs[a], ys[a], xs[b] - xs[a], ys[b] - ys[a]];
  }
  const n = b - a - 1;
  let mx = 0;
  let my = 0;
  for (let i = a + 1; i < b; i++) {
    mx += xs[i];
    my += ys[i];
  }
  mx /= n;
  my /= n;
  let sxx = 0;
  let syy = 0;
  let sxy = 0;
  for (let i = a + 1; i < b; i++) {
    const dx = xs[i] - mx;
    const dy = ys[i] - my;
    sxx += dx * dx;
    syy += dy * dy;
    sxy += dx * dy;
  }
  const angle = Math.atan2(2 * sxy, sxx - syy) / 2;
  return [mx, my, Math.cos(angle), Math.sin(angle)];
}

// 向き 0..3 = 右・下・左・上
const DX = [1, 0, -1, 0];
const DY = [0, 1, 0, -1];

/** 弧の集まり。弧 a の点は points の first[a] 番目から last[a] 番目まで、両側の色は left / right (進行方向基準) */
interface Arcs {
  points: IntBuffer;
  first: IntBuffer;
  last: IntBuffer;
  left: IntBuffer;
  right: IntBuffer;
  /** 始点と終点 (角の番号 × 4 + 向き) */
  from: IntBuffer;
  to: IntBuffer;
  /** 分岐点を通らない閉路なら 1 */
  closed: IntBuffer;
  /** 画素の角をたどったときの符号付き面積の寄与 (px² の 2 倍)。輪郭 1 周分を足すと面積になる */
  area: number[];
  /** 弧の点を、単純化しない画素の角に差し替える */
  redrawExact: (a: number) => void;
}

function traceArcs(res: GenResult, colors: number, tol: number, tileable: boolean): Arcs {
  const { w, h, index } = res;
  // 外周を OUTSIDE で囲む。角 (x, y) の番号 c = y*W+x に対し、左上の画素が px[c]、右下が px[c+W+1]
  const W = w + 2;
  const px = new Uint8Array(W * (h + 2)).fill(OUTSIDE);
  for (let y = 0; y < h; y++) px.set(index.subarray(y * w, (y + 1) * w), (y + 1) * W + 1);
  for (let i = 0; i < index.length; i++) {
    if (index[i] >= colors) throw new Error(`SVG export: color index ${index[i]} has no color`);
  }

  const moved = new Map<number, [number, number]>();
  if (tileable) {
    const [left, right] = matchSeam(h, (side, y) => index[y * w + side * (w - 1)]);
    for (const [y, to] of left) moved.set(y * W, [0, to]);
    for (const [y, to] of right) moved.set(y * W + w, [2 * w, to]);
    const [top, bottom] = matchSeam(w, (side, x) => index[side * (h - 1) * w + x]);
    for (const [x, to] of top) moved.set(x, [to, 0]);
    for (const [x, to] of bottom) moved.set(h * W + x, [to, 2 * h]);
  }

  const STEP = [1, W, -1, -W];
  // 角 c から向き d の辺の左右の画素
  const LEFT = [1, W + 1, W, 0];
  const RIGHT = [W + 1, W, 0, 1];
  const hasEdge = (c: number, d: number) => px[c + LEFT[d]] !== px[c + RIGHT[d]];
  // 訪問済みの辺: 1 = 角から右、2 = 角から下
  const seen = new Uint8Array(px.length);
  const isSeen = (c: number, d: number) =>
    d < 2 ? seen[c] & (d + 1) : seen[c + STEP[d]] & (d - 1);
  const mark = (c: number, d: number) => {
    if (d < 2) seen[c] |= d + 1;
    else seen[c + STEP[d]] |= d - 1;
  };
  const isNode = (c: number) => {
    const degree = +hasEdge(c, 0) + +hasEdge(c, 1) + +hasEdge(c, 2) + +hasEdge(c, 3);
    if (degree !== 2) return degree > 2;
    return c === 0 || c === w || c === h * W || c === h * W + w;
  };

  const points = new IntBuffer();
  const first = new IntBuffer();
  const last = new IntBuffer();
  const left = new IntBuffer();
  const right = new IntBuffer();
  const from = new IntBuffer();
  const to = new IntBuffer();
  const closedArcs = new IntBuffer();
  const area: number[] = [];
  // 作業用: たどった辺の向きと、そこから作る点列
  let dirs = new Uint8Array(1 << 12);
  let pinned = new Uint8Array(0);
  let xs = new Int32Array(0);
  let ys = new Int32Array(0);
  let fixed = new Uint8Array(0);

  /** 分岐点に向き d で着いた輪郭が、同じ色を左 (side = 3) / 右 (side = 1) に見たまま次に進む向き */
  const nextDir = (c: number, d: number, side: 1 | 3) => {
    if (hasEdge(c, (d + side) & 3)) return (d + side) & 3;
    return hasEdge(c, d) ? d : (d - side) & 3;
  };

  let rawArea = 0;
  /** 弧をたどって点を points に足し、終点を返す */
  const trace = (start: number, startDir: number, closed: boolean, exact: boolean) => {
    let c = start;
    let d = startDir;
    let edges = 0;
    for (;;) {
      mark(c, d);
      if (edges === dirs.length) {
        const next = new Uint8Array(edges * 2);
        next.set(dirs);
        dirs = next;
      }
      dirs[edges++] = d;
      c += STEP[d];
      if (closed ? c === start : isNode(c)) break;
      if (!hasEdge(c, d)) d = hasEdge(c, (d + 1) & 3) ? (d + 1) & 3 : (d + 3) & 3;
    }
    if (xs.length < edges * 2 + 2) {
      pinned = new Uint8Array(edges * 2);
      xs = new Int32Array(edges * 4);
      ys = new Int32Array(edges * 4);
      fixed = new Uint8Array(edges * 4);
    }

    // 近い 2 つの角で同じ側へ続けて曲がる所が先端。階段は左右交互に曲がるので当たらない
    pinned.fill(0, 0, edges);
    const turn = (i: number) => (dirs[i % edges] - dirs[(i + edges - 1) % edges]) & 3;
    for (let i = closed ? 0 : 1; i < edges; i++) {
      const t = turn(i);
      if (!t) continue;
      if (exact) pinned[i] = 1;
      for (let j = i + 1; j <= i + TIP_MAX_WIDTH && (closed || j < edges); j++) {
        if (!turn(j)) continue;
        if (turn(j) === t) pinned[i] = pinned[j % edges] = 1;
        break;
      }
    }
    if (!closed) {
      // 弧の端の分岐点での曲がりも数える。両側の色の輪郭で、分岐点の先へ進む辺が違う。
      // 斜めの境界が分岐点に当たっただけの段を固定しないよう、先端の幅より長く続く帯に限る
      let i = 1;
      while (i < edges && !turn(i)) i++;
      let iEnd = i + 1;
      while (iEnd < edges && !turn(iEnd)) iEnd++;
      let j = edges - 1;
      while (j > 0 && !turn(j)) j--;
      let jEnd = j - 1;
      while (jEnd > 0 && !turn(jEnd)) jEnd--;
      const startTip = i < edges && i <= TIP_MAX_WIDTH && iEnd - i > i;
      const endTip = j > 0 && edges - j <= TIP_MAX_WIDTH && j - jEnd > edges - j;
      for (const side of [1, 3] as const) {
        const before = nextDir(start, startDir ^ 2, side) ^ 2;
        const after = nextDir(c, d, side);
        if (startTip && turn(i) === ((startDir - before) & 3)) pinned[i] = 1;
        if (endTip && turn(j) === ((after - d) & 3)) pinned[j] = 1;
      }
    }

    // 点は辺の中点に置く。角を結ぶと階段の振れが倍になる
    let n = 0;
    const push = (x: number, y: number, pin: 0 | 1) => {
      xs[n] = x;
      ys[n] = y;
      fixed[n++] = pin;
    };
    const pushNode = (node: number) => {
      const x = node % W;
      const [x2, y2] = moved.get(node) ?? [2 * x, (2 * (node - x)) / W];
      push(x2, y2, 1);
    };
    let x = 2 * (start % W);
    let y = (2 * (start - (start % W))) / W;
    rawArea = 0;
    if (!closed) pushNode(start);
    for (let i = 0; i < edges; i++) {
      if (pinned[i]) push(x, y, 1);
      push(x + DX[dirs[i]], y + DY[dirs[i]], 0);
      rawArea += (x * DY[dirs[i]] - y * DX[dirs[i]]) / 2;
      x += 2 * DX[dirs[i]];
      y += 2 * DY[dirs[i]];
    }
    if (closed) {
      // 閉路の始点は頂点として残るので、直線の途中ではなく必ず張り出した点から始める
      const at = farthest(xs, ys, n, 0);
      for (const list of [xs, ys, fixed]) rotate(list, n, at);
      xs[n] = xs[0];
      ys[n] = ys[0];
    } else pushNode(c);
    simplify(xs, ys, fixed, n, closed, tol, points);
    return c * 4 + d;
  };
  const add = (c: number, d: number, closed: boolean) => {
    left.push(px[c + LEFT[d]]);
    right.push(px[c + RIGHT[d]]);
    from.push(c * 4 + d);
    closedArcs.push(+closed);
    first.push(points.length / 2);
    to.push(trace(c, d, closed, false));
    area.push(rawArea);
    last.push(points.length / 2 - 1);
  };

  for (let y = 0; y <= h; y++) {
    for (let c = y * W; c <= y * W + w; c++) {
      if (!isNode(c)) continue;
      for (let d = 0; d < 4; d++) if (hasEdge(c, d) && !isSeen(c, d)) add(c, d, false);
    }
  }
  // 残りは分岐点を通らない閉路 (穴と島)
  for (let y = 0; y <= h; y++) {
    for (let c = y * W; c <= y * W + w; c++) {
      if (hasEdge(c, 0) && !isSeen(c, 0)) add(c, 0, true);
    }
  }
  return {
    points,
    first,
    last,
    left,
    right,
    from,
    to,
    closed: closedArcs,
    area,
    redrawExact: (a) => {
      first.data[a] = points.length / 2;
      trace(from.data[a] >> 2, from.data[a] & 3, closedArcs.data[a] === 1, true);
      last.data[a] = points.length / 2 - 1;
    },
  };
}

function rotate(a: Int32Array | Uint8Array, n: number, by: number) {
  const head = a.slice(0, by);
  a.copyWithin(0, by, n);
  a.set(head, n - by);
}

/** 1/10 px の整数 → SVG の数値。符号が区切りを兼ねるので、正の数だけ前に空白が要る */
function num(v: number): string {
  const a = Math.abs(v);
  const whole = Math.floor(a / 10);
  const frac = a % 10;
  return `${v < 0 ? "-" : " "}${whole || !frac ? whole : ""}${frac ? `.${frac}` : ""}`;
}

/** 同じ色を左に見て 1 周する輪郭の一覧。輪郭は向きつきの弧 (弧 × 2 + 逆向きなら 1) の列 */
function traceContours(arcs: Arcs): number[][] {
  const count = arcs.left.length;
  const from = arcs.from.data;
  const to = arcs.to.data;
  const closed = arcs.closed.data;
  // 分岐点から出る向きつきの弧
  const outgoing = new Map<number, number>();
  for (let a = 0; a < count; a++) {
    if (closed[a]) continue;
    outgoing.set(from[a], a * 2);
    outgoing.set(to[a] ^ 2, a * 2 + 1);
  }
  const contours: number[][] = [];
  const used = new Uint8Array(count * 2);
  for (let first = 0; first < count * 2; first++) {
    const color = (first & 1 ? arcs.right : arcs.left).data[first >> 1];
    if (used[first] || color === OUTSIDE) continue;
    const contour: number[] = [];
    contours.push(contour);
    // 分岐点では左折 → 直進 → 右折の順に、最初にある弧へ進む
    let half = first;
    for (;;) {
      used[half] = 1;
      contour.push(half);
      if (closed[half >> 1]) break;
      const end = half & 1 ? from[half >> 1] ^ 2 : to[half >> 1];
      const node = end & ~3;
      const dir = end & 3;
      const next =
        outgoing.get(node | ((dir + 3) & 3)) ??
        outgoing.get(node | dir) ??
        outgoing.get(node | ((dir + 1) & 3));
      if (next === undefined) throw new Error("SVG export: open contour");
      if (next === first) break;
      half = next;
    }
  }
  return contours;
}

/**
 * 単純化で面積が大きく変わった輪郭を画素の角に戻す。弧は隣の色と共有したままなので隙間はできない。
 * 戻した弧が隣の輪郭の面積も変えるので、増えなくなるまで繰り返す
 */
function keepSmallFaces(arcs: Arcs, contours: number[][]) {
  const exact = new Uint8Array(arcs.left.length);
  const simplified = arcs.area.map((_, a) => arcArea(arcs, a));
  for (let changed = true; changed; ) {
    changed = false;
    for (const contour of contours) {
      let before = 0;
      let after = 0;
      for (const half of contour) {
        const sign = half & 1 ? -1 : 1;
        before += sign * arcs.area[half >> 1];
        after += sign * simplified[half >> 1];
      }
      if (Math.abs(after - before) <= Math.abs(before) * MAX_AREA_CHANGE) continue;
      for (const half of contour) {
        const a = half >> 1;
        if (exact[a]) continue;
        exact[a] = 1;
        arcs.redrawExact(a);
        simplified[a] = arcArea(arcs, a);
        changed = true;
      }
    }
  }
}

/** 単純化した弧の面積の寄与。Arcs.area と同じ単位 */
function arcArea(arcs: Arcs, a: number): number {
  const p = arcs.points.data;
  const first = arcs.first.data[a];
  const last = arcs.last.data[a];
  let sum = 0;
  for (let i = first; i < last; i++) {
    sum += p[2 * i] * p[2 * i + 3] - p[2 * i + 2] * p[2 * i + 1];
  }
  if (arcs.closed.data[a]) sum += p[2 * last] * p[2 * first + 1] - p[2 * first] * p[2 * last + 1];
  return sum / 100;
}

/**
 * 階調の無い index マップを、色ごとに 1 つの path へ変換する。
 * 描画側のアンチエイリアスで境界に下の色が透けないよう、次の順に重ねる:
 * 1. 境界の最も長い色で全面を塗る (この色の path は不要になる)
 * 2. 残りの色どうしの境界の下に、先に塗る方の色の線を敷く。必要な太さは描画側の画素で決まるので、
 *    縮小しても足りるよう拡大率によらない太さにする
 * 3. 残りの色を塗る
 */
export function contourToSvg(res: GenResult, palette: string[], opt: ContourOptions = {}): string {
  const { w, h } = res;
  const arcs = traceArcs(
    res,
    palette.length,
    opt.tolerance ?? DEFAULT_TOLERANCE,
    opt.tileable ?? false,
  );
  const count = arcs.left.length;
  const sides = [arcs.left.data, arcs.right.data];
  const contours = traceContours(arcs);
  keepSmallFaces(arcs, contours);
  const pts = arcs.points.data;
  const firsts = arcs.first.data;
  const lasts = arcs.last.data;

  const weight = palette.map(() => 0);
  for (let a = 0; a < count; a++) {
    for (const side of sides) if (side[a] !== OUTSIDE) weight[side[a]] += lasts[a] - firsts[a] + 1;
  }
  const base = weight.indexOf(Math.max(...weight));

  let cx = 0;
  let cy = 0;
  /** 弧の点を相対座標で足す。skipLast は閉路の終点 (z で閉じる) */
  const lineTo = (parts: string[], half: number, skipFirst: boolean, skipLast: boolean) => {
    const a = half >> 1;
    const back = half & 1;
    const first = firsts[a];
    const last = lasts[a];
    const n = last - first + 1;
    for (let i = skipFirst ? 1 : 0; i < (skipLast ? n - 1 : n); i++) {
      const p = back ? last - i : first + i;
      const x = pts[2 * p];
      const y = pts[2 * p + 1];
      if (x === cx && y === cy) continue;
      if (parts[parts.length - 1][0] === "M") parts.push("l");
      parts.push(num(x - cx), num(y - cy));
      cx = x;
      cy = y;
    }
  };
  const moveTo = (parts: string[], half: number) => {
    const a = half >> 1;
    const p = half & 1 ? lasts[a] : firsts[a];
    cx = pts[2 * p];
    cy = pts[2 * p + 1];
    parts.push(`M${num(cx).trimStart()}${num(cy)}`);
  };

  const under: string[][] = palette.map(() => []);
  const fills: string[][] = palette.map(() => []);
  for (let a = 0; a < count; a++) {
    const [l, r] = [sides[0][a], sides[1][a]];
    if (l === base || r === base || l === OUTSIDE || r === OUTSIDE) continue;
    const parts = under[Math.min(l, r)];
    moveTo(parts, a * 2);
    lineTo(parts, a * 2, true, false);
    if (arcs.closed.data[a]) parts.push("z");
  }
  for (const contour of contours) {
    const color = sides[contour[0] & 1][contour[0] >> 1];
    if (color === base) continue;
    const parts = fills[color];
    moveTo(parts, contour[0]);
    contour.forEach((half, i) => {
      lineTo(parts, half, true, i === contour.length - 1 && !arcs.closed.data[half >> 1]);
    });
    parts.push("z");
  }

  const strokes = under
    .map((parts, c) =>
      parts.length
        ? `<path vector-effect="non-scaling-stroke" stroke="${palette[c]}" d="${parts.join("")}"/>`
        : "",
    )
    .join("");
  const paths = fills
    .map((parts, c) => (parts.length ? `<path fill="${palette[c]}" d="${parts.join("")}"/>` : ""))
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="${palette[base]}"/>${strokes && `<g fill="none" stroke-width="1.5" stroke-linejoin="round">${strokes}</g>`}${paths}</svg>`;
}

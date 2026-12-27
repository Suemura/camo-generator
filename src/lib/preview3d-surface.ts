// 3D プレビューの無地素材 (テープ・ニット・ナイロン・スエード・樹脂) の表面。
// 柄のない部品は色だけだと粘土に見えるので、糸やシボを画像に描き、凹凸と濃淡の両方に使う。
import type { MeshStandardMaterial, Texture } from "three";
import { rng } from "./preview3d-math";

export type SurfaceKind = "webbing" | "knit" | "rib" | "nylon" | "suede" | "molded";

/** 画像 1 枚の物理サイズ (mm)。糸の本数が整数で収まり、上下左右でつながる大きさ */
export const SURFACE_TILE_MM: Record<SurfaceKind, number> = {
  webbing: 14.4,
  knit: 24,
  rib: 14.4,
  nylon: 19.2,
  suede: 40,
  molded: 24,
};

const wrap = (v: number, n: number) => ((v % n) + n) % n;

/** つながる値ノイズ (0〜1)。cells: 縦横の格子数 */
function noise(cx: number, cy: number, r: () => number) {
  const g = Float32Array.from({ length: cx * cy }, () => r());
  const f = (t: number) => t * t * (3 - 2 * t);
  return (u: number, v: number) => {
    const x = wrap(u, 1) * cx;
    const y = wrap(v, 1) * cy;
    const i = Math.floor(x);
    const j = Math.floor(y);
    const a = f(x - i);
    const b = f(y - j);
    const at = (p: number, q: number) => g[(q % cy) * cx + (p % cx)];
    return (
      (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) +
      (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b
    );
  };
}

/** 素材ごとの高さ (0〜1) と、糸や染めのむら (1 前後の倍率)。u, v は画像 1 枚が 1 周期 */
export function surfaceSampler(
  kind: SurfaceKind,
  seed = 5,
): (u: number, v: number) => [number, number] {
  const r = rng(seed);
  const mm = SURFACE_TILE_MM[kind];
  const blotch = noise(5, 5, r);
  const fine = noise(97, 97, r);
  if (kind === "webbing") {
    // 太いナイロン糸が長さ方向 (u) に並び、よこ糸をまたぐたびに山になる。隣の糸とは半周期ずれる
    const yarns = 16;
    const picks = 8;
    const tone = Array.from({ length: yarns }, () => 0.9 + r() * 0.2);
    const fibre = noise(24, 160, r);
    return (u, v) => {
      const j = Math.floor(v * yarns);
      const across = Math.sin(Math.PI * wrap(v * yarns, 1));
      const along = Math.abs(Math.sin(Math.PI * (u * picks + (j % 2) / 2)));
      const h = Math.sqrt(across) * (0.3 + 0.7 * Math.sqrt(along));
      return [h * (0.9 + 0.1 * fibre(u, v)), tone[wrap(j, yarns)] * (0.84 + 0.32 * fibre(u, v))];
    };
  }
  if (kind === "knit") {
    // 天竺編み: V 字の編み目が縦に連なる。糸は杢 (濃淡の繊維を混ぜて紡いだ) で、縦の列ごとにもむらがある
    const wales = 20;
    const courses = 24;
    const yarn = noise(wales * 2, courses, r);
    return (u, v) => {
      const x = wrap(u * wales, 1);
      const y = v * courses;
      const s = Math.abs(x - 0.5) * 2; // 0 = 列の中央、1 = 列の境
      const p = wrap(y - s * 0.95, 1) - 0.5;
      const body = Math.max(0, 1 - (p / 0.5) ** 2) * Math.max(0, 1 - ((s - 0.5) / 0.56) ** 2);
      return [Math.sqrt(body), 0.8 + 0.28 * yarn(u, v) + 0.16 * blotch(u, v)];
    };
  }
  if (kind === "rib") {
    // 縦うねの伸びる編み地: 長さ方向 (u) に走るうねを、細かい編み目が横切る
    const ribs = 11;
    const picks = 30;
    const fibre = noise(40, 90, r);
    return (u, v) => {
      const a = Math.sin(Math.PI * wrap(v * ribs, 1));
      const b = Math.abs(Math.sin(Math.PI * u * picks));
      return [Math.sqrt(a) * (0.72 + 0.28 * b), 0.86 + 0.28 * fibre(u, v)];
    };
  }
  if (kind === "nylon") {
    // コーデュラ: 太さの揃わない糸の平織り
    const n = 24;
    const warp = Array.from({ length: n }, () => 0.85 + r() * 0.3);
    const weft = Array.from({ length: n }, () => 0.85 + r() * 0.3);
    return (u, v) => {
      const i = Math.floor(u * n);
      const j = Math.floor(v * n);
      const a = Math.sin(Math.PI * wrap(u * n, 1));
      const b = Math.sin(Math.PI * wrap(v * n, 1));
      const over = (i + j) % 2 === 0;
      const h = over ? Math.sqrt(a) * (0.45 + 0.55 * b) : Math.sqrt(b) * (0.45 + 0.55 * a);
      return [h, (over ? warp[wrap(i, n)] : weft[wrap(j, n)]) * (0.86 + 0.28 * fine(u, v))];
    };
  }
  if (kind === "suede") {
    // 起毛した革: 向きの揃わない短い毛と、こすれて寝た毛の濃淡
    const nap = noise(150, 60, r);
    const mid = noise(23, 23, r);
    return (u, v) => {
      const h = 0.55 * nap(u, v) + 0.45 * fine(u, v);
      return [h, 0.72 + 0.26 * h + 0.18 * blotch(u, v) + 0.14 * mid(u, v)];
    };
  }
  // 射出成形の樹脂: 金型の梨地
  const grain = noise(61, 61, r);
  return (u, v) => {
    const h = 0.6 * grain(u, v) + 0.4 * fine(u, v);
    return [h, 0.94 + 0.08 * h + 0.04 * blotch(u, v)];
  };
}

/** 糸の高さに対する傾きの強さ (画像の法線を作るときの倍率) */
const RELIEF: Record<SurfaceKind, number> = {
  webbing: 5,
  knit: 5,
  rib: 5,
  nylon: 4,
  suede: 3.2,
  molded: 2,
};

/** 表面の画像 (RGBA)。RG = 法線の傾き、B = 濃淡 (128 で等倍)。上下左右でつながる */
export function surfaceMap(kind: SurfaceKind, size: number, seed = 5): Uint8ClampedArray {
  const at = surfaceSampler(kind, seed);
  const h = new Float32Array(size * size);
  const c = new Float32Array(size * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [a, b] = at((x + 0.5) / size, (y + 0.5) / size);
      h[y * size + x] = a;
      // 糸の間は影になって暗い
      c[y * size + x] = b * (kind === "molded" ? 1 : 0.62 + 0.5 * a);
    }
  }
  const out = new Uint8ClampedArray(size * size * 4);
  const p = (x: number, y: number) => h[wrap(y, size) * size + wrap(x, size)];
  const k = (RELIEF[kind] * size) / 512;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (p(x - 1, y) - p(x + 1, y)) * k;
      // テクスチャは flipY で貼る (v が増える向き = 行 y が減る向き) ので、G は下の行との差
      const ny = (p(x, y + 1) - p(x, y - 1)) * k;
      const l = Math.hypot(nx, ny, 1);
      const o = (y * size + x) * 4;
      out[o] = (nx / l) * 127.5 + 127.5;
      out[o + 1] = (ny / l) * 127.5 + 127.5;
      out[o + 2] = c[y * size + x] * 128;
      out[o + 3] = 255;
    }
  }
  return out;
}

export interface SurfaceOptions {
  /** 画像。シェーダーを組むとき (そのマテリアルを初めて描くとき) に呼ぶ */
  map: () => Texture;
  kind: SurfaceKind;
  /** 凹凸と濃淡の強さ */
  bump: number;
  shade: number;
  /** 折れじわ (数 cm の凹凸)。布のたるみや革の馴染み */
  crumple?: { map: { value: Texture }; amount: number };
  /**
   * 型紙の UV に沿わせる。無指定は 3 方向からの投影で貼る。
   * 指定していても、UV を持たない部品 (GLB では全頂点が同じ値) は投影に落とす
   */
  uv?: boolean;
}

/** 折れじわの画像 1 枚の大きさ (mm) */
const CRUMPLE_MM = 210;

/**
 * 素材に表面を重ねる。UV を使わないもの (靴・手袋・樹脂) は、立体の座標から 3 方向に投影する。
 * モデルは動かずカメラだけが回るので、ワールド座標 (mm) がそのまま実寸になる。
 */
export function applySurface(mat: MeshStandardMaterial, o: SurfaceOptions) {
  const mm = SURFACE_TILE_MM[o.kind];
  mat.customProgramCacheKey = () => `surface-${o.uv ? "uv" : "tri"}-${o.crumple ? 1 : 0}`;
  mat.onBeforeCompile = (s) => {
    s.uniforms.surfaceMap = { value: o.map() };
    // UV は 1.0 = 1m、投影は mm
    s.uniforms.surfaceScale = { value: (o.uv ? 1000 : 1) / mm };
    s.uniforms.surfaceBump = { value: o.bump };
    s.uniforms.surfaceShade = { value: o.shade };
    if (o.crumple) {
      s.uniforms.surfaceFold = o.crumple.map;
      s.uniforms.surfaceFoldAmount = { value: o.crumple.amount };
    }
    s.vertexShader = s.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vSurfP;
varying vec3 vSurfN;
varying vec2 vSurfUv;`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
vSurfP = (modelMatrix * vec4(transformed, 1.0)).xyz;
vSurfN = mat3(modelMatrix) * objectNormal;
vSurfUv = uv;`,
      );
    s.fragmentShader = s.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vSurfP;
varying vec3 vSurfN;
varying vec2 vSurfUv;
uniform sampler2D surfaceMap;
uniform float surfaceScale;
uniform float surfaceBump;
uniform float surfaceShade;
${o.crumple ? "uniform sampler2D surfaceFold;\nuniform float surfaceFoldAmount;" : ""}
// 3 方向の投影を面の向きで混ぜる。xyz = ワールド座標での法線のずれ、w = 濃淡
vec4 surfTri(sampler2D t, vec3 p, vec3 w) {
  vec3 a = texture2D(t, p.zy).xyz, b = texture2D(t, p.xz).xyz, c = texture2D(t, p.xy).xyz;
  vec2 u = a.xy * 2.0 - 1.0, v = b.xy * 2.0 - 1.0, q = c.xy * 2.0 - 1.0;
  return vec4(vec3(0.0, u.y, u.x) * w.x + vec3(v.x, 0.0, v.y) * w.y + vec3(q, 0.0) * w.z, dot(vec3(a.z, b.z, c.z), w));
}`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
vec3 surfW = pow(abs(normalize(vSurfN)), vec3(5.0));
surfW /= surfW.x + surfW.y + surfW.z;
${
  o.uv
    ? `// UV が面の中で変わらない部品は、画像の 1 点を引き伸ばさないよう投影にする
bool surfFlat = fwidth(vSurfUv) == vec2(0.0);
vec4 surf;
if (surfFlat) surf = surfTri(surfaceMap, vSurfP * surfaceScale * 0.001, surfW);
else {
  vec3 t = texture2D(surfaceMap, vSurfUv * surfaceScale).xyz;
  surf = vec4(t.xy, 0.0, t.z);
}`
    : "vec4 surf = surfTri(surfaceMap, vSurfP * surfaceScale, surfW);"
}
diffuseColor.rgb *= mix(1.0, surf.w * 2.0, surfaceShade);`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        `#include <normal_fragment_maps>
${
  o.uv
    ? `if (surfFlat) normal = normalize(normal + (viewMatrix * vec4(surf.xyz, 0.0)).xyz * surfaceBump);
else {
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition);
  vec2 s0 = dFdx(vSurfUv), s1 = dFdy(vSurfUv);
  vec3 a = cross(q1, normal), b = cross(normal, q0);
  vec3 T = a * s0.x + b * s1.x, B = a * s0.y + b * s1.y;
  float d = max(dot(T, T), dot(B, B));
  float k = d == 0.0 ? 0.0 : inversesqrt(d);
  vec2 m = (surf.xy * 2.0 - 1.0) * surfaceBump;
  normal = normalize(normal + (T * m.x + B * m.y) * k);
}`
    : "normal = normalize(normal + (viewMatrix * vec4(surf.xyz, 0.0)).xyz * surfaceBump);"
}
${
  o.crumple
    ? `{
  vec4 f = surfTri(surfaceFold, vSurfP / ${CRUMPLE_MM.toFixed(1)}, surfW);
  f.xyz += 0.6 * surfTri(surfaceFold, vSurfP.yzx / ${(CRUMPLE_MM / 2.3).toFixed(1)} + 0.37, surfW.yzx).zxy;
  normal = normalize(normal + (viewMatrix * vec4(f.xyz, 0.0)).xyz * surfaceFoldAmount);
}`
    : ""
}`,
      );
  };
}

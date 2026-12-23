// 3D プレビューの「舞台」: 環境光・主光源・屋外の背景。
// 実写 HDRI を持たず、色と明るさを指定した簡単な絵から作る (配信容量と、色かぶりのないスタジオ光のため)。
import {
  BackSide,
  BoxGeometry,
  CanvasTexture,
  Color,
  EquirectangularReflectionMapping,
  FrontSide,
  Mesh,
  MeshBasicMaterial,
  Scene,
  SRGBColorSpace,
} from "three";
import { rng, type Stage3D } from "./preview3d-math";

export interface StageLight {
  /** 環境光の強さ */
  env: number;
  key: { color: number; intensity: number; dir: [number, number, number] };
  rim: { color: number; intensity: number; dir: [number, number, number] };
  /** 床に落ちる影の濃さ */
  shadow: number;
}

// スタジオは無彩色。主光源が当たる面がパレットの色とほぼ同じ明るさになるよう合わせてある
export const STAGE_LIGHT: Record<Stage3D, StageLight> = {
  studio: {
    env: 0.72,
    key: { color: 0xffffff, intensity: 2.0, dir: [-0.85, 0.8, 0.75] },
    rim: { color: 0xffffff, intensity: 0.9, dir: [0.8, 0.5, -0.9] },
    shadow: 0.32,
  },
  // 木漏れ日。葉を通った緑の環境光が主で、日差しは弱め
  forest: {
    env: 1.6,
    key: { color: 0xfff1d6, intensity: 2.2, dir: [-0.5, 1.2, 0.5] },
    rim: { color: 0xdfeccd, intensity: 0.8, dir: [0.7, 0.8, -0.9] },
    shadow: 0.5,
  },
  // 高い太陽と砂の照り返し
  desert: {
    env: 0.95,
    key: { color: 0xffefd8, intensity: 2.7, dir: [-0.6, 1.1, 0.6] },
    rim: { color: 0xffe2b8, intensity: 0.6, dir: [0.8, 0.4, -0.8] },
    shadow: 0.5,
  },
};

/** 撮影スタジオの箱: 上と左右に面光源。無彩色なので迷彩の色を偏らせない */
export function studioScene(): Scene {
  const s = new Scene();
  const panel = (
    v: number,
    size: [number, number, number],
    at: [number, number, number],
    inside = false,
  ) => {
    const m = new Mesh(
      new BoxGeometry(...size),
      new MeshBasicMaterial({ color: new Color(v, v, v), side: inside ? BackSide : FrontSide }),
    );
    m.position.set(...at);
    s.add(m);
  };
  panel(0.3, [20, 14, 20], [0, 4, 0], true);
  panel(2.6, [9, 0.2, 9], [0, 10, 1]); // 天井の大きなソフトボックス
  panel(2.2, [0.2, 7, 7], [-9, 4, 3]); // 左前
  panel(0.9, [0.2, 7, 7], [9, 4, 1]); // 右の補助
  panel(1.6, [6, 5, 0.2], [2, 5, -9]); // 背後
  return s;
}

type Rgb = [number, number, number];
const css = (c: Rgb, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
const mix = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/**
 * 屋外の全周背景 (正距円筒)。被写界深度の浅い写真のように、すべてを柔らかいぼけの重なりで描く。
 * light は環境光用の縮小版。環境光に細部は要らず、大きいまま渡すと GPU メモリを 100MB 近く使う。
 * density は座標系 1 あたりの画素数。画角が狭く全周の 1/8 ほどしか映らないので 2 が望ましい
 */
export function outdoorTextures(
  stage: "forest" | "desert",
  density: number,
): { background: CanvasTexture; light: CanvasTexture } {
  const W = 2048;
  const H = 1024;
  const cv = document.createElement("canvas");
  cv.width = W * density;
  cv.height = H * density;
  const g = cv.getContext("2d");
  if (!g) throw new Error("2D context unavailable");
  g.scale(density, density);
  const r = rng(stage === "forest" ? 41 : 97);
  const vgrad = (stops: [number, Rgb][], y0 = 0, y1 = H) => {
    const l = g.createLinearGradient(0, y0, 0, y1);
    for (const [t, c] of stops) l.addColorStop(t, css(c));
    g.fillStyle = l;
    g.fillRect(0, y0, W, y1 - y0);
  };
  /** ぼけた楕円。左右の端はつなげる */
  const blob = (x: number, y: number, rx: number, ry: number, c: Rgb, a: number, core = 0.35) => {
    for (const ox of [-W, 0, W]) {
      if (x + ox + rx < 0 || x + ox - rx > W) continue;
      g.save();
      g.translate(x + ox, y);
      g.scale(rx, ry);
      const l = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      l.addColorStop(0, css(c, a));
      l.addColorStop(core, css(c, a * 0.85));
      l.addColorStop(1, css(c, 0));
      g.fillStyle = l;
      g.fillRect(-1, -1, 2, 2);
      g.restore();
    }
  };
  const hz = H * 0.5;
  if (stage === "forest") {
    vgrad([
      [0, [150, 172, 120]],
      [0.3, [120, 146, 92]],
      [0.47, [158, 176, 128]],
      [0.5, [104, 110, 70]],
      [0.62, [84, 80, 50]],
      [1, [66, 58, 38]],
    ]);
    // 奥の明るい空気 → 幹 → 葉むらを、手前ほど暗く大きく重ねる
    for (let i = 0; i < 60; i++)
      blob(
        r() * W,
        hz - 14 - r() * 120,
        26 + r() * 60,
        24 + r() * 50,
        [214, 224, 184],
        0.3 + r() * 0.2,
      );
    for (let layer = 0; layer < 3; layer++) {
      const near = layer / 2;
      const trunk = mix([124, 118, 92], [50, 42, 32], near);
      for (let i = 0; i < 46 - layer * 12; i++) {
        const w = 3.5 + near * 9 + r() * 5;
        const x = r() * W;
        const lean = (r() - 0.5) * 40;
        const foot = hz + 8 + near * 34 + r() * 10;
        for (let k = 0; k < 44; k++) {
          const t = k / 43;
          blob(x + lean * t, foot - t * (hz - 40), w * (1 - t * 0.35), 18, trunk, 0.55, 0.6);
        }
      }
      for (let i = 0; i < 900; i++) {
        // 目の高さは抜けていて、上へ行くほど葉が茂る
        const y = r() ** 1.35 * (hz - 34 + near * 10);
        const c = mix(mix([140, 160, 98], [50, 70, 36], near * 0.9), [182, 188, 104], r() * 0.5);
        const s = 5 + r() * (9 + near * 13);
        blob(r() * W, y, s, s * (0.6 + r() * 0.5), c, 0.5, 0.55);
      }
      // 下草と低木
      for (let i = 0; i < 620; i++) {
        const s = 5 + r() * (8 + near * 11);
        blob(
          r() * W,
          hz + near * 34 + (r() - 0.35) * 26,
          s * 1.3,
          s * 0.8,
          mix([126, 138, 80], [58, 70, 36], r() * (0.5 + near * 0.5)),
          0.5,
          0.5,
        );
      }
    }
    // 木漏れ日の玉ぼけ
    for (let i = 0; i < 420; i++) {
      const s = 1.5 + r() * 7;
      blob(r() * W, r() * (hz - 10), s, s, [248, 246, 212], 0.2 + r() * 0.4, 0.85);
    }
    // 落ち葉の地面。足元ほど大きく見える
    for (let i = 0; i < 5200; i++) {
      const d = r() ** 1.7;
      const s = 2 + d * 13;
      blob(
        r() * W,
        hz + 46 + d * (H * 0.45),
        s * 1.6,
        s * 0.7,
        mix([146, 116, 70], [62, 66, 34], r()),
        0.42,
        0.5,
      );
    }
  } else {
    vgrad([
      [0, [104, 142, 186]],
      [0.32, [164, 188, 208]],
      [0.49, [224, 218, 200]],
      [0.5, [206, 180, 138]],
      [0.6, [198, 164, 116]],
      [1, [170, 134, 90]],
    ]);
    // 霞んだ岩山 → 砂丘の稜線
    const ridge = (base: number, amp: number, c: Rgb, seed: number, soft: number) => {
      for (let k = soft; k >= 0; k--) {
        g.fillStyle = css(c, 1 / (k * 0.6 + 1));
        g.beginPath();
        g.moveTo(0, H);
        for (let x = 0; x <= W; x += 8) {
          const a = (x / W) * Math.PI * 2;
          const n =
            Math.sin(a * 3 + seed) * 0.5 +
            Math.sin(a * 7 + seed * 2.3) * 0.3 +
            Math.sin(a * 13 + seed * 4.1) * 0.12;
          g.lineTo(x, base - amp * (0.5 + n * 0.6) - k * 1.6);
        }
        g.lineTo(W, H);
        g.fill();
      }
    };
    ridge(hz + 2, 46, [186, 170, 156], 1.3, 6);
    ridge(hz + 10, 30, [204, 176, 136], 4.2, 7);
    ridge(hz + 34, 26, [212, 178, 128], 2.1, 9);
    for (let i = 0; i < 900; i++) {
      const d = r() ** 1.5;
      blob(
        r() * W,
        hz + 44 + d * (H * 0.44),
        40 + d * 190,
        3 + d * 16,
        r() < 0.5 ? [226, 194, 146] : [168, 132, 88],
        0.16,
      );
    }
    // 低い灌木
    for (let i = 0; i < 34; i++) {
      const x = r() * W;
      const y = hz + 16 + r() * 46;
      const s = 5 + (y - hz) * 0.24;
      for (let k = 0; k < 8; k++)
        blob(x + (r() - 0.5) * s * 3, y - r() * s, s, s * 0.7, [120, 112, 74], 0.4);
    }
  }
  const small = document.createElement("canvas");
  small.width = W / 2;
  small.height = H / 2;
  const sg = small.getContext("2d");
  if (!sg) throw new Error("2D context unavailable");
  sg.imageSmoothingQuality = "high";
  sg.drawImage(cv, 0, 0, small.width, small.height);
  const tex = (c: HTMLCanvasElement) => {
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace;
    t.mapping = EquirectangularReflectionMapping;
    return t;
  };
  return { background: tex(cv), light: tex(small) };
}

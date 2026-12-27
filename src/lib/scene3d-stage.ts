// 3D プレビューの「舞台」: 環境光・主光源・屋外の背景。
// スタジオは色かぶりのない光にするため面光源をコードで組む。屋外は実写 (tools/3d/stages.mjs で加工) を使う。
import {
  BackSide,
  BoxGeometry,
  Color,
  type DataTexture,
  EquirectangularReflectionMapping,
  FrontSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RepeatWrapping,
  Scene,
  SRGBColorSpace,
  Texture,
} from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";
import { GroundedSkybox } from "three/addons/objects/GroundedSkybox.js";
import type { Stage3D } from "./preview3d-math";

export interface StageLight {
  /** 環境光の強さ */
  env: number;
  key: { color: number; intensity: number; dir: [number, number, number] };
  rim: { color: number; intensity: number; dir: [number, number, number] };
  /** 床に落ちる影の濃さ */
  shadow: number;
}

/** 太陽の向き (度)。方位は atan2(z, x) で、ふつうは左手前 (tools/3d/stages.mjs の SUN_AZ) */
function sunDir(elevation: number, azimuth = 135): [number, number, number] {
  const e = (elevation * Math.PI) / 180;
  const a = (azimuth * Math.PI) / 180;
  return [Math.cos(e) * Math.cos(a), Math.sin(e), Math.cos(e) * Math.sin(a)];
}

// スタジオは無彩色。主光源が当たる面がパレットの色とほぼ同じ明るさになるよう合わせてある
export const STAGE_LIGHT: Record<Stage3D, StageLight> = {
  studio: {
    env: 0.72,
    key: { color: 0xffffff, intensity: 2.0, dir: [-0.85, 0.8, 0.75] },
    rim: { color: 0xffffff, intensity: 0.9, dir: [0.8, 0.5, -0.9] },
    shadow: 0.32,
  },
  // 屋外の key は写真に写っている太陽の向き (tools/3d/stages.mjs の出力)
  forest: {
    env: 0.6,
    key: { color: 0xfff0d4, intensity: 2.2, dir: sunDir(39.6) },
    rim: { color: 0xffffff, intensity: 0, dir: [0.7, 0.8, -0.9] },
    shadow: 0.55,
  },
  desert: {
    env: 0.42,
    key: { color: 0xfff3e2, intensity: 2.6, dir: sunDir(46.6) },
    rim: { color: 0xffffff, intensity: 0, dir: [0.8, 0.4, -0.8] },
    shadow: 0.6,
  },
  // 雪面の照り返しで影側も明るい
  snow: {
    env: 0.78,
    key: { color: 0xfff6ea, intensity: 2.4, dir: sunDir(28.3) },
    rim: { color: 0xffffff, intensity: 0, dir: [0.8, 0.4, -0.8] },
    shadow: 0.42,
  },
  sea: {
    env: 0.75,
    key: { color: 0xfff6ea, intensity: 2.9, dir: sunDir(64, 165) },
    rim: { color: 0xffffff, intensity: 0, dir: [0.8, 0.4, -0.8] },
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

/** 背景写真は仰角 22.5° より上を切り落としてある (カメラは見上げないので映らない) */
const SKY_V = 0.625;
/** 撮影時のカメラの高さと、写真を貼る半球の半径 (mm) */
const EYE_MM = 1600;
const SKY_R_MM = 30_000;

export interface Outdoor {
  /** 環境光 (正距円筒の HDR) */
  light: DataTexture;
  /** 写真を貼った地面つきの半球。地面が y = 0 になる */
  sky: Group;
}

/**
 * 屋外の舞台を読み込む。写真の下半分を地面に投影するので、モデルがその場に置かれて見える。
 * maxWidth: 背景の横幅の上限 (スマートフォンでは GPU メモリを抑える)
 */
export async function loadOutdoor(
  stage: Exclude<Stage3D, "studio">,
  maxWidth: number,
  anisotropy: number,
): Promise<Outdoor> {
  const photo = async () => {
    const r = await fetch(`/3d/${stage}.webp`);
    if (!r.ok) throw new Error(`${stage}: ${r.status}`);
    return r.blob();
  };
  const [light, blob] = await Promise.all([new HDRLoader().loadAsync(`/3d/${stage}.hdr`), photo()]);
  // 大きいので、画面を止めないよう別スレッドで展開する
  let image = await createImageBitmap(blob, { imageOrientation: "flipY" });
  if (image.width > maxWidth) {
    const full = image;
    image = await createImageBitmap(full, {
      resizeWidth: maxWidth,
      resizeHeight: Math.round((full.height * maxWidth) / full.width),
      resizeQuality: "high",
    }).finally(() => full.close());
  }
  light.mapping = EquirectangularReflectionMapping;
  const map = new Texture(image);
  map.flipY = false;
  map.colorSpace = SRGBColorSpace;
  map.wrapS = RepeatWrapping;
  map.anisotropy = anisotropy;
  map.needsUpdate = true;
  const mesh = new GroundedSkybox(map, EYE_MM, SKY_R_MM);
  mesh.material.toneMapped = false; // 写真は現像済み
  const uv = mesh.geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, Math.min(1, uv.getY(i) / SKY_V));
  mesh.position.y = EYE_MM;
  mesh.renderOrder = -1;
  mesh.frustumCulled = false;
  const sky = new Group();
  sky.add(mesh);
  return { light, sky };
}

/** GPU 側だけ解放する。次に表示するとき自動で送り直される */
export function releaseSky(o: Outdoor) {
  for (const c of o.sky.children)
    if (c instanceof GroundedSkybox) {
      c.material.map?.dispose();
      c.material.dispose();
      c.geometry.dispose();
    }
}

/** 二度と使わないとき。展開済みの画像は大きいので GC を待たずに解放する */
export function disposeOutdoor(o: Outdoor) {
  o.light.dispose();
  for (const c of o.sky.children)
    if (c instanceof GroundedSkybox) (c.material.map?.image as ImageBitmap | undefined)?.close();
  releaseSky(o);
}

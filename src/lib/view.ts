// 見せ方 (表示モード・枚数・3D のモデルと背景と視点) と URL クエリの相互変換。
// 柄そのものを決める AppState とは分ける。何も書かれていない URL は「拡大」で開く (この対応より前に共有された URL)。
import { MODELS_3D, type Model3D, STAGES_3D, type Stage3D } from "./preview3d-math";
import { DEFAULT_TILES, parseTileCount, type TileSetting } from "./tiling";

const MODES = ["fill", "fit", "tile", "3d"] as const;
export type ViewMode = (typeof MODES)[number];

/** 3D の視点。画面の大きさが違っても同じ構図になるよう、距離と注視点は比で持つ */
export interface Camera3D {
  /** 方位角と仰角 (度) */
  az: number;
  el: number;
  /** 初期構図に対する距離の比 (%) */
  dist: number;
  /** 注視点の位置。被写体の外接球の半径に対する比 (%) */
  target: [number, number, number];
}

export interface ViewState {
  mode: ViewMode;
  tiles: TileSetting;
  model: Model3D;
  stage: Stage3D;
  /** null = モデルごとの初期構図で自動回転 */
  camera: Camera3D | null;
}

export const DEFAULT_VIEW: ViewState = {
  mode: "fill",
  tiles: DEFAULT_TILES,
  model: "mannequin",
  stage: "studio",
  camera: null,
};

const pick = <T extends string>(list: readonly T[], v: string | null, def: T): T =>
  list.find((x) => x === v) ?? def;

function parseCamera(v: string | null): Camera3D | null {
  const n = (v ?? "").split("_").map((x) => (/^-?\d{1,4}$/.test(x) ? Number(x) : Number.NaN));
  if ((n.length !== 3 && n.length !== 6) || n.some(Number.isNaN)) return null;
  const [az, el, dist, x = 0, y = 0, z = 0] = n;
  // 寄れる範囲や見上げる角度の制限はモデルで変わるので、シーン側で掛ける
  if (Math.abs(el) > 90 || dist < 1 || dist > 500) return null;
  if ([x, y, z].some((t) => Math.abs(t) > 100)) return null;
  return { az, el, dist, target: [x, y, z] };
}

export function parseView(search: string): ViewState {
  const q = new URLSearchParams(search);
  const [cols, rows] = (q.get("n") ?? "").split("x").map(parseTileCount);
  return {
    mode: pick(MODES, q.get("v"), DEFAULT_VIEW.mode),
    tiles: cols && rows ? { auto: false, cols, rows } : DEFAULT_TILES,
    model: pick(MODELS_3D, q.get("m"), DEFAULT_VIEW.model),
    stage: pick(STAGES_3D, q.get("b"), DEFAULT_VIEW.stage),
    camera: parseCamera(q.get("a")),
  };
}

/** 表示中のモードに関わるものだけを書く。モデルと背景は、既定が変わっても同じ見た目で開けるよう省略しない */
export function serializeView({ mode, tiles, model, stage, camera }: ViewState): string {
  const q = new URLSearchParams();
  if (mode !== "fill") q.set("v", mode);
  if (mode === "tile" && !tiles.auto) q.set("n", `${tiles.cols}x${tiles.rows}`);
  if (mode === "3d") {
    q.set("m", model);
    q.set("b", stage);
    if (camera) {
      const { az, el, dist, target } = camera;
      const moved = target.some((t) => t !== 0);
      q.set("a", [az, el, dist, ...(moved ? target : [])].join("_"));
    }
  }
  return q.toString();
}

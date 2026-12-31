// 3D プレビューのシーン管理 (three.js 依存は scene3d*.ts に閉じる。Preview3D から動的 import する)。
// 目的: 生成した迷彩で実物を仕立てたときの見え方 (柄の大きさ・縫い目での分断・ひだでの見え) を確かめる。
// シーン単位は mm。モデルは tools/3d が生成した GLB で、マテリアル名ごとにここで着色する。
import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  type ColorRepresentation,
  CustomToneMapping,
  DirectionalLight,
  DoubleSide,
  Group,
  type Material,
  MathUtils,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  RepeatWrapping,
  Scene,
  ShaderChunk,
  ShadowMaterial,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  TOUCH,
  Vector2,
  Vector3,
  WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { CLOTH_ROUGHNESS, type ClothKind, clothMapMm, clothNormalMap } from "./cloth";
import {
  crumpleNormalMap,
  FABRIC_TILE_MM,
  fitDistance,
  LOOP_TILE_MM,
  loopPileMaps,
  type Model3D,
  PACKED_MODELS,
  panelSphere,
  patternScale,
  SPHERE_D_MM,
  type Stage3D,
  UV_UNIT_MM,
} from "./preview3d-math";
import {
  applySurface,
  type SurfaceKind,
  type SurfaceOptions,
  surfaceMap,
} from "./preview3d-surface";
import {
  disposeOutdoor,
  loadOutdoor,
  type Outdoor,
  releaseSky,
  STAGE_LIGHT,
  studioScene,
} from "./scene3d-stage";
import type { Camera3D } from "./view";

const FABRIC = { normal: "/3d/fabric_normal.jpg", rough: "/3d/fabric_rough.jpg" };

// 布地マップを取得できないときの代わり (凹凸なし / 粗さはマテリアルの値のまま)
const FLAT_NORMAL = "rgb(128,128,255)";
const FLAT_ROUGH = "rgb(255,255,255)";

/** 軍靴に多い、くすんだ茶のスエード */
const SUEDE = 0x7a664b;

/** 吊るした布の下端から地面まで */
const HANG_MM = 700;

interface ModelSpec {
  /** 細かい折れじわの強さ。張りのあるナイロンや張った布は弱い */
  crumple: number;
  /** 初期の視線方向 (方位角・仰角、度) */
  view: [number, number];
  /** 接地するもの (床と影を出す) */
  floor: boolean;
  zoom: number;
  /** 背が高く細いモデル。縦に収め、寄ったときは注視点を動かして頭や足元を見られるようにする */
  tall?: boolean;
  /** 横に長いモデルで 1 未満にする。zoom で高さ側に詰めたぶん、縦長の画面で前後が切れるのを防ぐ */
  slim?: number;
  /** 寄れる距離の下限 (外接球の半径に対する比)。大きいモデルでカメラが中へ入るのを防ぐ */
  closest?: number;
  /** 引ける距離の上限 (初期の距離に対する比)。大きいモデルで離れると、背景の写真の地面が放射状に伸びて見える */
  farthest?: number;
  /** 背景の写真を貼った半球の倍率。大きいモデルは遠くから見るので、等倍だと地面が放射状に伸びて見える */
  surroundings?: number;
  /** 接地面のにじんだ影: 横と奥の広がり (底面に対する比) と濃さ。床下が狭く暗い車両は、底面の近くを濃くする */
  contact?: [number, number, number];
}
const SPEC: Record<Model3D, ModelSpec> = {
  jacket: { crumple: 0.24, view: [-22, 7], floor: true, zoom: 1.3 },
  mannequin: { crumple: 0.2, view: [-28, 5], floor: true, zoom: 1.04, tall: true },
  helmet: { crumple: 0.16, view: [-32, 12], floor: true, zoom: 1.2 },
  backpack: { crumple: 0.15, view: [-30, 10], floor: true, zoom: 1.12 },
  vehicle: {
    crumple: 0,
    view: [-52, 9],
    floor: true,
    zoom: 1.7,
    slim: 0.62,
    closest: 1.12,
    farthest: 1.25,
    surroundings: 2,
    contact: [1.2, 1.3, 1.8],
  },
  cloth: { crumple: 0.2, view: [-16, 3], floor: false, zoom: 1.08 },
  sphere: { crumple: 0.07, view: [-20, 12], floor: true, zoom: 1.5 },
};
const FOV = 28;

// 色の判断が目的の画面なので、暗部〜中間調は無変換で通し、明部だけ色相を保って丸める。
// 既製のカーブは迷彩に多い暗い緑・黒を濃く沈ませる (Neutral) か、色相ごと変える (ACES)
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  "vec3 CustomToneMapping( vec3 color ) { return color; }",
  `vec3 CustomToneMapping( vec3 color ) {
  color *= toneMappingExposure;
  float peak = max( color.r, max( color.g, color.b ) );
  const float knee = 0.6;
  if ( peak <= knee ) return color;
  float rolled = 1.0 - ( 1.0 - knee ) * ( 1.0 - knee ) / ( peak + 1.0 - 2.0 * knee );
  return color * rolled / peak;
}`,
);

// ポケットの縁・ベルトの下・装備の隙間に溜まる影 (AO)。モデルの頂点色に焼き込んである (tools/3d/lib.py の bake_ao)。
// 値のまま掛けると明るい迷彩ではほとんど見えないので、濃くしてから使う。広い面もひだで 0.9 前後まで下がっているので、
// 先に 1 へ寄せて柄の色を保ち、隙間だけを濃くする。
// 主光源にも少し効かせ、環境光・映り込み・毛羽の光にはさらに掛ける (隙間の奥まで届く光は少ない)。
// SOFT_AO を付けたマテリアルは焼き込みのまま使う
ShaderChunk.color_fragment = `
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
  vec4 bakedAo = vColor;
  #ifndef SOFT_AO
    bakedAo.rgb = pow( min( vColor.rgb * 1.15, 1.0 ), vec3( 1.9 ) );
  #endif
  diffuseColor *= bakedAo;
#endif`;
ShaderChunk.aomap_fragment += `
#if defined( STANDARD ) && ! defined( SOFT_AO ) && ( defined( USE_COLOR ) || defined( USE_COLOR_ALPHA ) )
  float openness = min( vColor.r * 1.15, 1.0 );
  reflectedLight.indirectDiffuse *= openness;
  reflectedLight.indirectSpecular *= openness * openness;
  #ifdef USE_SHEEN
    sheenSpecularDirect *= openness;
    sheenSpecularIndirect *= openness * openness;
  #endif
#endif`;

/** モデルを読む。gzip で置いてあるものは展開する (サーバーが展開済みで返した場合はそのまま使う) */
async function loadGltf(model: Model3D) {
  if (!PACKED_MODELS.includes(model)) return new GLTFLoader().loadAsync(`/3d/${model}.glb`);
  const res = await fetch(`/3d/${model}.glbz`);
  if (!res.ok) throw new Error(`${model}: HTTP ${res.status}`);
  let data = await res.arrayBuffer();
  if (new DataView(data).getUint16(0) === 0x1f8b) {
    const plain = new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"));
    data = await new Response(plain).arrayBuffer();
  }
  return new GLTFLoader().parseAsync(data, "");
}

export interface Cloth3D {
  kind: ClothKind;
  /** リップストップの格子の間隔 (mm) */
  grid: number;
  /** 凹凸の強さ。1 = 実物相当 */
  relief: number;
}

/** 生地ごとの照り方 (粗さは CLOTH_ROUGHNESS)。綿は毛羽が斜めの光を拾って白む */
const CLOTH_LOOK: Record<ClothKind | "none", { sheen: number; specular: number }> = {
  none: { sheen: 0.35, specular: 0.5 },
  ripstop: { sheen: 0.25, specular: 0.6 },
  twill: { sheen: 0.4, specular: 0.5 },
  hbt: { sheen: 0.4, specular: 0.5 },
  canvas: { sheen: 0.4, specular: 0.5 },
  cordura: { sheen: 0.1, specular: 0.9 },
  knit: { sheen: 0.5, specular: 0.4 },
  quilt: { sheen: 0.2, specular: 0.9 },
};

export interface Scene3DOptions {
  /** 初めから自動回転するか */
  spin: boolean;
  /** ユーザー操作で自動回転が止まった */
  onSpinChange?: (spinning: boolean) => void;
  /** ユーザーが決めた視点が落ち着いた。null は初期構図か自動回転に戻った */
  onCamera?: (camera: Camera3D | null) => void;
}

export class Scene3D {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 10, 30_000);
  private controls: OrbitControls;
  private key = new DirectionalLight(0xffffff, 1);
  private rim = new DirectionalLight(0xffffff, 1);
  private floor: Mesh<PlaneGeometry, ShadowMaterial>;
  private contact: Mesh<PlaneGeometry, MeshBasicMaterial>;
  private object: Group | null = null;
  private cache = new Map<Model3D, Promise<Group>>();
  private request = 0;
  private model: Model3D | null = null;
  private radius = 200;
  private size = { w: 1, h: 1 };
  private inset = { top: 0, bottom: 0 };
  /** 高さ / 横の広がり。縦長の画面で横幅に合わせて小さくなりすぎないようにする (SPEC の tall / slim) */
  private slim = 1;
  /** 初期構図の距離と、寄ったときに注視点を動かせる範囲 */
  private home = 1;
  private roam = 0;
  /** ユーザーが視点を決めたか (初期構図のままなら知らせない) */
  private touched = false;
  private cameraTimer: ReturnType<typeof setTimeout> | undefined;
  private mats: Record<string, MeshStandardMaterial>;
  private map: CanvasTexture | null = null;
  private src: HTMLCanvasElement | null = null;
  private repeat = { x: 1, y: 1 };
  private textures = new Map<string, Texture>();
  private crumpleScale = { value: new Vector2(1, 1) };
  private cloth: Cloth3D | null = null;
  private clothTexture: { key: string; map: Texture } | null = null;
  private crumpleAmount = { value: 0.4 };
  private crumple = 1;
  private crumpleMap: { value: Texture };
  private envs = new Map<Stage3D, WebGLRenderTarget>();
  private outdoors = new Map<Stage3D, Promise<Outdoor>>();
  private outdoor: Outdoor | null = null;
  private stageRequest = 0;
  private groundY = 0;
  private stage: Stage3D = "studio";
  private raf = 0;
  private running = false;
  private dirty = true;
  private disposed = false;
  private loader = new TextureLoader();

  constructor(
    canvas: HTMLCanvasElement,
    private opts: Scene3DOptions,
  ) {
    // スタジオの背景は透明にして CSS に任せる → テーマ切替で JS 側の処理不要
    this.renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setClearColor(0x000000, 0);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = CustomToneMapping;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    // 動くのはカメラだけなので、影はモデルか光が変わったとき (placeLights) だけ描く
    this.renderer.shadowMap.autoUpdate = false;

    this.key.castShadow = true;
    this.key.shadow.mapSize.set(2048, 2048);
    this.key.shadow.radius = 5;
    this.scene.add(this.key, this.key.target, this.rim);

    const crumple = document.createElement("canvas");
    crumple.width = crumple.height = 256;
    crumple
      .getContext("2d")
      ?.putImageData(new ImageData(new Uint8ClampedArray(crumpleNormalMap(256)), 256, 256), 0, 0);
    const ct = new CanvasTexture(crumple);
    ct.wrapS = ct.wrapT = RepeatWrapping;
    ct.colorSpace = NoColorSpace;
    ct.anisotropy = this.anisotropy();
    this.crumpleMap = { value: ct };

    this.mats = this.createMaterials();

    const plane = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
    this.floor = new Mesh(plane, new ShadowMaterial({ opacity: 0.3 }));
    this.floor.receiveShadow = true;
    this.contact = new Mesh(
      plane,
      new MeshBasicMaterial({
        map: contactTexture(),
        color: 0x000000,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    this.scene.add(this.floor, this.contact);

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.autoRotate = opts.spin;
    this.controls.autoRotateSpeed = 0.9;
    this.controls.enablePan = false;
    this.controls.touches.ONE = TOUCH.ROTATE;
    // 見たい角度で手を離したのに勝手に回り出さないよう、触ったら止める
    this.controls.addEventListener("start", this.onUserStart);
    // ズームは慣性がなく、OrbitControls がイベント処理の中でカメラを動かし終える。
    // loop の update() は「動いていない」を返すので、変化の通知を受けて描く
    this.controls.addEventListener("change", this.onControlsChange);

    this.applyStage("studio", null);
    document.addEventListener("visibilitychange", this.onVisibility);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
  }

  private anisotropy() {
    return Math.min(8, this.renderer.capabilities.getMaxAnisotropy());
  }

  private createMaterials(): Record<string, MeshStandardMaterial> {
    const camo = new MeshPhysicalMaterial({
      vertexColors: true,
      side: DoubleSide,
      roughness: 1,
      // 綿の毛羽が拾う淡い光。輪郭が柔らかくなりプラスチックに見えなくなる
      sheen: 0.35,
      sheenRoughness: 0.55,
      sheenColor: new Color(0.55, 0.55, 0.55),
      specularIntensity: 0.5,
    });
    camo.onBeforeCompile = (s) => {
      s.uniforms.crumpleMap = this.crumpleMap;
      s.uniforms.crumpleScale = this.crumpleScale;
      s.uniforms.crumpleAmount = this.crumpleAmount;
      s.fragmentShader = s.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
uniform sampler2D crumpleMap;
uniform vec2 crumpleScale;
uniform float crumpleAmount;`,
        )
        // 裏面はプリントが抜けて薄い
        .replace(
          "#include <map_fragment>",
          `#include <map_fragment>
if (!gl_FrontFacing) {
  float backLum = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(backLum), 0.45) * 0.9 + 0.02;
}`,
        )
        // 織り目と折れじわを重ねる。じわは 2 倍率で重ねて反復を目立たせない
        .replace(
          "#include <normal_fragment_maps>",
          `#ifdef USE_NORMALMAP_TANGENTSPACE
vec3 mapN = texture2D(normalMap, vNormalMapUv).xyz * 2.0 - 1.0;
mapN.xy *= normalScale;
vec2 crUv = vNormalMapUv * crumpleScale;
vec2 cr = texture2D(crumpleMap, crUv).xy * 2.0 - 1.0;
cr += 0.6 * (texture2D(crumpleMap, crUv.yx * 2.3 + 0.37).yx * 2.0 - 1.0);
mapN.xy += cr * crumpleAmount;
normal = normalize(tbn * mapN);
#endif`,
        );
    };
    const std = (color: ColorRepresentation, roughness: number, metalness = 0) =>
      new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const webbing = std(0x777777, 0.78);
    const lining = std(0x444444, 1);
    const { loop, lens } = this.createSpecials();
    webbing.side = lining.side = DoubleSide;
    const plastic = std(0x252627, 0.55);
    plastic.side = DoubleSide;
    // 綿混の編み地とスエードは、毛羽が斜めの光を拾って輪郭が白む
    const fuzzy = (color: ColorRepresentation, sheen: number) =>
      new MeshPhysicalMaterial({
        color,
        roughness: 1,
        vertexColors: true,
        sheen,
        sheenRoughness: 0.6,
        specularIntensity: 0.35,
      });
    const knit = fuzzy(0x777777, 0.5);
    knit.side = DoubleSide;
    const buckle = std(0x555555, 0.6);
    buckle.side = DoubleSide;
    const nylon = std(0x555555, 0.82);
    const leather = fuzzy(0x6b5a43, 0.45);
    const glove = fuzzy(0x555555, 0.45);
    const ribknit = std(0x555555, 0.95);
    const rubber = std(0x777777, 0.7);
    const sole = std(0x1b1a18, 0.92);
    // 迷彩を刷ったヘルメットの殻。砂を混ぜた艶消しの塗装で、布の織り目は出さない
    const paint = std(0xffffff, 0.72);
    const polymer = std(0x777777, 0.62);
    // 弾倉の樹脂。粗い梨地で、光をほとんど返さない
    const pmag = new MeshPhysicalMaterial({
      color: 0x323334,
      roughness: 0.95,
      specularIntensity: 0.55,
      vertexColors: true,
      side: DoubleSide,
    });
    const hypalon = std(0x6b5a43, 0.8);
    hypalon.side = DoubleSide;
    const tire = std(0x1d1d1c, 0.94);
    // 車体の塗装。面が大きいので、艶消しでも斜めから空を淡く映す
    const body = std(0xffffff, 0.66);
    // 塗り分けない足回りと金具。車体の地色に近い濃い 1 色
    const enamel = std(0x555555, 0.7);
    // 車の窓。中が暗いので、色の濃い鏡のように見える
    const glass = new MeshPhysicalMaterial({
      color: 0x10151a,
      transparent: true,
      opacity: 0.66,
      roughness: 0.05,
      depthWrite: false,
    });
    // 灯火。奥の反射板まで作らず、磨いた面で代える
    const lamp = (color: number, roughness: number, metalness = 0) =>
      new MeshPhysicalMaterial({
        color,
        roughness,
        metalness,
        clearcoat: 1,
        clearcoatRoughness: 0.08,
      });
    const surface = (
      m: MeshStandardMaterial,
      kind: SurfaceKind,
      o: Omit<SurfaceOptions, "map" | "kind" | "crumple">,
      fold = 0,
    ) =>
      applySurface(m, {
        ...o,
        kind,
        map: () => this.surface(kind),
        crumple: fold ? { map: this.crumpleMap, amount: fold } : undefined,
      });
    surface(webbing, "webbing", { bump: 0.75, shade: 0.85, uv: true }, 0.07);
    surface(knit, "knit", { bump: 0.6, shade: 0.8, uv: true }, 0.15);
    surface(nylon, "nylon", { bump: 0.6, shade: 0.8 }, 0.22);
    surface(leather, "suede", { bump: 0.45, shade: 0.9 }, 0.16);
    surface(glove, "suede", { bump: 0.4, shade: 0.8 }, 0.1);
    surface(ribknit, "rib", { bump: 0.8, shade: 0.9, uv: true }, 0.1);
    surface(rubber, "molded", { bump: 0.22, shade: 0.8 });
    surface(sole, "molded", { bump: 0.35, shade: 1 });
    surface(plastic, "molded", { bump: 0.2, shade: 0.8 });
    surface(pmag, "molded", { bump: 0.6, shade: 0.9 });
    surface(hypalon, "molded", { bump: 0.12, shade: 0.6 });
    surface(polymer, "molded", { bump: 0.14, shade: 0.7 });
    surface(paint, "molded", { bump: 0.3, shade: 0.35 });
    surface(buckle, "molded", { bump: 0.16, shade: 0.8 });
    surface(tire, "molded", { bump: 0.3, shade: 1 });
    surface(body, "molded", { bump: 0.05, shade: 0.25 });
    surface(enamel, "molded", { bump: 0.12, shade: 0.5 });
    // 焼き込みでは透明な残弾窓やゴーグルも光を遮るので、その奥の影を濃くすると残弾や目元が黒く沈む。
    // 顔はメッシュが粗く、濃くするとあご紐の影の縁がひげのように毛羽立つ
    const softAo = (m: MeshStandardMaterial) => {
      m.defines = { ...m.defines, SOFT_AO: "" };
      return m;
    };
    return {
      buckle,
      camo,
      paint,
      polymer,
      body,
      enamel,
      tire,
      glass,
      headlamp: lamp(0xb9bec2, 0.22, 0.85),
      amber: lamp(0xc4550c, 0.25),
      redlamp: lamp(0x8a0d0a, 0.25),
      // プレートキャリアの肩の合成ゴム
      hypalon,
      pmag,
      // 弾倉の残弾窓と、その奥の薬莢
      window: new MeshPhysicalMaterial({
        color: 0x8f918e,
        transparent: true,
        opacity: 0.2,
        roughness: 0.3,
        depthWrite: false,
      }),
      brass: softAo(std(0xc89a50, 0.34, 0.75)),
      // 弾倉のバネと、弾を押し上げる灰色の樹脂の板
      spring: softAo(std(0x989ea5, 0.36, 0.6)),
      follower: softAo(std(0x6c7175, 0.75)),
      // 台座の金属枠と、暗視装置を引くゴムひも
      shroud: std(0x4a4238, 0.45, 0.55),
      cord: std(0x555555, 0.9),
      webbing,
      lining,
      knit,
      loop,
      lens,
      // 膝当ての半硬質の樹脂
      rubber,
      // 手袋のスエードと、甲の縦うねの編み地
      glove,
      ribknit,
      // 靴のスエード、靴の胴やあご当てのナイロン、靴底
      leather,
      nylon,
      sole,
      mannequin: softAo(std(0xb9b6ae, 0.7)),
      thread: std(0x888888, 0.9),
      plastic,
      metal: std(0xb8bbbd, 0.32, 1),
      // ファスナーの金具。軍用品は光らない黒染め
      hardware: std(0x3a3b3c, 0.42, 0.7),
    };
  }

  /** 無地素材の表面の画像 */
  private surface(kind: SurfaceKind): Texture {
    let t = this.textures.get(kind);
    if (!t) {
      const size = 512;
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const px = new Uint8ClampedArray(surfaceMap(kind, size));
      c.getContext("2d")?.putImageData(new ImageData(px, size, size), 0, 0);
      t = new CanvasTexture(c);
      t.wrapS = t.wrapT = RepeatWrapping;
      t.colorSpace = NoColorSpace;
      t.anisotropy = this.anisotropy();
      this.textures.set(kind, t);
    }
    return t;
  }

  /** 面ファスナーの起毛と、眼鏡のレンズ */
  private createSpecials() {
    const size = 512;
    const maps = loopPileMaps(size);
    const tex = (data: Uint8ClampedArray<ArrayBuffer>, color: boolean) => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      c.getContext("2d")?.putImageData(new ImageData(data, size, size), 0, 0);
      const t = new CanvasTexture(c);
      t.wrapS = t.wrapT = RepeatWrapping;
      t.colorSpace = color ? SRGBColorSpace : NoColorSpace;
      t.anisotropy = this.anisotropy();
      t.repeat.setScalar(UV_UNIT_MM / LOOP_TILE_MM);
      return t;
    };
    const loop = new MeshPhysicalMaterial({
      vertexColors: true,
      map: tex(maps.shade, true),
      normalMap: tex(maps.normal, false),
      normalScale: new Vector2(1.3, 1.3),
      roughness: 1,
      specularIntensity: 0.2,
      // 立った糸の先が光を拾い、斜めから見るほど白っぽくなる
      sheen: 1,
      sheenRoughness: 0.7,
    });
    const lens = new MeshPhysicalMaterial({
      color: 0x15171a,
      transparent: true,
      opacity: 0.42,
      roughness: 0.06,
      clearcoat: 1,
      side: DoubleSide,
      depthWrite: false,
    });
    return { loop, lens };
  }

  /** 布地マップ。取得できなければ平らな面 (無地) の画像に入れ替えて続行する */
  private texture(url: string, flat: string): Texture {
    let t = this.textures.get(url);
    if (!t) {
      const tex: Texture = this.loader.load(
        url,
        () => this.invalidate(),
        undefined,
        () => {
          if (this.disposed) return;
          const c = document.createElement("canvas");
          c.width = c.height = 1;
          const g = c.getContext("2d");
          if (!g) return;
          g.fillStyle = flat;
          g.fillRect(0, 0, 1, 1);
          tex.image = c;
          tex.needsUpdate = true;
          this.invalidate();
        },
      );
      tex.wrapS = tex.wrapT = RepeatWrapping;
      tex.colorSpace = NoColorSpace;
      tex.anisotropy = this.anisotropy();
      const k = UV_UNIT_MM / FABRIC_TILE_MM;
      tex.repeat.set(k, k);
      this.textures.set(url, tex);
      t = tex;
    }
    return t;
  }

  /** GPU の都合でコンテキストが失われて戻ったとき。環境光は GPU 上にしかないので作り直す。
   *  古い分は失われたコンテキストと共に消えているので、解放はせず参照だけ捨てる */
  private onRestored = () => {
    this.envs.clear();
    this.applyStage(this.stage, this.outdoor);
  };

  private onVisibility = () => {
    if (document.hidden) this.pause();
    else if (this.running) this.loop();
  };

  private onUserStart = () => {
    this.setSpin(false);
    this.touched = true;
  };

  private onControlsChange = () => {
    // 描画が遅れて 1 コマの間に何度も寄ったときも、注視点が中央に縛られたままにならないようにする
    this.limitView();
    this.invalidate();
    this.reportCamera();
  };

  /**
   * 動いている間も間引いて知らせる。慣性が止まるまで待つと、直後にコピーしたリンクが前の視点になる。
   * 間隔は、Safari が URL の書き換えを拒む頻度 (30 秒に 100 回) を超えない長さ
   */
  private reportCamera() {
    if (this.cameraTimer || !this.model || !this.touched || this.controls.autoRotate) return;
    this.cameraTimer = setTimeout(() => {
      this.cameraTimer = undefined;
      this.opts.onCamera?.(this.readCamera());
    }, 400);
  }

  private forgetCamera() {
    clearTimeout(this.cameraTimer);
    this.cameraTimer = undefined;
    this.touched = false;
    this.opts.onCamera?.(null);
  }

  private readCamera(): Camera3D {
    const { target } = this.controls;
    const v = this.camera.position.clone().sub(target);
    const dist = v.length();
    const deg = (rad: number) => Math.round(MathUtils.radToDeg(rad)) || 0; // -0 を 0 にする
    const pct = (n: number) => Math.round((n / this.radius) * 100) || 0;
    return {
      az: deg(Math.atan2(v.x, v.z)),
      el: deg(Math.asin(v.y / dist)),
      dist: Math.round((dist / this.home) * 100),
      target: [pct(target.x), pct(target.y), pct(target.z)],
    };
  }

  private applyCamera({ az, el, dist, target }: Camera3D) {
    const [a, e] = [az, el].map(MathUtils.degToRad);
    const d = MathUtils.clamp(
      (dist / 100) * this.home,
      this.controls.minDistance,
      this.controls.maxDistance,
    );
    const t = this.controls.target;
    // 注視点を動かせるのは、パンのできるモデルだけ
    if (this.controls.enablePan) t.fromArray(target).multiplyScalar(this.radius / 100);
    this.camera.position
      .set(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e))
      .multiplyScalar(d)
      .add(t);
    this.touched = true;
    this.limitView();
    this.controls.update();
    this.invalidate();
  }

  setSpin(on: boolean) {
    if (this.controls.autoRotate === on) return;
    this.controls.autoRotate = on;
    this.opts.onSpinChange?.(on);
    if (on) this.forgetCamera();
    else {
      // 回転を止めたら、その向きを選んだとみなす
      this.touched = true;
      this.reportCamera();
    }
    this.invalidate();
  }

  /** 舞台を切り替える。読み込み中は前の舞台のまま。後から来た要求を優先する */
  async setStage(stage: Stage3D): Promise<void> {
    const id = ++this.stageRequest;
    let o: Outdoor | null = null;
    if (stage !== "studio") {
      let p = this.outdoors.get(stage);
      if (!p) {
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        p = loadOutdoor(stage, coarse ? 3072 : 6144, this.anisotropy());
        this.outdoors.set(stage, p);
        p.catch(() => this.outdoors.delete(stage));
      }
      o = await p;
      if (this.disposed || id !== this.stageRequest) return;
    }
    this.applyStage(stage, o);
  }

  private applyStage(stage: Stage3D, o: Outdoor | null) {
    if (this.outdoor && this.outdoor !== o) {
      this.scene.remove(this.outdoor.sky);
      releaseSky(this.outdoor);
    }
    this.stage = stage;
    this.outdoor = o;
    if (o) this.scene.add(o.sky);
    let env = this.envs.get(stage);
    if (!env) {
      const pmrem = new PMREMGenerator(this.renderer);
      if (o) env = pmrem.fromEquirectangular(o.light);
      else {
        const room = studioScene();
        env = pmrem.fromScene(room, 0.03);
        room.traverse((m) => {
          if (m instanceof Mesh) {
            m.geometry.dispose();
            (m.material as Material).dispose();
          }
        });
      }
      pmrem.dispose();
      this.envs.set(stage, env);
    }
    const l = STAGE_LIGHT[stage];
    this.scene.environment = env.texture;
    this.scene.environmentIntensity = l.env;
    for (const [light, c] of [
      [this.key, l.key],
      [this.rim, l.rim],
    ] as const) {
      light.color.set(c.color);
      light.intensity = c.intensity;
      light.userData.dir = new Vector3(...c.dir).normalize();
    }
    this.floor.material.opacity = l.shadow;
    this.shadeContact();
    this.placeLights();
    this.placeGround();
    this.invalidate();
  }

  private shadeContact() {
    const k = (this.model && SPEC[this.model].contact?.[2]) ?? 1;
    this.contact.material.opacity = Math.min(1, STAGE_LIGHT[this.stage].shadow * 1.5 * k);
  }

  /** 屋外では写真の地面にモデルを置く */
  private placeGround() {
    if (this.outdoor) {
      this.outdoor.sky.position.y = this.groundY - 1;
      this.outdoor.sky.scale.setScalar((this.model && SPEC[this.model].surroundings) ?? 1);
    }
  }

  /** カメラと注視点の範囲。注視点の位置と距離で変わるので、動かすたびに求め直す */
  private limitView() {
    const { target } = this.controls;
    const dist = this.camera.position.distanceTo(target);
    // カメラが地面に潜らないよう、見上げる角度を制限する
    const floor = this.floor.visible || this.outdoor !== null;
    const dip = MathUtils.clamp((this.groundY + 40 - target.y) / dist, -1, 1);
    this.controls.maxPolarAngle = floor ? Math.min(Math.PI * 0.52, Math.acos(dip)) : Math.PI * 0.8;
    // 引くにつれて注視点を中央へ戻す
    this.controls.maxTargetRadius = this.roam
      ? this.roam * MathUtils.clamp((1 - dist / this.home) * 5, 0, 1)
      : Infinity;
  }

  /** 影の範囲をモデルに合わせる (広すぎると影が粗くなる) */
  private placeLights() {
    const r = this.radius;
    for (const l of [this.key, this.rim]) {
      const d = l.userData.dir as Vector3 | undefined;
      if (d) l.position.copy(d).multiplyScalar(r * 4);
    }
    const c = this.key.shadow.camera;
    c.left = c.bottom = -r * 1.5;
    c.right = c.top = r * 1.5;
    c.near = r;
    c.far = r * 8;
    c.updateProjectionMatrix();
    this.key.shadow.normalBias = r * 0.006;
    this.key.shadow.bias = -0.0004;
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** 迷彩テクスチャの元 canvas を差し替える (形状が変わった時) */
  setSource(src: HTMLCanvasElement) {
    this.map?.dispose();
    const t = new CanvasTexture(src);
    t.colorSpace = SRGBColorSpace;
    t.wrapS = t.wrapT = RepeatWrapping;
    t.anisotropy = this.anisotropy();
    this.map = t;
    this.placePattern();
    this.src = src;
    const first = !this.mats.camo.map;
    this.mats.camo.map = t;
    this.mats.paint.map = this.mats.body.map = t;
    if (first)
      for (const m of [this.mats.camo, this.mats.paint, this.mats.body]) m.needsUpdate = true;
    this.tintTrim();
  }

  /** パレットだけ変わった時: 元 canvas は描き直されているので GPU へ再アップロードのみ (再生成しない) */
  refreshSource() {
    if (this.map) this.map.needsUpdate = true;
    this.tintTrim();
  }

  /** テープ・バックル・糸・裏地は柄の平均色に合わせる (実物も生地に合わせた単色の副資材を使う) */
  private tintTrim() {
    if (!this.src) return;
    const c = document.createElement("canvas");
    c.width = c.height = 16;
    const g = c.getContext("2d", { willReadFrequently: true });
    if (!g) return;
    g.imageSmoothingQuality = "high";
    g.drawImage(this.src, 0, 0, 16, 16);
    const d = g.getImageData(0, 0, 16, 16).data;
    const sum = [0, 0, 0];
    for (let i = 0; i < d.length; i += 4) for (let k = 0; k < 3; k++) sum[k] += d[i + k];
    const avg = new Color().setRGB(
      sum[0] / (d.length / 4) / 255,
      sum[1] / (d.length / 4) / 255,
      sum[2] / (d.length / 4) / 255,
      SRGBColorSpace,
    );
    this.mats.webbing.color.copy(avg).multiplyScalar(0.8);
    this.mats.buckle.color.copy(avg).multiplyScalar(0.5);
    this.mats.enamel.color.copy(avg).multiplyScalar(0.6);
    // ヘルメットのレールと台座の樹脂は、柄の明るい地色に合わせて成形される
    this.mats.polymer.color.copy(avg).multiplyScalar(1.15);
    this.mats.cord.color.copy(avg).multiplyScalar(0.7);
    this.mats.lining.color.copy(avg).multiplyScalar(0.4);
    const knit = this.mats.knit as MeshPhysicalMaterial;
    knit.color.copy(avg).multiplyScalar(0.95);
    knit.sheenColor.copy(avg).multiplyScalar(0.7);
    // ループ面は迷彩にせず 1 色で織るので、柄の中で明るく浮く
    const loop = this.mats.loop as MeshPhysicalMaterial;
    loop.color.copy(avg).multiplyScalar(2.1);
    loop.sheenColor.copy(avg).multiplyScalar(0.8);
    this.mats.rubber.color.copy(avg).multiplyScalar(0.9);
    this.mats.nylon.color.copy(avg).multiplyScalar(0.5);
    // 手袋は柄に近い 1 色で揃える (実物の色展開も灰・緑・茶の単色)
    const glove = this.mats.glove as MeshPhysicalMaterial;
    glove.color.copy(avg).multiplyScalar(0.62);
    glove.sheenColor.copy(glove.color);
    this.mats.ribknit.color.copy(avg).multiplyScalar(0.52);
    // 靴の革は柄によらず茶系が多い。柄の色へ半分だけ寄せる
    const leather = this.mats.leather as MeshPhysicalMaterial;
    leather.color.set(SUEDE).lerp(avg, 0.4).multiplyScalar(0.8);
    leather.sheenColor.copy(leather.color);
    // 合成ゴムは、迷彩でも地色より濃い茶や緑の 1 色で作られる
    this.mats.hypalon.color.set(SUEDE).lerp(avg, 0.35).multiplyScalar(0.62);
    this.mats.thread.color.copy(avg).multiplyScalar(1.15);
    this.invalidate();
  }

  setRepeat(r: { x: number; y: number }) {
    this.repeat = r;
    this.placePattern();
    this.invalidate();
  }

  /** 柄の大きさを、いま表示しているモデルに合わせる (読み込み中は前のモデルのまま) */
  private placePattern() {
    const k = this.model ? patternScale(this.model) : 1;
    this.map?.repeat.set(this.repeat.x / k, this.repeat.y / k);
  }

  /** 生地の凹凸とつや。null = 種類を選んでいないときの標準の布 */
  setCloth(c: Cloth3D | null) {
    const p = this.cloth;
    if (p?.kind === c?.kind && p?.grid === c?.grid && p?.relief === c?.relief) return;
    this.cloth = c;
    if (this.model) this.applyCloth();
    this.invalidate();
  }

  /** しわを選んだときの、折れじわの強さの倍率 (1 = 標準の布) */
  setCrumple(k: number) {
    this.crumple = k;
    this.applyCrumple();
    this.invalidate();
  }

  private applyCrumple() {
    if (this.model) this.crumpleAmount.value = SPEC[this.model].crumple * this.crumple;
  }

  private applyCloth() {
    const camo = this.mats.camo as MeshPhysicalMaterial;
    const c = this.cloth;
    const look = c ? CLOTH_LOOK[c.kind] : CLOTH_LOOK.none;
    const mm = c ? clothMapMm(c.kind, c.grid) : { w: FABRIC_TILE_MM, h: FABRIC_TILE_MM };
    camo.normalMap = c ? this.clothMap(c, mm) : this.texture(FABRIC.normal, FLAT_NORMAL);
    camo.roughnessMap = c ? null : this.texture(FABRIC.rough, FLAT_ROUGH);
    camo.normalScale.setScalar(c ? c.relief : 0.8);
    camo.roughness = c ? CLOTH_ROUGHNESS[c.kind] : 1;
    camo.sheen = look.sheen;
    camo.specularIntensity = look.specular;
    camo.needsUpdate = true;
    // vNormalMapUv は織り目の倍率が掛かっているので戻す。折れじわの画像 1 枚 = 260mm
    this.crumpleScale.value.set(mm.w / 260, mm.h / 260);
  }

  /** 生地の法線マップ。リップストップの格子の間隔を動かすたびに増えるので、使う 1 枚だけ持つ */
  private clothMap(c: Cloth3D, mm: { w: number; h: number }): Texture {
    const key = `${c.kind}-${c.kind === "ripstop" ? c.grid : ""}`;
    if (this.clothTexture?.key === key) return this.clothTexture.map;
    this.clothTexture?.map.dispose();
    const size = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = size;
    const px = clothNormalMap(c.kind, c.grid, size);
    canvas.getContext("2d")?.putImageData(new ImageData(px, size, size), 0, 0);
    const map = new CanvasTexture(canvas);
    map.wrapS = map.wrapT = RepeatWrapping;
    map.colorSpace = NoColorSpace;
    map.anisotropy = this.anisotropy();
    map.repeat.set(UV_UNIT_MM / mm.w, UV_UNIT_MM / mm.h);
    this.clothTexture = { key, map };
    return map;
  }

  /** モデルを切り替える。読み込み中は前のモデルを出したままにし、後から来た要求を優先する */
  async setModel(model: Model3D, camera: Camera3D | null = null): Promise<void> {
    if (this.model === model) {
      this.request++;
      return;
    }
    const id = ++this.request;
    let p = this.cache.get(model);
    if (!p) {
      p = this.loadModel(model);
      this.cache.set(model, p);
      // 失敗は覚えない (再試行できるようにする)
      p.catch(() => this.cache.delete(model));
    }
    const obj = await p;
    if (this.disposed || id !== this.request) return;
    if (this.object) this.scene.remove(this.object);
    this.object = obj;
    this.model = model;
    this.placePattern();
    this.scene.add(obj);

    const spec = SPEC[model];
    this.applyCloth();
    this.applyCrumple();

    const box = new Box3().setFromObject(obj);
    const size = box.getSize(new Vector3());
    this.radius = size.length() / 2;
    this.slim = spec.tall ? size.y / Math.hypot(size.x, size.z) : (spec.slim ?? 1);
    this.roam = spec.tall ? size.y / 2 : 0;
    this.controls.enablePan = this.controls.zoomToCursor = spec.tall ?? false;
    this.floor.visible = this.contact.visible = spec.floor;
    this.floor.position.y = box.min.y - 0.5;
    this.floor.scale.setScalar(this.radius * 12);
    this.contact.position.y = box.min.y;
    const [cx, cz] = spec.contact ?? [1.7, 1.9];
    this.contact.scale.set(size.x * cx, 1, size.z * cz);
    this.shadeContact();
    this.groundY = spec.floor ? box.min.y : box.min.y - HANG_MM;
    this.placeGround();
    this.placeLights();
    this.frame();
    if (camera) this.applyCamera(camera);
    // 回転を止めたまま、または読み込み中に前のモデルを動かして替わったとき。今の構図で知らせ直す
    else this.reportCamera();
  }

  private async loadModel(model: Model3D): Promise<Group> {
    const group = new Group();
    if (model === "sphere") {
      const s = panelSphere(SPHERE_D_MM, 32);
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(s.position, 3));
      g.setAttribute("normal", new BufferAttribute(s.normal, 3));
      g.setAttribute("uv", new BufferAttribute(s.uv, 2));
      g.setAttribute("color", new BufferAttribute(s.color, 3, true));
      g.setIndex(s.index);
      group.add(this.part(g, "camo"));
      return group;
    }
    const gltf = await loadGltf(model);
    // GLB は m 単位・原点任意。mm にして中心を原点へ
    const root = gltf.scene;
    const meshes: Mesh[] = [];
    root.traverse((o) => {
      if (o instanceof Mesh) meshes.push(o);
    });
    for (const m of meshes) {
      const name = (m.material as Material).name;
      (m.material as Material).dispose();
      m.material = this.mats[name] ?? this.mats.plastic;
      m.castShadow = name !== "thread" && name !== "lens" && name !== "glass";
      m.receiveShadow = true;
    }
    group.add(root);
    group.scale.setScalar(1000);
    const c = new Box3().setFromObject(group).getCenter(new Vector3());
    group.position.sub(c);
    return group;
  }

  private part(g: BufferGeometry, mat: string): Mesh {
    const m = new Mesh(g, this.mats[mat]);
    m.castShadow = m.receiveShadow = true;
    return m;
  }

  /** 半径 r の被写体が、操作部に隠れない範囲へ収まるカメラ距離 */
  private frameDistance(r: number, { top, bottom } = this.inset) {
    const { w, h } = this.size;
    const free = Math.max(h * 0.3, h - top - bottom);
    const half = Math.tan((FOV * Math.PI) / 360) * (free / h);
    return fitDistance(r, (Math.atan(half) * 360) / Math.PI, (w / free) * this.slim);
  }

  /** 被写体の中心を、操作部に隠れない範囲の中央へずらす */
  private shiftView() {
    const { w, h } = this.size;
    const { top, bottom } = this.inset;
    if (top === bottom) this.camera.clearViewOffset();
    else this.camera.setViewOffset(w, h, 0, (bottom - top) / 2, w, h);
  }

  /** モデルごとの初期構図に戻す */
  resetView() {
    this.frame();
    this.forgetCamera();
  }

  private frame() {
    if (!this.model) return;
    const spec = SPEC[this.model];
    const dist = this.frameDistance(this.radius) / spec.zoom;
    const [az, el] = spec.view.map((d) => (d * Math.PI) / 180);
    // パンや回転の慣性が残っていると、戻した直後にまたずれる。先に使い切る
    this.controls.enableDamping = false;
    this.controls.update();
    this.controls.enableDamping = true;
    this.home = dist;
    this.limitDistance();
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(
      Math.sin(az) * Math.cos(el) * dist,
      Math.sin(el) * dist,
      Math.cos(az) * Math.cos(el) * dist,
    );
    this.camera.near = dist * (spec.tall || spec.closest ? 0.02 : 0.05);
    this.camera.far = Math.max(dist * 20, 80_000);
    this.camera.updateProjectionMatrix();
    this.limitView();
    this.controls.update();
    this.invalidate();
  }

  /** inset は上下に重なる操作部の高さ (px)。被写体はその間に収める */
  resize(w: number, h: number, inset = this.inset) {
    if (w <= 0 || h <= 0) return;
    const before = this.frameDistance(1);
    this.size = { w, h };
    this.inset = inset;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.shiftView();
    this.camera.updateProjectionMatrix();
    // 画面の縦横比が変わっても被写体が同じ大きさに見えるよう距離を合わせる
    const k = this.frameDistance(1) / before;
    this.home *= k;
    this.limitDistance();
    this.scaleDistance(k);
    this.render();
  }

  /**
   * 現在の構図を長辺 longEdge px で描く。スタジオの背景は CSS 側にあるので透明のまま返す。
   * 返す canvas は独立したコピー。
   */
  capture(longEdge: number): HTMLCanvasElement {
    const size = this.renderer.getSize(new Vector2());
    const ratio = this.renderer.getPixelRatio();
    const max = this.renderer.capabilities.maxTextureSize;
    const k = Math.min(longEdge, max) / Math.max(size.x, size.y);
    const position = this.camera.position.clone();
    try {
      // 保存画像には操作部が無いので、被写体を中央に戻し、避けていた分だけ近づく
      this.camera.clearViewOffset();
      const closer = this.frameDistance(1, { top: 0, bottom: 0 }) / this.frameDistance(1);
      const closest = this.radius * ((this.model && SPEC[this.model].closest) ?? 0);
      this.scaleDistance(Math.max(closer, closest / position.distanceTo(this.controls.target)));
      this.renderer.setPixelRatio(1);
      this.renderer.setSize(Math.round(size.x * k), Math.round(size.y * k), false);
      this.renderer.render(this.scene, this.camera);
      const src = this.renderer.domElement;
      const out = document.createElement("canvas");
      out.width = src.width;
      out.height = src.height;
      const g = out.getContext("2d");
      if (!g) throw new Error("2D context unavailable");
      g.drawImage(src, 0, 0);
      return out;
    } finally {
      this.renderer.setPixelRatio(ratio);
      this.renderer.setSize(size.x, size.y, false);
      this.camera.position.copy(position);
      this.shiftView();
      this.render();
    }
  }

  private limitDistance() {
    const spec = this.model && SPEC[this.model];
    this.controls.minDistance = Math.max(
      this.home * (spec?.tall ? 0.09 : 0.3),
      this.radius * (spec?.closest ?? 0),
    );
    this.controls.maxDistance = this.home * (spec?.farthest ?? 1.8);
  }

  /** 注視点までの距離を k 倍にする */
  private scaleDistance(k: number) {
    const { target } = this.controls;
    this.camera.position.sub(target).multiplyScalar(k).add(target);
  }

  private invalidate() {
    this.dirty = true;
  }

  private render() {
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.loop();
  }

  // 止まっている間は描かない (電池と GPU の節約)
  private loop = () => {
    if (!this.running || this.disposed) return;
    this.limitView();
    this.controls.update(); // 動いたら change 経由で dirty になる
    if (this.dirty) this.render();
    this.raf = requestAnimationFrame(this.loop);
  };

  private pause() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  stop() {
    this.running = false;
    this.pause();
  }

  dispose() {
    this.stop();
    this.disposed = true;
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.renderer.domElement.removeEventListener("webglcontextrestored", this.onRestored);
    clearTimeout(this.cameraTimer);
    this.controls.removeEventListener("start", this.onUserStart);
    this.controls.removeEventListener("change", this.onControlsChange);
    this.controls.dispose();
    for (const p of this.cache.values()) {
      p.then((o) =>
        o.traverse((c) => {
          if (c instanceof Mesh) c.geometry.dispose();
        }),
      ).catch(() => {});
    }
    const loop = this.mats.loop as MeshPhysicalMaterial;
    loop.map?.dispose();
    loop.normalMap?.dispose();
    for (const m of Object.values(this.mats)) m.dispose();
    this.floor.geometry.dispose();
    this.floor.material.dispose();
    this.contact.material.map?.dispose();
    this.contact.material.dispose();
    this.crumpleMap.value.dispose();
    this.map?.dispose();
    this.clothTexture?.map.dispose();
    for (const t of this.textures.values()) t.dispose();
    for (const e of this.envs.values()) e.dispose();
    for (const p of this.outdoors.values()) {
      p.then(disposeOutdoor).catch(() => {});
    }
    this.key.dispose();
    this.renderer.dispose();
    // 明示的にコンテキストを解放 ("Too many active WebGL contexts" 防止)
    this.renderer.forceContextLoss();
  }
}

/** 接地面のにじんだ影 (影マップだけでは浮いて見える) */
function contactTexture(): CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d");
  if (g) {
    const l = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      l.addColorStop(t, `rgba(0,0,0,${(1 - t * t) ** 2.4})`);
    }
    g.fillStyle = l;
    g.fillRect(0, 0, 128, 128);
  }
  return new CanvasTexture(c);
}

// 3D プレビューのシーン管理 (three.js 依存は scene3d*.ts に閉じる。Preview3D から動的 import する)。
// 目的: 生成した迷彩で実物を仕立てたときの見え方 (柄の大きさ・縫い目での分断・ひだでの見え) を確かめる。
// シーン単位は mm。モデルは tools/3d が生成した GLB で、マテリアル名ごとにここで着色する。
import {
  Box3,
  BufferAttribute,
  type BufferGeometry,
  CanvasTexture,
  Color,
  type ColorRepresentation,
  CustomToneMapping,
  DirectionalLight,
  DoubleSide,
  Group,
  type Material,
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
  SphereGeometry,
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
import {
  crumpleNormalMap,
  FABRIC_TILE_MM,
  fitDistance,
  type Model3D,
  SPHERE_D_MM,
  type Stage3D,
  UV_UNIT_MM,
} from "./preview3d-math";
import { outdoorTextures, STAGE_LIGHT, studioScene } from "./scene3d-stage";

type Weave = "plain" | "ripstop";
const WEAVE_URL: Record<Weave, { normal: string; rough: string }> = {
  plain: { normal: "/3d/fabric_normal.jpg", rough: "/3d/fabric_rough.jpg" },
  ripstop: { normal: "/3d/ripstop_normal.jpg", rough: "/3d/ripstop_rough.jpg" },
};

// 布地マップを取得できないときの代わり (凹凸なし / 粗さはマテリアルの値のまま)
const FLAT_NORMAL = "rgb(128,128,255)";
const FLAT_ROUGH = "rgb(255,255,255)";

interface ModelSpec {
  /** 衣類は平織り、ナイロン装備はリップストップ */
  weave: Weave;
  /** 細かい折れじわの強さ。張りのあるナイロンや張った布は弱い */
  crumple: number;
  /** 初期の視線方向 (方位角・仰角、度) */
  view: [number, number];
  /** 接地するもの (床と影を出す) */
  floor: boolean;
  zoom: number;
}
const SPEC: Record<Model3D, ModelSpec> = {
  jacket: { weave: "plain", crumple: 0.24, view: [-22, 7], floor: true, zoom: 1.3 },
  helmet: { weave: "plain", crumple: 0.16, view: [-32, 12], floor: true, zoom: 1.2 },
  pouch: { weave: "ripstop", crumple: 0.12, view: [-28, 16], floor: true, zoom: 1.18 },
  cloth: { weave: "plain", crumple: 0.2, view: [-16, 3], floor: false, zoom: 1.08 },
  sphere: { weave: "plain", crumple: 0.07, view: [-20, 12], floor: true, zoom: 1.5 },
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

export interface Scene3DOptions {
  /** 視差効果を減らす設定では自動回転しない */
  reducedMotion?: boolean;
  /** ユーザー操作で自動回転が止まった */
  onSpinChange?: (spinning: boolean) => void;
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
  private mats: Record<string, MeshStandardMaterial>;
  private map: CanvasTexture | null = null;
  private src: HTMLCanvasElement | null = null;
  private repeat = { x: 1, y: 1 };
  private textures = new Map<string, Texture>();
  private crumpleScale = { value: 1 };
  private crumpleAmount = { value: 0.4 };
  private crumpleMap: { value: Texture };
  private envs = new Map<Stage3D, { env: WebGLRenderTarget; background: Texture | null }>();
  private stage: Stage3D = "studio";
  private raf = 0;
  private running = false;
  private dirty = true;
  private disposed = false;
  private loader = new TextureLoader();

  constructor(
    canvas: HTMLCanvasElement,
    private opts: Scene3DOptions = {},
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
    this.controls.autoRotate = !opts.reducedMotion;
    this.controls.autoRotateSpeed = 0.9;
    this.controls.enablePan = false;
    this.controls.touches.ONE = TOUCH.ROTATE;
    // 見たい角度で手を離したのに勝手に回り出さないよう、触ったら止める
    this.controls.addEventListener("start", this.onUserStart);

    this.setStage("studio");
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
uniform float crumpleScale;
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
vec2 cr = texture2D(crumpleMap, vNormalMapUv * crumpleScale).xy * 2.0 - 1.0;
cr += 0.6 * (texture2D(crumpleMap, vNormalMapUv.yx * crumpleScale * 2.3 + 0.37).yx * 2.0 - 1.0);
mapN.xy += cr * crumpleAmount;
normal = normalize(tbn * mapN);
#endif`,
        );
    };
    const std = (color: ColorRepresentation, roughness: number, metalness = 0) =>
      new MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });
    const webbing = std(0x777777, 0.85);
    webbing.normalMap = this.texture(WEAVE_URL.plain.normal, FLAT_NORMAL);
    webbing.normalScale = new Vector2(0.9, 0.9);
    const lining = std(0x444444, 1);
    webbing.side = lining.side = DoubleSide;
    const plastic = std(0x1d1e1f, 0.5);
    plastic.side = DoubleSide;
    return {
      camo,
      webbing,
      lining,
      thread: std(0x888888, 0.9),
      plastic,
      metal: std(0xb8bbbd, 0.32, 1),
    };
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
    this.setStage(this.stage);
  };

  private onVisibility = () => {
    if (document.hidden) this.pause();
    else if (this.running) this.loop();
  };

  private onUserStart = () => this.setSpin(false);

  setSpin(on: boolean) {
    if (this.controls.autoRotate === on) return;
    this.controls.autoRotate = on;
    this.opts.onSpinChange?.(on);
    this.invalidate();
  }

  setStage(stage: Stage3D) {
    this.stage = stage;
    let s = this.envs.get(stage);
    if (!s) {
      const pmrem = new PMREMGenerator(this.renderer);
      if (stage === "studio") {
        const room = studioScene();
        s = { env: pmrem.fromScene(room, 0.03), background: null };
        room.traverse((o) => {
          if (o instanceof Mesh) {
            o.geometry.dispose();
            (o.material as Material).dispose();
          }
        });
      } else {
        // スマートフォンでは描画時間とメモリを抑える (もともとぼけた絵なので粗さは目立たない)
        const coarse = window.matchMedia("(pointer: coarse)").matches;
        const { background, light } = outdoorTextures(stage, coarse ? 1 : 2);
        background.anisotropy = this.anisotropy();
        s = { env: pmrem.fromEquirectangular(light), background };
        light.dispose();
      }
      pmrem.dispose();
      this.envs.set(stage, s);
    }
    const l = STAGE_LIGHT[stage];
    this.scene.environment = s.env.texture;
    this.scene.environmentIntensity = l.env;
    this.scene.background = s.background;
    for (const [light, c] of [
      [this.key, l.key],
      [this.rim, l.rim],
    ] as const) {
      light.color.set(c.color);
      light.intensity = c.intensity;
      light.userData.dir = new Vector3(...c.dir).normalize();
    }
    this.floor.material.opacity = l.shadow;
    this.contact.material.opacity = l.shadow * 1.5;
    this.placeLights();
    this.invalidate();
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
    t.repeat.set(this.repeat.x, this.repeat.y);
    this.map = t;
    this.src = src;
    const first = !this.mats.camo.map;
    this.mats.camo.map = t;
    if (first) this.mats.camo.needsUpdate = true;
    this.tintTrim();
  }

  /** パレットだけ変わった時: 元 canvas は描き直されているので GPU へ再アップロードのみ (再生成しない) */
  refreshSource() {
    if (this.map) this.map.needsUpdate = true;
    this.tintTrim();
  }

  /** テープ・糸・裏地は柄の平均色に合わせる (実物も生地に合わせた単色の副資材を使う) */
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
    this.mats.lining.color.copy(avg).multiplyScalar(0.4);
    this.mats.thread.color.copy(avg).multiplyScalar(1.15);
    this.invalidate();
  }

  setRepeat(r: { x: number; y: number }) {
    this.repeat = r;
    this.map?.repeat.set(r.x, r.y);
    this.invalidate();
  }

  /** モデルを切り替える。読み込み中は前のモデルを出したままにし、後から来た要求を優先する */
  async setModel(model: Model3D): Promise<void> {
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
    this.scene.add(obj);

    const spec = SPEC[model];
    const camo = this.mats.camo;
    camo.normalMap = this.texture(WEAVE_URL[spec.weave].normal, FLAT_NORMAL);
    camo.roughnessMap = this.texture(WEAVE_URL[spec.weave].rough, FLAT_ROUGH);
    camo.normalScale.set(0.8, 0.8);
    camo.needsUpdate = true;
    this.crumpleAmount.value = spec.crumple;
    // vNormalMapUv は織り目の倍率が掛かっているので戻す。1 枚 = 260mm
    this.crumpleScale.value = FABRIC_TILE_MM / 260;

    const box = new Box3().setFromObject(obj);
    const size = box.getSize(new Vector3());
    this.radius = size.length() / 2;
    this.floor.visible = this.contact.visible = spec.floor;
    this.floor.position.y = box.min.y - 0.5;
    this.floor.scale.setScalar(this.radius * 12);
    this.contact.position.y = box.min.y;
    this.contact.scale.set(size.x * 1.7, 1, size.z * 1.9);
    this.controls.maxPolarAngle = spec.floor ? Math.PI * 0.52 : Math.PI * 0.8;
    this.placeLights();
    this.resetView();
  }

  private async loadModel(model: Model3D): Promise<Group> {
    const group = new Group();
    if (model === "sphere") {
      // 曲面で模様がどう歪むかを見る。UV = 経度 / 緯度を実寸 (m) に直す
      const g = new SphereGeometry(SPHERE_D_MM / 2, 96, 64);
      const uv = g.attributes.uv;
      const half = (Math.PI * SPHERE_D_MM) / 2 / UV_UNIT_MM;
      for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * half * 2, uv.getY(i) * half);
      const white = new Uint8Array(uv.count * 3).fill(255);
      g.setAttribute("color", new BufferAttribute(white, 3, true));
      group.add(this.part(g, "camo"));
      return group;
    }
    const gltf = await new GLTFLoader().loadAsync(`/3d/${model}.glb`);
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
      m.castShadow = name !== "thread";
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

  /** モデルごとの初期構図に戻す */
  resetView() {
    if (!this.model) return;
    const spec = SPEC[this.model];
    const dist = fitDistance(this.radius, FOV, this.camera.aspect) / spec.zoom;
    const [az, el] = spec.view.map((d) => (d * Math.PI) / 180);
    this.controls.minDistance = dist * 0.3;
    this.controls.maxDistance = dist * 1.8;
    this.controls.target.set(0, 0, 0);
    this.camera.position.set(
      Math.sin(az) * Math.cos(el) * dist,
      Math.sin(el) * dist,
      Math.cos(az) * Math.cos(el) * dist,
    );
    this.camera.near = dist * 0.05;
    this.camera.far = dist * 20;
    this.camera.updateProjectionMatrix();
    this.controls.update();
    this.invalidate();
  }

  resize(w: number, h: number) {
    if (w <= 0 || h <= 0) return;
    const before = fitDistance(1, FOV, this.camera.aspect);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    // 画面の縦横比が変わっても被写体が同じ大きさに見えるよう距離を合わせる
    const k = fitDistance(1, FOV, this.camera.aspect) / before;
    this.controls.minDistance *= k;
    this.controls.maxDistance *= k;
    this.camera.position.multiplyScalar(k);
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
    try {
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
      this.render();
    }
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
    const moved = this.controls.update();
    if (moved || this.dirty) this.render();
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
    this.controls.removeEventListener("start", this.onUserStart);
    this.controls.dispose();
    for (const p of this.cache.values()) {
      p.then((o) =>
        o.traverse((c) => {
          if (c instanceof Mesh) c.geometry.dispose();
        }),
      ).catch(() => {});
    }
    for (const m of Object.values(this.mats)) m.dispose();
    this.floor.geometry.dispose();
    this.floor.material.dispose();
    this.contact.material.map?.dispose();
    this.contact.material.dispose();
    this.crumpleMap.value.dispose();
    this.map?.dispose();
    for (const t of this.textures.values()) t.dispose();
    for (const e of this.envs.values()) {
      e.env.dispose();
      e.background?.dispose();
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

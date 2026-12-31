// 3D プレビュー: 生成結果で仕立てたモデルを表示。three.js とモデルは選択時に動的ロードする
import { useEffect, useRef, useState } from "react";
import type { GenResult } from "@/core/camo.js";
import { type MessageKey, useI18n } from "@/i18n";
import { clothOf } from "@/lib/cloth";
import { downloadBlob, drawToCanvas } from "@/lib/export";
import {
  type FabricLayer,
  type FabricSettings,
  fabricActive,
  RELIEF_NORMAL,
  WRINKLE_NORMAL,
} from "@/lib/fabric";
import { type Model3D, STAGES_3D, type Stage3D } from "@/lib/preview3d-math";
import type { Scene3D } from "@/lib/scene3d";
import type { Camera3D, ViewState } from "@/lib/view";
import { hasWebGL } from "@/lib/webgl";
import styles from "./Preview3D.module.scss";
import { useToast } from "./Toast";

type Status = "loading" | "ready" | "unsupported" | "error";

const STAGE_LABEL: Record<Stage3D, MessageKey> = {
  studio: "preview3d.stage.studio",
  forest: "preview3d.stage.forest",
  desert: "preview3d.stage.desert",
  snow: "preview3d.stage.snow",
  sea: "preview3d.stage.sea",
};
const CAPTURE_EDGE = 2400;
/** 布の上に重なる操作部の高さ (TopBar と .controls)。狭い画面では上が 2 段になる */
const insetFor = ({ clientWidth: w, clientHeight: h }: HTMLElement) => {
  // パネルを開いて低くなったときは避ける余地がない。豆粒にせず、操作部の後ろに置く
  if (h < 280) return { top: 8, bottom: 8 };
  if (w < 700) return { top: 116, bottom: 60 };
  return { top: w < 1100 ? 128 : 80, bottom: 80 };
};

interface Props {
  res: GenResult | null;
  palette: string[];
  model: Model3D;
  repeat: { x: number; y: number };
  /** 布の質感。柄と同じテクスチャに描き込む */
  fabric: FabricLayer;
  /** 生地としわ。柄には描かず、立体の凹凸とつやで見せる */
  cloth: FabricSettings;
  /** 保存画像のファイル名 (拡張子なし) */
  fileName: string;
  stage: Stage3D;
  camera: Camera3D | null;
  onView: (patch: Partial<ViewState>) => void;
  /** 後ろに平らな柄が出ている間は、背景を透かして見せる */
  covered: boolean;
  /** 初めて 3D を見せられる (または見せられないと分かった) とき */
  onShown: () => void;
}

export function Preview3D(props: Props) {
  const { res, palette, model, repeat, fabric, cloth, fileName } = props;
  const { stage, camera, onView, covered, onShown } = props;
  const { t } = useI18n();
  const toast = useToast();
  const rootRef = useRef<HTMLDivElement>(null);
  const viewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<Scene3D | null>(null);
  // テクスチャ元。DOM に挿入しない作業用 canvas
  const srcRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [attempt, setAttempt] = useState(0);
  const [modelState, setModelState] = useState<"loading" | "ready" | "error">("loading");
  const [modelAttempt, setModelAttempt] = useState(0);
  const [stageState, setStageState] = useState<"loading" | "ready" | "error">("loading");
  const [stageAttempt, setStageAttempt] = useState(0);
  // シーンを作るときとモデルを出すときにだけ使う。動かした結果が戻ってきても当て直さない
  const cameraRef = useRef(camera);
  cameraRef.current = camera;
  const [spin, setSpin] = useState(false);
  const lastResRef = useRef<GenResult | null>(null);
  /** 最後に選んだ生地。選び替えはすぐ見せる */
  const lastClothRef = useRef<number | null>(null);
  /** 待っているテクスチャの描き直し (質感オンのとき) */
  const pendingDrawRef = useRef<(() => void) | null>(null);

  // three の読み込みとシーン構築。unmount で dispose
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    if (!hasWebGL()) {
      setStatus("unsupported");
      return;
    }
    let alive = true;
    setStatus("loading");
    // 視点つきのリンクは、その構図のまま止めて見せる
    const spin =
      !cameraRef.current && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    import("@/lib/scene3d")
      .then((m) => {
        if (!alive) return;
        const scene = new m.Scene3D(canvas, {
          spin,
          onSpinChange: (on) => alive && setSpin(on),
          onCamera: (camera) => alive && onView({ camera }),
        });
        sceneRef.current = scene;
        const parent = canvas.parentElement;
        if (parent) scene.resize(parent.clientWidth, parent.clientHeight, insetFor(parent));
        scene.start();
        setSpin(spin);
        setStatus("ready");
      })
      .catch((e) => {
        console.error(e);
        if (alive) setStatus("error");
      });
    return () => {
      alive = false;
      sceneRef.current?.dispose();
      sceneRef.current = null;
      lastClothRef.current = null;
      lastResRef.current = null; // 次のシーンには setSource からやり直す
    };
  }, [attempt, onView]);

  // 親サイズに追従
  useEffect(() => {
    const parent = viewRef.current;
    if (!parent || status !== "ready") return;
    const ro = new ResizeObserver(() => {
      sceneRef.current?.resize(parent.clientWidth, parent.clientHeight, insetFor(parent));
    });
    ro.observe(parent);
    return () => ro.disconnect();
  }, [status]);

  // テクスチャ更新。形状 (res) が変われば CanvasTexture を差し替え、パレットだけなら GPU 再アップロードのみ
  // (再生成しない: 形状 / 色分離)
  useEffect(() => {
    if (status !== "ready" || !res) return;
    const draw = () => {
      pendingDrawRef.current = null;
      srcRef.current ??= document.createElement("canvas");
      drawToCanvas(res, palette, srcRef.current, fabric);
      if (lastResRef.current !== res) {
        lastResRef.current = res;
        sceneRef.current?.setSource(srcRef.current);
      } else {
        sceneRef.current?.refreshSource();
      }
    };
    if (lastResRef.current !== res || !fabricActive(fabric.settings)) {
      draw();
      return;
    }
    // 質感は 2 倍に拡大した画素ぶんの計算になるので、色や強さを動かしている間は積まず、止まった値で 1 回描く
    pendingDrawRef.current = draw;
    const timer = setTimeout(draw, 80);
    return () => {
      clearTimeout(timer);
      pendingDrawRef.current = null;
    };
  }, [res, palette, fabric, status]);

  const { cloth: clothId, grid, relief } = cloth;
  useEffect(() => {
    if (status !== "ready") return;
    const kind = clothOf(clothId);
    const apply = () =>
      sceneRef.current?.setCloth(kind && { kind, grid, relief: relief / RELIEF_NORMAL });
    // 格子の間隔を動かすと法線マップを作り直すので、つまみを動かしている間は止まった値で 1 回だけ作る
    if (lastClothRef.current !== clothId) {
      lastClothRef.current = clothId;
      apply();
      return;
    }
    const timer = setTimeout(apply, 80);
    return () => clearTimeout(timer);
  }, [clothId, grid, relief, status]);

  // 立体には型紙ごとの折れじわがあるので、しわの種類によらずその強さだけを変える
  const crumple = cloth.wrinkle > 0 ? 1 + cloth.depth / WRINKLE_NORMAL : 1;
  useEffect(() => {
    if (status === "ready") sceneRef.current?.setCrumple(crumple);
  }, [crumple, status]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (status !== "ready" || !scene) return;
    let alive = true;
    // 読み込み済みのモデルではバッジを点滅させない
    const timer = setTimeout(() => alive && setModelState("loading"), 120);
    scene
      .setModel(model, cameraRef.current)
      .then(() => alive && setModelState("ready"))
      .catch((e) => {
        console.error(e);
        if (alive) setModelState("error");
      })
      .finally(() => clearTimeout(timer));
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [model, status, modelAttempt]);

  useEffect(() => {
    const scene = sceneRef.current;
    if (status !== "ready" || !scene) return;
    let alive = true;
    const timer = setTimeout(() => alive && setStageState("loading"), 120);
    scene
      .setStage(stage)
      .then(() => alive && setStageState("ready"))
      .catch((e) => {
        console.error(e);
        if (alive) setStageState("error");
      })
      .finally(() => clearTimeout(timer));
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [stage, status, stageAttempt]);

  useEffect(() => {
    if (status === "ready") sceneRef.current?.setRepeat(repeat);
  }, [repeat, status]);

  const save = async () => {
    const scene = sceneRef.current;
    const root = rootRef.current;
    if (!scene || !root) return;
    try {
      pendingDrawRef.current?.(); // 変えた直後でも今の色で保存する
      const shot = scene.capture(CAPTURE_EDGE);
      const out = document.createElement("canvas");
      out.width = shot.width;
      out.height = shot.height;
      const g = out.getContext("2d");
      if (!g) throw new Error("2D context unavailable");
      paintStudio(g, getComputedStyle(root));
      g.drawImage(shot, 0, 0);
      const blob = await new Promise<Blob | null>((r) => out.toBlob(r, "image/png"));
      if (!blob) throw new Error("toBlob failed");
      const name = `${fileName}-3d-${model}.png`;
      downloadBlob(blob, name);
      toast(t("app.toast.exported", { name }), "success");
    } catch (e) {
      toast(t("app.toast.exportFailed", { message: (e as Error).message }), "error");
    }
  };

  const loading =
    status === "loading" ||
    (status === "ready" && (modelState === "loading" || stageState === "loading"));
  const failed = status === "unsupported" || status === "error";
  const settled = failed || (!loading && res !== null);
  useEffect(() => {
    if (settled) onShown();
  }, [settled, onShown]);
  return (
    <div ref={rootRef} className={styles.root} data-covered={covered || undefined}>
      <div ref={viewRef} className={styles.view}>
        <canvas
          ref={canvasRef}
          className={styles.canvas}
          aria-label={t("preview3d.aria")}
          hidden={failed}
        />
      </div>
      {loading && (
        <div className={styles.badge} role="status" aria-live="polite">
          <span className={styles.spinner} aria-hidden="true" />
          <span>{t("preview3d.loading")}</span>
        </div>
      )}
      {!loading && status === "ready" && (modelState === "error" || stageState === "error") && (
        <div className={styles.badge} role="status">
          <span>
            {t(modelState === "error" ? "preview3d.modelFailed" : "preview3d.stageFailed")}
          </span>
          <button
            type="button"
            className="btn ghost sm"
            onClick={() => {
              if (modelState === "error") setModelAttempt((n) => n + 1);
              if (stageState === "error") setStageAttempt((n) => n + 1);
            }}
          >
            {t("preview3d.retry")}
          </button>
        </div>
      )}
      {status === "ready" && (
        <div className={styles.controls} data-controls>
          <div className={`seg ${styles.plate}`} role="group" aria-label={t("preview3d.stage")}>
            {STAGES_3D.map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={stage === s}
                onClick={() => onView({ stage: s })}
              >
                {t(STAGE_LABEL[s])}
              </button>
            ))}
          </div>
          <div className={`seg ${styles.plate}`} role="group" aria-label={t("preview3d.view")}>
            <button
              type="button"
              aria-pressed={spin}
              aria-label={t("preview3d.spinLong")}
              title={t("preview3d.spinLong")}
              onClick={() => {
                sceneRef.current?.setSpin(!spin);
              }}
            >
              {t("preview3d.spin")}
            </button>
            <button
              type="button"
              aria-label={t("preview3d.resetLong")}
              title={t("preview3d.resetLong")}
              onClick={() => sceneRef.current?.resetView()}
            >
              {t("preview3d.reset")}
            </button>
            <button
              type="button"
              aria-label={t("preview3d.saveLong")}
              title={t("preview3d.saveLong")}
              onClick={save}
              disabled={modelState !== "ready" || !res}
            >
              {t("preview3d.save")}
            </button>
          </div>
        </div>
      )}
      {failed && (
        <div className={styles.fallback} role="status">
          <p>
            {t("preview3d.unavailable")}
            {status === "unsupported" ? t("preview3d.noWebgl") : t("preview3d.loadFailed")}
          </p>
          {status === "error" && (
            <button type="button" className="btn ghost sm" onClick={() => setAttempt((n) => n + 1)}>
              {t("preview3d.retry")}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/** 保存画像にスタジオ背景 (Preview3D.module.scss の .root と同じグラデーション) を描く */
function paintStudio(g: CanvasRenderingContext2D, css: CSSStyleDeclaration) {
  const { width: w, height: h } = g.canvas;
  g.save();
  g.translate(w * 0.5, h * 0.42);
  g.scale(w * 0.75, h * 0.8);
  const l = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  l.addColorStop(0, css.getPropertyValue("--color-stage-center").trim());
  l.addColorStop(1, css.getPropertyValue("--color-stage-edge").trim());
  g.fillStyle = l;
  g.fillRect(-1, -1, 3, 3);
  g.restore();
}

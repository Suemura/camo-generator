// プレビュー: 出力比率を保った縮小生成を表示。単一 / タイル 2×2 / 3D。
// 実物リファレンスとの比較はアプリ外 (tools/render.mjs --compare、refs/README.md)。
import { useEffect, useMemo, useRef, useState } from "react";
import { type GenResult, PRESETS } from "@/core/camo.js";
import { type MessageKey, useI18n } from "@/i18n";
import { drawToCanvas } from "@/lib/export";
import type { FabricLayer } from "@/lib/fabric";
import { generateScaled, previewSize } from "@/lib/generate";
import { MODELS_3D, type Model3D, scale2x, textureRepeat, tileSizeMm } from "@/lib/preview3d-math";
import { type AppState, effectivePalette } from "@/lib/state";
import { outputPx } from "@/lib/units";
import styles from "./Preview.module.scss";
import { Preview3D } from "./Preview3D";

export type ViewMode = "single" | "tile" | "3d";
export const PREVIEW_EDGE = 768;
const COARSE_EDGE = 192; // まず粗い結果を即表示してフリーズ感を消す

const MODEL_LABEL: Record<Model3D, MessageKey> = {
  jacket: "preview.jacket",
  helmet: "preview.helmet",
  backpack: "preview.backpack",
  cloth: "preview.cloth",
  sphere: "preview.sphere",
};

type Tagged = GenResult & { preset: string; colors: number; seed: number };

interface Props {
  state: AppState;
  mode: ViewMode;
  onMode: (m: ViewMode) => void;
  busy?: string | null;
  /** 書き出し等の外部処理の進捗 0..1 (null で非表示) */
  busyProgress?: number | null;
}

export function Preview({ state, mode, onMode, busy, busyProgress }: Props) {
  const { t } = useI18n();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [res, setRes] = useState<Tagged | null>(null);
  const [ms, setMs] = useState(0);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [coarse, setCoarse] = useState(false);
  // 3D モデル (表示モードと同様に URL には含めない)
  const [model, setModel] = useState<Model3D>("jacket");
  const out = outputPx(state);
  const pal = effectivePalette(state);

  // 形状生成 (パレット変更では再生成しない: 形状と色の分離)
  useEffect(() => {
    let alive = true;
    const timer = setTimeout(async () => {
      try {
        setGenerating(true);
        setProgress(0);
        const tag = {
          preset: state.preset,
          colors: PRESETS[state.preset].colors.length,
          seed: state.seed,
        };
        const req = {
          preset: state.preset,
          w: out.w,
          h: out.h,
          seed: state.seed,
          scale: state.scale,
          tileable: state.tileable,
        };
        // 1. 粗いプレビュー (数十 ms) を先に出してフリーズ感を消す
        const cz = previewSize(out.w, out.h, COARSE_EDGE);
        const coarseRes = await generateScaled(req, cz);
        if (!alive) return;
        setRes({ ...coarseRes, ...tag });
        setCoarse(true);
        // 2. 本プレビュー (進捗つき)
        const sz = previewSize(out.w, out.h, PREVIEW_EDGE);
        const t0 = performance.now();
        const r = await generateScaled(req, sz, (f) => alive && setProgress(f));
        if (!alive) return;
        setMs(Math.round(performance.now() - t0));
        setRes({ ...r, ...tag });
        setCoarse(false);
        setGenerating(false);
      } catch (e) {
        // 失敗 (Worker/メイン双方の確保失敗、チャンク取得失敗など) は粗い結果を残しつつバッジを畳む
        if (alive) console.error(e);
      } finally {
        if (alive) {
          setGenerating(false);
          setCoarse(false);
        }
      }
    }, 120);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [state.preset, state.seed, state.scale, state.tileable, out.w, out.h]);

  // 布の質感は着色後に重ねる。寸法は 3D と同じ mm なので、書き出しと細かさが揃う。
  // むらのシードは表示中の形状に合わせる (生成中に古い形状のむらだけが先に変わらないように)
  const tile = useMemo(() => tileSizeMm(state), [state.w, state.h, state.unit, state.dpi]);
  const seed = res?.seed ?? state.seed;
  const fabric = useMemo<FabricLayer>(
    () => ({ settings: state.fabric, seed, tile }),
    [state.fabric, seed, tile],
  );

  // 着色・描画
  useEffect(() => {
    const el = canvas.current;
    // 旧プリセットの形状に新パレットを当てない (色数不一致で落ちる)
    if (!el || !res || res.preset !== state.preset || pal.length < res.colors) return;
    if (mode === "3d") return; // 2D canvas は DOM に無い。着色は Preview3D 側
    if (mode === "tile") {
      const tmp = document.createElement("canvas");
      drawToCanvas(res, pal, tmp, fabric);
      el.width = res.w * 2;
      el.height = res.h * 2;
      const ctx = el.getContext("2d");
      if (!ctx) return;
      const pattern = ctx.createPattern(tmp, "repeat");
      if (pattern) {
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, el.width, el.height);
      }
    } else {
      drawToCanvas(res, pal, el, fabric);
    }
  }, [res, pal, mode, state.preset, fabric]);

  // 3D 用: 旧プリセットの形状に新パレットを当てない (2D と同じガード)
  const fits = res && res.preset === state.preset && pal.length >= res.colors;
  const texRes = useMemo(() => (mode === "3d" && fits ? scale2x(res) : null), [mode, fits, res]);
  const repeat = useMemo(() => textureRepeat(tile), [tile]);

  const physical =
    state.unit !== "px" ? `${state.w}×${state.h} ${state.unit} @ ${state.dpi} dpi → ` : "";

  return (
    <section className={styles.preview} aria-label={t("preview.aria")}>
      <div className={styles.toolbar}>
        <div className="seg" role="group" aria-label={t("preview.viewMode")}>
          <button type="button" aria-pressed={mode === "single"} onClick={() => onMode("single")}>
            {t("preview.single")}
          </button>
          <button type="button" aria-pressed={mode === "tile"} onClick={() => onMode("tile")}>
            {t("preview.tile")}
          </button>
          <button type="button" aria-pressed={mode === "3d"} onClick={() => onMode("3d")}>
            3D
          </button>
        </div>
        {mode === "3d" && (
          <div className="seg" role="group" aria-label={t("preview.model")}>
            {MODELS_3D.map((m) => (
              <button key={m} type="button" aria-pressed={model === m} onClick={() => setModel(m)}>
                {t(MODEL_LABEL[m])}
              </button>
            ))}
          </div>
        )}
        <p className={`${styles.status} ${mode === "3d" ? styles.status3d : ""} mono`}>
          {physical}
          {out.w}×{out.h} px{out.over && <span className="warn"> {t("preview.over")}</span>} ·{" "}
          {t("preview.label")} {res?.w ?? "–"}×{res?.h ?? "–"} · {ms} ms
          {mode === "3d" &&
            ` · ${t("preview.tileSize")} ${Math.round(tile.w)}×${Math.round(tile.h)} mm`}
        </p>
      </div>
      <div className={`${styles.stage} ${mode === "3d" ? styles.stage3d : ""}`}>
        <div
          className={`${styles.frame} ${mode === "3d" ? styles.frame3d : ""}`}
          style={mode === "3d" ? undefined : { aspectRatio: `${out.w} / ${out.h}` }}
        >
          {mode === "3d" ? (
            <Preview3D
              res={texRes}
              palette={pal}
              model={model}
              repeat={repeat}
              fabric={fabric}
              fileName={`camo-${state.preset}-${state.seed}`}
            />
          ) : (
            <canvas ref={canvas} className={styles.canvas} aria-label={t("preview.canvas")} />
          )}
          {busy && (
            <div className={styles.overlay} role="status" aria-live="polite">
              <span className={styles.spinner} aria-hidden="true" />
              <span>{busy}</span>
              {busyProgress != null && (
                <span className={styles.bar} aria-hidden="true">
                  <span style={{ width: `${Math.round(busyProgress * 100)}%` }} />
                </span>
              )}
            </div>
          )}
          {!busy && generating && (
            <div className={styles.badge} role="status" aria-live="polite">
              <span className={styles.spinner} aria-hidden="true" />
              <span>{coarse ? t("preview.generatingHi") : t("preview.generating")}</span>
              {coarse && (
                <span className="mono" aria-hidden="true">
                  {Math.round(progress * 100)}%
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

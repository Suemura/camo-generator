// 布: 生成した柄を画面いっぱいに敷く。一枚布 (出力 1 枚を画面に合わせて拡大) / タイル (縮めて並べる) / 3D。
// 実物リファレンスとの比較はアプリ外 (tools/render.mjs --compare、refs/README.md)。
import { useEffect, useMemo, useRef, useState } from "react";
import { type GenResult, PRESETS } from "@/core/camo.js";
import { useI18n } from "@/i18n";
import { drawToCanvas } from "@/lib/export";
import { type FabricLayer, fabricActive } from "@/lib/fabric";
import { generateAsync } from "@/lib/generate";
import { type Model3D, scale2x, textureRepeat, tileSizeMm } from "@/lib/preview3d-math";
import { generateRequest } from "@/lib/request";
import { type AppState, effectivePalette } from "@/lib/state";
import { outputPx } from "@/lib/units";
import styles from "./Preview.module.scss";
import { Preview3D } from "./Preview3D";

export type ViewMode = "single" | "tile" | "3d";
/** タイル表示の 1 枚の長辺 (CSS px)。狭い画面でも継ぎ目が縦横に見える大きさにする */
export const tileEdge = (width: number) => (width < 700 ? 192 : 384);

export type Tagged = GenResult & { preset: string; colors: number; seed: number };

interface Props {
  state: AppState;
  mode: ViewMode;
  model: Model3D;
  /** 表示中の形状。面積の帯と書き出しの見本が使う */
  res: Tagged | null;
  onRes: (res: Tagged) => void;
  busy?: string | null;
  /** 書き出し等の外部処理の進捗 0..1 (null で非表示) */
  busyProgress?: number | null;
  /** 渡すと処理中の表示にキャンセルボタンを出す */
  onCancelBusy?: () => void;
}

/** 布の質感は着色後に重ねる。むらのシードは表示中の形状に合わせる (生成中に古い形状のむらだけが先に変わらないように) */
export function useFabricLayer(state: AppState, res: Tagged | null): FabricLayer {
  const tile = useMemo(() => tileSizeMm(state), [state.w, state.h, state.unit, state.dpi]);
  const seed = res?.seed ?? state.seed;
  return useMemo(() => ({ settings: state.fabric, seed, tile }), [state.fabric, seed, tile]);
}

/** 旧プリセットの形状に新パレットを当てない (色数不一致で落ちる) */
export const fits = (res: Tagged | null, state: AppState): res is Tagged =>
  !!res && res.preset === state.preset && effectivePalette(state).length >= res.colors;

export function Preview(props: Props) {
  const { state, mode, model, res, onRes, busy, busyProgress, onCancelBusy } = props;
  const { t } = useI18n();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [coarse, setCoarse] = useState(false);
  const [area, setArea] = useState({ w: 0, h: 0 });
  const out = outputPx(state);
  const pal = effectivePalette(state);

  // 形状生成 (パレット変更では再生成しない: 形状と色の分離)
  useEffect(() => {
    let alive = true;
    const ctrl = new AbortController();
    const opt = { lane: "preview", signal: ctrl.signal } as const;
    const timer = setTimeout(async () => {
      try {
        setGenerating(true);
        setProgress(0);
        const tag = {
          preset: state.preset,
          colors: PRESETS[state.preset].colors.length,
          seed: state.seed,
        };
        // 1. 粗いプレビュー (数十 ms) を先に出してフリーズ感を消す
        const coarseRes = await generateAsync(generateRequest(state, "coarse"), undefined, opt);
        if (!alive) return;
        onRes({ ...coarseRes, ...tag });
        setCoarse(true);
        // 2. 本プレビュー (進捗つき)
        const r = await generateAsync(
          generateRequest(state, "preview"),
          (f) => alive && setProgress(f),
          opt,
        );
        if (!alive) return;
        onRes({ ...r, ...tag });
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
      ctrl.abort(); // 古い設定の生成は待たずに止める
      clearTimeout(timer);
    };
  }, [state.preset, state.seed, state.scale, state.tileable, out.w, out.h, onRes]);

  // タイルは画面の画素に合わせて並べるので、布の寸法を追う
  useEffect(() => {
    const el = root.current;
    if (!el || mode !== "tile") return;
    const ro = new ResizeObserver(() => setArea({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [mode]);

  const fabric = useFabricLayer(state, res);
  const shape = fits(res, state) ? res : null;
  // 画面いっぱいに広げると粗さが見えるので、輪郭を整えて 2 倍にする。形は変わらない
  const fine = useMemo(() => (shape && mode !== "tile" ? scale2x(shape) : null), [shape, mode]);
  const drawn = useRef<GenResult | null>(null);

  // 着色・描画。3D の着色は Preview3D 側
  useEffect(() => {
    const el = canvas.current;
    if (!el || mode === "3d") return;
    if (mode === "tile") {
      if (!shape || !area.w || !area.h) return;
      const tmp = document.createElement("canvas");
      drawToCanvas(shape, pal, tmp, fabric);
      const dpr = window.devicePixelRatio || 1;
      el.width = Math.round(area.w * dpr);
      el.height = Math.round(area.h * dpr);
      drawn.current = null;
      const ctx = el.getContext("2d");
      const pattern = ctx?.createPattern(tmp, "repeat");
      if (!ctx || !pattern) return;
      const k = (tileEdge(area.w) * dpr) / Math.max(shape.w, shape.h);
      pattern.setTransform(new DOMMatrix().scale(k));
      ctx.imageSmoothingQuality = "high";
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, el.width, el.height);
      return;
    }
    if (!fine) return;
    const draw = () => {
      drawn.current = fine;
      drawToCanvas(fine, pal, el, fabric);
    };
    if (drawn.current !== fine || !fabricActive(fabric.settings)) {
      draw();
      return;
    }
    // 質感は 2 倍に拡大した画素ぶんの計算になるので、色や強さを動かしている間は積まず、止まった値で 1 回描く
    const timer = setTimeout(draw, 80);
    return () => clearTimeout(timer);
  }, [shape, fine, pal, mode, fabric, area]);

  const repeat = useMemo(() => textureRepeat(fabric.tile), [fabric.tile]);

  return (
    <section ref={root} className={styles.preview} aria-label={t("preview.aria")}>
      {mode === "3d" ? (
        <Preview3D
          res={fine}
          palette={pal}
          model={model}
          repeat={repeat}
          fabric={fabric}
          fileName={`camo-${state.preset}-${state.seed}`}
        />
      ) : (
        <canvas ref={canvas} className={styles.canvas} aria-label={t("preview.canvas")} />
      )}
      {/* 書き出し中もプレビューは更新されるので、絵を覆わない */}
      {busy && (
        <div className={`${styles.busy} ${mode === "3d" ? styles.busy3d : ""}`}>
          <div className={styles.busyText} role="status" aria-live="polite">
            <span className={styles.spinner} aria-hidden="true" />
            <span>{busy}</span>
          </div>
          {busyProgress != null && (
            <span className={styles.bar} aria-hidden="true">
              <span style={{ width: `${Math.round(busyProgress * 100)}%` }} />
            </span>
          )}
          {onCancelBusy && (
            <button type="button" className="btn" onClick={onCancelBusy}>
              {t("common.cancel")}
            </button>
          )}
        </div>
      )}
      {generating && (
        <div className={`${styles.badge} ${mode === "3d" ? styles.badge3d : ""}`} role="status">
          <span className={styles.spinner} aria-hidden="true" />
          <span>{coarse ? t("preview.generatingHi") : t("preview.generating")}</span>
          {coarse && <span aria-hidden="true">{Math.round(progress * 100)}%</span>}
        </div>
      )}
    </section>
  );
}

// 布: 生成した柄の見せ方。拡大 (1 枚を画面いっぱいに広げ、余りは切る) / 全体 (1 枚を切らずに出す) /
// タイリング (縦横に並べる) / 3D。
// 実物リファレンスとの比較はアプリ外 (tools/render.mjs --compare、refs/README.md)。
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { GenResult } from "@/core/camo.js";
import { useI18n } from "@/i18n";
import { drawToCanvas } from "@/lib/export";
import { type FabricLayer, fabricActive, paintedLayer, withoutCloth } from "@/lib/fabric";
import { generateAsync } from "@/lib/generate";
import { patternScale, scale2x, textureRepeat, tileSizeMm } from "@/lib/preview3d-math";
import { generateRequest } from "@/lib/request";
import { type AppState, effectivePalette } from "@/lib/state";
import { sheetInset, type TileGrid, tileLayout } from "@/lib/tiling";
import { outputPx } from "@/lib/units";
import type { ViewMode, ViewState } from "@/lib/view";
import { PRESETS } from "@/presets/generated/presets.js";
import styles from "./Preview.module.scss";
import { Preview3D } from "./Preview3D";

/** 全体表示は 1 × 1 枚のタイリングとして描く */
const ONE: TileGrid = { cols: 1, rows: 1 };

export type Tagged = GenResult & { preset: string; colors: number; seed: number };

/** 着色済みの 1 枚 */
interface Painted {
  src: GenResult;
  key: string;
  fabric: FabricLayer;
  canvas: HTMLCanvasElement;
}

interface Props {
  state: AppState;
  view: ViewState;
  onView: (patch: Partial<ViewState>) => void;
  /** 1 枚の長辺が画面で何画素になったか (全体・タイリングのとき) */
  onShownEdge: (px: number) => void;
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
  const { state, view, onView, onShownEdge, res, onRes } = props;
  const { mode, tiles, model } = view;
  // null は画面が埋まるまで並べる
  const grid = tiles.auto ? null : tiles;
  const { busy, busyProgress, onCancelBusy } = props;
  const { t } = useI18n();
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [generating, setGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [coarse, setCoarse] = useState(false);
  const [failed, setFailed] = useState(false);
  // 3D は読み込みに時間がかかる。初めの 1 回は、出るまで平らな柄を見せておく
  const [shown3d, setShown3d] = useState(false);
  const flat = mode !== "3d" || !shown3d;
  const [area, setArea] = useState({ w: 0, h: 0, dpr: 1 });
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
        setFailed(false);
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
        // 失敗 (Worker/メイン双方の確保失敗、チャンク取得失敗など) は、出ている絵を残して知らせる
        if (alive) {
          console.error(e);
          setFailed(true);
        }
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

  const sheet = mode === "fit" || mode === "tile";
  // 画面の画素に合わせて並べるので、布の寸法を追う
  useEffect(() => {
    const el = root.current;
    if (!el || !sheet) return;
    const measure = () =>
      setArea({ w: el.clientWidth, h: el.clientHeight, dpr: window.devicePixelRatio || 1 });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    // 別のモニタへ移すと、寸法は同じまま画素の細かさだけが変わる
    const mq = window.matchMedia(`(resolution: ${area.dpr}dppx)`);
    mq.addEventListener("change", measure);
    return () => {
      ro.disconnect();
      mq.removeEventListener("change", measure);
    };
  }, [sheet, area.dpr]);

  const fabric = useFabricLayer(state, res);
  const shape = fits(res, state) ? res : null;
  const layout = useMemo(() => {
    if (!sheet || !shape || !area.w || !area.h) return null;
    const inset = sheetInset(area, mode === "tile");
    return tileLayout(area, shape, mode === "fit" ? ONE : grid, inset, area.dpr);
  }, [sheet, mode, shape, area, grid]);
  const shownEdge = layout ? Math.max(layout.tile.w, layout.tile.h) : 0;
  useEffect(() => {
    if (shownEdge) onShownEdge(shownEdge);
  }, [shownEdge, onShownEdge]);
  // 大きく見せると粗さが見えるので、輪郭を整えて 2 倍にする。形は変わらない
  const enlarge = !sheet || (!!shape && shownEdge > Math.max(shape.w, shape.h));
  const fine = useMemo(() => (shape && enlarge ? scale2x(shape) : null), [shape, enlarge]);
  const drawn = useRef<{ src: GenResult; mode: ViewMode } | null>(null);

  const painted = useRef<Painted | null>(null);

  // 着色・描画。3D の着色は Preview3D 側
  useEffect(() => {
    const el = canvas.current;
    const src = fine ?? shape;
    if (!el || !flat || !src || (sheet && !layout)) return;
    const draw = () => {
      drawn.current = { src, mode };
      if (!layout) {
        drawToCanvas(src, pal, el, fabric);
        return;
      }
      // 着色した 1 枚は、寸法や枚数だけが変わったときに使い回す
      const key = pal.join();
      let full = painted.current;
      if (full?.src !== src || full.key !== key || full.fabric !== fabric) {
        full = { src, key, fabric, canvas: document.createElement("canvas") };
        drawToCanvas(src, pal, full.canvas, fabric);
        painted.current = full;
      }
      // 先に 1 枚を表示の画素数へ縮めてから並べる。並べながら縮めると、細かい柄がちらつき、継ぎ目に筋が出る
      const one = document.createElement("canvas");
      one.width = layout.tile.w;
      one.height = layout.tile.h;
      const g = one.getContext("2d");
      if (!g) return;
      g.imageSmoothingQuality = "high";
      g.drawImage(full.canvas, 0, 0, one.width, one.height);
      el.width = Math.round(area.w * area.dpr);
      el.height = Math.round(area.h * area.dpr);
      const ctx = el.getContext("2d");
      const pattern = ctx?.createPattern(one, "repeat");
      if (!ctx || !pattern) return;
      ctx.translate(layout.x, layout.y);
      ctx.fillStyle = pattern;
      ctx.fillRect(0, 0, layout.w, layout.h);
    };
    const same = drawn.current?.src === src && drawn.current.mode === mode;
    if (!same || !fabricActive(fabric.settings)) {
      draw();
      return;
    }
    // 質感は拡大した画素ぶんの計算になるので、色や強さを動かしている間は積まず、止まった値で 1 回描く
    const timer = setTimeout(draw, 80);
    return () => clearTimeout(timer);
  }, [shape, fine, pal, mode, flat, sheet, layout, fabric, area]);

  const onShown = useCallback(() => setShown3d(true), []);
  useEffect(() => {
    if (mode !== "3d") setShown3d(false);
  }, [mode]);
  const repeat = useMemo(() => textureRepeat(fabric.tile), [fabric.tile]);
  const layer = useMemo(
    () => (model === "vehicle" ? paintedLayer(fabric, patternScale(model)) : withoutCloth(fabric)),
    [fabric, model],
  );

  return (
    <section ref={root} className={styles.preview} aria-label={t("preview.aria")}>
      {flat && <canvas ref={canvas} className={styles.canvas} aria-label={t("preview.canvas")} />}
      {mode === "3d" && (
        <Preview3D
          res={fine}
          palette={pal}
          model={model}
          repeat={repeat}
          fabric={layer}
          cloth={state.fabric}
          fileName={`camo-${state.preset}-${state.seed}`}
          stage={view.stage}
          camera={view.camera}
          onView={onView}
          covered={!shown3d}
          onShown={onShown}
        />
      )}
      {/* 書き出し中もプレビューは更新されるので、絵を覆わない */}
      {busy && (
        <div
          className={`${styles.busy} ${mode === "3d" ? styles.busy3d : mode === "tile" ? styles.busyTile : ""}`}
        >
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
      {failed && !generating && (
        <div className={`${styles.badge} ${mode === "3d" ? styles.badge3d : ""}`} role="alert">
          <span>{t("preview.failed")}</span>
          <button type="button" className="link" onClick={() => window.location.reload()}>
            {t("error.reload")}
          </button>
        </div>
      )}
    </section>
  );
}

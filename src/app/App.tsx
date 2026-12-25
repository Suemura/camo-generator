// メイン 1 画面 (docs/02-spec.md §2)。/about のみ別ページ。
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ColorPanel } from "@/components/ColorPanel";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ExportPanel } from "@/components/ExportPanel";
import { ExtractDialog } from "@/components/ExtractDialog";
import { FabricPanel } from "@/components/FabricPanel";
import {
  fits,
  PREVIEW_EDGE,
  Preview,
  type Tagged,
  tileEdge,
  type ViewMode,
} from "@/components/Preview";
import { Sample } from "@/components/Sample";
import { PANEL_ID, type Panel, Selvage, Ticker } from "@/components/Selvage";
import { ToastProvider, useToast } from "@/components/Toast";
import { TopBar } from "@/components/TopBar";
import { PRESET_META } from "@/data/presets-meta";
import { I18nProvider, type MessageKey, useI18n } from "@/i18n";
import { areaShares } from "@/lib/area";
import { downloadBlob, exportFilename, exportRaster, type Format, gridToSvg } from "@/lib/export";
import { generateAsync, generateScaled } from "@/lib/generate";
import { type Model3D, tileSizeMm } from "@/lib/preview3d-math";
import { canShareUrl, copyLink, shareImage } from "@/lib/share";
import { slotsOf } from "@/lib/slots";
import { type AppState, defaultPalette, effectivePalette } from "@/lib/state";
import { outputPx } from "@/lib/units";
import { About } from "./About";
import styles from "./App.module.scss";
import { useTheme } from "./useTheme";
import { useUrlState } from "./useUrlState";

export function App() {
  // 言語 Provider は About にも掛ける。ErrorBoundary は Provider の内側 (Provider 自体は状態 1 つで落ちない)
  const about = window.location.pathname.replace(/\/$/, "") === "/about";
  return (
    <I18nProvider>
      {about ? (
        <About />
      ) : (
        <ErrorBoundary>
          <ToastProvider>
            <Generator />
          </ToastProvider>
        </ErrorBoundary>
      )}
    </I18nProvider>
  );
}

const PANEL_TITLE: Record<Panel, MessageKey> = {
  color: "palette.title",
  fabric: "fabric.title",
  export: "export.title",
};

function Generator() {
  const [state, update] = useUrlState();
  const { t, lang, pick } = useI18n();
  const { theme, toggle } = useTheme();
  const toast = useToast();
  const [mode, setMode] = useState<ViewMode>("single");
  // 3D モデル (表示モードと同様に URL には含めない)
  const [model, setModel] = useState<Model3D>("jacket");
  const [res, setRes] = useState<Tagged | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [picked, setPicked] = useState(0);
  const [lockRatio, setLockRatio] = useState(true);
  const [extractOpen, setExtractOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [busyProgress, setBusyProgress] = useState<number | null>(null);
  // ライブラリから選んだ色の id (スロット別)。同 hex が複数規格にある場合の表示名確定用
  const [slotIds, setSlotIds] = useState<(string | undefined)[]>([]);

  const palette = effectivePalette(state);
  const slots = slotsOf(state, slotIds, lang);
  const slot = Math.min(picked, slots.length - 1); // 色数の少ない柄に替えたとき
  const change = useCallback(
    (patch: Partial<AppState>) => {
      if ("palette" in patch || "preset" in patch) setSlotIds([]);
      update(patch);
    },
    [update],
  );

  const setColor = (hex: string, id?: string) => {
    const next = [...palette];
    next[slot] = hex.toLowerCase();
    setSlotIds((ids) => {
      const n = [...ids];
      n[slot] = id;
      return n;
    });
    const def = defaultPalette(state.preset);
    update({ palette: next.every((c, i) => c === def[i].toLowerCase()) ? null : next });
  };

  const shares = useMemo(
    () => (fits(res, state) ? areaShares(res, res.colors) : null),
    [res, state.preset],
  );

  // パネルを開いたら中へ、閉じたら開いたときのボタンへフォーカスを移す (狭い画面ではボタンごと入れ替わる)
  const panelRef = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const openPanel = (p: Panel | null, from: HTMLElement) => {
    if (p) opener.current = from;
    setPanel(p);
  };
  useEffect(() => {
    if (!panel) {
      opener.current?.focus();
      return;
    }
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing) return;
      // 上に重なったダイアログの Esc は、そのダイアログだけを閉じる。先に判定するため capture で受ける
      if (document.querySelector('[aria-modal="true"]')) return;
      // 文字の入った検索欄では、検索の取り消しに使う (ColorPanel)
      const el = e.target;
      if (el instanceof HTMLInputElement && el.type === "search" && el.value) return;
      setPanel(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [panel]);

  const renderFull = useCallback(async () => {
    const px = outputPx(state);
    setBusy(t("app.busy.generating", { w: px.w, h: px.h }));
    setBusyProgress(0);
    try {
      return await generateAsync(
        {
          preset: state.preset,
          w: px.w,
          h: px.h,
          seed: state.seed,
          scale: state.scale,
          tileable: state.tileable,
        },
        setBusyProgress,
      );
    } finally {
      setBusy(null);
      setBusyProgress(null);
    }
  }, [state, t]);

  const onExport = useCallback(
    async (format: Format) => {
      try {
        const res = await renderFull();
        const name = exportFilename(state.preset, state.seed, res.w, res.h, format);
        if (format === "svg") {
          downloadBlob(new Blob([gridToSvg(res, palette)], { type: "image/svg+xml" }), name);
        } else {
          setBusy(t("app.busy.encoding"));
          const dpi = state.unit !== "px" ? state.dpi : undefined;
          const fabric = { settings: state.fabric, seed: state.seed, tile: tileSizeMm(state) };
          downloadBlob(
            await exportRaster(res, palette, format, dpi, fabric, setBusyProgress),
            name,
          );
        }
        toast(t("app.toast.exported", { name }), "success");
      } catch (e) {
        toast(t("app.toast.exportFailed", { message: (e as Error).message }), "error");
      } finally {
        setBusy(null);
        setBusyProgress(null);
      }
    },
    [renderFull, state, palette, toast, t],
  );

  const onCopyLink = useCallback(async () => {
    toast(
      (await copyLink(window.location.href))
        ? t("app.toast.linkCopied")
        : t("app.toast.copyFailed"),
      "success",
    );
  }, [toast, t]);

  const onShare = useCallback(async () => {
    try {
      // 共有用画像は長辺 2048px 上限
      const px = outputPx(state);
      const k = Math.min(1, 2048 / Math.max(px.w, px.h));
      setBusy(t("app.busy.shareImage"));
      const res = await generateScaled(
        {
          preset: state.preset,
          w: px.w,
          h: px.h,
          seed: state.seed,
          scale: state.scale,
          tileable: state.tileable,
        },
        { w: Math.round(px.w * k), h: Math.round(px.h * k) },
      );
      const blob = await exportRaster(res, palette, "png", undefined, {
        settings: state.fabric,
        seed: state.seed,
        tile: tileSizeMm(state),
      });
      setBusy(null);
      const ok = await shareImage(
        blob,
        exportFilename(state.preset, state.seed, res.w, res.h, "png"),
        window.location.href,
        `Camo Generator – ${pick(PRESET_META[state.preset].label)}`,
      );
      if (!ok) toast(t("app.toast.shareUnavailable"), "error");
    } catch (e) {
      setBusy(null); // 成功時は共有ダイアログを開く前に消している。開いている間に始めた書き出しの表示は消さない
      toast(t("app.toast.shareFailed", { message: (e as Error).message }), "error");
    }
  }, [state, palette, toast, t, pick]);

  const px = outputPx(state);
  const tile = tileSizeMm(state);
  const size = state.unit === "px" ? "" : `${state.w} × ${state.h} ${state.unit}, `;

  return (
    <div className={styles.layout} data-panel={panel ?? undefined}>
      <main className={styles.cloth}>
        <Preview
          state={state}
          mode={mode}
          model={model}
          res={res}
          onRes={setRes}
          busy={busy}
          busyProgress={busyProgress}
        />
        <TopBar
          mode={mode}
          onMode={setMode}
          model={model}
          onModel={setModel}
          onCopyLink={onCopyLink}
          theme={theme}
          onToggleTheme={toggle}
        />
      </main>
      {panel && (
        <section
          key={panel}
          ref={panelRef}
          id={PANEL_ID}
          className={styles.panel}
          aria-label={t(PANEL_TITLE[panel])}
          tabIndex={-1}
        >
          <div className={styles.panelHead}>
            <h2>{t(PANEL_TITLE[panel])}</h2>
            <button type="button" className="link" onClick={() => setPanel(null)}>
              {t("common.close")}
            </button>
          </div>
          {panel === "color" && (
            <ColorPanel
              slots={slots}
              slot={slot}
              onSlot={setPicked}
              onHex={(hex) => setColor(hex)}
              onLibrary={(c) => setColor(c.hex, c.id)}
              onResetSlot={() => setColor(defaultPalette(state.preset)[slot])}
              onResetAll={() => change({ palette: null })}
              onExtract={() => setExtractOpen(true)}
            />
          )}
          {panel === "fabric" && (
            <FabricPanel
              state={state}
              shownEdge={
                mode === "tile"
                  ? Math.min(PREVIEW_EDGE, tileEdge(window.innerWidth) * window.devicePixelRatio)
                  : PREVIEW_EDGE * 2
              }
              onChange={update}
            />
          )}
          {panel === "export" && (
            <ExportPanel
              state={state}
              lock={lockRatio}
              onLock={setLockRatio}
              sample={<Sample state={state} res={res} />}
              onChange={update}
              onExport={onExport}
              onCopyLink={onCopyLink}
              onShare={canShareUrl() ? onShare : undefined}
              busy={!!busy}
            />
          )}
        </section>
      )}
      <Ticker
        state={state}
        extra={[
          `${size}${px.w} × ${px.h} px`,
          mode === "3d"
            ? `Repeat ${Math.round(tile.w)} × ${Math.round(tile.h)} mm`
            : `${slots.length} colors`,
        ]}
      />
      <div className={styles.band}>
        <Selvage
          state={state}
          onChange={change}
          slots={slots}
          slot={slot}
          onSlot={setPicked}
          shares={shares}
          panel={panel}
          onPanel={openPanel}
          theme={theme}
          onToggleTheme={toggle}
        />
      </div>
      <ExtractDialog
        open={extractOpen}
        slotNames={slots.map((x) => x.role)}
        onClose={() => setExtractOpen(false)}
        onApply={(colors) => {
          setSlotIds([]);
          update({ palette: colors.map((c) => c.toLowerCase()) });
          setExtractOpen(false);
          toast(t("app.toast.extractApplied"), "success");
        }}
      />
    </div>
  );
}

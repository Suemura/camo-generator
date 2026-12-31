// 入口の棚と編集画面 (docs/02-spec.md §2)。/about のみ別ページ。
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ColorPanel } from "@/components/ColorPanel";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ExportPanel, type Material, type NormalAxis } from "@/components/ExportPanel";
import { ExtractDialog } from "@/components/ExtractDialog";
import { FabricPanel } from "@/components/FabricPanel";
import { Icon } from "@/components/Icon";
import { fits, Preview, type Tagged, type ViewMode } from "@/components/Preview";
import { Sample } from "@/components/Sample";
import { PANEL_ID, type Panel, Selvage, Ticker } from "@/components/Selvage";
import { Shelf, type ShelfState } from "@/components/Shelf";
import { ToastProvider, useToast } from "@/components/Toast";
import { TopBar } from "@/components/TopBar";
import type { PresetKey } from "@/core/camo.js";
import { PRESET_META } from "@/data/presets-meta";
import { I18nProvider, type L10n, type MessageKey, useI18n } from "@/i18n";
import { ABOUT, HOME, isJaPath } from "@/i18n/pages";
import { areaShares } from "@/lib/area";
import {
  downloadBlob,
  exportFilename,
  exportMap,
  exportRaster,
  type Format,
  gridToSvg,
} from "@/lib/export";
import { flatLayer } from "@/lib/fabric";
import { generateAsync, PREVIEW_EDGE } from "@/lib/generate";
import { type Model3D, patternScale, tileSizeMm } from "@/lib/preview3d-math";
import { generateRequest } from "@/lib/request";
import { canShareUrl, copyLink, shareImage } from "@/lib/share";
import { slotsOf } from "@/lib/slots";
import {
  type AppState,
  DEFAULT_STATE,
  defaultPalette,
  effectivePalette,
  hasState,
} from "@/lib/state";
import { DEFAULT_TILES, type TileSetting } from "@/lib/tiling";
import { outputPx } from "@/lib/units";
import { useColorLibrary } from "@/lib/use-color-library";
import { About } from "./About";
import styles from "./App.module.scss";
import { escTaken, useFullscreen, useIdle } from "./useFullscreen";
import { useTheme } from "./useTheme";
import { useUrlState } from "./useUrlState";

export function App() {
  // 言語 Provider は About にも掛ける。ErrorBoundary は Provider の内側 (Provider 自体は状態 1 つで落ちない)
  const about = window.location.pathname.replace(/\/$/, "") === "/about";
  return (
    <I18nProvider>
      <PageLang title={about ? ABOUT.title : HOME.title} />
      {about ? (
        <About />
      ) : (
        <ErrorBoundary>
          <ToastProvider>
            <Screens />
          </ToastProvider>
        </ErrorBoundary>
      )}
    </I18nProvider>
  );
}

/** 題名と URL を表示中の言語に合わせる。HTML に書かれた題名は、そのファイルの言語のもの */
function PageLang({ title }: { title: L10n }) {
  const { lang, pick } = useI18n();
  useEffect(() => {
    document.title = pick(title);
    // 日本語版の入口で英語に替えたら、再読み込みや共有で日本語に戻らないよう共通の入口へ移す
    const sync = () => {
      if (lang === "ja" || !isJaPath(window.location.pathname)) return;
      window.history.replaceState(null, "", `/${window.location.search}`);
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [lang, pick, title]);
  return null;
}

const PANEL_TITLE: Record<Panel, MessageKey> = {
  color: "palette.title",
  fabric: "fabric.title",
  export: "export.title",
};

/** 入口の棚と編集画面の切替。設定つきの URL なら編集画面、何も無ければ棚を出す */
function Screens() {
  const theme = useTheme();
  const [editing, setEditing] = useState(() => hasState(window.location.search));
  const [shelf, setShelf] = useState<ShelfState>({
    preset: DEFAULT_STATE.preset,
    env: null,
    q: "",
  });
  const change = useCallback((p: Partial<ShelfState>) => setShelf((s) => ({ ...s, ...p })), []);
  // 編集画面で別の柄に替えたら、棚ではその柄が見えるよう絞り込みを外す
  const onPreset = useCallback(
    (preset: PresetKey) =>
      setShelf((s) => (s.preset === preset ? s : { preset, env: null, q: "" })),
    [],
  );

  useEffect(() => {
    // 「戻る」での位置は下のフォーカス移動が決める。ブラウザの復元が後から上書きしないようにする
    window.history.scrollRestoration = "manual";
    const onPop = () => setEditing(hasState(window.location.search));
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);
  // 「戻る」で行き来できるよう、画面の切替だけは履歴に積む
  const go = (url: string) => {
    window.history.pushState(null, "", url);
    setEditing(hasState(window.location.search));
  };

  // 画面が替わると押したボタンが消えるので、棚では選んだ反物、編集画面では柄名へフォーカスを移す
  const shown = useRef(editing);
  useEffect(() => {
    if (shown.current === editing) return;
    shown.current = editing;
    if (editing) window.scrollTo(0, 0);
    const bolt = document.querySelector<HTMLElement>('[role="radio"][aria-checked="true"]:enabled');
    (bolt ?? document.querySelector("h1"))?.focus();
  }, [editing]);

  return editing ? (
    <Generator theme={theme} onPreset={onPreset} onHome={() => go("/")} />
  ) : (
    <Shelf
      value={shelf}
      onChange={change}
      onOpen={go}
      theme={theme.theme}
      onToggleTheme={theme.toggle}
    />
  );
}

const isVisible = (el?: HTMLElement | null): el is HTMLElement => !!el?.offsetParent;

interface GeneratorProps {
  theme: ReturnType<typeof useTheme>;
  /** 使っている柄。棚へ戻ったときに同じ柄を選んでおくため */
  onPreset: (key: PresetKey) => void;
  onHome: () => void;
}

function Generator({ theme: { theme, toggle }, onPreset, onHome }: GeneratorProps) {
  const [state, update] = useUrlState();
  const { t, lang, pick } = useI18n();
  const toast = useToast();
  const [mode, setMode] = useState<ViewMode>("fill");
  // タイリングの枚数。表示モードと同様に URL には含めない
  const [tiles, setTiles] = useState<TileSetting>(DEFAULT_TILES);
  const [shownEdge, setShownEdge] = useState(PREVIEW_EDGE);
  // 3D モデル (表示モードと同様に URL には含めない)
  const [model, setModel] = useState<Model3D>("mannequin");
  const { full, toggle: toggleFull } = useFullscreen();
  const cloth = useRef<HTMLElement>(null);
  const idle = useIdle(cloth, full);
  const [res, setRes] = useState<Tagged | null>(null);
  const [panel, setPanel] = useState<Panel | null>(null);
  const [picked, setPicked] = useState(0);
  const [lockRatio, setLockRatio] = useState(true);
  const [normalAxis, setNormalAxis] = useState<NormalAxis>("normal-gl");
  const [extractOpen, setExtractOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [busyProgress, setBusyProgress] = useState<number | null>(null);
  // 書き出しは Worker での生成中だけ取り消せる (メインスレッドでの生成と画像への変換は止められない)
  const exporting = useRef<AbortController | null>(null);
  const [cancelable, setCancelable] = useState(false);
  // ライブラリから選んだ色の id (スロット別)。同 hex が複数規格にある場合の表示名確定用
  const [slotIds, setSlotIds] = useState<(string | undefined)[]>([]);

  useEffect(() => onPreset(state.preset), [state.preset, onPreset]);

  const palette = effectivePalette(state);
  // 色名の表示と色のパネルに使う。最初の絵の邪魔をしないよう、要るときか絵が出た後に読む
  const colors = useColorLibrary(
    panel === "color" || state.palette !== null || res !== null,
    panel === "color",
  );
  const slots = slotsOf(state, slotIds, lang, colors.library);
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
  // 全画面の切替でパネルを開いたボタンが無くなっていれば、同じ欄を開く、いま見えているボタンへ戻す
  const focusOpener = useCallback(() => {
    const from = opener.current;
    if (!from) return;
    const same = document.querySelectorAll<HTMLElement>(`[data-opens="${from.dataset.opens}"]`);
    const expand = cloth.current?.querySelector<HTMLElement>(`.${styles.expand}`);
    [from, ...same, expand, panelRef.current].find(isVisible)?.focus({ preventScroll: true });
  }, []);
  // 全画面を抜けると、布の上にあったパネルの入口は消える
  useEffect(() => {
    if (!full) return;
    return () => {
      requestAnimationFrame(() => {
        const at = document.activeElement;
        if (at === document.body || !isVisible(at as HTMLElement)) focusOpener();
      });
    };
  }, [full, focusOpener]);
  useEffect(() => {
    if (!panel) {
      focusOpener();
      return;
    }
    panelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || e.isComposing) return;
      // 全画面では、Esc は全画面を抜けるのに使う。パネルは開いたまま残す
      if (escTaken(e) || panelRef.current?.closest("[data-full]")) return;
      setPanel(null);
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [panel, focusOpener]);

  // 書き出し中は押したボタンが無効になり、キャンセルボタンも消えるので、終わったらフォーカスを戻す
  const [focusBack, setFocusBack] = useState<HTMLElement | null>(null);
  useEffect(() => {
    const lost = () => document.activeElement === document.body;
    if (!focusBack || !lost()) return;
    focusBack.focus({ preventScroll: true });
    // 書き出しパネルを閉じていて戻せないときは、パネルを開いたボタンへ
    if (lost()) opener.current?.focus({ preventScroll: true });
  }, [focusBack]);

  const renderFull = useCallback(async () => {
    const px = outputPx(state);
    setBusy(t("app.busy.generating", { w: px.w, h: px.h }));
    setBusyProgress(0);
    const ctrl = new AbortController();
    exporting.current = ctrl;
    setCancelable(true);
    try {
      return await generateAsync(generateRequest(state, "export"), setBusyProgress, {
        signal: ctrl.signal,
        onMain: () => setCancelable(false),
      });
    } finally {
      setBusy(null);
      setBusyProgress(null);
      setCancelable(false);
    }
  }, [state, t]);

  /** make は保存したファイルの名前を返す */
  const runExport = useCallback(
    async (make: () => Promise<string>) => {
      const from = document.activeElement;
      setFocusBack(null);
      try {
        const name = await make();
        toast(t("app.toast.exported", { name }), "success");
      } catch (e) {
        if ((e as Error).name === "AbortError") toast(t("app.toast.exportCanceled"));
        else toast(t("app.toast.exportFailed", { message: (e as Error).message }), "error");
      } finally {
        setBusy(null);
        setBusyProgress(null);
        if (from instanceof HTMLElement && from !== document.body) setFocusBack(from);
      }
    },
    [toast, t],
  );

  const onExport = useCallback(
    (format: Format) =>
      runExport(async () => {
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
        return name;
      }),
    [runExport, renderFull, state, palette, t],
  );

  const onExportMaterial = useCallback(
    (material: Material) =>
      runExport(async () => {
        const { w, h } = outputPx(state);
        const name = exportFilename(state.preset, state.seed, w, h, "png", material);
        const dpi = state.unit !== "px" ? state.dpi : undefined;
        const fabric = { settings: state.fabric, seed: state.seed, tile: tileSizeMm(state) };
        let blob: Blob;
        if (material === "color") {
          const res = await renderFull();
          setBusy(t("app.busy.encoding"));
          const flat = flatLayer(fabric);
          blob = await exportRaster(res, palette, "png", dpi, flat, setBusyProgress);
        } else {
          // 凹凸は柄に依らないので、柄の生成を待たない
          setBusy(t("app.busy.encoding"));
          blob = await exportMap(material, { w, h }, fabric, dpi, setBusyProgress);
        }
        downloadBlob(blob, name);
        return name;
      }),
    [runExport, renderFull, state, palette, t],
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
      setBusy(t("app.busy.shareImage"));
      const res = await generateAsync(generateRequest(state, "share"));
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
  const k = patternScale(model);
  const size = state.unit === "px" ? "" : `${state.w} × ${state.h} ${state.unit}, `;

  return (
    <div className={styles.layout} data-panel={panel ?? undefined} data-full={full || undefined}>
      <main
        ref={cloth}
        className={styles.cloth}
        data-3d={mode === "3d" || undefined}
        data-idle={idle || undefined}
      >
        <Preview
          state={state}
          mode={mode}
          grid={tiles.auto ? null : tiles}
          onShownEdge={setShownEdge}
          model={model}
          res={res}
          onRes={setRes}
          busy={busy}
          busyProgress={busyProgress}
          onCancelBusy={cancelable ? () => exporting.current?.abort() : undefined}
        />
        <TopBar
          mode={mode}
          onMode={setMode}
          tiles={tiles}
          onTiles={setTiles}
          model={model}
          onModel={setModel}
          onCopyLink={onCopyLink}
          theme={theme}
          onToggleTheme={toggle}
          onHome={onHome}
          full={full}
          panel={panel}
          onPanel={openPanel}
        />
        <button
          type="button"
          className={styles.expand}
          data-controls
          data-3d={mode === "3d" || undefined}
          aria-label={t(full ? "preview.fullExit" : "preview.full")}
          title={t(full ? "preview.fullExit" : "preview.full")}
          onClick={toggleFull}
        >
          <Icon name={full ? "shrink" : "expand"} />
        </button>
      </main>
      {panel && (
        <section
          key={panel}
          ref={panelRef}
          id={PANEL_ID}
          className={styles.panel}
          aria-label={t(PANEL_TITLE[panel])}
          tabIndex={-1}
          data-quiet
        >
          <div className={styles.panelHead}>
            <h2>{t(PANEL_TITLE[panel])}</h2>
            <button type="button" className="link" onClick={() => setPanel(null)}>
              {t("common.close")}
            </button>
          </div>
          {panel === "color" && !colors.library && (
            <p className="hint" role="status">
              {t(colors.failed ? "library.failed" : "library.loading")}{" "}
              {colors.failed && (
                <button type="button" className="link" onClick={() => window.location.reload()}>
                  {t("error.reload")}
                </button>
              )}
            </p>
          )}
          {panel === "color" && colors.library && (
            <ColorPanel
              library={colors.library}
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
                mode === "fit" || mode === "tile"
                  ? Math.min(PREVIEW_EDGE * 2, shownEdge)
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
              axis={normalAxis}
              onAxis={setNormalAxis}
              onExportMaterial={onExportMaterial}
              onChooseFabric={() => setPanel("fabric")}
              onCopyLink={onCopyLink}
              onShare={canShareUrl() ? onShare : undefined}
              busy={!!busy}
            />
          )}
        </section>
      )}
      {!full && (
        <Ticker
          state={state}
          extra={[
            `${size}${px.w} × ${px.h} px`,
            mode === "3d"
              ? `Repeat ${Math.round(tile.w * k)} × ${Math.round(tile.h * k)} mm`
              : `${slots.length} colors`,
          ]}
        />
      )}
      <div className={styles.band} hidden={full}>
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

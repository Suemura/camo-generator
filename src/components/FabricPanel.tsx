// 布の質感 (生地の種類 / 使い込み / 褪色 / 汚し) の調整。描画は src/lib/fabric.ts と cloth.ts
import { useEffect, useRef, useState } from "react";
import { type MessageKey, useI18n } from "@/i18n";
import { CLOTHS, type ClothKind, clothOf, clothVisibility } from "@/lib/cloth";
import {
  FABRIC_LIMITS,
  FABRIC_OFF,
  type FabricSettings,
  fabricActive,
  fabricPainter,
  gridVisibility,
  usesGrid,
  weaveVisibility,
} from "@/lib/fabric";
import { previewSize } from "@/lib/generate";
import { tileSizeMm } from "@/lib/preview3d-math";
import type { AppState } from "@/lib/state";
import { outputPx } from "@/lib/units";
import { WEARS, type WearKind } from "@/lib/wear";
import styles from "./FabricPanel.module.scss";

const CLOTH_NAME: Record<ClothKind | "none", MessageKey> = {
  none: "fabric.cloth.none",
  ripstop: "fabric.cloth.ripstop",
  twill: "fabric.cloth.twill",
  hbt: "fabric.cloth.hbt",
  canvas: "fabric.cloth.canvas",
  cordura: "fabric.cloth.cordura",
  knit: "fabric.cloth.knit",
  quilt: "fabric.cloth.quilt",
};

const WEAR_NAME: Record<WearKind | "none", MessageKey> = {
  none: "fabric.wear.none",
  washed: "fabric.wear.washed",
  worn: "fabric.wear.worn",
  mud: "fabric.wear.mud",
  rain: "fabric.wear.rain",
  snow: "fabric.wear.snow",
};

type Slider = Exclude<keyof FabricSettings, "cloth" | "wear">;
const SLIDERS: Record<Slider, { label: MessageKey; note: MessageKey }> = {
  relief: { label: "fabric.relief", note: "fabric.reliefNote" },
  ripstop: { label: "fabric.ripstop", note: "fabric.ripstopNote" },
  grid: { label: "fabric.grid", note: "fabric.gridNote" },
  weave: { label: "fabric.weave", note: "fabric.weaveNote" },
  worn: { label: "fabric.worn", note: "fabric.wornNote" },
  fade: { label: "fabric.fade", note: "fabric.fadeNote" },
  soil: { label: "fabric.soil", note: "fabric.soilNote" },
};

/** これより薄く写るときに案内を出す (clothVisibility / weaveVisibility / gridVisibility の値) */
const VISIBLE = { relief: 0.5, weave: 0.5, ripstop: 0.35 };

/** 見本 1 枚の画素数と、写す布の大きさ (mm)。キルティングは縫い目が入る大きさにする */
const SAMPLE_PX = 128;
const sampleMm = (id: number) => (clothOf(id) === "quilt" ? { w: 100, h: 75 } : { w: 20, h: 20 });
const SAMPLE_GREY = 128;

/** 種類の見本。UI は無彩色なので、灰色の布に重ねて明るさだけを見せる */
function Sample({ axis, id }: { axis: "cloth" | "wear"; id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const px = new Uint8ClampedArray(SAMPLE_PX * SAMPLE_PX * 4).fill(SAMPLE_GREY);
    for (let i = 3; i < px.length; i += 4) px[i] = 255;
    const settings = { ...FABRIC_OFF, [axis]: id };
    const tile = axis === "cloth" ? sampleMm(id) : { w: 60, h: 60 };
    fabricPainter(SAMPLE_PX, SAMPLE_PX, { settings, seed: 1, tile })(px);
    for (let i = 0; i < px.length; i += 4) {
      px.fill(0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2], i, i + 3);
    }
    ctx.putImageData(new ImageData(px, SAMPLE_PX, SAMPLE_PX), 0, 0);
  }, [axis, id]);
  return <canvas ref={ref} width={SAMPLE_PX} height={SAMPLE_PX} aria-hidden="true" />;
}

interface Props {
  state: AppState;
  /** 画面に出している絵の長辺 (px)。細かさが写るかの判定に使う */
  shownEdge: number;
  onChange: (patch: Partial<AppState>) => void;
}

export function FabricPanel({ state, shownEdge, onChange }: Props) {
  const { t } = useI18n();
  const { fabric } = state;
  const kind = clothOf(fabric.cloth);
  // 生地を選べなかった頃の共有 URL だけが使う設定。0 まで下げた途端につまみが消えないよう、開いている間は残す
  const overlay = fabric.ripstop > 0 || fabric.weave > 0;
  const [showOverlay, setShowOverlay] = useState(overlay);
  if (overlay && !showOverlay) setShowOverlay(true);

  const out = outputPx(state);
  const tile = tileSizeMm(state);
  const shown = previewSize(out.w, out.h, shownEdge);
  const visibility = (key: keyof typeof VISIBLE, size: { w: number; h: number }) => {
    if (key === "relief") return kind ? clothVisibility(kind, size, tile, fabric.grid) : 1;
    return key === "weave" ? weaveVisibility(size, tile) : gridVisibility(size, tile, fabric.grid);
  };
  /** 細かすぎてプレビューに写らない効果に、書き出しには写るかどうかを添える */
  const fineHint = (key: keyof typeof VISIBLE, label: MessageKey) =>
    fabric[key] > 0 &&
    visibility(key, shown) < VISIBLE[key] && (
      <p className="hint" role="status">
        {t(label)}{" "}
        {t(visibility(key, out) < VISIBLE[key] ? "fabric.fineLost" : "fabric.fineExport")}
      </p>
    );
  const choose = (cloth: number) => {
    // 生地には格子や織り目が含まれるので、重ねていた分は外す
    onChange({ fabric: { ...fabric, cloth, ...(cloth > 0 && { ripstop: 0, weave: 0 }) } });
    if (cloth > 0) setShowOverlay(false);
  };
  const sliders: Slider[] = [
    ...(kind ? (["relief"] as const) : []),
    ...(showOverlay ? (["ripstop"] as const) : []),
    ...(showOverlay || kind === "ripstop" ? (["grid"] as const) : []),
    ...(showOverlay ? (["weave"] as const) : []),
    ...(fabric.wear > 0 ? (["worn"] as const) : []),
    "fade",
    "soil",
  ];
  return (
    <div className={styles.panel}>
      <div className={styles.head}>
        <p className="hint">{t("fabric.hint")}</p>
        <button
          type="button"
          className="btn"
          disabled={!fabricActive(fabric)}
          onClick={() => onChange({ fabric: FABRIC_OFF })}
        >
          {t("fabric.reset")}
        </button>
      </div>
      <fieldset className={styles.cloths}>
        <legend>{t("fabric.cloth")}</legend>
        {[0, ...CLOTHS.map((_, i) => i + 1)].map((id) => (
          <button
            key={id}
            type="button"
            className={styles.cloth}
            aria-pressed={fabric.cloth === id}
            onClick={() => choose(id)}
          >
            <Sample axis="cloth" id={id} />
            {t(CLOTH_NAME[clothOf(id) ?? "none"])}
          </button>
        ))}
      </fieldset>
      <fieldset className={styles.cloths}>
        <legend>{t("fabric.wear")}</legend>
        {[0, ...WEARS.map((_, i) => i + 1)].map((id) => (
          <button
            key={id}
            type="button"
            className={styles.cloth}
            aria-pressed={fabric.wear === id}
            onClick={() => onChange({ fabric: { ...fabric, wear: id } })}
          >
            <Sample axis="wear" id={id} />
            {t(WEAR_NAME[WEARS[id - 1] ?? "none"])}
          </button>
        ))}
      </fieldset>
      <div className={styles.effects}>
        {sliders.map((key) => {
          const limits = key === "grid" ? FABRIC_LIMITS.grid : FABRIC_LIMITS.strength;
          return (
            <div key={key} className={styles.effect}>
              <label htmlFor={`fabric-${key}`}>{t(SLIDERS[key].label)}</label>
              <output htmlFor={`fabric-${key}`}>
                {fabric[key]}
                {key === "grid" ? " mm" : "%"}
              </output>
              <input
                id={`fabric-${key}`}
                className="range"
                type="range"
                {...limits}
                step={key === "grid" ? 1 : 5}
                // 格子の間隔は、格子を出していないと何も変わらない
                disabled={key === "grid" && !usesGrid(fabric)}
                value={fabric[key]}
                onChange={(e) => onChange({ fabric: { ...fabric, [key]: Number(e.target.value) } })}
              />
              <p className="hint">{t(SLIDERS[key].note)}</p>
              {key === "relief" && fineHint("relief", "fabric.fineHint")}
              {key === "ripstop" && fineHint("ripstop", "fabric.fineGrid")}
              {key === "weave" && fineHint("weave", "fabric.fineHint")}
            </div>
          );
        })}
      </div>
    </div>
  );
}

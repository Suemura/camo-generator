// 布の質感 (生地の種類 / 褪色 / 汚し) の調整。描画は src/lib/fabric.ts と cloth.ts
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

type Slider = Exclude<keyof FabricSettings, "cloth">;
const SLIDERS: Record<Slider, { label: MessageKey; note: MessageKey }> = {
  relief: { label: "fabric.relief", note: "fabric.reliefNote" },
  ripstop: { label: "fabric.ripstop", note: "fabric.ripstopNote" },
  grid: { label: "fabric.grid", note: "fabric.gridNote" },
  weave: { label: "fabric.weave", note: "fabric.weaveNote" },
  fade: { label: "fabric.fade", note: "fabric.fadeNote" },
  soil: { label: "fabric.soil", note: "fabric.soilNote" },
};

/** これより薄く写るときに案内を出す (clothVisibility / weaveVisibility / gridVisibility の値) */
const VISIBLE = { relief: 0.5, weave: 0.5, ripstop: 0.35 };

/** 見本 1 枚の画素数と、写す生地の大きさ (mm)。キルティングは縫い目が入る大きさにする */
const SAMPLE_PX = 128;
const sampleMm = (id: number) => (clothOf(id) === "quilt" ? { w: 100, h: 75 } : { w: 20, h: 20 });
const SAMPLE_GREY = 128;

/** 生地の見本。UI は無彩色なので灰色の布で見せる */
function ClothSample({ id }: { id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const px = new Uint8ClampedArray(SAMPLE_PX * SAMPLE_PX * 4).fill(SAMPLE_GREY);
    for (let i = 3; i < px.length; i += 4) px[i] = 255;
    const settings = { ...FABRIC_OFF, cloth: id };
    fabricPainter(SAMPLE_PX, SAMPLE_PX, { settings, seed: 1, tile: sampleMm(id) })(px);
    ctx.putImageData(new ImageData(px, SAMPLE_PX, SAMPLE_PX), 0, 0);
  }, [id]);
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
            <ClothSample id={id} />
            {t(CLOTH_NAME[clothOf(id) ?? "none"])}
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

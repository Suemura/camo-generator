// 布の質感 (生地 / 使い込み / しわ / 褪色 / 汚し) の調整。描画は src/lib/fabric.ts と cloth.ts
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
import { WRINKLES, type WrinkleKind } from "@/lib/wrinkle";
import styles from "./FabricPanel.module.scss";

type Axis = "cloth" | "wear" | "wrinkle";
const CLOTH_NAME: Record<ClothKind, MessageKey> = {
  ripstop: "fabric.cloth.ripstop",
  twill: "fabric.cloth.twill",
  hbt: "fabric.cloth.hbt",
  canvas: "fabric.cloth.canvas",
  cordura: "fabric.cloth.cordura",
  knit: "fabric.cloth.knit",
  quilt: "fabric.cloth.quilt",
};
const WEAR_NAME: Record<WearKind, MessageKey> = {
  washed: "fabric.wear.washed",
  worn: "fabric.wear.worn",
  mud: "fabric.wear.mud",
  rain: "fabric.wear.rain",
  snow: "fabric.wear.snow",
};
const WRINKLE_NAME: Record<WrinkleKind, MessageKey> = {
  fold: "fabric.wrinkle.fold",
  crumple: "fabric.wrinkle.crumple",
};
/** 種類で選ぶ項目。names の添字が URL の番号 (0 = なし) */
const AXES: { axis: Axis; label: MessageKey; names: MessageKey[] }[] = [
  {
    axis: "cloth",
    label: "fabric.cloth",
    names: ["fabric.none", ...CLOTHS.map((k) => CLOTH_NAME[k])],
  },
  {
    axis: "wear",
    label: "fabric.wear",
    names: ["fabric.none", ...WEARS.map((k) => WEAR_NAME[k])],
  },
  {
    axis: "wrinkle",
    label: "fabric.wrinkle",
    names: ["fabric.none", ...WRINKLES.map((k) => WRINKLE_NAME[k])],
  },
];

type Slider = Exclude<keyof FabricSettings, Axis>;
const SLIDERS: Record<Slider, MessageKey> = {
  relief: "fabric.relief",
  ripstop: "fabric.ripstop",
  grid: "fabric.grid",
  weave: "fabric.weave",
  worn: "fabric.worn",
  depth: "fabric.depth",
  fade: "fabric.fade",
  soil: "fabric.soil",
};

/** これより薄く写るときに案内を出す (clothVisibility / weaveVisibility / gridVisibility の値) */
const VISIBLE = { relief: 0.5, weave: 0.5, ripstop: 0.35 };

/** 見本 1 枚の画素数と、写す布の大きさ (mm)。縫い目や折り目が入る大きさにする */
const SAMPLE_PX = 128;
const SAMPLE_MM = { cloth: 20, wear: 60, wrinkle: 150 };
const sampleTile = (axis: Axis, id: number) =>
  axis === "cloth" && clothOf(id) === "quilt"
    ? { w: 100, h: 75 }
    : { w: SAMPLE_MM[axis], h: SAMPLE_MM[axis] };
const SAMPLE_GREY = 128;

/** 種類の見本。UI は無彩色なので、灰色の布に重ねて明るさだけを見せる */
function Sample({ axis, id }: { axis: Axis; id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext("2d");
    if (!ctx) return;
    const px = new Uint8ClampedArray(SAMPLE_PX * SAMPLE_PX * 4).fill(SAMPLE_GREY);
    for (let i = 3; i < px.length; i += 4) px[i] = 255;
    const settings = { ...FABRIC_OFF, [axis]: id };
    const tile = sampleTile(axis, id);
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
  /** 狭い画面で見せる欄 */
  const [tab, setTab] = useState<Axis | "stain">("cloth");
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
  const choose = (axis: Axis, id: number) => {
    // 生地には格子や織り目が含まれるので、重ねていた分は外す
    const replaced = axis === "cloth" && id > 0;
    onChange({ fabric: { ...fabric, [axis]: id, ...(replaced && { ripstop: 0, weave: 0 }) } });
    if (replaced) setShowOverlay(false);
  };
  // 強さのつまみは、効く種類のすぐ下に置く
  const groups: {
    key: Axis | "stain";
    label: MessageKey;
    now: string;
    sliders: readonly Slider[];
  }[] = [
    ...AXES.map(({ axis, label, names }) => ({
      key: axis,
      label,
      now: t(names[fabric[axis]]),
      sliders: {
        cloth: [
          ...(kind ? (["relief"] as const) : []),
          ...(showOverlay ? (["ripstop"] as const) : []),
          ...(showOverlay || kind === "ripstop" ? (["grid"] as const) : []),
          ...(showOverlay ? (["weave"] as const) : []),
        ],
        wear: fabric.wear > 0 ? (["worn"] as const) : [],
        wrinkle: fabric.wrinkle > 0 ? (["depth"] as const) : [],
      }[axis],
    })),
    {
      key: "stain",
      label: "fabric.stain",
      now: `${fabric.fade}% / ${fabric.soil}%`,
      sliders: ["fade", "soil"],
    },
  ];
  const slider = (key: Slider) => {
    const limits = key === "grid" ? FABRIC_LIMITS.grid : FABRIC_LIMITS.strength;
    return (
      <div key={key} className={styles.effect}>
        <label htmlFor={`fabric-${key}`}>{t(SLIDERS[key])}</label>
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
        {key === "relief" && <p className="hint">{t("fabric.reliefNote")}</p>}
        {key === "relief" && fineHint("relief", "fabric.fineHint")}
        {key === "ripstop" && fineHint("ripstop", "fabric.fineGrid")}
        {key === "weave" && fineHint("weave", "fabric.fineHint")}
      </div>
    );
  };
  return (
    <div className={styles.panel}>
      <div className={`seg ${styles.tabs}`} role="group" aria-label={t("fabric.title")}>
        {groups.map(({ key, label, now }) => (
          <button key={key} type="button" aria-pressed={tab === key} onClick={() => setTab(key)}>
            <span>{t(label)}</span>
            <small>{now}</small>
          </button>
        ))}
      </div>
      {groups.map(({ key, label, sliders }) => (
        <fieldset key={key} className={styles.group} data-shown={tab === key || undefined}>
          <legend>{t(label)}</legend>
          {AXES.filter((a) => a.axis === key).map(({ axis, names }) => (
            <div key={axis} className={styles.kinds}>
              {names.map((name, id) => (
                <button
                  key={name}
                  type="button"
                  className={styles.kind}
                  aria-pressed={fabric[axis] === id}
                  onClick={() => choose(axis, id)}
                >
                  <Sample axis={axis} id={id} />
                  {t(name)}
                </button>
              ))}
            </div>
          ))}
          {sliders.map(slider)}
        </fieldset>
      ))}
      <div className={styles.foot}>
        <button
          type="button"
          className="btn"
          disabled={!fabricActive(fabric)}
          onClick={() => onChange({ fabric: FABRIC_OFF })}
        >
          {t("fabric.reset")}
        </button>
        <p className="hint">{t("fabric.hint")}</p>
      </div>
    </div>
  );
}

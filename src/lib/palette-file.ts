// パレットファイル出力: Adobe Swatch Exchange (.ase) / GIMP Palette (.gpl)。
// ASE は Adobe の公式仕様が無いため、公開されている解析資料に従う (http://www.selapa.net/swatches/colors/fileformats.php)。
// GPL は https://developer.gimp.org/core/standards/gpl/。

export type PaletteFormat = "ase" | "gpl";

export interface NamedColor {
  name: string;
  /** #rrggbb */
  hex: string;
}

/** 改行は gpl の行を、NUL は ase の名前を途中で終わらせるため、制御文字と行区切りを空白 1 つに潰す */
const cleanName = (s: string) => s.replace(/[\p{Cc}\u2028\u2029]+/gu, " ").trim();

const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

/** 同名の色も統合・改名せず、スロット順にすべて書く */
export function toAse(colors: NamedColor[]): Uint8Array<ArrayBuffer> {
  const names = colors.map((c) => cleanName(c.name));
  // ブロック長は種別 (2) と長さ (4) を含まない: 名前長 2 + 名前 + "RGB " 4 + float32×3 + 色種別 2
  const lengths = names.map((n) => 2 + (n.length + 1) * 2 + 4 + 12 + 2);
  const out = new Uint8Array(lengths.reduce((sum, len) => sum + 6 + len, 12));
  const dv = new DataView(out.buffer); // DataView の既定はビッグエンディアン
  let p = 0;
  const u16 = (v: number) => {
    dv.setUint16(p, v);
    p += 2;
  };
  const u32 = (v: number) => {
    dv.setUint32(p, v);
    p += 4;
  };
  const ascii = (s: string) => {
    for (const ch of s) out[p++] = ch.charCodeAt(0);
  };
  ascii("ASEF");
  u16(1); // 版 1.0
  u16(0);
  u32(colors.length);
  colors.forEach((c, i) => {
    const name = names[i];
    u16(0x0001); // 色ブロック
    u32(lengths[i]);
    u16(name.length + 1); // UTF-16 の単位数。終端の NUL を含む
    for (let k = 0; k < name.length; k++) u16(name.charCodeAt(k));
    u16(0);
    ascii("RGB ");
    for (const v of rgb(c.hex)) {
      dv.setFloat32(p, v / 255);
      p += 4;
    }
    u16(2); // 0 = グローバル / 1 = 特色 / 2 = 通常
  });
  return out;
}

export function toGpl(paletteName: string, colors: NamedColor[]): string {
  const lines = colors.map((c) => {
    const values = rgb(c.hex).map((v) => String(v).padStart(3));
    return `${values.join(" ")}\t${cleanName(c.name)}`.trimEnd();
  });
  return `${["GIMP Palette", `Name: ${cleanName(paletteName)}`, "Columns: 0", "#", ...lines].join("\n")}\n`;
}

export function paletteBlob(
  format: PaletteFormat,
  paletteName: string,
  colors: NamedColor[],
): Blob {
  return format === "ase"
    ? new Blob([toAse(colors)], { type: "application/octet-stream" })
    : new Blob([toGpl(paletteName, colors)], { type: "application/x-gimp-palette" });
}

export const paletteFilename = (preset: string, ext: PaletteFormat) =>
  `camo-${preset}-palette.${ext}`;

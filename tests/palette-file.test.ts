// .ase / .gpl: 手計算のバイト列との照合と、書き出し側の実装を使わない読み取りでの往復
import { describe, expect, it } from "vitest";
import { slotColorName } from "../src/data/palette";
import {
  type NamedColor,
  paletteBlob,
  paletteFilename,
  toAse,
  toGpl,
} from "../src/lib/palette-file";

const bytes = (hex: string) => Uint8Array.from(Buffer.from(hex.replace(/\s+/g, ""), "hex"));

/** ブロック長に従って読み進める ASE リーダー。長さの食い違いは例外か余りバイトとして現れる */
function readAse(data: Uint8Array) {
  const b = Buffer.from(data);
  expect(b.toString("latin1", 0, 4)).toBe("ASEF");
  expect([b.readUInt16BE(4), b.readUInt16BE(6)]).toEqual([1, 0]);
  const count = b.readUInt32BE(8);
  const colors: NamedColor[] = [];
  let p = 12;
  for (let i = 0; i < count; i++) {
    expect(b.readUInt16BE(p)).toBe(1);
    const end = p + 6 + b.readUInt32BE(p + 2);
    const nameEnd = p + 8 + b.readUInt16BE(p + 6) * 2;
    const name = new TextDecoder("utf-16be").decode(b.subarray(p + 8, nameEnd));
    expect(name.indexOf("\0")).toBe(name.length - 1);
    expect(b.toString("latin1", nameEnd, nameEnd + 4)).toBe("RGB ");
    const hex = [4, 8, 12]
      .map((o) => Math.round(b.readFloatBE(nameEnd + o) * 255))
      .map((v) => v.toString(16).padStart(2, "0"))
      .join("");
    expect(b.readUInt16BE(nameEnd + 16)).toBe(2);
    expect(nameEnd + 18).toBe(end);
    colors.push({ name: name.slice(0, -1), hex: `#${hex}` });
    p = end;
  }
  expect(p).toBe(b.length);
  return colors;
}

function readGpl(text: string) {
  const [magic, name, columns, ...rest] = text.split("\n");
  expect(magic).toBe("GIMP Palette");
  expect(name).toMatch(/^Name: /);
  expect(columns).toMatch(/^Columns: \d+$/);
  const colors = rest
    .filter((l) => l !== "" && !l.startsWith("#"))
    .map((l) => {
      const m = l.match(/^\s*(\d+)\s+(\d+)\s+(\d+)(?:\s+(.*))?$/);
      if (!m) throw new Error(`invalid line: ${l}`);
      const hex = m.slice(1, 4).map((v) => Number(v).toString(16).padStart(2, "0"));
      return { name: m[4] ?? "", hex: `#${hex.join("")}` };
    });
  return { name: name.slice(6), colors };
}

const SAMPLE: NamedColor[] = [
  { name: "ダークグリーン", hex: "#3a4a2f" },
  { name: "Sand", hex: "#9b8971" },
  { name: "Sand", hex: "#a19074" }, // 同名・別色
  { name: "Sand", hex: "#a19074" }, // 同名・同色
  { name: "𠮷 (実測)", hex: "#00ff01" }, // サロゲートペア
];

describe("ASE", () => {
  it("手計算のバイト列と一致する", () => {
    // ブロック長: 名前長 2 + 名前 (1 文字 + NUL) 4 + "RGB " 4 + float32×3 12 + 種別 2 = 24 = 0x18
    // 255/255 = 1.0 = 3f800000、0 = 00000000、51/255 = 0.2 = 3e4ccccd
    const expected = bytes(`
      41534546 0001 0000 00000002
      0001 00000018 0002 0041 0000 52474220 3f800000 00000000 3e4ccccd 0002
      0001 00000018 0002 7dd1 0000 52474220 00000000 3f800000 3f800000 0002
    `);
    const actual = toAse([
      { name: "A", hex: "#ff0033" },
      { name: "緑", hex: "#00FFFF" },
    ]);
    expect(Buffer.from(actual).toString("hex")).toBe(Buffer.from(expected).toString("hex"));
  });

  it("日本語名・同名の色を順序どおり読み戻せる", () => {
    expect(readAse(toAse(SAMPLE))).toEqual(SAMPLE);
  });

  it("全階調が float32 を経ても 8bit に戻る", () => {
    const all = Array.from({ length: 256 }, (_, i) => ({
      name: String(i),
      hex: `#${i.toString(16).padStart(2, "0").repeat(3)}`,
    }));
    expect(readAse(toAse(all))).toEqual(all);
  });

  it("名前の NUL と空の名前で構造が壊れない", () => {
    const got = readAse(
      toAse([
        { name: "a\0b", hex: "#010203" },
        { name: "", hex: "#040506" },
      ]),
    );
    expect(got.map((c) => c.name)).toEqual(["a b", ""]);
  });
});

describe("GPL", () => {
  it("書式どおりに書く", () => {
    const text = toGpl("ウッドランド風 (M81)", [
      { name: "緑", hex: "#00FF0a" },
      { name: "", hex: "#ffffff" },
    ]);
    expect(text).toBe(
      "GIMP Palette\nName: ウッドランド風 (M81)\nColumns: 0\n#\n  0 255  10\t緑\n255 255 255\n",
    );
  });

  it("日本語名・同名の色を順序どおり読み戻せる", () => {
    expect(readGpl(toGpl("p", SAMPLE))).toEqual({ name: "p", colors: SAMPLE });
  });

  it("改行・タブを含む名前で行が増えない", () => {
    const { name, colors } = readGpl(
      toGpl("a\r\nColumns: 9", [{ name: "\tx\n1 2 3\ty\u2028z\r\n", hex: "#010203" }]),
    );
    expect(name).toBe("a Columns: 9");
    expect(colors).toEqual([{ name: "x 1 2 3 y z", hex: "#010203" }]);
  });
});

describe("Blob とファイル名", () => {
  it("ase はバイナリのまま、gpl は UTF-8 で入る", async () => {
    const ase = await paletteBlob("ase", "p", SAMPLE).arrayBuffer();
    expect(readAse(new Uint8Array(ase))).toEqual(SAMPLE);
    const gpl = await paletteBlob("gpl", "p", SAMPLE).arrayBuffer();
    expect(readGpl(new TextDecoder("utf-8").decode(gpl)).colors).toEqual(SAMPLE);
    expect(paletteFilename("m81", "ase")).toBe("camo-m81-palette.ase");
  });
});

describe("書き出す色名", () => {
  it("ライブラリ色は表示言語のライブラリ名、それ以外は役割名", () => {
    // #595b45 は複数の規格色が共有する。選んだ記録 (id) があればその色の名前になる
    expect(slotColorName("#595B45", "su-4bo", "グリーン", "ja")).toBe("4BO 保護色 (Zashchitnyi)");
    expect(slotColorName("#595b45", "su-4bo", "Green", "en")).toBe(
      "4BO Protective Green (Zashchitnyi)",
    );
    expect(slotColorName("#123457", undefined, "グリーン", "ja")).toBe("グリーン");
    // 選んだ後に色を変えたら id は無効
    expect(slotColorName("#123457", "su-4bo", "Green", "en")).toBe("Green");
  });
});

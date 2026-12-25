// SVG に実寸を書く。単位なしの width / height は 96dpi の px と解釈され、刷ると指定した寸法にならない。

/** ルート要素の開始タグが収まる長さ。これだけ読めばよいので、大きな SVG も全文を文字列に戻さずに済む */
const HEAD_BYTES = 4096;

/**
 * ルートの width / height を mm にする (viewBox は px のまま)。SVG の作り方には依らない。
 * px は整数に丸めてあり mm と縦横比がわずかに違うので、余白が出て継ぎ目が開かないよう全面に引き伸ばす
 */
export async function withSvgSize(svg: Blob, mm: { w: number; h: number }): Promise<Blob> {
  const head = await svg.slice(0, HEAD_BYTES).text();
  const tag = /<svg\b[^>]*>/.exec(head);
  if (!tag || !/\sviewBox="/.test(tag[0])) throw new Error("SVG root with viewBox not found");
  const size = (v: number) => `${+v.toFixed(3)}mm`;
  const sized = tag[0]
    .replace(/\s(?:width|height|preserveAspectRatio)="[^"]*"/g, "")
    .replace(
      "<svg",
      `<svg width="${size(mm.w)}" height="${size(mm.h)}" preserveAspectRatio="none"`,
    );
  const bytes = (s: string) => new TextEncoder().encode(s).length;
  const start = bytes(head.slice(0, tag.index));
  return new Blob([svg.slice(0, start), sized, svg.slice(start + bytes(tag[0]))], {
    type: svg.type,
  });
}

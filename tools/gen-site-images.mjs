// 検索結果のアイコン (public/favicon.png) と、共有時に出る画像 (public/og.jpg) を作る。
// どちらも git で管理する。柄の見た目や並べる柄を変えたときだけ走らせる。
//
// usage: node tools/gen-site-images.mjs
import path from "node:path";
import sharp from "sharp";

const pub = path.resolve(import.meta.dirname, "../public");

// Google の検索結果は data URI や SVG のアイコンを受け付けると明記していないので PNG にする (48px より大きい正方形)
const icon = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="#4c5f49"/><path d="M4 10c6-6 12 2 18-2s8 6 6 12-10 8-16 6S0 18 4 10z" fill="#9c8f6f"/><path d="M12 20c4-4 10 0 12 4s-6 6-10 4-6-4-2-8z" fill="#3a3e3d"/></svg>`;
await sharp(Buffer.from(icon), { density: 432 })
  .resize(192, 192)
  .png({ palette: true })
  .toFile(path.join(pub, "favicon.png"));

// 時代と作風の違いが伝わるよう、色と形の離れた柄を隣り合わせる
const KEYS = `
  woodland multicam marpat_desert frogskin splinter nwu1
  tigerstripe kryptek dcu flecktarn marpat leibermuster45
  dpm schneetarn aor1 leopard_zr lizard m90
`
  .trim()
  .split(/\s+/);
const [COLS, W, H] = [6, 200, 210];
await sharp({ create: { width: 1200, height: 630, channels: 3, background: "#000" } })
  .composite(
    await Promise.all(
      KEYS.map(async (key, i) => ({
        input: await sharp(path.join(pub, `thumbs/${key}.jpg`))
          .resize(W, H)
          .toBuffer(),
        left: (i % COLS) * W,
        top: Math.floor(i / COLS) * H,
      })),
    ),
  )
  .jpeg({ quality: 82 })
  .toFile(path.join(pub, "og.jpg"));

// 迷彩生成コア (browser / node 共用, 依存なし)
// すべて座標ハッシュベースの決定的生成。同一シード → 同一結果。
'use strict';
import { M81_SRC_W, M81_SRC_H, M81_SRC_RLE } from './m81src.js';
import { DCU_SRC_W, DCU_SRC_H, DCU_SRC_RLE } from './dcusrc.js';
import { JGSDF2_SRC_W, JGSDF2_SRC_H, JGSDF2_SRC_RLE } from './jgsdf2src.js';
import { DPM_SRC_W, DPM_SRC_H, DPM_SRC_RLE } from './dpmsrc.js';
import { AUSCAM_SRC_W, AUSCAM_SRC_H, AUSCAM_SRC_BITS, AUSCAM_SRC_RLE } from './auscamsrc.js';
import { ABU_SRC_W, ABU_SRC_H, ABU_SRC_RLE } from './abusrc.js';
import { TIGERSTRIPE_SRC_W, TIGERSTRIPE_SRC_H, TIGERSTRIPE_SRC_RLE } from './tigerstripesrc.js';
import { BRUSHSTROKE_SRC_W, BRUSHSTROKE_SRC_H, BRUSHSTROKE_SRC_RLE } from './brushstrokesrc.js';
import { LIZARD_SRC_W, LIZARD_SRC_H, LIZARD_SRC_RLE } from './lizardsrc.js';
import { ERDL_SRC_W, ERDL_SRC_H, ERDL_SRC_RLE } from './erdlsrc.js';
import { VEGETATO_SRC_W, VEGETATO_SRC_H, VEGETATO_SRC_RLE } from './vegetatosrc.js';
import { WZ93_SRC_W, WZ93_SRC_H, WZ93_SRC_RLE } from './wz93src.js';
import { TAZ83_SRC_W, TAZ83_SRC_H, TAZ83_SRC_BITS, TAZ83_SRC_RLE } from './taz83src.js';
// 静的 import の目安: m81src (24KB) / dcusrc (18KB) / jgsdf2src (24KB) / dpmsrc (22KB) /
// auscamsrc (20KB) / tigerstripesrc (45KB) / brushstrokesrc (46KB) / lizardsrc (47KB) / erdlsrc (52KB) /
// taz83src (58KB) / vegetatosrc (45KB) / wz93src (21KB) は
// 数十 KB オーダーで初期バンドルへの影響が小さいため静的 import する。
// AOR1/AOR2 の実物マップ (digsrc.js, 約 280KB) は 1 桁大きく初期バンドルを膨らませるため、
// 利用側が動的 import して registerSources() で渡す (ブラウザ: src/lib/generate.ts、Node: tools/render.mjs)。

/* ================= 決定的乱数・ノイズ ================= */
export function hash2(ix, iy, seed){
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed|0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
function fade(t){ return t*t*t*(t*(t*6-15)+10); }
// 周期 value noise。格子を nx×ny に固定し、格子 index を mod で畳んでトーラス上で連続にする。
// vnoise / fbm は非周期なので、tileable 生成で使うと継ぎ目に低周波の段差が出る
function pvnoise(gx, gy, nx, ny, seed){
  const ix = Math.floor(gx), iy = Math.floor(gy);
  const fx = gx - ix, fy = gy - iy;
  const i0 = wrapI(ix, nx), i1 = wrapI(ix+1, nx);
  const j0 = wrapI(iy, ny), j1 = wrapI(iy+1, ny);
  const a = hash2(i0, j0, seed),   b = hash2(i1, j0, seed);
  const c = hash2(i0, j1, seed),   d = hash2(i1, j1, seed);
  const u = fade(fx), v = fade(fy);
  return a + (b-a)*u + (c-a)*v + (a-b-c+d)*u*v;
}
export function vnoise(x, y, seed){
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const a = hash2(ix, iy, seed),   b = hash2(ix+1, iy, seed);
  const c = hash2(ix, iy+1, seed), d = hash2(ix+1, iy+1, seed);
  const u = fade(fx), v = fade(fy);
  return a + (b-a)*u + (c-a)*v + (a-b-c+d)*u*v;
}
export function fbm(x, y, seed, oct, lac=2, gain=0.5){
  let amp = 0.5, f = 1, sum = 0, norm = 0;
  for(let i=0;i<oct;i++){
    sum += amp * vnoise(x*f, y*f, seed + i*101);
    norm += amp; amp *= gain; f *= lac;
  }
  return sum / norm;
}
export function quantile(field, q){
  const n = field.length, step = Math.max(1, Math.floor(n/20000));
  const s = [];
  for(let i=0;i<n;i+=step) s.push(field[i]);
  s.sort((a,b)=>a-b);
  return s[Math.min(s.length-1, Math.max(0, Math.floor(q*s.length)))];
}
export function hexToRgb(hex){
  const v = parseInt(hex.slice(1), 16);
  return [(v>>16)&255, (v>>8)&255, v&255];
}

function genField(w, h, seed, opt){
  const {freqX, freqY, warp=0, oct=4, warpFreq=0.006, warpOct=3, gain=0.5,
         warp2=0, warpFreq2=0.02} = opt;
  const out = new Float32Array(w*h);
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      let sx = x, sy = y;
      if(warp){
        sx += (fbm(x*warpFreq, y*warpFreq, seed+31, warpOct, 2, .5) - .5) * warp;
        sy += (fbm(x*warpFreq, y*warpFreq, seed+57, warpOct, 2, .5) - .5) * warp;
      }
      if(warp2){ // 細かい第2ワープ: 輪郭に指状の揺らぎを与える
        sx += (fbm(x*warpFreq2, y*warpFreq2, seed+73, 2, 2, .5) - .5) * warp2;
        sy += (fbm(x*warpFreq2, y*warpFreq2, seed+89, 2, 2, .5) - .5) * warp2;
      }
      out[y*w+x] = fbm(sx*freqX, sy*freqY, seed, oct, 2, gain);
    }
  }
  return out;
}

/* ================= ウッドランド (M81) =================
   実物特徴:
   - 滑らかで丸みのある大型斑。横方向に伸長し、指状の突起・湾曲
   - 緑/茶/サンドが相互に入り組む(インターロック)
   - 黒は「可変太さの枝」: 細く走り、所々で瘤状に太る。等幅の縞ではない */
export function genWoodland(w, h, seed, scale){
  const base = (3.0 * scale) / w;
  // 少オクターブ + 強ワープ = 滑らかで有機的な輪郭
  const o = {freqX: base*0.7, freqY: base*1.25, warp: w*0.28, warpFreq: 2.6/w, oct: 3, gain: 0.55, warp2: w*0.045, warpFreq2: 9/w};
  const g = genField(w, h, seed+11, o);
  const b = genField(w, h, seed+23, o);
  // 黒の芯線フィールド(伸長強め)と太さ変調フィールド
  const k  = genField(w, h, seed+47, {freqX: base*0.75, freqY: base*1.8, warp: w*0.12, warpFreq: 2.2/w, oct: 3, gain: 0.42});
  const kw = genField(w, h, seed+71, {freqX: base*3.2,  freqY: base*2.6, oct: 2});
  const qg = quantile(g, 0.47);   // 広範囲ソース実測: サンド~24% 緑~27%
  const qb = quantile(b, 0.60);   // 茶 ~33%
  const kc1 = quantile(k, 0.30), kc2 = quantile(k, 0.70);
  // 勾配場: 極値近傍(勾配小)を除外して閉ループ発生を防ぐ
  const gm = new Float32Array(w*h);
  for(let y=1;y<h-1;y++)
    for(let x=1;x<w-1;x++){
      const i=y*w+x;
      gm[i] = Math.hypot(k[i+1]-k[i-1], k[i+w]-k[i-w])*0.5;
    }
  const qgm = quantile(gm, 0.22);
  const out = new Uint8Array(w*h);
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const i = y*w+x;
      let c = 0;
      if(g[i] > qg) c = 1;
      if(b[i] > qb) c = 2;
      // 枝状の黒: 等高線バンドを勾配で正規化し、太さをピクセル単位で制御。
      // 幅は別ノイズで 0〜14px に変調 → テーパー・瘤・途切れ
      const gmag = gm[i] + 1e-6;
      const widthPx = Math.min(13*(w/512), Math.max(0, (kw[i] - 0.37)) * 48 * (w/512));
      if(gm[i] > qgm && (Math.abs(k[i] - kc1) < gmag*widthPx || Math.abs(k[i] - kc2) < gmag*widthPx)) c = 3;
      out[i] = c;
    }
  }
  return {type:'organic', w, h, index: out};
}

/* ================= デジタル系 共通エンジン =================
   実系譜どおり CADPAT→MARPAT→AOR/UCP は同族。共通基盤 + パターン別パラメータと後処理。
   実物特徴の再現:
   - マクロ(大きな島) + メソ(中斑) の2スケール構造
   - 境界のギザギザ: セル単位の境界ディザ(隣接色への確率的スワップ)
   - スペックル: 境界付近に散る 1セルの飛び地
*/
export function genDigital(w, h, seed, scale, P){
  const cellPx = Math.max(1, Math.round(P.cell * (w/512)));
  const gw = Math.ceil(w/cellPx), gh = Math.ceil(h/cellPx);
  const n = P.ratios.length;
  const ax = P.aspectX ?? 1, ay = P.aspectY ?? 1; // >1 でその軸方向に細かく(=直交方向に伸長)
  const fLo = (P.macroFreq ?? 3.2) * scale / gw;
  const fMi = (P.mesoFreq  ?? 8.0) * scale / gw;
  // マクロ(緩い密度ムラ) + メソ(主テクスチャ)
  const macro = genField(gw, gh, seed+7,  {freqX: fLo*ax, freqY: fLo*ay, warp: gw*0.20, warpFreq: 2.8/gw, oct: 3, gain: 0.55});
  const meso  = genField(gw, gh, seed+13, {freqX: fMi*ax, freqY: fMi*ay, warp: gw*0.08, warpFreq: 6/gw,   oct: 3});
  const field = new Float32Array(gw*gh);
  const wMacro = P.macroWeight ?? 0.55;
  const sc = P.superCell ?? 1;  // >1: 粗ブロック単位でサンプル → 角張った階段輪郭
  for(let y=0;y<gh;y++){
    const sy = sc>1 ? Math.min(gh-1, ((y/sc)|0)*sc) : y;
    for(let x=0;x<gw;x++){
      const sx = sc>1 ? Math.min(gw-1, ((x/sc)|0)*sc) : x;
      field[y*gw+x] = wMacro*macro[sy*gw+sx] + (1-wMacro)*meso[sy*gw+sx];
    }
  }
  // 面積比どおり量子化
  const th = []; let acc = 0;
  for(let i=0;i<n-1;i++){ acc += P.ratios[i]; th.push(quantile(field, acc)); }
  let cc = new Uint8Array(gw*gh);
  for(let i=0;i<gw*gh;i++){
    const v = field[i]; let ci = n-1;
    for(let j=0;j<n-1;j++){ if(v <= th[j]){ ci = j; break; } }
    cc[i] = ci;
  }
  // 境界ディザ: 隣接セルと色が違う所で確率スワップ → ギザギザ + 食い込み
  const ditherP = P.dither ?? 0.45;
  for(let pass=0; pass<(P.ditherPasses ?? 2); pass++){
    const next = new Uint8Array(cc);
    for(let y=1;y<gh-1;y++){
      for(let x=1;x<gw-1;x++){
        const i = y*gw+x, c = cc[i];
        const nb = [cc[i-1], cc[i+1], cc[i-gw], cc[i+gw]];
        let diff = 0; for(const q of nb) if(q!==c) diff++;
        if(diff>0 && hash2(x, y, seed+900+pass) < ditherP*diff/4){
          next[i] = nb[(hash2(x, y, seed+950+pass)*4)|0];
        }
      }
    }
    cc = next;
  }
  // ツイッグ: 蛇行する細枝(AOR2/MARPAT の黒系要素)。等高線バンドをセル量子化
  for(const tw of (P.twigs ?? [])){
    const tf = genField(gw, gh, seed+400+tw.color*31, {
      freqX: (tw.freq ?? 10)*scale/gw*(tw.aspectX ?? 1),
      freqY: (tw.freq ?? 10)*scale/gw*(tw.aspectY ?? 1),
      warp: gw*0.12, warpFreq: 5/gw, oct: 3,
    });
    const wf = genField(gw, gh, seed+460+tw.color*17, {freqX: 14*scale/gw, freqY: 14*scale/gw, oct: 2});
    const c0 = quantile(tf, 0.5);
    // 勾配マスクで極値近傍の閉ループを防ぐ
    const gmT = new Float32Array(gw*gh);
    for(let y=1;y<gh-1;y++)
      for(let x=1;x<gw-1;x++){
        const i=y*gw+x;
        gmT[i] = Math.hypot(tf[i+1]-tf[i-1], tf[i+gw]-tf[i-gw])*0.5;
      }
    const qgmT = quantile(gmT, tw.maskQ ?? 0.15);
    for(let y=0;y<gh;y++){
      const sy = sc>1 ? Math.min(gh-1, ((y/sc)|0)*sc) : y;
      for(let x=0;x<gw;x++){
        // superCell ブロックでサンプル → 枝も角張った階段状に
        const j = sy*gw + (sc>1 ? Math.min(gw-1, ((x/sc)|0)*sc) : x);
        const thick = Math.max(0, wf[j] - (tw.gate ?? 0.42)) * (tw.width ?? 0.10);
        if(gmT[j] > qgmT && Math.abs(tf[j] - c0) < thick) cc[y*gw+x] = tw.color;
      }
    }
  }
  // スペックル: 境界近傍に散る1セル飛び地(実物は境界沿いに群れる)。
  // 低周波マスクで密度ムラも付与
  const speckles = P.speckle ?? [];
  if(speckles.length){
    // 各セルの「境界からの近さ」: 半径2以内に異色があるか
    const nearEdge = new Uint8Array(gw*gh);
    for(let y=2;y<gh-2;y++){
      for(let x=2;x<gw-2;x++){
        const i = y*gw+x, c = cc[i];
        let e = 0;
        for(let dy=-2;dy<=2 && !e;dy++)
          for(let dx=-2;dx<=2;dx++)
            if(cc[i+dy*gw+dx]!==c){ e=1; break; }
        nearEdge[i] = e;
      }
    }
    for(const sp of speckles){
      for(let y=2;y<gh-2;y++){
        for(let x=2;x<gw-2;x++){
          const i = y*gw+x;
          if(cc[i]!==sp.on || !nearEdge[i]) continue;
          const clump = 0.25 + 1.6*fbm(x*0.06, y*0.06, seed+1200+sp.dot*13, 2, 2, .5);
          if(hash2(x, y, seed+1300+sp.dot*7) < sp.density*clump*3){
            cc[i] = sp.dot;
          }
        }
      }
    }
  }
  // 孤立ノイズ除去はしない(実物も1セル飛びが多数)
  const out = new Uint8Array(w*h);
  for(let y=0;y<h;y++){
    const gy = Math.min(gh-1, (y/cellPx)|0);
    for(let x=0;x<w;x++){
      out[y*w+x] = cc[Math.min(gw-1,(x/cellPx)|0) + gy*gw];
    }
  }
  return {type:'digital', w, h, index: out, grid:{gw, gh, cellPx, cellColor: cc}};
}


/* ================= 新手法: 形状文法 / クラスタ成長 =================
   experimental/ (shapes.js, growth.js) からの統合移植。 */
/* 基準寸法 (opt.ref)。同じ絵を別の画素数で出すための仕組み。
   格子の分割数・斑の置き場所・塗り終わりの判定は画素数の丸めに左右されるので、出力寸法から決めると
   画面のプレビューと書き出しで別の絵になる。各手法は数・配置・色の割り当てを基準寸法 rw×rh で決め、
   出力 w×h へは座標を kx / ky 倍して描くだけにする。省略時は出力寸法が基準 (kx = ky = 1) */
function refSize(w, h, opt){
  const rw = opt.ref?.w ?? w, rh = opt.ref?.h ?? h;
  return { rw, rh, kx: w/rw, ky: h/rh };
}
export function mulberry32(seed){
  let a = seed | 0;
  return function(){
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function randInt(rng, lo, hi){ return lo + Math.floor(rng() * (hi - lo)); }
function randRange(rng, lo, hi){ return lo + rng() * (hi - lo); }
// シームレスタイリング用: 座標をトーラス上に折り返す (生地印刷・3D テクスチャで
// タイルを並べても境界が見えないよう、生成中の全近傍参照をこの座標系で行う)
function wrapI(v, n){ v %= n; return v < 0 ? v + n : v; }
// 2 点間の最短差分 (トーラス上)。ドリフト方向や重心計算の誤差防止
function wrapD(d, n){ if(d > n/2) return d - n; if(d < -n/2) return d + n; return d; }
function noise1d(rng){
  const g = [];
  for(let i=0;i<256;i++) g.push(rng());
  return function(x){
    const ix = Math.floor(x) & 255, fx = x - Math.floor(x);
    const u = fx*fx*(3-2*fx);
    return g[ix] + (g[(ix+1)&255] - g[ix]) * u;
  };
}
function stampEllipse(index, w, h, cx, cy, rx, ry, color){
  const x0 = Math.max(0, Math.floor(cx-rx)), x1 = Math.min(w-1, Math.ceil(cx+rx));
  const y0 = Math.max(0, Math.floor(cy-ry)), y1 = Math.min(h-1, Math.ceil(cy+ry));
  const irx2 = 1/(rx*rx), iry2 = 1/(ry*ry);
  for(let y=y0;y<=y1;y++){
    const dy = y-cy;
    for(let x=x0;x<=x1;x++){
      const dx = x-cx;
      if(dx*dx*irx2 + dy*dy*iry2 <= 1) index[y*w+x] = color;
    }
  }
}
// 黒枝: 慣性ランダムウォーク + 分岐 + 可変太さ(瘤/テーパー)
function drawBranch(index, w, h, rng, x, y, heading, color, o, depth=0){
  const n1 = noise1d(rng);
  let width = randRange(rng, o.w0, o.w1);
  for(let s=0;s<o.len;s++){
    const bump = 0.65 + 0.85 * n1(s*0.10);
    const taperEnd = Math.min(1, (o.len-s) / (o.len*0.25));
    const rw = Math.max(o.minW, width * bump * taperEnd);
    stampEllipse(index, w, h, x, y, rw, rw, color);
    heading += (n1(s*0.3+77) - 0.5) * o.turn;
    const st = Math.min(o.step, rw*0.8);
    x += Math.cos(heading) * st;
    y += Math.sin(heading) * st;
    if(x<-20||x>w+20||y<-20||y>h+20) break;
    if(depth < 1 && rng() < o.branchP){
      const side = rng() < 0.5 ? 1 : -1;
      const child = {...o, len: Math.max(8, (o.len*randRange(rng,0.25,0.4))|0),
        w0: o.w0*0.8, w1: o.w1*0.8, branchP: 0};
      drawBranch(index, w, h, rng, x, y, heading + side*randRange(rng, 1.0, 1.9), color, child, depth+1);
    }
  }
}

/* ---- M81 新手法 v2: 形状文法地形 + 改良黒枝 ----
   実物構造: 緑/茶の巨大領域 + 横に蛇行するサンド帯 + 鹿角状の太い黒枝 */
// 多数決フィルタ: 輪郭の融合・平滑化 (円形カーネル)
// 窓内の色数は行ごとの色の境目からしか変わらないので、境目だけを数える (関数内のコメント参照)。
// 素朴な O(r²)/px と結果は同一
/* ================= 細部保護マスク (v34) =================
   実物のストローク系図案 (タイガーストライプ / ブラッシュストローク / リザード) の識別点は
   「刷毛の毛先が割れた櫛状の細線」「面の縁の掠れ割れ」「面から離れた飛沫」で、いずれも
   幅 1〜2px・長さ数十 px の構造である (実物マップの面積の 3〜6% がこのサイズ帯にある)。
   後処理 3 段 (平滑化 modeFilter / 欠片除去 cleanupFragments / 1px 筋除去 cleanupSlivers) は
   「幅」と「面積」だけで判定していたため、この細部を nearest サンプリング起因の微小点と
   区別できず、95〜98% を削除していた (計測の経緯は docs/01-tech-verification.md「既知アーティファクト」)。
   → 「細い」だけでなく「ある向きに長く伸びている」ことを条件に加えれば両者は分離できる。
      微小点は長さを持たないので従来どおり消え、線は残る。
   4 方位 (横 / 縦 / 斜め 2 方向) で判定するのは、ブラッシュストロークの筆跡が斜めに走るため
   (横縦だけの判定では斜めの細線が「幅も長さも小さい」に見えて保護されない)。 */
function thinLineMask(index, w, h, u, wrap){
  // u: 「512px・scale 1.0」を 1 とした線幅の倍率 (minFrag と同じ正規化)
  const tMax = Math.max(2, Math.round(2.5*u));   // 幅がこれ以下なら「細い」
  // 長さがこれ以上なら「線」(= 点ではない)。4 は掃引で決めた: 3 だと丸い微小点まで拾って
  // 実物に無いちらつきが出はじめ、5 以上だと毛先の短いダッシュ (実物の 110px² 未満の成分の
  // 主要部分) が保護から外れて brushstroke の再現度が 86 → 74 に落ちる
  const lMin = Math.max(3, Math.round(4*u));
  const mask = new Uint8Array(w*h);
  const at = (x, y) => {
    if(wrap) return index[wrapI(y, h)*w + wrapI(x, w)];
    if(x<0||x>=w||y<0||y>=h) return -1;
    return index[y*w + x];
  };
  // 方位と、その直交方位 (幅を測る向き)
  const DIRS = [[1,0,0,1], [0,1,1,0], [1,1,1,-1], [1,-1,1,1]];
  // (x,y) から (dx,dy) 方向へ同色が続く歩数 (最大 lim)
  const walk = (x, y, dx, dy, v, lim) => {
    let n = 0;
    for(let s=1;s<=lim;s++){ if(at(x+dx*s, y+dy*s) !== v) break; n++; }
    return n;
  };
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const v = index[y*w + x];
      for(let d=0;d<4;d++){
        const [dx, dy, px, py] = DIRS[d];
        // 幅を先に見る: 直交方向の広がりが tMax を超えるなら「面」なので他方位へ
        const width = 1 + walk(x, y, px, py, v, tMax) + walk(x, y, -px, -py, v, tMax);
        if(width > tMax) continue;
        if(1 + walk(x, y, dx, dy, v, lMin) + walk(x, y, -dx, -dy, v, lMin) >= lMin){ mask[y*w + x] = 1; break; }
      }
    }
  }
  return mask;
}
function modeFilter(index, w, h, radius, passes, nColors, wrap=false, protect=null){
  let cur = index;
  // 各 dy の半幅 (円内判定 dx²+dy² <= r² と同じ)
  const hw = new Int32Array(2*radius+1);
  for(let dy=-radius;dy<=radius;dy++) hw[dy+radius] = Math.floor(Math.sqrt(radius*radius - dy*dy));
  const counts = new Int32Array(nColors), slope = new Int32Array(nColors);
  // 窓を 1px ずつずらして数えると 1 画素あたり半径に比例した手間がかかる。窓内の色数の増減は行ごとの
  // 色の境目からしか生じないので、境目 1 つにつき 2 階差分を 2 点へ足し、累積で全画素の色数を求める
  const d2 = new Int32Array(w*nColors), touch = new Uint8Array(w);
  const span = wrap ? Math.ceil(radius/w)*w : 0;   // 折返しで窓に入る繰り返しの範囲
  const kick = (x, c, v) => { if(x < w){ if(x < 1) x = 1; d2[x*nColors + c] += v; touch[x] = 1; } };
  const rowRun = new Int32Array(h+1);
  let runX = new Int32Array(1<<16);
  for(let p=0;p<passes;p++){
    const next = new Uint8Array(cur.length);
    let nr = 0;
    for(let y=0;y<h;y++){
      rowRun[y] = nr;
      for(let x=0, i=y*w; x<w; x++, i++){
        if(x > 0 && cur[i] === cur[i-1]) continue;
        if(nr === runX.length){ const a = new Int32Array(nr*2); a.set(runX); runX = a; }
        runX[nr++] = x;
      }
    }
    rowRun[h] = nr;
    for(let y=0;y<h;y++){
      counts.fill(0); slope.fill(0);
      for(let k=0;k<=2*radius;k++){
        let ry = y+k-radius;
        if(wrap) ry = wrapI(ry, h); else if(ry<0 || ry>=h) continue;
        const half = hw[k], base = ry*w;
        for(let dx=-half;dx<=half;dx++){   // x=0 の窓
          const nx = wrap ? wrapI(dx, w) : dx;
          if(nx<0||nx>=w) continue;
          counts[cur[base+nx]]++;
        }
        for(let r=rowRun[ry]; r<rowRun[ry+1]; r++){
          const x0 = runX[r], x1 = r+1 < rowRun[ry+1] ? runX[r+1] : w, c = cur[base+x0];
          if(c >= nColors) continue;   // 集計対象外の値
          for(let o=-span; o<=span; o+=w){
            const a = x0+o, b = x1+o;
            if(b <= -half || a >= w+half) continue;
            kick(a-half, c, 1); kick(a+half+1, c, -1); kick(b-half, c, -1); kick(b+half+1, c, 1);
          }
        }
      }
      let best = 0, flat = false;   // flat: どの色数も増減していない (多数色も変わらない)
      for(let x=0, i=y*w; x<w; x++, i++){
        if(touch[x] || !flat){
          flat = true;
          if(touch[x]){
            touch[x] = 0;
            for(let c=0, o=x*nColors; c<nColors; c++, o++){ slope[c] += d2[o]; d2[o] = 0; }
          }
          for(let c=0;c<nColors;c++) if(slope[c] !== 0){ counts[c] += slope[c]; flat = false; }
          best = 0;
          for(let c=1;c<nColors;c++) if(counts[c]>counts[best]) best = c;
        }
        // 細部保護 (v34): 細く長い構造は多数決に潰させない (protect=null なら従来どおり)
        next[i] = (protect && protect[i]) ? cur[i] : best;
      }
    }
    cur = next;
  }
  return cur;
}
// サンド帯: 横方向に蛇行する太い川ストローク
function drawRiver(index, w, h, rng, y0, color, S){
  const n1 = noise1d(rng);
  let x = -20, y = y0;
  let heading = randRange(rng, -0.3, 0.3);
  const wBase = randRange(rng, 20, 34) * S;
  for(let s2=0; x < w+20; s2++){
    const rw = wBase * (0.45 + 1.0 * n1(s2*0.045));
    stampEllipse(index, w, h, x, y, rw*1.8, rw, color);
    heading += (n1(s2*0.09+50) - 0.5) * 0.55;
    heading *= 0.975;  // 緩い横方向復元 (蛇行を許す)
    x += Math.cos(heading) * rw * 0.8;
    y += Math.sin(heading) * rw * 0.8;
    if(rng() < 0.09){  // 支流: 短い斜めの張り出し
      const side = rng()<0.5?1:-1;
      let bx = x, by = y, bh = heading + side*randRange(rng,0.7,1.3);
      for(let t=0;t<randInt(rng,3,7);t++){
        const brw = rw*randRange(rng,0.45,0.8);
        stampEllipse(index, w, h, bx, by, brw*1.4, brw, color);
        bh += (rng()-0.5)*0.3;
        bx += Math.cos(bh)*brw; by += Math.sin(bh)*brw;
      }
    }
  }
}
// 黒枝 v2: 低周波の太さリズム + 丸い先端 + 瘤 + まれな急カーブ
function drawBranch2(index, w, h, rng, x, y, heading, color, o, depth=0){
  const n1 = noise1d(rng);
  const width = randRange(rng, o.w0, o.w1);
  const baseAng = heading;
  for(let s2=0;s2<o.len;s2++){
    const t = s2/o.len;
    const rhythm = 0.75 + 0.5 * n1(s2*0.06);            // 長い太細リズム
    const tip = t > 0.75 ? Math.max(0.2, (1-t)/0.25) : 1; // 先端: 尖って収束
    const rw = Math.max(o.minW, width * rhythm * tip);
    stampEllipse(index, w, h, x, y, rw, rw, color);
    if(rng() < 0.02) stampEllipse(index, w, h, x, y, rw*1.45, rw*1.2, color); // 瘤
    heading += (n1(s2*0.28+77) - 0.5) * o.turn;
    // 基準方位 ±maxDev に緩くクランプ → 絡み防止・横流れ維持
    const dev = heading - baseAng;
    const maxDev = o.maxDev ?? 0.8;
    if(dev >  maxDev) heading = baseAng + maxDev;
    if(dev < -maxDev) heading = baseAng - maxDev;
    const st = Math.min(o.step, rw*0.75);
    x += Math.cos(heading) * st;
    y += Math.sin(heading) * st;
    if(x<-20||x>w+20||y<-20||y>h+20) break;
    if(depth < 1 && (o._kids ?? 0) < 2 && rng() < o.branchP){
      o._kids = (o._kids ?? 0) + 1;
      const side = rng() < 0.5 ? 1 : -1;
      const child = {...o, len: Math.max(10, (o.len*randRange(rng,0.3,0.5))|0),
        w0: o.w0*0.85, w1: o.w1*0.85, branchP: 0, _kids: 0};
      drawBranch2(index, w, h, rng, x, y, heading + side*randRange(rng, 0.9, 1.7), color, child, depth+1);
    }
  }
}
export function genWoodlandHybrid(w, h, seed, scale){
  const S = (w/512) / scale;
  const base = (2.7 * scale) / w;
  // 地形: fbm 3層 + 平滑化。横伸長強め (実物のサンド帯の流れ)
  const o = {freqX: base*0.62, freqY: base*1.35, warp: w*0.28, warpFreq: 2.6/w, oct: 3, gain: 0.55, warp2: w*0.045, warpFreq2: 9/w};
  const g = genField(w, h, seed+11, o);
  const b = genField(w, h, seed+23, o);
  const qg = quantile(g, 0.47);
  const qb = quantile(b, 0.60);
  const index = new Uint8Array(w*h);
  for(let i=0;i<w*h;i++){
    let c = 0;
    if(g[i] > qg) c = 1;
    if(b[i] > qb) c = 2;
    index[i] = c;
  }
  // 平滑化: ベクタ的な丸い輪郭に
  const sm = modeFilter(index, w, h, Math.max(2, Math.round(3*S)), 2, 3);
  // 黒枝: 鹿角状 (drawBranch2)
  const rng = mulberry32(seed ^ 0x5bd1);
  const cells = Math.max(2, Math.min(8, Math.round(4*scale)));
  const wantBranches = Math.max(2, Math.round(cells*cells*0.5));
  let drawn = 0;
  for(let pass=0; pass<3 && drawn<wantBranches; pass++){
    for(let gy=0; gy<cells && drawn<wantBranches; gy++){
      for(let gx=0; gx<cells && drawn<wantBranches; gx++){
        if(pass===0 && rng() > 0.55) continue;
        if(pass>0 && rng() > 0.35) continue;
        const x = (gx + randRange(rng, 0.15, 0.85)) * w/cells;
        const y = (gy + randRange(rng, 0.2, 0.8)) * h/cells;
        const baseAng = (rng()<0.5 ? 0 : Math.PI) + randRange(rng, -0.45, 0.45);
        drawBranch2(sm, w, h, rng, x, y, baseAng, 3, {
          len: randInt(rng, 30, 56), step: 4.0*S,
          w0: 9*S, w1: 16*S, minW: 2.2*S,
          turn: 0.16, branchP: 0.07, maxDev: 0.7,
        });
        drawn++;
      }
    }
  }
  // 単独の黒ブロブ (実物: 枝と独立した塊が少数)
  const nBlob = Math.max(1, Math.round(randInt(rng, 2, 4) * scale));
  for(let r=0;r<nBlob;r++){
    const bx = randRange(rng, 0, w), by = randRange(rng, 0, h);
    let hx = bx, hy = by, hh = randRange(rng, 0, Math.PI*2);
    for(let t=0;t<randInt(rng,3,6);t++){
      const rw = randRange(rng, 8, 14)*S;
      stampEllipse(sm, w, h, hx, hy, rw*1.3, rw, 3);
      hh += (rng()-0.5)*0.8;
      hx += Math.cos(hh)*rw; hy += Math.sin(hh)*rw*0.7;
    }
  }
  return {type:'organic', w, h, index: sm};
}

/* ---- クラスタ成長エンジン (デジタル系 新手法) ---- */
function growCluster(grid, gw, gh, rng, sx, sy, o){
  const eat = o.canEat;
  if(!eat.has(grid[sy*gw+sx])) return 0;
  const frontier = [];
  const inFront = new Set();
  const wrap = !!o.wrap;
  const at = (x,y)=> grid[wrapI(y,gh)*gw + wrapI(x,gw)];
  // rim: 「自色でも eat でもない色」からマンハッタン距離 rim 以内のセルを取り込まない (true は 1 = 4 近傍)。
  // 別の版との間に eat の色が最低 rim セル残る。花崗岩デジタルのように「明るい版は地にしか接さず、
  // 暗い版と触れない」図案は、eat だけでは後から育つ版が先の版に突き当たって密着するので、これで離す。
  // 既定 (rim 無し) では評価しないので、rim を持たないプリセットの rng 消費も出力も変わらない
  const rimW = o.rim === true ? 1 : (o.rim|0);
  const rimOk = (x,y)=>{
    for(let dy=-rimW; dy<=rimW; dy++){
      for(let dx=-rimW; dx<=rimW; dx++){
        if((!dx && !dy) || Math.abs(dx)+Math.abs(dy) > rimW) continue;
        let c;
        if(wrap) c = at(x+dx, y+dy);
        else { const nx = x+dx, ny = y+dy; if(nx<0||nx>=gw||ny<0||ny>=gh) continue; c = grid[ny*gw+nx]; }
        if(c!==o.color && !eat.has(c)) return false;
      }
    }
    return true;
  };
  if(o.rim && !rimOk(sx,sy)) return 0;
  // apart: 先に刷った同じ色の塊からマンハッタン距離 apart 以内のセルを取り込まない (WAVEPAT の波筋)。
  // 細い flow の筋は、放っておくと隣の筋に接して太い塊に戻る。離しておくと、間に下の色が残って平行な筋が並ぶ。
  // 自分のセルは own で見分ける。既定 (apart 無し) では評価しないので、rng の消費も出力も変わらない
  const apart = o.apart|0, own = apart ? new Set() : null;
  const apartOk = (x,y)=>{
    for(let dy=-apart; dy<=apart; dy++) for(let dx=-apart; dx<=apart; dx++){
      if(Math.abs(dx)+Math.abs(dy) > apart) continue;
      let nx = x+dx, ny = y+dy;
      if(wrap){ nx = wrapI(nx, gw); ny = wrapI(ny, gh); }
      else if(nx<0||nx>=gw||ny<0||ny>=gh) continue;
      const j = ny*gw+nx;
      if(grid[j]===o.color && !own.has(j)) return false;
    }
    return true;
  };
  if(apart && !apartOk(sx,sy)) return 0;
  const push = (x,y)=>{
    if(wrap){ x = wrapI(x, gw); y = wrapI(y, gh); }
    else if(x<0||x>=gw||y<0||y>=gh) return;
    const i = y*gw+x;
    if(grid[i]===o.color || !eat.has(grid[i]) || inFront.has(i)) return;
    if(o.rim && !rimOk(x,y)) return;
    if(apart && !apartOk(x,y)) return;
    frontier.push({x,y}); inFront.add(i);
  };
  const sameNbr = (x,y)=>{
    let c = 0;
    if(wrap){
      if(at(x-1,y)===o.color) c++; if(at(x+1,y)===o.color) c++;
      if(at(x,y-1)===o.color) c++; if(at(x,y+1)===o.color) c++;
      return c;
    }
    if(x>0    && grid[y*gw+x-1]===o.color) c++;
    if(x<gw-1 && grid[y*gw+x+1]===o.color) c++;
    if(y>0    && grid[(y-1)*gw+x]===o.color) c++;
    if(y<gh-1 && grid[(y+1)*gw+x]===o.color) c++;
    return c;
  };
  // 重心からの差分 (トーラス時は最短差分)
  const dX = (x)=> wrap ? wrapD(x-cx, gw) : x-cx;
  const dY = (y)=> wrap ? wrapD(y-cy, gh) : y-cy;
  grid[sy*gw+sx] = o.color;
  if(apart) own.add(sy*gw+sx);
  let placed = 1;
  push(sx+1,sy); push(sx-1,sy); push(sx,sy+1); push(sx,sy-1);
  // brush: 1 回の成長で刷る角片の一辺 (セル)。輪郭の段はセル 1 つ、形の最小単位は brush セルの角片になる
  // (MM-14: 段は細かいのに、穴や孤立点は 2 セル角の正方形が中心)。既定 1 は従来の 1 セル成長のまま
  const brush = o.brush ?? 1;
  const thicken = (x,y)=>{
    for(let by=0;by<brush;by++) for(let bx=0;bx<brush;bx++){
      let qx = x+bx, qy = y+by;
      if(wrap){ qx = wrapI(qx, gw); qy = wrapI(qy, gh); }
      else if(qx>=gw || qy>=gh) continue;
      const q = qy*gw+qx;
      if(!eat.has(grid[q])) continue;
      grid[q] = o.color; placed++;
      if(apart) own.add(q);
      push(qx+1,qy); push(qx-1,qy); push(qx,qy+1); push(qx,qy-1);
    }
  };
  if(brush > 1) thicken(sx, sy);
  let drift = randRange(rng, 0, Math.PI*2);
  let cx = sx, cy = sy;
  // flow: 任意の向きへの伸び (TTsMKK の斜めに流れる塊)。種の位置の流れの角度を 1 塊で 1 つ使い、流れの軸から横へ離れた
  // セルほど減点する。elongX / elongY は重心からの方位で加点するので、両方を上げても 4 つの対角が等しく有利になるだけで
  // 斜めには流れない。横方向の距離で減点すると幅が揃い、強めるほど細長い枝になる。距離は同じ面積の円の半径で割り、塊の大小で効き方を揃える
  const flow = o.flow ?? 0;
  const flowA = flow ? o.flowAt(sx, sy) : 0;
  const flowX = Math.cos(flowA), flowY = -Math.sin(flowA);   // 角度は右上がりが正 (画面の y は下向き)
  const flowR = Math.sqrt(Math.max(1, o.target)/Math.PI);
  while(placed < o.target && frontier.length){
    drift += (rng()-0.5) * (o.wander ?? 0.35);
    const dxu = Math.cos(drift), dyu = Math.sin(drift);
    const k = Math.min(frontier.length, 6);
    let bestIdx = -1, bestScore = -Infinity;
    for(let t=0;t<k;t++){
      const idx = randInt(rng, 0, frontier.length);
      const f = frontier[idx];
      const fx = dX(f.x), fy = dY(f.y), fd = Math.max(1, Math.hypot(fx, fy));
      let score = (o.compact ?? 1.0) * sameNbr(f.x, f.y)
        + (o.drift ?? 0) * (fx*dxu + fy*dyu) / fd
        + (o.elongX ?? 0) * Math.abs(fx) / fd
        + (o.elongY ?? 0) * Math.abs(fy) / fd
        + rng() * (o.jitter ?? 1.0)
        + (o.rough ? o.rough.amp * o.rough.field[f.y*gw+f.x] : 0);
      if(flow) score -= flow * Math.abs(fy*flowX - fx*flowY) / flowR;
      if(score > bestScore){ bestScore = score; bestIdx = idx; }
    }
    const {x, y} = frontier[bestIdx];
    frontier[bestIdx] = frontier[frontier.length-1];
    frontier.pop();
    const i = y*gw+x;
    inFront.delete(i);
    if(!eat.has(grid[i])) continue;
    grid[i] = o.color;
    if(apart) own.add(i);
    placed++;
    cx += dX(x)/Math.min(placed, 30);
    cy += dY(y)/Math.min(placed, 30);
    if(wrap){ cx = ((cx % gw) + gw) % gw; cy = ((cy % gh) + gh) % gh; }
    push(x+1,y); push(x-1,y); push(x,y+1); push(x,y-1);
    if(brush > 1) thicken(x, y);
  }
  return placed;
}
// 対角に伸びる階段状の鎖 (MM-14 のダークグレー)。growCluster は重心からの方位で伸びる先を選ぶため、
// drift を上げても楔形に太り細長い鎖にならない。向きを決めて 2×2 の角片を進行方向へ刷り、左右の振れで縁を歯状にする
function growChain(grid, gw, gh, rng, sx, sy, o){
  let placed = 0;
  // 傾きは水平から 25〜50 度、右上がり / 右下がりは半々 (実物の鎖の向き)
  const ang = randRange(rng, 0.44, 0.87) * (rng() < 0.5 ? 1 : -1);
  const ux = Math.cos(ang), uy = Math.sin(ang);
  for(let t=0; placed < o.target && t < o.target; t++){
    const off = (rng()-0.5)*4;
    const x = Math.round(sx + ux*t - uy*off), y = Math.round(sy + uy*t + ux*off);
    for(let by=0;by<2;by++) for(let bx=0;bx<2;bx++){
      let qx = x+bx, qy = y+by;
      if(o.wrap){ qx = wrapI(qx, gw); qy = wrapI(qy, gh); }
      else if(qx<0 || qx>=gw || qy<0 || qy>=gh) continue;
      const i = qy*gw+qx;
      if(!o.canEat.has(grid[i])) continue;
      grid[i] = o.color; placed++;
    }
  }
  return placed;
}
function growLayer(grid, gw, gh, rng, o){
  let budget = Math.round(gw*gh*o.ratio);
  let strat = null, si = 0;
  if(o.stratify){
    const n = o.stratify;
    strat = [];
    for(let gy=0;gy<n;gy++)
      for(let gx=0;gx<n;gx++)
        strat.push({x: Math.min(gw-1, Math.floor((gx+rng())*gw/n)),
                    y: Math.min(gh-1, Math.floor((gy+rng())*gh/n))});
    for(let i=strat.length-1;i>0;i--){
      const j = randInt(rng, 0, i+1);
      [strat[i], strat[j]] = [strat[j], strat[i]];
    }
  }
  let guard = 0;
  const maxTries = o.maxTries ?? 4000;   // 種を置ける場所が残っていないときの安全弁
  while(budget > 0 && guard++ < maxTries){
    let sx, sy;
    if(strat && si < strat.length){
      ({x: sx, y: sy} = strat[si++]);
    }else{
      sx = randInt(rng, 0, gw); sy = randInt(rng, 0, gh);
    }
    if(o.seedNear !== undefined && !strat){
      let ok = false;
      for(let t=0;t<60 && !ok;t++){
        sx = randInt(rng, 0, gw); sy = randInt(rng, 0, gh);
        ok = grid[sy*gw+sx] === o.seedNear ||
             grid[sy*gw+wrapI(sx-1,gw)]===o.seedNear ||
             grid[wrapI(sy-1,gh)*gw+sx]===o.seedNear;
      }
    }
    if(!o.canEat.has(grid[sy*gw+sx])) continue;
    const size = Math.min(budget, Math.round(randRange(rng, o.minSize, o.maxSize)));
    budget -= (o.chain ? growChain : growCluster)(grid, gw, gh, rng, sx, sy, {
      color: o.color, target: size, canEat: o.canEat,
      compact: o.compact, drift: o.drift, jitter: o.jitter,
      wander: o.wander, elongX: o.elongX, elongY: o.elongY, wrap: o.wrap, brush: o.brush, rim: o.rim, rough: o.rough,
      flow: o.flow, flowAt: o.flowAt, apart: o.apart,
    });
  }
}
// 4近傍 (wrap 時はトーラス)
function nbr4(grid, gw, gh, x, y){
  return [grid[y*gw+wrapI(x-1,gw)], grid[y*gw+wrapI(x+1,gw)],
          grid[wrapI(y-1,gh)*gw+x], grid[wrapI(y+1,gh)*gw+x]];
}
function speckleGrow(grid, gw, gh, rng, {on, dot, density}, wrap){
  const lo = wrap ? 0 : 1;
  for(let y=lo;y<gh-lo;y++){
    for(let x=lo;x<gw-lo;x++){
      const i = y*gw+x;
      if(grid[i]!==on) continue;
      const nb = nbr4(grid, gw, gh, x, y);
      let edge = false;
      for(const q of nb) if(q!==on) edge = true;
      if(edge && rng() < density) grid[i] = dot;
    }
  }
}
// 縁のほつれ (層の fray): 塊の内部は詰まったまま、縁だけを角片で崩す (M-MDU-10)。
// 塊の形 (成長) と縁の崩れ (ここ) を分ける。compact を下げて縁を荒らす方法では縁が櫛状に毛羽立つだけで、
// 小さい層の種まきでは角片が縁から離れない。
//   gap   = 崩れの間隔 (セル)。縁のどこを取ってもこの距離以内に崩れが 1 つあるように置く。
//           乱数で縁の点を選ぶだけだと、たまたま選ばれない滑らかな区間が長く残る
//   size  = 角片の一辺 (セル)。walk = 1 か所で連ねる角片の最大数 (1〜walk、少ない方に寄せる)。連なりが枝になる
//   notch = 崩れのうち、外へ角片を足す代わりに内へ切れ込みを入れる割合。足す量と削る量を近づけ、面積の増えすぎを抑える
//   切れ込み・色指定の無い角穴・smooth の削りは prev (この層を刷る直前) の色へ戻す。先に刷った同じ色の塊の上では
//   同じ色に戻るので何も起きず、外への角片だけが付く。これは意図した挙動: 先の層の前まで戻すと、幅が角片
//   数個分しかない小さい塊は切れ込みで裂け、中空の輪や細い筋になる
//   loose = 縁の崩れ 1 か所あたりの離れた角片の数、in = 同じく内側の角穴の数。縁からの距離は reach まで、2 乗で縁側に寄せる
//   smooth = 崩す前に 5×5 の多数決で縁をならす回数。成長の 1 セルの毛羽を消し、縁の段を角片の大きさに揃える
//   hole / holeColors = 角穴の一辺と色 (候補から選ぶ)。色が無ければこの層を刷る前の色に戻す
function frayLayer(grid, prev, gw, gh, rng, wrap, L){
  const {gap=6, size=1, walk=1, notch=0.5, loose=0, in: inner=0, hole=size, reach=4, holeColors, smooth=0} = L.fray;
  const eat = new Set(L.eat);
  for(let p=0;p<smooth;p++){
    const g = new Uint8Array(grid);
    const lo = wrap ? 0 : 2;
    for(let y=lo;y<gh-lo;y++) for(let x=lo;x<gw-lo;x++){
      const i = y*gw+x, own = g[i] === L.color;
      if(!own && !eat.has(g[i])) continue;
      let n = 0;
      for(let dy=-2;dy<=2;dy++) for(let dx=-2;dx<=2;dx++) if(g[wrapI(y+dy,gh)*gw+wrapI(x+dx,gw)] === L.color) n++;
      if(own){ if(n < 13) grid[i] = prev[i]; }
      else if(n >= 13) grid[i] = L.color;
    }
  }
  const src = new Uint8Array(grid);   // 刷った角片から更に崩さないよう、縁と内外の判定は成長直後の形で行う
  const edge = [];
  for(let y=0;y<gh;y++) for(let x=0;x<gw;x++){
    if(src[y*gw+x] !== L.color) continue;
    // 非タイル時は画像の端の外を無視する (端まで続く塗りの切り口は縁ではない)
    const out = (qx, qy)=> !(!wrap && (qx<0 || qx>=gw || qy<0 || qy>=gh)) && src[wrapI(qy,gh)*gw + wrapI(qx,gw)] !== L.color;
    if(out(x-1,y) || out(x+1,y) || out(x,y-1) || out(x,y+1)) edge.push(y*gw+x);
  }
  if(!edge.length) return;
  for(let i=edge.length-1;i>0;i--){ const j = randInt(rng, 0, i+1); [edge[i], edge[j]] = [edge[j], edge[i]]; }
  // (x,y) が崩してよいセルか。inside: 自色の上、そうでなければ eat の色の上
  const okAt = (x, y, inside)=>{
    if(!wrap && (x<0 || x>=gw || y<0 || y>=gh)) return false;
    const c = src[wrapI(y,gh)*gw + wrapI(x,gw)];
    return inside ? c === L.color : eat.has(c);
  };
  const stamp = (x, y, n, inside, c)=>{
    const o = n >> 1;
    for(let by=0;by<n;by++) for(let bx=0;bx<n;bx++){
      let qx = x+bx-o, qy = y+by-o;
      if(wrap){ qx = wrapI(qx, gw); qy = wrapI(qy, gh); }
      else if(qx<0 || qx>=gw || qy<0 || qy>=gh) continue;
      const q = qy*gw+qx;
      if(inside){ if(grid[q] === L.color) grid[q] = c < 0 ? prev[q] : c; }
      else if(eat.has(grid[q])) grid[q] = L.color;
    }
  };
  const near = new Uint8Array(gw*gh);
  let sites = 0;
  for(const e of edge){
    if(near[e]) continue;
    sites++;
    const ex = e%gw, ey = (e/gw)|0;
    for(let dy=-gap;dy<=gap;dy++) for(let dx=-gap;dx<=gap;dx++){
      const nx = ex+dx, ny = ey+dy;
      if(wrap) near[wrapI(ny,gh)*gw + wrapI(nx,gw)] = 1;
      else if(nx>=0 && nx<gw && ny>=0 && ny<gh) near[ny*gw+nx] = 1;
    }
    const inside = rng() < notch;
    const n = 1 + Math.floor(walk*rng()**2);
    let x = ex, y = ey;
    stamp(x, y, size, inside, -1);
    for(let i=1;i<n;i++) for(let t=0;t<6;t++){   // 縁の外 (内) へ向かう隣を選んで連ねる。角片は半分以上ずらして重ねる
      const a = rng()*Math.PI*2, d = randRange(rng, 0.7, 1.2)*size;
      const nx = x + Math.round(Math.cos(a)*d), ny = y + Math.round(Math.sin(a)*d);
      if(!okAt(nx, ny, inside)) continue;
      x = nx; y = ny; stamp(x, y, size, inside, -1);
      break;
    }
  }
  const scatter = (count, n, inside)=>{
    for(let i=0, tries=count*4; i<count && tries>0; tries--){
      const e = edge[randInt(rng, 0, edge.length)];
      const a = rng()*Math.PI*2, r = size + reach*rng()**2;
      const x = Math.round(e%gw + Math.cos(a)*r), y = Math.round(((e/gw)|0) + Math.sin(a)*r);
      if(!okAt(x, y, inside)) continue;
      stamp(x, y, n, inside, inside && holeColors ? holeColors[randInt(rng, 0, holeColors.length)] : -1);
      i++;
    }
  };
  scatter(Math.round(sites*loose), size, false);
  scatter(Math.round(sites*inner), hole, true);
}
// 層の flow が使う流れの角度の場 (セル座標 → ラジアン、右上がりが正)。
//   angle — 基準の角度。sway が無ければ全面この向き
//   sway  — 場所による振れ幅。基準から ±sway の間を低周波で行き来する
//   waves — 振れの細かさ (scale 1.0 で幅あたりの格子数)。1 だと両端が同じ格子点になり、その軸で向きが
//           変わらないので、小さい scale や横長でも縦横それぞれ 2 を下回らせない
// 層をまたいで 1 つの場を共有するので、重なる版どうしの向きが揃う。
// 値ノイズは中央に寄るので 2 倍して切り、±sway に届かせる (届かないと基準の向きばかりになる)。
// 周期ノイズなので継ぎ目でも向きが飛ばず、rng を使わないので flow の無い層の出力は変わらない
export function flowField(F, gw, gh, seed, scale){
  if(!F?.sway) return () => F?.angle ?? 0;
  const nx = Math.max(2, Math.round((F.waves ?? 3)*scale));
  const ny = Math.max(2, Math.round((F.waves ?? 3)*scale*gh/gw));
  return (x, y) => {
    const v = 2*pvnoise(x/gw*nx, y/gh*ny, nx, ny, seed ^ 0x5f10) - 1;
    return (F.angle ?? 0) + F.sway*Math.max(-1, Math.min(1, 2*v));
  };
}
/* ---- 汎用 成長エンジン: P.layers でパターン別に構成 ---- */
export function genGrowth(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const { rw, rh, kx, ky } = refSize(w, h, opt);
  const cellPx = Math.max(1, Math.round((P.cell ?? 4) * (rw/512)));   // 基準寸法での幅
  // タイル時: セル数を丸めて端の半端セルを排除 (セル幅は最大 ±1px 不均一になるが境界が揃う)
  const gw = wrap ? Math.max(1, Math.round(rw/cellPx)) : Math.ceil(rw/cellPx);
  const gh = wrap ? Math.max(1, Math.round(rh/cellPx)) : Math.ceil(rh/cellPx);
  const rng = mulberry32(seed ^ 0x9e37);
  const grid = new Uint8Array(gw*gh); // 0 = 最明色
  const A = gw*gh, k = scale*scale;
  // sizeByWidth: 塊の大きさ (min / max) を、キャンバス全体ではなく「幅 × 幅」の正方形に対する割合とみなす。
  // セルの大きさは幅だけで決まるので、全体を基準にすると塊のセル数が高さに比例し、縦長では 1 セルの粒が消えて
  // 塊が巨大に、横長では塊が縮む。幅を基準にすると縦横比を変えても粒度が同じになる (正方形の出力はどちらでも同じ)。
  // 面積の予算 (ratio) は色の比率なので、常に全体が基準。
  // 縦長では塊の数が高さに比例して増えるので、種まきの試行上限も同じ比で広げる。
  // 既定は無効: 有効にすると正方形以外の出力が変わり、共有 URL の絵が変わる
  const sizeA = P.sizeByWidth ? gw*gw : A;
  const maxTries = P.sizeByWidth ? Math.ceil(4000 * Math.max(1, gh/gw)) : 4000;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const flowAt = flowField(P.flowField, gw, gh, seed, scale);
  let li = 0;   // 進捗の表示専用。progress が無いと増えないので、生成には使わない
  for(const L of P.layers){
    if(progress) progress(0.8 * (li++) / P.layers.length);
    // 鎖は太さが一定なので、min / max のセル数は面積でなく長さとして扱う。スケールには 1 乗で追従させ、
    // 基準は gw だけで決める (面積 gw*gh だと縦横比が長さに掛かり、横長で消え、縦長で画面を横切る)
    const cells = f => L.chain ? gw*gw/scale*f : sizeA*f/k;
    const prev = L.fray ? new Uint8Array(grid) : null;
    // rough: 成長の進みやすさに場所ごとのむらを付ける {amp: 強さ, w / h: むらの幅と高さ (セル)}。
    // 既定の成長は前線がどの向きにも同じ速さで進むので、大きな塊ほど円に近づく。むらがあると進みにくい所が湾に、
    // 進みやすい所が枝に残り、輪郭が入り組む。むらは塊と同じ比で縮める。
    // 場は全層で共有する
    let rough;
    if(L.rough){
      const nx = Math.max(1, Math.round(gw*scale/L.rough.w)), ny = Math.max(1, Math.round(gh*scale/L.rough.h));
      const field = new Float32Array(gw*gh), ns = seed ^ 0x51ab;
      for(let y=0;y<gh;y++) for(let x=0;x<gw;x++)
        field[y*gw+x] = pvnoise(x*nx/gw, y*ny/gh, nx, ny, ns) + 0.5*pvnoise(x*2*nx/gw, y*2*ny/gh, 2*nx, 2*ny, ns+13);
      rough = {amp: L.rough.amp, field};
    }
    growLayer(grid, gw, gh, rng, {
      color: L.color, ratio: L.ratio, canEat: new Set(L.eat),
      seedNear: L.seedNear, stratify: L.stratify,
      minSize: cells(L.min), maxSize: cells(L.max), maxTries,
      compact: L.compact, drift: L.drift, jitter: L.jitter,
      wander: L.wander, elongX: L.elongX, elongY: L.elongY, wrap, brush: L.brush, chain: L.chain, rim: L.rim, rough,
      flow: L.flow, flowAt, apart: L.apart,
    });
    if(prev) frayLayer(grid, prev, gw, gh, rng, wrap, L);
  }
  const lo = wrap ? 0 : 1;
  for(let p=0; p<(P.growDither ?? 1); p++){
    const next = new Uint8Array(grid);
    for(let y=lo;y<gh-lo;y++){
      for(let x=lo;x<gw-lo;x++){
        const i = y*gw+x, c = grid[i];
        const nb = nbr4(grid, gw, gh, x, y);
        let diff = 0; for(const q of nb) if(q!==c) diff++;
        if(diff>0 && rng() < 0.35*diff/4) next[i] = nb[(rng()*4)|0];
      }
    }
    grid.set(next);
  }
  // growClean: 上下左右が全て別の色の 1 セル点を周囲の多数色へ戻す。輪郭を粗く成長させたときに残る針穴を消す
  // (MM-14 の実物に 1 セルの点描は無い)。乱数は使わない
  if(P.growClean){
    const src = new Uint8Array(grid);
    for(let y=lo;y<gh-lo;y++){
      for(let x=lo;x<gw-lo;x++){
        const nb = nbr4(src, gw, gh, x, y);
        if(nb.includes(src[y*gw+x])) continue;
        grid[y*gw+x] = nb.find((c, i)=> nb.indexOf(c) !== i) ?? nb[0];
      }
    }
  }
  for(const sp of (P.growSpeckle ?? [])) speckleGrow(grid, gw, gh, rng, sp, wrap);
  // 値の統合 (P.remap): 少ない色数で刷った派生 (EMR デザート) を元図案の版構成で成長させてから写す。
  // grid 側で写すので PNG と SVG が一致し、rng を消費しないため remap 無しの出力は変わらない
  if(P.remap) for(let i=0;i<grid.length;i++) grid[i] = P.remap[grid[i]];
  const index = new Uint8Array(w*h);
  for(let y=0;y<h;y++){
    const gy = wrap ? Math.min(gh-1, (y*gh/h)|0) : Math.min(gh-1, (y/ky/cellPx)|0);
    for(let x=0;x<w;x++){
      const gx = wrap ? Math.min(gw-1, (x*gw/w)|0) : Math.min(gw-1,(x/kx/cellPx)|0);
      index[y*w+x] = grid[gx + gy*gw];
    }
  }
  if(progress) progress(1);
  return {type:'digital', w, h, index, grid:{gw, gh, cellPx: cellPx*kx, cellColor: grid}};
}


/* ================= Image Quilting (Efros-Freeman 2001) =================
   実物図案(パブリックドメイン)のインデックスマップからブロックを
   最小誤差シームで継ぎ合わせる。局所=実物図案そのもの、大域=シード配置。 */
const _srcCache = {};
// bits: RLE 1 バイトの値ビット数 (既定 2 = 値 0..3 / ラン最大 63)。
// 5 値以上の図案 (Auscam) は 3 bit 値 + 5 bit ラン (ラン最大 31) で符号化されており、
// ソースファイル側が <PREFIX>_SRC_BITS で申告する。既定 2 のおかげで既存ソースは無変更で動く
function decodeSrc(key, rle, W, H, bits=2){
  if(_srcCache[key]) return _srcCache[key];
  const bin = atob(rle);
  const map = new Uint8Array(W*H);
  const shift = 8 - bits, runMask = (1<<shift) - 1;
  let p = 0;
  for(let i=0;i<bin.length;i++){
    const b = bin.charCodeAt(i), v = b>>shift, len = b&runMask;
    map.fill(v, p, p+len); p += len;
  }
  return _srcCache[key] = {map, W, H};
}
const SRCS = {
  m81:  () => decodeSrc('m81',  M81_SRC_RLE,  M81_SRC_W,  M81_SRC_H),
  dcu:  () => decodeSrc('dcu',  DCU_SRC_RLE,  DCU_SRC_W,  DCU_SRC_H),   // 18KB なので静的 import で足りる
  jgsdf2: () => decodeSrc('jgsdf2', JGSDF2_SRC_RLE, JGSDF2_SRC_W, JGSDF2_SRC_H), // 30KB なので静的 import で足りる
  dpm:  () => decodeSrc('dpm',  DPM_SRC_RLE,  DPM_SRC_W,  DPM_SRC_H),   // 22KB なので静的 import で足りる
  // Auscam は 5 値なので 3bit RLE (bits を渡す)。20KB なので静的 import で足りる
  auscam: () => decodeSrc('auscam', AUSCAM_SRC_RLE, AUSCAM_SRC_W, AUSCAM_SRC_H, AUSCAM_SRC_BITS),
  tigerstripe: () => decodeSrc('tigerstripe', TIGERSTRIPE_SRC_RLE, TIGERSTRIPE_SRC_W, TIGERSTRIPE_SRC_H), // 45KB なので静的 import で足りる
  brushstroke: () => decodeSrc('brushstroke', BRUSHSTROKE_SRC_RLE, BRUSHSTROKE_SRC_W, BRUSHSTROKE_SRC_H), // 46KB
  lizard: () => decodeSrc('lizard', LIZARD_SRC_RLE, LIZARD_SRC_W, LIZARD_SRC_H), // 47KB
  erdl: () => decodeSrc('erdl', ERDL_SRC_RLE, ERDL_SRC_W, ERDL_SRC_H), // 52KB
  vegetato: () => decodeSrc('vegetato', VEGETATO_SRC_RLE, VEGETATO_SRC_W, VEGETATO_SRC_H), // 45KB
  wz93: () => decodeSrc('wz93', WZ93_SRC_RLE, WZ93_SRC_W, WZ93_SRC_H), // 21KB
  taz83: () => decodeSrc('taz83', TAZ83_SRC_RLE, TAZ83_SRC_W, TAZ83_SRC_H, TAZ83_SRC_BITS), // 6 値なので 3bit RLE。58KB
  abu: () => decodeSrc('abu', ABU_SRC_RLE, ABU_SRC_W, ABU_SRC_H), // 1 値 = 図案の 1 セル。4KB
};
// 外部ソースマップの登録: registerSources(await import('./digsrc.js'))
export function registerSources(mod){
  if(mod.AOR1_SRC_RLE) SRCS.aor1 = () => decodeSrc('aor1', mod.AOR1_SRC_RLE, mod.AOR1_SRC_W, mod.AOR1_SRC_H);
  if(mod.AOR2_SRC_RLE) SRCS.aor2 = () => decodeSrc('aor2', mod.AOR2_SRC_RLE, mod.AOR2_SRC_W, mod.AOR2_SRC_H);
}
/** プリセットの実物マップが登録済みか (未登録なら generate() 前に registerSources が必要) */
export function hasSources(key){
  const P = PRESETS[key];
  if(!P) return false;               // 未知キーは「登録なし」扱い (事前チェック用途なので投げない)
  return P.kind !== 'quilt' || !!SRCS[P.src];
}
// ブロブパッチの貼付: 領域成長型シーム (v11) + シェイプ完走/撤回 (v18)。
// 円弧切断の根因: 成長をブロブ半径 rad(θ) で無条件に打ち切ると、半径をまたぐシェイプが
// 「続きの無い滑らかな弧」で切り落とされる (M81 の半円状の切れ目、AOR ではセル格子に沿わない曲線)。
// → 半径の内側は従来の規則 (旧と一致 / 新シェイプ自身の連続 / 未塗布) で成長し、
//   半径をまたいで続く新シェイプ (外側の旧色と不一致 = 切れ目になる箱所) は、シェイプ単位で二択にする:
//   完走: 半径の外でも同じ色 (nv === v) の続きを自然な輪郭まで塗り足す。上書きできる旧色は
//         またいだ地点で下にあった色 (複数可) と未塗布のみ → 遷移は新シェイプの実輪郭か旧シェイプの実輪郭に乗る。
//         半径比 OUT_HI (bb 箱) に達したら「続きが長すぎる」として完走を取り消し、撤回に切り替える
//   撤回: そのシェイプを内側も含めて塗る前の状態に戻す (oldBuf)。境界は新シェイプの実輪郭上に移る
//   途中で止める選択肢を持たないことが要点: 半径関数・ノイズ域のどこで止めても、その形の切れ目や帯が残る。
//   完走 / 撤回の選択は色の不足度 (allowExtend) に委ねる。完走は面積の大きい色を優遇するので、
//   過剰色は撤回・不足色は完走にすると面積比のフィードバック制御になる。
// トーラス (wrap): 訪問管理はキャンバス座標 (state: w*h)。M81 のパッチ半径はキャンバス幅の
//   最大 0.8 倍ありトーラス上で自分自身と重なるため、ローカル管理だと成長が止まり直線の切断面になる。
//   ソース参照は非ラップの相対座標で行い、キャンバス書込だけラップする。
// quant (デジタル系): マスク判定座標をキャンバス格子 (cellPx) のセル中心に丸め、
//   輪郭を階段状にする (未塗布や合流に接する部分でも実物のピクセル輪郭と同じ見え方にする)。
// state: 0 未訪問 / 1 内側塗布 (未処理) / 2 内側塗布 (処理済) / 3 完走塗布 / 4 撤回済 / 5 島判定済。呼出し後は全て 0 に戻す
// bbInX/bbInY: 内側半径を覆う箱 (コア走査範囲)、bbX0/bbY0: 完走まで含む箱 (成長の上限範囲)。
// 異方サンプリング (srcAspect) ではパッチ自体も横長の楕円になるため軸ごとに持つ (等方なら両者同値)
// rim: {aspect, lo, hi}。x を aspect で割った距離が lo 未満なら必ず半径の内側、hi 以上なら必ず外側
//   (rad はノイズの評価が重いので、この帯に入る画素でだけ呼ぶ)
function pasteBlob(out, w, h, p, cx, cy, bbInX, bbInY, bbX0, bbY0, rad, rim, outHi, allowExtend, src, wrap, state, oldBuf, quant=0){
  const fl = Math.floor;
  // トーラスでは成長範囲をキャンバスの半分に抑え、各ピクセルへ 1 つの相対位置からしか到達しないようにする
  // (自己重なりの前線同士が出会う直線の切断面を防ぐ)。完走がこの範囲に達したら撤回になる
  const bbX = wrap ? Math.min(bbX0, ((w-1)>>1)) : bbX0, bbY = wrap ? Math.min(bbY0, ((h-1)>>1)) : bbY0;
  const inBox = (ex, ey) => ex>=-bbX && ex<=bbX && ey>=-bbY && ey<=bbY;
  const cap = Math.min(w*h, (2*bbX0+1)*(2*bbY0+1));   // 同じ画素は 1 度しか積まない (state で管理) ので足りる
  const qdx = new Int32Array(cap), qdy = new Int32Array(cap);
  let qt = 0;
  // 相対座標 → キャンバス座標・ソース座標は軸ごとに独立なので、先に表にしておく。
  // 箱の外 (隣を見るための 1 周ぶん) とキャンバス外は -1
  const HX = Math.max(bbX, bbInX) + 1, HY = Math.max(bbY, bbInY) + 1;
  const pxT = new Int32Array(2*HX+1), pyT = new Int32Array(2*HY+1), suT = new Int32Array(2*HX+1), svT = new Int32Array(2*HY+1);
  for(let d=-HX;d<=HX;d++){
    const x = fl(cx+d);
    pxT[d+HX] = d<-bbX||d>bbX ? -1 : wrap ? wrapI(x, w) : x<0||x>=w ? -1 : x;
    suT[d+HX] = src.col(p, x);
  }
  for(let d=-HY;d<=HY;d++){
    const y = fl(cy+d);
    pyT[d+HY] = d<-bbY||d>bbY ? -1 : wrap ? wrapI(y, h)*w : y<0||y>=h ? -1 : y*w;
    svT[d+HY] = src.row(p, y);
  }
  const pix = (dx, dy) => { const x = pxT[dx+HX], y = pyT[dy+HY]; return x < 0 || y < 0 ? -1 : y + x; };
  const srcAt = (dx, dy) => src.map[svT[dy+HY] + suT[dx+HX]];
  // マスク判定座標: デジタル系はセル中心に量子化 (キャンバス絶対格子。パッチ間で格子を共有)
  const mq = quant > 0 ? (d, c) => (fl((c+d)/quant) + 0.5) * quant - c : (d) => d;
  // 半径比 r / rad(θ) が m 以上か。1 未満が内側
  const beyond = (dx, dy, m) => {
    const qx = mq(dx, cx), qy = mq(dy, cy);
    const ax = qx/rim.aspect, e2 = ax*ax + qy*qy;
    if(e2 < rim.lo*rim.lo*m*m) return false;
    if(e2 > rim.hi*rim.hi*m*m) return true;
    return Math.hypot(qx, qy) / rad(qx, qy) >= m;
  };
  const paint = (i, dx, dy, nv, st) => { oldBuf[i] = out[i]; out[i] = nv; state[i] = st; qdx[qt] = dx; qdy[qt] = dy; qt++; };
  const NX = [-1,1,0,0], NY = [0,0,-1,1];

  // --- 1. コア: 無条件塗布してシード化
  const coreR = 0.55, lo2 = (rim.lo*coreR)**2, hi2 = (rim.hi*coreR)**2;
  for(let dy=-bbInY;dy<=bbInY;dy++){
    for(let dx=-bbInX;dx<=bbInX;dx++){
      const ax = dx/rim.aspect, e2 = ax*ax + dy*dy;
      if(e2 > hi2) continue;
      if(e2 >= lo2 && Math.hypot(dx,dy) >= rad(dx,dy)*coreR) continue;
      const i = pix(dx, dy);
      if(i < 0 || state[i]) continue;          // 自己重複: 先着優先
      paint(i, dx, dy, srcAt(dx, dy), 1);
    }
  }
  // --- 2. 内側の成長。半径の外に続く不一致シェイプは「またぎ点」として記録
  const cross = [];   // 内側ピクセルのキュー添字
  let qh = 0;
  while(qh < qt){
    const dx = qdx[qh], dy = qdy[qh]; qh++;
    const v = out[pix(dx, dy)];
    for(let d=0;d<4;d++){
      const ex = dx+NX[d], ey = dy+NY[d];
      const i2 = pix(ex, ey);
      if(i2 < 0 || state[i2]) continue;
      const nv = srcAt(ex, ey);
      const ov = out[i2];
      // 塗れる条件: 旧と一致(継ぎ目不可視) / 隣接塗布済み新値と同色(新シェイプの続き) / 未塗布
      if(nv !== ov && nv !== v && ov !== 255) continue;
      if(beyond(ex, ey, 1)){
        if(nv === v && ov !== v) cross.push(qh-1);   // 半径をまたいで続く新シェイプ (旧と不一致 → 切れ目候補)
        continue;
      }
      paint(i2, ex, ey, nv, 1);
    }
  }
  // --- 3. またぎ点ごとにシェイプ単位で 完走 or 撤回
  const shape = [], seeds = [], ext = [];
  for(const ci of cross){
    const sdx = qdx[ci], sdy = qdy[ci];
    const si = pix(sdx, sdy);
    if(state[si] !== 1) continue;             // 既に別のまたぎ点から処理済
    const v = out[si];
    // 3a. 内側シェイプ (state 1 かつ同色の連結成分) を収集。外側に続く不一致ピクセルを完走のシードに
    shape.length = 0; seeds.length = 0;
    let ocMask = 0;
    state[si] = 2; shape.push(sdx, sdy);
    for(let k=0;k<shape.length;k+=2){
      const dx = shape[k], dy = shape[k+1];
      for(let d=0;d<4;d++){
        const ex = dx+NX[d], ey = dy+NY[d];
        const i2 = pix(ex, ey);
        if(i2 < 0) continue;
        if(state[i2] === 1){ if(out[i2] === v){ state[i2] = 2; shape.push(ex, ey); } continue; }
        if(state[i2] !== 0) continue;
        const nv = srcAt(ex, ey);
        const ov = out[i2];
        if(nv !== v || ov === v) continue;
        if(!beyond(ex, ey, 1)) continue;      // 内側の未塗布 (成長条件で止まった箇所) は対象外
        if(ov !== 255) ocMask |= 1 << ov;
        seeds.push(ex, ey);
      }
    }
    // 3b. 完走を試す
    let ok = allowExtend(v);
    ext.length = 0;
    if(ok){
      for(let k=0;k<seeds.length && ok;k+=2){
        const sx = seeds[k], sy = seeds[k+1];
        const i0 = pix(sx, sy);
        if(state[i0]) continue;
        paint(i0, sx, sy, v, 3); ext.push(sx, sy);
        for(let m=ext.length-2; m<ext.length && ok; m+=2){
          const dx = ext[m], dy = ext[m+1];
          for(let d=0;d<4;d++){
            const ex = dx+NX[d], ey = dy+NY[d];
            if(!inBox(ex, ey)){ ok = false; break; }                 // 箱に到達: 続きが長すぎる (→ 撤回)
            const i2 = pix(ex, ey);
            if(i2 < 0 || state[i2]) continue;
            if(!src.has(p, fl(cx+ex), fl(cy+ey))){ ok = false; break; } // ソース範囲外 (鏡映になる): 撤回へ
            if(srcAt(ex, ey) !== v) continue;     // 新シェイプの実輪郭で終わる
            const ov = out[i2];
            if(ov === v) continue;                                   // 旧同色に合流 (継ぎ目なし)
            if(beyond(ex, ey, outHi)){ ok = false; break; }         // 半径比の上限: 撤回へ
            if(ov !== 255 && !((ocMask >> ov) & 1)) continue;        // 旧シェイプの実輪郭で止まる
            paint(i2, ex, ey, v, 3); ext.push(ex, ey);
          }
        }
      }
    }
    if(!ok){
      // 3c. 撤回: 完走分と内側シェイプを塗る前に戻す。境界は新シェイプの実輪郭に移る
      for(let k=0;k<ext.length;k+=2){ const i = pix(ext[k], ext[k+1]); out[i] = oldBuf[i]; state[i] = 4; }
      for(let k=0;k<shape.length;k+=2){ const i = pix(shape[k], shape[k+1]); out[i] = oldBuf[i]; state[i] = 4; }
    }
  }
  // --- 4. 撤回した地の中に孤立した新シェイプ (撤回域にしか接しない島) も撤回する。
  // 残すと旧内容の上に新パッチの図柄 (黒枝など) が重なって図柄だけが蓄積し、面積比が偏る
  if(cross.length){
    for(let k=0;k<qt;k++){
      const dx0 = qdx[k], dy0 = qdy[k], i0 = pix(dx0, dy0);
      if(state[i0] === 0 || state[i0] === 4 || state[i0] === 5) continue;
      // 連結成分を辿り、撤回域以外 (旧キャンバス / 未塗布 / 箱外) に接するかを調べる
      shape.length = 0; shape.push(dx0, dy0); state[i0] = 5;   // 5: 判定中
      let open = false;
      for(let m=0;m<shape.length;m+=2){
        const dx = shape[m], dy = shape[m+1];
        for(let d=0;d<4;d++){
          const ex = dx+NX[d], ey = dy+NY[d];
          const i2 = pix(ex, ey);
          if(i2 < 0){ open = true; continue; }
          const st = state[i2];
          if(st === 0){ open = true; continue; }
          if(st === 4 || st === 5) continue;
          state[i2] = 5; shape.push(ex, ey);
        }
      }
      if(!open) for(let m=0;m<shape.length;m+=2){ const i = pix(shape[m], shape[m+1]); out[i] = oldBuf[i]; state[i] = 4; }
    }
  }
  for(let k=0;k<qt;k++){ const i = pix(qdx[k], qdy[k]); if(i >= 0) state[i] = 0; }   // 共有バッファを掃除
}
// 最上層の版 (P.topLayer): 実物の CCE / M81 は色ごとの版を順に刷る網版印刷で、黒は最後の版なので
// 他色に切られずシェイプが丸ごと乗る。クイルトはパッチ合成なので、後から貼るパッチの輪郭が既存の
// 黒ブロブを削り「緑の領域で黒がクロップされた」ように見える (撤回で旧内容が戻る箇所で特に出る)。
// → 合成後に黒を版として刷り直す: (1) 下刷りから黒を消す (最近傍の非黒へ吸収) →
//    (2) ソース図案の黒の連結成分を丸ごと貼る。成分単位なので輪郭は実物の黒枝そのもので、途中で切れない。
// 置く位置は「ソースでその成分の周りにあった色」がキャンバス側にもある場所を優先する
// (実物では黒枝は茶や暗部の上に乗るため、無作為に置くと下地との関係が壊れる)。
// nc: 色数 (既定 4)。5 値以上の図案で topLayer を使う場合に周囲色の集計を色数へ合わせる
// turn (P.topTurn): 成分を 90 度回した向きでも刷る (向きが 4 通り → 8 通り)。使える成分が少ないソースで
// 同じ形が同じ向きに並んで見えるのを防ぐ。縞のように向きに意味がある図案と srcAspect には使えない
function applyTopLayer(out, w, h, srcM, SWm, SHm, kmX, kmY, top, targetFrac, seed, wrap, nc=4, turn=false){
  const N4 = [[-1,0],[1,0],[0,-1],[0,1]];
  // --- 1. ソースの黒成分をラベリング (bbox・面積・周囲の代表色つき)
  const lab = new Int32Array(SWm*SHm).fill(-1);
  const comps = [];
  const stack = new Int32Array(SWm*SHm);
  for(let i0=0;i0<SWm*SHm;i0++){
    if(srcM[i0] !== top || lab[i0] >= 0) continue;
    const id = comps.length;
    let sp = 0; stack[sp++] = i0; lab[i0] = id;
    let u0 = SWm, u1 = -1, v0 = SHm, v1 = -1, area = 0;
    const ring = new Int32Array(nc);
    while(sp > 0){
      const i = stack[--sp];
      const u = i % SWm, v = (i / SWm) | 0;
      area++;
      if(u < u0) u0 = u; if(u > u1) u1 = u;
      if(v < v0) v0 = v; if(v > v1) v1 = v;
      for(const [ox,oy] of N4){
        const nu = u+ox, nv = v+oy;
        if(nu<0||nu>=SWm||nv<0||nv>=SHm) continue;
        const i2 = nv*SWm + nu;
        if(srcM[i2] !== top){ if(srcM[i2] < 4) ring[srcM[i2]]++; continue; }   // 周囲の色を集計
        if(lab[i2] >= 0) continue;
        lab[i2] = id; stack[sp++] = i2;
      }
    }
    let rc = 0;
    for(let c=1;c<nc;c++) if(ring[c] > ring[rc]) rc = c;
    comps.push({id, u0, u1, v0, v1, area, ring: rc});
  }
  if(!comps.length) return;
  // --- 2. 刷れる成分を選ぶ。
  // キャンバス上の footprint (半径) と、トーラスで自分自身と重ならない大きさに絞る
  const target = Math.round(targetFrac * w * h);
  const usable = [];
  let wsum = 0;
  for(const c of comps){
    // ソース画像の縁に接する成分はそこで切れている (図案ではなくスキャンの縁) ので使わない。
    // 丸ごと刷ると直線的な断面がそのまま出る
    if(c.u0 === 0 || c.v0 === 0 || c.u1 === SWm-1 || c.v1 === SHm-1) continue;
    const hx = ((c.u1 - c.u0)/2 + 1) / kmX, hy = ((c.v1 - c.v0)/2 + 1) / kmY;
    if(2*hx > 0.9*w || 2*hy > 0.9*h) continue;                 // 大きすぎる枝 (キャンバスに収まらない)
    const canvasArea = c.area / (kmX*kmY);
    if(canvasArea < 12) continue;                              // 点になる欠片は刷らない
    // 1 枚で目標面積の 6 割を超える成分は使わない (残りが素抜けになる)。
    // M81 の黒は bbox 充填率 0.25 程度の枝分かれ形状で、大きい成分ほど画面に広く散るため
    // 面積の上限は緩めでよい (固まりの抑制は密度ペナルティと使用回数の平準化が担う)
    if(canvasArea > target * 0.6) continue;
    wsum += canvasArea;
    usable.push({c, hx, hy, canvasArea, acc: wsum, used: 0});
  }
  // 1 つも残らないとき (大きな塊しか無い wz93 の低スケール・横長キャンバス) は、上の 2 つの上限を緩めて選び直す。
  // 刷るものが無いまま下刷りの黒だけ消すと、黒が丸ごと失われるため。
  //   - はみ出しは許す: トーラス上で成分が自分自身と重なっても同じ色なので、断面は出ない
  //   - 最小の成分でも目標面積を超えるなら、黒の版だけを目標に収まる大きさまで縮める
  //     (パッチ合成の黒を残す案は、塊が継ぎ目で切れるうえ、面積が 0〜7 割まで振れた)
  if(!usable.length){
    const whole = comps.filter(c => !(c.u0 === 0 || c.v0 === 0 || c.u1 === SWm-1 || c.v1 === SHm-1));
    if(!whole.length) return;
    const zoom = Math.sqrt(Math.max(1, Math.min(...whole.map(c => c.area)) / (kmX*kmY) / target));
    kmX *= zoom; kmY *= zoom;
    for(const c of whole){
      const canvasArea = c.area / (kmX*kmY);
      if(canvasArea > target * 1.6) continue;                  // 下の抽選が許す行き過ぎと同じ
      wsum += canvasArea;
      usable.push({c, hx: ((c.u1 - c.u0)/2 + 1) / kmX, hy: ((c.v1 - c.v0)/2 + 1) / kmY, canvasArea, acc: wsum, used: 0});
    }
  }
  // --- 3. 下刷り: 黒を消して周囲の色で埋める。
  // 「最近傍の色を BFS で伝播」だと細い黒枝が回廊になり、遠くの色が領域の内部へ幅 1〜2px の筋として
  // 引き込まれる (平行に走る細線として見える。実際にユーザー指摘で出た)。
  // → 8 近傍の多数決で 1 層ずつ膨張させる。回廊の壁は領域自身の色なので多数決では筋が生き残らない。
  // 各スイープの結果はまとめて反映し、走査順に依存しない (決定性の維持)
  const idx = (x, y) => {
    if(wrap) return wrapI(y, h)*w + wrapI(x, w);
    if(x<0||x>=w||y<0||y>=h) return -1;
    return y*w + x;
  };
  const N8 = [[-1,-1],[0,-1],[1,-1],[-1,0],[1,0],[-1,1],[0,1],[1,1]];
  const fill = new Int32Array(w*h);
  for(let guard=0; guard<64; guard++){
    let ft = 0;
    const cnt = new Int32Array(nc);
    for(let y=0;y<h;y++){
      for(let x=0;x<w;x++){
        const i = y*w + x;
        if(out[i] !== top) continue;
        cnt[0]=cnt[1]=cnt[2]=cnt[3]=0;
        let n = 0;
        for(const [ox,oy] of N8){
          const i2 = idx(x+ox, y+oy);
          if(i2 < 0) continue;
          const v = out[i2];
          if(v === top || v > 3) continue;
          cnt[v]++; n++;
        }
        if(!n) continue;
        let b = 0;
        for(let c=1;c<nc;c++) if(cnt[c] > cnt[b]) b = c;   // 同数タイは小さい色番号
        fill[ft++] = i | (b << 28);                        // 反映はスイープ後 (順序依存を避ける)
      }
    }
    if(!ft) break;
    for(let k=0;k<ft;k++) out[fill[k] & 0x0fffffff] = fill[k] >>> 28;
  }
  // --- 4. 黒成分を丸ごと刷る。面積比が目標に達するまで
  const rng = mulberry32(seed ^ 0x51ed);
  let painted = 0;
  for(let i=0;i<w*h;i++) if(out[i] === top) painted++;
  // 黒の分布を粗い格子で数え、密な場所への重ね置きを避ける (実物の黒は画面全体に散る)
  const GC = 8, dens = new Int32Array(GC*GC);
  const densAt = (x, y) => dens[Math.min(GC-1, (y*GC/h)|0)*GC + Math.min(GC-1, (x*GC/w)|0)];
  const densAdd = (x, y) => { dens[Math.min(GC-1, (y*GC/h)|0)*GC + Math.min(GC-1, (x*GC/w)|0)]++; };
  const cellArea = (w*h)/(GC*GC);
  const stampAt = (e, cx, cy, mx, my, sw, apply, step) => {
    const {c} = e;
    const hx = sw ? e.hy : e.hx, hy = sw ? e.hx : e.hy;
    const uc = (c.u0 + c.u1)/2, vc = (c.v0 + c.v1)/2;
    let hit = 0, over = 0, ringN = 0, ringOk = 0;
    for(let dy=-Math.ceil(hy); dy<=Math.ceil(hy); dy+=step){
      if(!sw && (vc + my*dy*kmY < 0 || vc + my*dy*kmY > SHm-1)) continue;
      for(let dx=-Math.ceil(hx); dx<=Math.ceil(hx); dx+=step){
        const u = uc + mx*(sw ? dy : dx)*kmX, v = vc + my*(sw ? dx : dy)*kmY;
        if(u < 0 || u > SWm-1 || v < 0 || v > SHm-1) continue;
        const si = ((v|0)*SWm + (u|0));
        const i = idx(Math.round(cx+dx), Math.round(cy+dy));
        if(i < 0) continue;
        if(lab[si] === c.id){
          hit++;
          if(out[i] === top) over++;                                  // 既に黒 = 重ね置き
          if(apply && out[i] !== top){ out[i] = top; painted++; densAdd(i % w, (i / w) | 0); }
        }else if(srcM[si] !== top){
          // 成分の周囲: ソースでの周囲色とキャンバスの下地が一致するほど良い置き場所
          ringN++; if(out[i] === c.ring) ringOk++;
        }
      }
    }
    return {hit, over, ringMatch: ringN ? ringOk/ringN : 0};
  };
  // 成分は「丸ごと貼る」ので面積の粒度が粗い (最大の成分は目標面積の半分ある)。
  // 目標との差が最小成分の 4 割を切ったら打ち切る = 行き過ぎと不足のどちらにも寄らない止め方
  let minArea = Infinity, minE = usable[0];
  for(const e of usable) if(e.canvasArea < minArea){ minArea = e.canvasArea; minE = e; }
  for(let attempt=0; attempt<4000 && painted < target - minArea*0.4; attempt++){
    // 成分は面積で重み付け抽選 (ソース図案と同じ大きさ分布になる)。
    // ただし残り面積を大きく超える成分は避ける (目標比の行き過ぎ防止)。8 回引き直して駄目なら最小成分
    let e = null;
    const remain = target - painted;
    for(let t=0;t<8;t++){
      const r = rng() * wsum;
      let lo = 0, hi = usable.length-1;
      while(lo < hi){ const mid = (lo+hi)>>1; if(usable[mid].acc < r) lo = mid+1; else hi = mid; }
      const cand = usable[lo];
      if(cand.canvasArea > remain * 1.6) continue;
      // 同じ成分の反復はタイルで目立つので、収まる候補のうち使用回数が最小のものを採る
      if(e === null || cand.used < e.used) e = cand;
    }
    if(e === null) e = minE;
    e.used++;
    // 置き場所は 10 候補から選ぶ (走査は 3px 間隔の粗サンプル)。
    // 下地がソースでの周囲色と一致するほど良く、既存の黒との重なり・その区画の黒密度は減点
    // (減点が無いと下地一致の良い場所へ集中し、黒が一箇所に固まって残りが素抜けになる)
    let bx = 0, by = 0, bmx = 1, bmy = 1, bsw = false, bs = -Infinity;
    for(let cand=0; cand<10; cand++){
      const cx = randRange(rng, 0, w), cy = randRange(rng, 0, h);
      const mx = rng()<0.5 ? -1 : 1, my = rng()<0.5 ? -1 : 1;
      // turn なしでは rng を消費しない (既存プリセットの出力を変えない)。回すと幅と高さが入れ替わるので、
      // 非正方キャンバスで短辺を超える成分は回さない。rng() を先に評価して消費列は向きによらず揃える
      const sw = turn && rng()<0.5 && 2*e.hx <= 0.9*h && 2*e.hy <= 0.9*w;
      const r2 = stampAt(e, cx, cy, mx, my, sw, false, 3);
      const s = r2.ringMatch
        - 1.6 * (r2.hit ? r2.over/r2.hit : 1)
        - 2.5 * Math.min(1.5, densAt(cx, cy) / (cellArea * targetFrac));
      if(s > bs){ bs = s; bx = cx; by = cy; bmx = mx; bmy = my; bsw = sw; }
    }
    stampAt(e, bx, by, bmx, bmy, bsw, true, 1);
  }
}
// セル格子上のクイルト (P.cells): ソースの 1 値を図案の 1 セルとし、合成もセル格子の上で行ってから
// 最近傍で実寸に広げる。意図: ABU のようなピクセル迷彩は輪郭がすべて縦横の階段で、実寸で合成すると
// 端数の参照位置とパッチの輪郭がセルの途中を通り、階段の幅が不揃いになって欠けたセルが残る。
// 格子の上なら継ぎ目もセルの境目にしか通らない。grid を返すので SVG も同じ図形になる。
// P.cells = scale 1 で横幅に入るセル数。
const CELLS_MAX = 512;    // 横のセル数の上限。これを超える scale ではソースを間引いて参照する
const CELLS_EDGE = 768;   // 格子を決める基準の長辺。src/lib/generate.ts の PREVIEW_EDGE と同じ値にする
// 横 gw / 縦 gh のセル数。書き出しの画素数から直接決めると、プレビュー寸法の丸めだけで gh が 1 行ずれ、
// パッチの配置がすべて変わる。そこで src/lib/generate.ts の previewSize と同じ式で長辺を CELLS_EDGE に縮め、
// その寸法から決める。1 セル 1px の下限もこの寸法で見るので、縦長で gw が抑えられる scale でも一致する。
// アプリは基準寸法 (opt.ref) を渡すので常に揃う。渡さない呼び出し (tools/render.mjs など) では、長辺が CELLS_EDGE 未満の画像や、
// 縮小を重ねて縦横比が丸め 1 回分ずれた画像どうしで、1 セルずれて別の絵になることがある
export function cellGrid(w, h, scale, P){
  const s = Math.min(1, CELLS_EDGE / Math.max(w, h));
  const cw = Math.max(1, Math.round(w*s)), ch = Math.max(1, Math.round(h*s));
  const gw = Math.min(cw, CELLS_MAX, Math.max(8, Math.round(P.cells * scale)));
  return {gw, gh: Math.min(ch, Math.max(4, Math.round(gw*ch/cw)))};
}
function quiltOnCells(w, h, seed, scale, P, opt){
  const { rw, rh } = refSize(w, h, opt), {gw, gh} = cellGrid(rw, rh, scale, P);
  const k = Math.max(1, P.cells * scale / gw);   // 1 セルが参照するソースのセル数
  const {index: cell} = genQuilt(gw, gh, seed, 1, {
    ...P, cells: 0, organic: false, cellSrc: 0,
    kBase: k > 1.02 ? k * gw / 512 : gw / 512,   // 丸めの端数は捨て、1 セル = 1 値で参照する
    fragFloor: (P.fragCells ?? 1) * (512/gw)**2,
    dense: true,
  }, {...opt, baseMax: Infinity, ref: undefined});
  const index = new Uint8Array(w*h);
  for(let y=0;y<h;y++){
    const gy = Math.floor(y * gh / h) * gw;
    for(let x=0;x<w;x++) index[y*w + x] = cell[gy + Math.floor(x * gw / w)];
  }
  return {type:'digital', w, h, index, grid:{gw, gh, cellPx: w/gw, cellColor: cell}};
}
export function genQuilt(w, h, seed, scale, P, opt={}){
  if(P.cells) return quiltOnCells(w, h, seed, scale, P, opt);
  // 走査の間引き。セル格子は 128×128 程度しかないので、実寸向けの間隔では色比も継ぎ目も測れない
  const statStep = P.dense ? Math.max(7, ((w*h) >> 12) | 1) : 997, scanMin = P.dense ? 1 : 2, scanDiv = P.dense ? 16 : 32;
  const wrap = opt.tileable !== false;   // キャンバスをトーラスとして扱う (シームレスタイル)
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  // 多段解像度 (v17): ソース図案は 800px 程度なので、長辺 baseMax を超える出力は
  // 縮小キャンバスで形状を決めてから index を拡大し、平滑化・欠片除去だけ実寸で行う。
  // 情報量は同じ (どちらも同じソース px を nearest 参照する) で、パッチ探索コストが 1/f² になる。
  const fullW = w, fullH = h;
  const baseMax = opt.baseMax ?? 1024;
  // 基準寸法 (opt.ref) があれば、それが形状を決めるキャンバスになる (baseMax より優先)
  const ref = refSize(w, h, opt), scaled = ref.kx !== 1 || ref.ky !== 1;
  const f = opt.ref ? ref.kx : Math.max(w, h) > baseMax ? Math.max(w, h) / baseMax : 1;
  // 縮小キャンバスの各辺は 64 以上、ただし実寸を超えない (極端なアスペクトで拡大ループが縮小になるのを防ぐ)
  if(opt.ref){ w = ref.rw; h = ref.rh; }
  else if(f > 1){ w = Math.min(fullW, Math.max(64, Math.round(fullW / f))); h = Math.min(fullH, Math.max(64, Math.round(fullH / f))); }
  const load = SRCS[P.src];
  if(!load) throw new Error(`source map '${P.src}' not registered: call registerSources() first`);
  const SRC = load();
  const srcMap = SRC.map, SW = SRC.W, SH = SRC.H;
  // ブロブマスク・パッチ合成: 有機輪郭のパッチを実物ソースから貼り重ねる。
  // 矩形グリッド/直線シームが構造的に存在しない (Graphcut Textures の簡略版)
  const src = srcMap, rng = mulberry32(seed ^ 0x77a1);
  // 色数 (ソース図案の値域)。P.frac の要素数を正本にする。
  // 既存プリセットは全て 4 要素なので NC = 4 で従来と同じ経路を通る (出力はビット一致)。
  // Auscam のように 5 値の図案では、面積比フィードバック・多数決ミップ・平滑化・欠片除去の
  // すべてが NC 色を数えないと、値 4 が「未塗布」や「集計対象外」に落ちて静かに消える
  const NC = P.frac.length;
  const k = (P.kBase ?? 0.95) * (512/w) * scale;           // target px → src px
  // 多数決ミップマップ: 縮小サンプリング時のエイリアス(市松ノイズ)防止
  let srcM = src, SWm = SW, SHm = SH, km = k;
  while(km > 1.4 && SWm > 64){
    const nw = SWm>>1, nh = SHm>>1;
    const d = new Uint8Array(nw*nh);
    const cntC = new Int32Array(NC);
    for(let y=0;y<nh;y++){
      for(let x=0;x<nw;x++){
        cntC.fill(0);
        cntC[srcM[(2*y)*SWm+2*x]]++; cntC[srcM[(2*y)*SWm+2*x+1]]++;
        cntC[srcM[(2*y+1)*SWm+2*x]]++; cntC[srcM[(2*y+1)*SWm+2*x+1]]++;
        let v = srcM[(2*y)*SWm+2*x];   // 同数タイは左上優先
        for(let c=0;c<NC;c++) if(cntC[c] > cntC[v]) v = c;
        d[y*nw+x] = v;
      }
    }
    srcM = d; SWm = nw; SHm = nh; km /= 2;
  }
  // ソース参照の異方サンプリング (P.srcAspect、既定 1 = 等方)。
  // 意図: CCE (フランス) は M81 の図案を横方向に伸ばした派生で、ブロブが横長になる。
  // 同じソースを x 方向だけ粗く参照すれば (kmX = km/a)、キャンバス上では横に伸びた
  // シェイプになる。y は M81 と同一レートに保つ = 「M81 を横に伸ばしただけ」の関係。
  // 面積保存の √分割 (kmX=km/√a, kmY=km·√a) も試したが、縦が 1/√a に縮んで M81 より
  // 細かい別図案に見えたため採らなかった (docs/01-tech-verification.md「試して捨てた案」)。
  // km 側は縮小方向のみエイリアスを生む (ミップマップの帯 [0.7,1.4]) ので、kmX < km は
  // 追加のエイリアス源にならない。代わりに x 方向の拡大階段が 1/kmX px に広がるため、
  // 後段の平滑化半径は軸別レートの小さい方 (aSm) で決める。
  const sA = P.srcAspect ?? 1;
  const kmX = km / sA, kmY = km;   // 以降 pick / srcIn / srcGet は軸別レートのみを使う
  const out = new Uint8Array(w*h);
  const TARGET_FRAC = P.frac;
  const DIVW = P.divw ?? Array.from({length: NC}, (_, i) => (i === NC-1 ? 2 : 1));
  // ソース参照: パッチ中心相対 + 折返し不要な範囲選択 (鏡映対称アーティファクト防止)
  // span: パッチが参照するソース半径。範囲内に収まる sx,sy を選ぶ
  // P.slopeLock: ソース参照の x 反転と y 反転を連動させる (既定 false = 従来どおり独立)。
  // 意図: タイガーストライプのような縞図案では、実物の縞は全体が同じ向きに傾いている。
  // 反転を独立に振ると mx·my = -1 のパッチだけ縞の傾きが逆転し、隣り合うパッチで縞が
  // 「く」の字に折れて長距離の流れが壊れる (ブロブ図案では傾きに意味がないので問題にならない)。
  // mx·my = +1 に固定すれば傾きの符号が保たれ、反転の多様性 (4 通り中 2 通り) は残る。
  const slopeLock = P.slopeLock === true;
  // P.upright: 上下反転を禁じる (既定 false)。
  // 意図: TAZ 83 の版は縁の櫛歯 (毛羽) が必ず下を向く。上下を返したパッチが混ざると櫛歯が上にも
  // 生え、実物の「垂れ下がる」向きが失われる。左右反転は向きを変えないので残す。
  const pick = (rng2, spanX, spanY) => {
    const fx = Math.min(spanX, (SWm-2)/2), fy = Math.min(spanY, (SHm-2)/2);
    // rng2 の消費順 (sx → sy → mx → my) は変えない。順序を入れ替えると既存プリセットの出力が変わる
    const sx = randRange(rng2, fx, SWm-1-fx), sy = randRange(rng2, fy, SHm-1-fy);
    const mx = rng2()<0.5 ? -1 : 1;
    const my = slopeLock ? mx : (rng2()<0.35 ? -1 : 1);   // 消費列は P.upright でも変えない
    return { sx, sy, mx, my: P.upright === true ? 1 : my, cx: 0, cy: 0 };
  };
  const fl = Math.floor;
  // 完走の参照がソース範囲内か (範囲外は折返し鏡映になるので完走を諦めて撤回する)
  const srcIn = (p, x, y) => {
    const u = p.sx + p.mx * (x - p.cx) * kmX, v = p.sy + p.my * (y - p.cy) * kmY;
    return u >= 0 && u <= SWm-1 && v >= 0 && v <= SHm-1;
  };
  // x,y: canvas 座標。パッチ中心 (p.cx,p.cy) からの相対でソース参照。
  // 列と行は独立に決まるので、走査する側が軸ごとの表を先に作れるよう分けておく
  const srcCol = (p, x) => {
    let u = p.sx + p.mx * (x - p.cx) * kmX;
    if(u < 0) u = -u; if(u > SWm-1) u = 2*(SWm-1) - u;   // 安全折返し (通常は範囲内)
    return u|0;
  };
  const srcRow = (p, y) => {
    let v = p.sy + p.my * (y - p.cy) * kmY;
    if(v < 0) v = -v; if(v > SHm-1) v = 2*(SHm-1) - v;
    return (v|0)*SWm;
  };
  const srcGet = (p, x, y) => srcM[srcRow(p, y) + srcCol(p, x)];
  // rad = bR * (a + b*fbm) の値域 (fbm は 0..1)。丸め誤差のぶんだけ広げる
  const rimOf = (bR, a, b) => ({ aspect: sA, lo: bR*a*(1 - 1e-9), hi: bR*(a+b)*(1 + 1e-9) });
  const srcRef = { map: srcM, col: srcCol, row: srcRow, has: srcIn };
  // 候補の採点で走査する点。マスク (rad) と下地は候補によらないので、採点の前に 1 回だけ求める。
  // 戻り値: 半径の内側にある点の相対座標と半径比 (rr > rb*0.72 なら境界リング)
  const maskOf = (rad, bbInX, bbInY, esX, es) => {
    const m = [];
    for(let dy=-bbInY, j=0;dy<=bbInY;dy+=es, j++){
      for(let dx=-bbInX, i=0;dx<=bbInX;dx+=esX, i++){
        const rr = Math.hypot(dx,dy), rb = rad(dx,dy);
        if(rr < rb) m.push(i, j, rr > rb*0.72 ? 1 : 0);
      }
    }
    return m;
  };
  // マスクの点を中心 (tx,ty) に置く。ring: 塗布済みの下地と比べる点、rest: 色の構成だけを見る点。
  // [列番号, 行番号, 下地の色] / [列番号, 行番号] の並び
  const placeMask = (m, tx, ty, bbInX, bbInY, esX, es, allRing) => {
    const xs = [], ys = [], ring = [], rest = [];
    for(let dx=-bbInX;dx<=bbInX;dx+=esX) xs.push(fl(tx+dx));
    for(let dy=-bbInY;dy<=bbInY;dy+=es) ys.push(fl(ty+dy));
    for(let q=0;q<m.length;q+=3){
      const i = m[q], j = m[q+1];
      const xi = wrap ? wrapI(xs[i], w) : xs[i], yi = wrap ? wrapI(ys[j], h) : ys[j];
      if(xi<0||xi>=w||yi<0||yi>=h) continue;
      const ov = out[yi*w+xi];
      if((allRing || m[q+2]) && ov < NC) ring.push(i, j, ov); else rest.push(i, j);
    }
    return { xs, ys, ring: Int32Array.from(ring), rest: Int32Array.from(rest), us: new Int32Array(xs.length), vs: new Int32Array(ys.length) };
  };
  const aimMask = (M, p) => {
    for(let i=0;i<M.xs.length;i++) M.us[i] = srcCol(p, M.xs[i]);
    for(let j=0;j<M.ys.length;j++) M.vs[j] = srcRow(p, M.ys[j]);
  };
  // ベースは敷かない: 全面をパッチのみで被覆 (未塗布=255)。
  // 高スケール時にベースの折返し鏡映が出る問題を根絶
  out.fill(255);
  const tstate = new Uint8Array(w*h);   // 貼付の訪問管理 (キャンバス座標、共有)
  const oldBuf = new Uint8Array(w*h);   // 撤回用: 塗る直前の値 (共有)
  // シェイプ完走帯 (v18): ブロブ半径をまたいだ同一シェイプは半径比 OUT_HI まで伸ばしてよい。
  // 許容域は 2D fbm の閾値域: 半径比が上がるほど閾値を上げる (外へ向かって痩せる) が、
  // 輪郭はノイズ等高線なので円弧にならない。ノイズの特徴長 L はブロブ半径の 1/3 程度
  // (M81 のシェイプのローブと同じオーダー)
  // シェイプ完走 / 撤回 (v18、pasteBlob 参照)。完走は面積の大きい色 (M81 の緑/茶の地) を優遇する:
  // 塗り足す面積は「新シェイプ ∩ 旧色」で地の色ほど交差が大きく、放置するとサンド比が 0.24 → 0.17 に落ちる。
  // → 現況で目標比を上回っている色は撤回、それ以外は完走 (面積比のフィードバック制御)
  const OUT_HI = 2.2;                                  // 完走を許す半径比の上限 (超えたら撤回)
  const mkAllowExtend = (deficit) => (v) => deficit[v] >= 0.02;   // 目標比を 2% 以上下回る色だけ完走 (閾値 -0.02〜0.02 を比較し最も目標に近い)
  // デジタル系: マスク輪郭をセル格子に量子化 (ソースのセル ≈ P.cellSrc px → キャンバス px)
  // 量子化は正方セル前提なので等方 km のまま。srcAspect との併用は未検証
  // (デジタル系を伸長する場合はここも軸別セルにする必要がある)
  const quant = P.organic === false ? Math.max(1, (P.cellSrc ?? 10) / km) : 0;
  // 2. ブロブパッチ: 有機輪郭 (半径を角度ノイズで変調した星型領域)
  const R = (P.patchR ?? 185) / k;             // パッチ基準半径 (target px)
  // ブロブ半径の上限 (v18): 輪郭 rad(θ) の最大 1.17·bR がキャンバス短辺の半分を超えると、トーラス上で
  // パッチが自分自身と重なり、同じピクセルへ 2 方向から別内容の前線が到達する。両前線の出会う線は
  // パッチ中心の対蹠点を通る直線の切断面になる (旧実装から存在、撤回で旧内容が残るようになり露出が増えた)
  // 異方サンプリング時はパッチも x 方向に sA 倍の楕円になるので、上限は x 側で決まる
  // セル格子 (dense) ではソースの短辺でも抑える。半径がソースの半分に近いと中心を選べる範囲が無くなり、
  // 大きいパッチがどれもソースの真ん中 (ABU では淡色の扇) を写す
  const bRcap = Math.min(0.42 * Math.min(w / sA, h), P.dense ? 0.32 * Math.min(SWm, SHm) / km : Infinity);
  const Rn = Math.min(R, bRcap);               // 被覆枚数の見積りに使う代表半径 (y 半径)
  // パッチ枚数は「面積被覆 2.2 倍」ではなく「枚数」を等方時と揃える: 楕円化で 1 枚の面積が sA 倍に
  // なるため面積基準だと枚数が 1/sA に減り、色比フィードバック (deficit) の反復回数が足りずシード間の
  // 面積比の振れが大きくなる (512px で 9 枚 → 6 枚)
  const nPatch = Math.ceil(2.2 * (w*h) / (Math.PI*Rn*Rn));
  // P.spread (既定 0): ソースの同じ場所ばかり使う候補を減点する重み。
  // 意図: ABU のソースは 1 リピートに満たず、目立つ図形 (縦の幹と扇) が数個しか無い。境界の合いやすさだけで
  // 選ぶと同じ幹が 1 画面に何度も並ぶ。使った中心からの近さの合計を、一様に使ったときの値で割って比べる。
  // 高 scale ではパッチが 1 万枚を超えるので、直近 64 枚だけを数える
  const spread = P.spread ?? 0, used = [], usedR = Rn * km;
  const usedDens = (sx, sy) => {
    let s = 0;
    const from = Math.max(0, used.length - 128);
    for(let i=from;i<used.length;i+=2) s += Math.max(0, 1 - Math.hypot(sx-used[i], sy-used[i+1])/usedR);
    return s / (1 + (used.length - from)/2 * (Math.PI/3) * usedR*usedR / (SWm*SHm));
  };
  for(let pi=0; pi<nPatch; pi++){
    if(progress) progress(0.75 * pi / nPatch);
    // キャンバス現況の色比 → 不足色をパッチ選択で補う (未塗布は除外)
    const cur = new Int32Array(NC); let cn = 0;
    for(let i=0;i<w*h;i+=statStep){ if(out[i]<NC){ cur[out[i]]++; cn++; } }
    const deficit = cn ? TARGET_FRAC.map((t,ci)=> t - cur[ci]/cn) : TARGET_FRAC.map(()=>0);
    const bSeed = (seed ^ 0x3d1) + pi*37;
    // 25% は「マクロパッチ」: 大径 + 多様性緩和 → 実物にある大判の平坦掃引領域
    const isMacro = rng() < 0.25;
    const bR = Math.min(bRcap, R * (isMacro ? randRange(rng, 1.6, 2.1) : randRange(rng, 0.7, 1.3)));
    const divWeight = isMacro ? 0.35 : 1.2;
    // パッチ中心は最大3回抽選: 境界リング誤差が低い(=貼っても境界線が出ない)場所を探す
    let cx = 0, cy = 0;
    // 境界半径 r(θ) = bR * (0.62 + 0.55 * fbm(周期θ))
    // (v18 で高周波ローブ化を試したが、隣接パッチの輪郭が小半径で交差して細い C 字帯が増えたため据え置き)
    // 異方サンプリング (srcAspect) では x を sA 倍に伸ばした楕円にする。
    // 意図: ソース図案の特徴だけが x 方向に sA 倍広くなると「特徴 / パッチ」の比が x だけ崩れ、
    // パッチがほぼ単色になる確率が上がる。単色パッチのシェイプ輪郭 = ブロブ半径そのものなので、
    // 滑らかな弧が境界としてそのまま露出する (v18 で潰した半円状の切れ目と同じ見え方)。
    // パッチも同率で伸ばせば両軸で M81 と同じ幾何比に戻り、1 パッチが参照するソース面積も M81 と同じになる
    const rad = sA === 1
      ? (dx, dy) => {
          const th = Math.atan2(dy, dx);
          return bR * (0.62 + 0.55 * fbm(Math.cos(th)*1.4+7, Math.sin(th)*1.4+7, bSeed, 2, 2, .5));
        }
      : (dx, dy) => {
          // 正規化空間 (x/sA, y) の単位円をノイズで変調し、方向 (dx,dy) 上の交点距離を返す
          const L = Math.hypot(dx, dy) || 1, ux = dx/L/sA, uy = dy/L, un = Math.hypot(ux, uy);
          const th = Math.atan2(uy, ux);
          return bR * (0.62 + 0.55 * fbm(Math.cos(th)*1.4+7, Math.sin(th)*1.4+7, bSeed, 2, 2, .5)) / un;
        };
    const bbInY = Math.ceil(bR * 1.2);              // 内側半径を覆う箱 (rad の最大値 ≈ 1.17 bR)
    const bbInX = sA === 1 ? bbInY : Math.ceil(bR * 1.2 * sA);
    const bbY = Math.ceil(bbInY * OUT_HI);          // 完走まで含む成長範囲
    const bbX = sA === 1 ? bbY : Math.ceil(bbInX * OUT_HI);
    // 候補: 境界リング上の不一致(重み大) + 内部の色多様性。
    // リング誤差が高止まりなら中心を再抽選 (境界線の露出防止)
    const es = Math.max(scanMin, (bbInY/scanDiv)|0);   // 走査は内側半径の箱 (bb は完走帯込みで大きい)
    const esX = sA === 1 ? es : Math.max(scanMin, (bbInX/scanDiv)|0);
    let best = null, bestScore = Infinity, bestRing = Infinity;
    const mask = maskOf(rad, bbInX, bbInY, esX, es), hist = new Int32Array(NC);
    const nAttempt = P.organic !== false || P.dense ? 3 : 2;
    const nCand = P.dense ? 90 : P.organic !== false ? 60 : 36;
    for(let attempt=0; attempt<nAttempt; attempt++){
      const tx = randRange(rng, 0, w), ty = randRange(rng, 0, h);
      let aBest = null, aScore = Infinity, aRing = Infinity;
      const M = placeMask(mask, tx, ty, bbInX, bbInY, esX, es, false);
      const { ring: rp, rest, us, vs } = M, cnt = rp.length/3, hn = cnt + rest.length/2;
      for(let c=0;c<nCand;c++){
        const p = pick(rng, bbInX*kmX, bbInY*kmY);
        p.cx = tx; p.cy = ty;
        aimMask(M, p);
        let err = 0;
        hist.fill(0);
        let lost = false;   // 境界リングの誤差だけで現在の最良を超えたら、残りを数えずに落とす (div は 0 以上)
        for(let q=0;q<rp.length;q+=3){
          const v = srcM[vs[rp[q+1]] + us[rp[q]]];
          if(rp[q+2] !== v && (++err)/cnt * 2.6 >= aScore){ lost = true; break; }
          hist[v]++;
        }
        if(lost) continue;
        for(let q=0;q<rest.length;q+=2) hist[srcM[vs[rest[q+1]] + us[rest[q]]]]++;
        const ring = cnt ? err/cnt : 0;
        let div = 0;
        for(let ci=0;ci<NC;ci++){
          const want = Math.max(0, TARGET_FRAC[ci]*0.55 + deficit[ci]*1.5);
          div += DIVW[ci] * Math.max(0, want - hist[ci]/Math.max(1,hn));
        }
        let score = ring * 2.6 + div * divWeight;
        if(spread) score += spread * usedDens(p.sx, p.sy);
        if(score < aScore){ aScore = score; aBest = p; aRing = ring; }
      }
      if(aScore < bestScore){ bestScore = aScore; best = aBest; bestRing = aRing; cx = best.cx; cy = best.cy; }
      if(bestRing < 0.30) break;
    }
    if(spread) used.push(best.sx, best.sy);
    // 貼り付け: 領域成長型シーム。コア(0.55R)は無条件、
    // 外側は「旧と一致」or「新シェイプ自身の連続」だけ塗り広げる →
    // 遷移が必ず実シェイプの輪郭上に乗り、切断面が出ない
    pasteBlob(out, w, h, best, cx, cy, bbInX, bbInY, bbX, bbY, rad, rimOf(bR, 0.62, 0.55), OUT_HI, mkAllowExtend(deficit), srcRef, wrap, tstate, oldBuf, quant);
  }
  // 未塗布セルが残っていれば、その位置を中心に追加パッチで埋める。
  // 反復上限は暴走防止の安全弁で、未塗布が尽きれば即終了する (既存スケールは 300 回未満で終わる)。
  // 高スケールではパッチが小さく穴の数が scale² で増えるため固定 300 では足りない
  // (aor1 の scale 10・512px で約 1000 回必要。不足すると 255 が残り toRGBA が落ちる)。
  // 毎回中心セルは必ず埋まる (下の無条件充填) ので画素数で必ず止まる。上限は画素数 / 64。
  let guard = 0;
  // セル格子 (dense) は画素が少なくパッチも数セルしか無いので、画素数そのものを上限にする
  const guardMax = P.dense ? w*h : Math.max(300, (w*h) >> 6);
  while(guard++ < guardMax){
    let hole = -1;
    for(let i=0;i<w*h;i+=331){ if(out[i]===255){ hole = i; break; } }
    if(hole < 0){
      hole = out.indexOf(255);
      if(hole < 0) break;
    }
    const hx = hole % w, hy = (hole / w) | 0;
    const bSeed = (seed ^ 0x7f3) + guard*53;
    const bR = Math.min(bRcap, R * randRange(rng, 0.9, 1.3));
    const rad2 = sA === 1
      ? (dx, dy) => {
          const th = Math.atan2(dy, dx);
          return bR * (0.7 + 0.5 * fbm(Math.cos(th)*1.4+7, Math.sin(th)*1.4+7, bSeed, 2, 2, .5));
        }
      : (dx, dy) => {   // 通常パッチと同じ楕円 (x を sA 倍)
          const L = Math.hypot(dx, dy) || 1, ux = dx/L/sA, uy = dy/L, un = Math.hypot(ux, uy);
          const th = Math.atan2(uy, ux);
          return bR * (0.7 + 0.5 * fbm(Math.cos(th)*1.4+7, Math.sin(th)*1.4+7, bSeed, 2, 2, .5)) / un;
        };
    const cur2 = new Int32Array(NC); let cn2 = 0;
    for(let i=0;i<w*h;i+=statStep){ if(out[i]<NC){ cur2[out[i]]++; cn2++; } }
    const allow2 = mkAllowExtend(cn2 ? TARGET_FRAC.map((t,ci)=> t - cur2[ci]/cn2) : TARGET_FRAC.map(()=>0));
    const bbInY = Math.ceil(bR * 1.3);
    const bbInX = sA === 1 ? bbInY : Math.ceil(bR * 1.3 * sA);
    const bbY = Math.ceil(bbInY * OUT_HI);
    const bbX = sA === 1 ? bbY : Math.ceil(bbInX * OUT_HI);
    // 通常パッチ同様: 境界リング一致で候補選択 → 領域成長型で貼付
    let hp = null, hs = Infinity;
    const es = Math.max(scanMin, (bbInY/24)|0);
    const esX = sA === 1 ? es : Math.max(scanMin, (bbInX/24)|0);
    const M = placeMask(maskOf(rad2, bbInX, bbInY, esX, es), hx, hy, bbInX, bbInY, esX, es, true);
    const { ring: rp, us, vs } = M, cnt = rp.length/3;
    for(let c=0;c<30;c++){
      const p = pick(rng, bbInX*kmX, bbInY*kmY);
      p.cx = hx; p.cy = hy;
      aimMask(M, p);
      let err = 0;
      for(let q=0;q<rp.length;q+=3){
        if(rp[q+2] !== srcM[vs[rp[q+1]] + us[rp[q]]] && (++err)/cnt >= hs) break;   // 最良を下回れないと分かれば打ち切る
      }
      const sc = cnt ? err/cnt : rng()*0.01;
      if(sc < hs){ hs = sc; hp = p; }
    }
    pasteBlob(out, w, h, hp, hx, hy, bbInX, bbInY, bbX, bbY, rad2, rimOf(bR, 0.7, 0.5), OUT_HI, allow2, srcRef, wrap, tstate, oldBuf, quant);
    // 成長で埋まらなかった未塗布セルは無条件で充填 (取り残し防止)
    for(let dy=-bbInY;dy<=bbInY;dy++){
      const y = fl(hy+dy), yi = wrap ? wrapI(y, h) : y;
      if(yi<0||yi>=h) continue;
      for(let dx=-bbInX;dx<=bbInX;dx++){
        const x = fl(hx+dx), xi = wrap ? wrapI(x, w) : x;
        if(xi<0||xi>=w) continue;
        if(out[yi*w+xi]===255 && Math.hypot(dx,dy) < rad2(dx,dy)) out[yi*w+xi] = srcGet(hp, x, y);
      }
    }
  }
  // 最上層の版を刷り直す (黒がパッチ輪郭に切られる問題。applyTopLayer のコメント参照)
  if(P.topLayer != null){
    applyTopLayer(out, w, h, srcM, SWm, SHm, kmX, kmY, P.topLayer, TARGET_FRAC[P.topLayer], seed, wrap, NC, P.topTurn === true);
  }
  if(progress) progress(0.8);
  let sm = out;
  // 細部保護マスク (v34) は「実寸への拡大より前」に作る。拡大は nearest なので、
  // 拡大後に作ると輪郭に生じた階段 (幅数 px・長さ十数 px の凸部) まで「細長い構造」と
  // 誤認して保護してしまい、後段の階段除去が効かなくなる (2048px で輪郭が総ギザになった)。
  // ベースキャンバスには階段が存在しないので、ここで作れば実物由来の細部だけが残る
  // P.fineDetail: 実物図案が幅 1〜2px の線を持つ図案 (ストローク系) でだけ有効にする。
  // ブロブ図案 (M81 / DCU / DPM など) には守るべき細線が無く、代わりにパッチ継ぎ目の削れカス
  // (幅 2〜3px・長さ 10〜30px の筋) が「細くて長い構造」に一致してしまうため、保護すると
  // 実物に無い線状の点々が散る (2048px の M81 で 0 個 → 9 個。ユーザー報告で判明)
  const baseProtect = (P.organic !== false && P.fineDetail === true)
    ? thinLineMask(out, w, h, (w/512)/scale, wrap) : null;
  let protect = baseProtect;
  // 実寸への拡大 (nearest)。拡大後の階段幅は 1/kFull px
  let kFull = k;
  if(opt.ref ? scaled : f > 1){
    const big = new Uint8Array(fullW * fullH);
    const bigP = protect ? new Uint8Array(fullW * fullH) : null;
    const colOf = new Int32Array(fullW);
    for(let x=0;x<fullW;x++) colOf[x] = Math.min(w-1, (x * w / fullW) | 0);
    for(let y=0;y<fullH;y++){
      const sy = Math.min(h-1, (y * h / fullH) | 0) * w;
      for(let x=0;x<fullW;x++){
        const si = sy + colOf[x];
        big[y*fullW + x] = out[si];
        if(bigP) bigP[y*fullW + x] = protect[si];   // マスクも index と同じ nearest で拡大する
      }
    }
    sm = big; protect = bigP; w = fullW; h = fullH; kFull = k / f;
  }
  // 平滑化と欠片除去。kFull: 渡した図の 1px が参照するソース px
  const settle = (sm, w, h, kFull, protect) => {
    if(P.organic !== false){
      // 有機系: nearest サンプリング起因のギザ除去 (必要最小限)
      let smoothR = 0;
      // 異方サンプリング時の階段幅は軸別レートの小さい方で決まる (srcAspect=1 なら kFull と同値)
      const kFullMin = kFull / sA;
      // 縮小側は kFull（正規化しない）で判定: srcAspect>1 で軸別レートが分岐しても
      // 大きい方 (kmY=km=kFullと同スケール) がエイリアス発生源のため、正規化すると閾値が甘くなる
      if(kFull > 1.05) smoothR = Math.max(1, Math.round(1.2*(w/512)));       // 縮小: エイリアス除去
      // 拡大: 階段除去。階段幅は 1/k px なので半径は 1/k に比例させる
      // (v16 以前は ×(w/512) が掛かり二重スケールで 4096px で半径 54 → 数分かかった)
      else if(kFullMin < 0.95) smoothR = Math.max(1, Math.round(1.2/kFullMin));
      // 平滑化での細部保護は「縮小サンプリング (kFull > 1.05)」のときだけ効かせる。
      //   縮小域: 実物の細部は canvas 上で 1px 前後まで痩せており、多数決に潰される → 保護が要る
      //   拡大域 (kFull < 0.95): ソース 1px が canvas 1/k px に広がるため、階段の畝も
      //     「細くて長い構造」と同じ形になり、マスクでは細部と区別できない。この域では細部の幅も
      //     1/k px あって多数決では消えない (半径 1.2/k の窓に対し帯幅 2/k) ので、保護しないほうが
      //     正しい。保護すると階段除去が止まり、2048px 出力の輪郭が総ギザになる
      // 欠片除去と 1px 筋除去は両域でマスクを尊重する (どちらもサイズだけで判定する段なので、
      // 階段の畝は大きな成分の一部として扱われ、誤保護の害が出ない)
      if(smoothR) sm = modeFilter(sm, w, h, smoothR, 1, NC, wrap, kFull > 1.05 ? protect : null);
      if(progress) progress(0.92);
      // 微小フラグメント除去 (画面上で点に見えるサイズの絶対下限つき)
      // P.fragK (既定 1): 下限の倍率。ベジェタートのように径 8px 前後の丸い飛沫が設計として散る図案では、
      // 既定の下限だと飛沫が全部消える。thinLineMask は細長い形しか守らないので、下限のほうを下げる
      const minFrag = Math.round((P.fragK ?? 1) * Math.max(70 * (w/512)*(w/512),
                                          110 * (w/512)*(w/512) / (scale*scale)));
      cleanupFragments(sm, w, h, minFrag, wrap, NC, protect);
      cleanupSlivers(sm, w, h, wrap, protect);   // 幅 1px の筋 (輪郭交差の残り) を除去
    }else{
      // デジタル系: ピクセル輪郭を保持。サブセルの欠片だけ除去
      cleanupFragments(sm, w, h, Math.round((P.fragFloor ?? 14) * (w/512)*(w/512)), wrap, NC);
    }
    return sm;
  };
  sm = settle(sm, w, h, kFull, protect);
  // 小石層 (DBDU のチョコチップ): 平滑化・欠片除去の「後」に実寸で置く。
  // 先に置くと (1) 多数決ミップで消える (2) 領域成長シームに途中で切られる
  // (3) minFrag (512px で 70〜224px 相当) の欠片除去に丸ごと食われる ため、
  // 1〜2px の黒縁を持つ数 px の斑点はこの位置でしか成立しない。
  // 置けるかどうかは基準寸法の図 (= プレビューの後処理まで済んだブロブ層) で判定する
  if(P.chips){
    const [bw, bh] = opt.ref ? [ref.rw, ref.rh] : [w, h];
    const blob = opt.ref && scaled ? settle(out.slice(), bw, bh, k, baseProtect) : sm.slice();
    applyChips(sm, w, h, seed, (bw/512)/scale, P.chips, wrap, {index: blob, w: bw, h: bh});
  }
  // 値の統合 (P.remap): 多色図案を少ない色数で刷った派生迷彩 (DDPM = DPM の 4 版を 2 色で刷ったもの) を、
  // 元図案のソースで合成してから index を写像する。合成を 4 値で行うのは、2 値ソースだと
  // 同色どうしの継ぎ目にコストが無くパッチ輪郭が直線の切断面としてそのまま出るため
  // (実測: DDPM の 2 値ソースでは kBase / patchR を変えても矩形の切り口が残った)。
  // 統合される色どうしの境界は写像で消えるので、残る輪郭は 4 値で整合の取れた継ぎ目だけになる
  if(P.remap) for(let i=0;i<sm.length;i++) sm[i] = P.remap[sm[i]];
  if(progress) progress(1);
  return {type:'organic', w, h, index: sm};
}
/* ================= 小石層 (チョコレートチップ) =================
   実物 DBDU の識別点は「ブロブ層の内部に散る、黒フチ付きの白い小石」。
   ブロブ層 (クイルト) では再現できないので、後処理後の index に直接描く。
   配置はジッタードグリッド: セル幅を w/nx で厳密に割り切り、小石の footprint が
   セル内に収まるようジッタを制限する。これで (a) 隣接セルの小石と構造的に重ならず
   (b) トーラス上で格子が連続し (c) 占有判定・距離場が不要になる。
   すべて座標ハッシュなので走査順に依存せず、同一シード → 同一配置。 */
// 小石 1 個の形。実物の小石は真円でも楕円でもない不定形 (コンマ状・腎臓状) なので
// 半径を角度の低次ハーモニクスで変調する (pasteBlob の rad(θ) と同じ考え方、周期は 2 と 3)。
// 戻り値: (dx,dy) が形の内側なら true
function chipInside(dx, dy, sh){
  const u =  dx*sh.co + dy*sh.si;
  const t = (-dx*sh.si + dy*sh.co) / sh.ar;
  const rr = Math.hypot(u, t);
  if(rr > sh.a * 1.5) return false;
  const an = Math.atan2(t, u);
  const rad = sh.a * (1 + 0.30*Math.sin(2*an + sh.p1) + 0.18*Math.sin(3*an + sh.p2));
  return rr <= rad;
}
// 小石 (白) と黒縁の 2 形を 1 回の走査で塗る。
// 黒縁は白と同形をひとまわり大きくして中心をずらしたもの。実物の黒は小石の全周ではなく
// 片側に寄って三日月状に太く出るので、同心の輪では実物と別物になる。
function drawChip(index, w, h, cx, cy, wh, rimSh, C, wrap){
  const m = Math.ceil(Math.max(wh ? wh.a : 0, rimSh.a) * 1.5 + Math.hypot(rimSh.ox, rimSh.oy)) + 2;
  const ix0 = Math.round(cx), iy0 = Math.round(cy);
  for(let dy=-m; dy<=m; dy++){
    for(let dx=-m; dx<=m; dx++){
      let v = -1;
      if(wh && chipInside(dx, dy, wh)) v = C.v;
      else if(chipInside(dx - rimSh.ox, dy - rimSh.oy, rimSh)) v = C.rimV;
      if(v < 0) continue;
      const x = ix0 + dx, y = iy0 + dy;
      const xi = wrap ? wrapI(x, w) : x, yi = wrap ? wrapI(y, h) : y;
      if(xi < 0 || xi >= w || yi < 0 || yi >= h) continue;   // 非タイル時はクリップ
      index[yi*w + xi] = v;
    }
  }
}
// 小石が置かれる範囲が単一のブロブ色で占められている比率
// (実物の小石はブロブ内部に置かれ、境界を跨がない)
// index にはすでに描いた小石が混ざるので、判定はブロブ層のスナップショット blob に対して行う
// (これで小石同士の重なりを許せる。実物の小石は隣同士がくっついて連なることがある)
// 2px 間隔サンプリング: 小石 (r ≈ 4〜16px) でも走査点は最低十数点確保できる密度で、
// pure 閾値 0.9 の判定を粗く離散化するほどではない (目視検証: seed 1234/777/211025 で境界跨ぎ誤判定なし)
function chipPurity(blob, w, h, cx, cy, r, wrap){
  const index = blob;
  const m = Math.ceil(r);
  const bx = wrap ? wrapI(Math.round(cx), w) : Math.min(w-1, Math.max(0, Math.round(cx)));
  const by = wrap ? wrapI(Math.round(cy), h) : Math.min(h-1, Math.max(0, Math.round(cy)));
  const base = index[by*w + bx];
  let same = 0, n = 0;
  for(let dy=-m; dy<=m; dy+=2){
    for(let dx=-m; dx<=m; dx+=2){
      if(dx*dx + dy*dy > m*m) continue;
      const x = Math.round(cx) + dx, y = Math.round(cy) + dy;
      const xi = wrap ? wrapI(x, w) : x, yi = wrap ? wrapI(y, h) : y;
      if(xi < 0 || xi >= w || yi < 0 || yi >= h) continue;
      n++;
      if(index[yi*w + xi] === base) same++;
    }
  }
  return n ? same/n : 0;
}
// C: {v, rimV, r, rim, spacing, density, pure}。長さの単位は「512px・scale 1.0」基準 px
// (upx で実 px に換算。genQuilt の k と同じ換算なのでブロブと小石の寸法比が scale で保たれる)
// index はこの呼び出し時点で常に実寸 (genQuilt が多段解像度時に sm/w/h を fullW/fullH へ
// 差し替えた「後」に呼ぶ設計、上の呼び出し行を参照)
// blob {index, w, h}: 配置判定用のブロブ層。基準寸法の図を渡すと、小石の格子・大きさ・置ける場所が
// 出力寸法 W×H によらず決まる。upx もその px 単位で、W×H へは描くときだけ拡大する
function applyChips(out, W, H, seed, upx, C, wrap, blob){
  const { w, h } = blob, kx = W/w, ky = H/h;
  const cell = Math.max(6, (C.spacing ?? 30) * upx);
  const nx = Math.max(1, Math.round(w/cell)), ny = Math.max(1, Math.round(h/cell));
  const cw = w/nx, ch = h/ny;                        // 厳密割り切り → 継ぎ目で格子がずれない
  const s = (seed ^ 0x5b1c) | 0;
  const rBase = (C.r ?? 8) * upx;
  const rimF = C.rim ?? 0.42;                        // 黒縁の太さ (小石半径に対する比)
  for(let gy=0; gy<ny; gy++){
    for(let gx=0; gx<nx; gx++){
      if(hash2(gx, gy, s) > (C.density ?? 0.6)) continue;       // 実物は疎密がある
      // 大きさは 0.45〜1.55 倍でばらつく (実物の小石は大小の差が大きい)
      const a = Math.max(1.5, rBase * (0.45 + 1.1*hash2(gx, gy, s+31)));
      const th = 2*Math.PI * hash2(gx, gy, s+41);
      const wh = {
        a, co: Math.cos(th), si: Math.sin(th),
        ar: 0.62 + 0.38*hash2(gx, gy, s+37),                   // 軸比
        p1: 2*Math.PI*hash2(gx, gy, s+43), p2: 2*Math.PI*hash2(gx, gy, s+47),
      };
      // 黒縁: 同じ形をひとまわり大きくし、ランダム方向へ半径の 0.2〜0.5 だけずらす → 三日月
      const oth = 2*Math.PI * hash2(gx, gy, s+53);
      const od = a * (0.20 + 0.30*hash2(gx, gy, s+59));
      const rimSh = {...wh, a: a*(1 + rimF), ox: Math.cos(oth)*od, oy: Math.sin(oth)*od};
      const m = Math.ceil(rimSh.a * 1.5 + od) + 2;
      // ジッタはセル全域。footprint がセルからはみ出して隣の小石と重なるのは許容する
      // (セル内に閉じ込めると格子のリズムが目に見えてしまう。実物の配置は不規則)
      const cx = gx*cw + hash2(gx, gy, s+11) * cw;
      const cy = gy*ch + hash2(gx, gy, s+23) * ch;
      if(chipPurity(blob.index, w, h, cx, cy, m, wrap) < (C.pure ?? 0.9)) continue;
      // 実物には白を伴わない黒だけの斑点も混ざる
      const blackOnly = hash2(gx, gy, s+61) < (C.blackOnly ?? 0.22);
      drawChip(out, W, H, cx*kx, cy*ky, blackOnly ? null : {...wh, a: a*kx},
        {...rimSh, a: rimSh.a*kx, ox: rimSh.ox*kx, oy: rimSh.oy*kx}, C, wrap);
    }
  }
}
// 幅 1px の筋を消す (有機系のみ)。両隣が互いに同色で自分だけ違う画素を隣の色に倒す。
// k ≈ 1 の領域では階段もエイリアスも出ないため多数決フィルタを掛けない設計だが、
// 最上層の版で消した黒枝の跡や、パッチ輪郭の交差でできた 1px の筋だけはそこに残る
// (連結成分としては本体に繋がっているので cleanupFragments では落ちない)。
// デジタル系は 1px セルが図案なので対象外
function cleanupSlivers(index, w, h, wrap=false, protect=null){
  for(let pass=0; pass<2; pass++){
    const src = index.slice();
    for(let y=0;y<h;y++){
      const row = y*w;
      const up = y > 0 ? row-w : wrap ? (h-1)*w : -1, down = y < h-1 ? row+w : wrap ? 0 : -1;   // -1 = 画面外
      for(let x=0;x<w;x++){
        // 細部保護 (v34): 幅 1px でも「線」として伸びているものは実物の刷毛目なので残す
        if(protect && protect[row + x]) continue;
        const v = src[row + x];
        if(wrap || (x > 0 && x < w-1)){
          const l = src[row + (x > 0 ? x-1 : w-1)];
          if(l !== v && l === src[row + (x < w-1 ? x+1 : 0)]){ index[row + x] = l; continue; }
        }
        if(up >= 0 && down >= 0){
          const u = src[up + x];
          if(u !== v && u === src[down + x]) index[row + x] = u;
        }
      }
    }
  }
}
// 面積 < minArea の連結成分を近傍多数色へ併合。nColors は index に現れる色数 (既定 4 = クイルト系)。
// 既定のままだと 5 値図案で cnt[4] が数えられず、5 色目が併合先として選ばれない
// 戻り値: 1 px 以上を書き換えたら true (呼び出し側が不動点ループを打ち切る判定に使う)
function cleanupFragments(index, w, h, minArea, wrap=false, nColors=4, protect=null){
  let changed = false;
  // 同色の横並び (ラン) を単位に連結成分をまとめる。大半を占める大きな成分は画素を列挙せずに済む。
  // 併合は元の index で決まる成分ごとに先頭画素の順で行い、近傍の色は併合ずみの index から数える
  let cap = 1<<16, nr = 0;
  let at = new Int32Array(cap), par = new Int32Array(cap);   // ランの先頭画素 / 親 (成分の代表は番号最小のラン)
  const find = (r) => { while(par[r] !== r) r = par[r] = par[par[r]]; return r; };
  const link = (a, b) => { a = find(a); b = find(b); if(a < b) par[b] = a; else par[a] = b; };
  const rowRun = new Int32Array(h+1);
  // 上下の行で列が重なる同色ランをつなぐ
  const linkRows = (y0, y1) => {
    let a = rowRun[y0], b = rowRun[y1];
    const ea = rowRun[y0+1], eb = rowRun[y1+1], oa = y0*w, ob = y1*w;
    while(a < ea && b < eb){
      if(index[at[a]] === index[at[b]]) link(a, b);
      const xa = a+1 < ea ? at[a+1]-oa : w, xb = b+1 < eb ? at[b+1]-ob : w;
      if(xa <= xb) a++;
      if(xb <= xa) b++;
    }
  };
  for(let y=0;y<h;y++){
    rowRun[y] = nr;
    for(let x=0, i=y*w; x<w; x++, i++){
      if(x > 0 && index[i] === index[i-1]) continue;
      if(nr === cap){
        cap *= 2;
        const a = new Int32Array(cap); a.set(at); at = a;
        const b = new Int32Array(cap); b.set(par); par = b;
      }
      at[nr] = i; par[nr] = nr; nr++;
    }
    rowRun[y+1] = nr;
    if(wrap && index[y*w] === index[y*w + w-1]) link(rowRun[y], nr-1);
    if(y > 0) linkRows(y-1, y);
  }
  if(wrap) linkRows(h-1, 0);
  const end = (r) => r+1 < nr ? at[r+1] : w*h;
  const size = new Int32Array(nr), next = new Int32Array(nr).fill(-1), tail = new Int32Array(nr);
  for(let r=0;r<nr;r++){
    const t = find(r);
    size[t] += end(r) - at[r];
    if(t !== r) next[tail[t]] = r;
    tail[t] = r;
  }
  const cnt = new Int32Array(nColors);
  for(let t=0;t<nr;t++){
    if(par[t] !== t || size[t] >= minArea) continue;
    // 細部保護 (v34): 面積は小さいが「細く長い」画素が過半を占める成分は、実物の毛先・
    // 刷毛目・飛沫なので残す。丸い微小点は protect が立たないので従来どおり併合される
    if(protect){
      let pc = 0;
      for(let r=t;r>=0;r=next[r]) for(let i=at[r];i<end(r);i++) if(protect[i]) pc++;
      if(pc*2 >= size[t]) continue;
    }
    const col = index[at[t]];
    const see = (i) => { if(index[i] !== col) cnt[index[i]]++; };
    cnt.fill(0);
    for(let r=t;r>=0;r=next[r]){
      const a = at[r], b = end(r), y = (a / w) | 0, row = y*w;
      if(a > row) see(a-1); else if(wrap) see(row + w-1);
      if(b < row+w) see(b); else if(wrap) see(row);
      const up = y > 0 ? -w : wrap ? (h-1)*w : 0, down = y < h-1 ? w : wrap ? -(h-1)*w : 0;
      if(up) for(let i=a;i<b;i++) see(i+up);
      if(down) for(let i=a;i<b;i++) see(i+down);
    }
    let best = 0;
    for(let c2=1;c2<nColors;c2++) if(cnt[c2]>cnt[best]) best = c2;
    if(cnt[best]===0) continue;
    for(let r=t;r>=0;r=next[r]) index.fill(best, at[r], end(r));
    changed = true;
  }
  return changed;
}

/* ================= 斑点配置 (フロッグスキン系) =================
   実物構造: 地色の上に、版 (色) ごとに独立した丸い斑点をローラー捺染で刷り重ねたもの。
   同じ版の斑点同士は重ならず、後の版 (暗色) は前の版の上に部分的に乗る。
   ブロブ図案 (M81 系) のように色領域が互いを「切り合う」構造ではないので、
   ソース図案を継ぎ合わせるクイルトではなく、斑点を 1 つずつ置く手続き生成が合う。
   輪郭は極座標の低次高調波で作る解析形状なので、階段・欠片・市松ノイズは構造的に出ない。 */

// 斑点 1 個の輪郭: r(θ) = R·(1 + Σ_k a_k cos(kθ + φ_k)), k = 2..5。
//   a2 = 楕円率 (実物の斑点は 1.3〜2 倍に伸びた豆型が多い)、a3 = 三葉・くびれ (豆型の非対称)、
//   a4 / a5 = 小さな凹凸。高調波は 5 次で止め、輪郭が入り組まない「丸み」を保つ
//   (M81 の枝分かれや陸自 2 型の斑点分岐は作らない。フロッグスキンの識別点は輪郭の単純さ)。
function makeSpot(rng, cx, cy, R, L){
  const a = [0, 0, randRange(rng, L.elong[0], L.elong[1]), randRange(rng, L.lobe[0], L.lobe[1]),
             randRange(rng, 0, L.wobble ?? 0.06), randRange(rng, 0, (L.wobble ?? 0.06) * 0.6)];
  // 長軸の向き: L.orient (rad) が指定されていればその方向 ± L.orientJitter に揃える。
  // 捺染はロール方向に図案が流れるため、実物のブラウン斑は縦長 (布の経方向) に偏る
  const ph = [0, 0, randRange(rng, 0, Math.PI*2), randRange(rng, 0, Math.PI*2),
              randRange(rng, 0, Math.PI*2), randRange(rng, 0, Math.PI*2)];
  if(L.orient !== undefined){
    const j = L.orientJitter ?? 0.5;
    ph[2] = -2 * (L.orient + randRange(rng, -j, j));   // a2 cos(2θ+φ2) は θ = -φ2/2 で最大
  }
  let sum = 0; for(let k=2;k<=5;k++) sum += a[k];
  // 版ずれでぎざついた縁 (L.rough = 振幅): 7〜15 次の高調波を 3 本足す。無指定なら乱数も消費しない
  const rough = [];
  if(L.rough) for(let i=0;i<3;i++){
    const q = {k: randInt(rng, 7, 16), a: randRange(rng, 0.3, 1) * L.rough, ph: randRange(rng, 0, Math.PI*2)};
    rough.push(q); sum += q.a;
  }
  // 角度 LUT: 画素ごとの cos 計算 (4 項) を省く。分割数は輪郭の周長に比例させ、
  // 1 ステップが 1px 未満になるようにする。固定 256 分割だと高解像度 (R が数百 px) で
  // 輪郭に多角形の折れが見える (2048px の等倍クロップで確認)
  const radii = (R) => {
    const N = Math.min(8192, Math.max(256, 1 << Math.ceil(Math.log2(7 * R + 1))));
    const lut = new Float32Array(N);
    for(let i=0;i<N;i++){
      const th = i * Math.PI*2 / N;
      let f = 1; for(let k=2;k<=5;k++) f += a[k] * Math.cos(k*th + ph[k]);
      for(const q of rough) f += q.a * Math.cos(q.k*th + q.ph);
      lut[i] = R * f;
    }
    return lut;
  };
  return {cx, cy, R, rMax: R*(1+sum), rMin: R*(1-sum), lut: radii(R), radii};
}
// 基準寸法で決めた斑を出力寸法へ移す。輪郭は引き伸ばさず、出力の半径で標本化し直す (多角形の折れを出さない)
function enlargeSpot(s, kx, ky){
  return {...s, cx: s.cx*kx, cy: s.cy*ky, R: s.R*kx, rMax: s.rMax*kx, rMin: s.rMin*kx, lut: s.radii(s.R*kx)};
}
// 斑点をトーラス上に塗る。塗った画素数を返す (面積目標の進捗に使う)。
// grow > 0 で輪郭を相似拡大する (halo = 暗色の斑をひと回り大きく別の版で先に刷る用途)
// mix (overprintTable) を渡すと、下にある色に応じて重なりの色を書く
function stampSpot(out, w, h, s, color, wrap, grow=0, mix=null){
  const g = 1 + grow;
  const rMaxG = s.rMax*g, rMinG = s.rMin*g;
  const x0 = Math.floor(s.cx - rMaxG), x1 = Math.ceil(s.cx + rMaxG);
  const y0 = Math.floor(s.cy - rMaxG), y1 = Math.ceil(s.cy + rMaxG);
  const N = s.lut.length, rMax2 = rMaxG*rMaxG, rMin2 = rMinG*rMinG;
  let n = 0;
  for(let y=y0;y<=y1;y++){
    const yy = wrap ? wrapI(y, h) : y;
    if(yy < 0 || yy >= h) continue;
    const dy = y - s.cy;
    for(let x=x0;x<=x1;x++){
      const xx = wrap ? wrapI(x, w) : x;
      if(xx < 0 || xx >= w) continue;
      const dx = x - s.cx, d2 = dx*dx + dy*dy;
      if(d2 > rMax2) continue;
      if(d2 > rMin2){
        let th = Math.atan2(dy, dx); if(th < 0) th += Math.PI*2;
        const r = s.lut[Math.min(N-1, (th * N / (Math.PI*2)) | 0)] * g;
        if(d2 > r*r) continue;
      }
      const i = yy*w + xx;
      out[i] = mix ? mix[out[i]] : color; n++;
    }
  }
  return n;
}
// 重ね刷りの対応表: 「下の色 → 色 color を刷った後の色」。P.overprint に color を含む組が無ければ null。
// 組 [a, b, c] は a と b のどちらを先に刷っても交わりを c にする。c の上に同じ組の色を重ねても c のまま
// (同じ版の斑どうしが触れた所で重なりが消えない)。組に無い色どうしは従来どおり後の版が覆う
// 組どうしで色を共有すると 3 枚重なりの結果が刷り順で変わるので、checkOverprint が拒否する
function checkOverprint(P){
  const used = new Set(), layered = new Set(P.layers.map(L => L.color));
  for(const [a, b, c] of P.overprint ?? []){
    for(const v of [a, b, c]){
      if(used.has(v)) throw new Error(`overprint: 色 ${v} が重複している`);
      used.add(v);
    }
    if(layered.has(c)) throw new Error(`overprint: 重なりの色 ${c} が層にも使われている`);
  }
}
function overprintTable(P, color){
  const hit = P.overprint?.filter(([a, b]) => a === color || b === color);
  if(!hit?.length) return null;
  const mix = new Uint8Array(256).fill(color);
  for(const [a, b, c] of hit){ mix[a === color ? b : a] = c; mix[c] = c; }
  return mix;
}
/* 房つきの斑 (L.lobes)。
   極座標の輪郭 1 個では楕円・豆型までしか作れない。オーストリア M57 のえび茶と藤色の斑は、
   大小の楕円が 2〜3 個くっついて「くびれは浅く丸いまま」1 つの塊になった形なので、
   主斑の縁に小さい斑を付け、距離の滑らかな最小値 (smooth min) で溶け合わせて刷る。
   円を重ねるだけだと、つなぎ目に実物に無い鋭い切れ込みが残る。 */
function makeLobes(rng, s, L){
  const B = L.lobes, out = [s], n = randInt(rng, B.n[0], B.n[1] + 1);
  let th = rng() * Math.PI*2;
  for(let i=0;i<n;i++){
    const r = s.R * randRange(rng, B.r[0], B.r[1]);
    const at = s.lut[Math.floor(th / (Math.PI*2) * s.lut.length) % s.lut.length] + r * (B.out ?? 0.2);
    out.push(makeSpot(rng, s.cx + Math.cos(th)*at, s.cy + Math.sin(th)*at, r, L));
    th = (th + randRange(rng, 1.3, 2.6)) % (Math.PI*2);   // 房どうしが重なりきらない間隔
  }
  return out;
}
function stampLobes(out, w, h, parts, color, wrap, k, mix){
  const pad = k * parts.length / 4;   // smooth min は 1 個ごとに最大 k/4 だけ外へ膨らむ
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for(const s of parts){
    x0 = Math.min(x0, s.cx - s.rMax - pad); x1 = Math.max(x1, s.cx + s.rMax + pad);
    y0 = Math.min(y0, s.cy - s.rMax - pad); y1 = Math.max(y1, s.cy + s.rMax + pad);
  }
  let n = 0;
  for(let y=Math.floor(y0); y<=y1; y++){
    const yy = wrap ? wrapI(y, h) : y;
    if(yy < 0 || yy >= h) continue;
    for(let x=Math.floor(x0); x<=x1; x++){
      const xx = wrap ? wrapI(x, w) : x;
      if(xx < 0 || xx >= w) continue;
      let f = Infinity;
      for(const s of parts){
        const dx = x - s.cx, dy = y - s.cy, N = s.lut.length;
        let th = Math.atan2(dy, dx); if(th < 0) th += Math.PI*2;
        const d = Math.sqrt(dx*dx + dy*dy) - s.lut[Math.min(N-1, (th * N / (Math.PI*2)) | 0)];
        const t = Math.max(0, k - Math.abs(f - d));
        f = Math.min(f, d) - (f === Infinity ? 0 : t*t / (4*k));
      }
      if(f > 0) continue;
      const i = yy*w + xx;
      out[i] = mix ? mix[out[i]] : color; n++;
    }
  }
  return n;
}
/* 版ごとの「低周波な偏在」(L.clump)。
   フロッグスキンの斑は全面に一様に散るが、フレックターン系はそうではない:
   実物 (refs/private/flecktarn.jpg) では黒とダークグリーンの版が数十 cm スケールで固まって現れ、
   その塊の外では地色が広く残る。砂漠版 (ヴュステンターン) はさらに極端で、グリーンの版が
   大きな塊としてだけ現れ、それ以外の領域には 1 つも出ない。
   一様配置のままではこの偏在が作れず、遠目に「粒が均一に散ったディザ」にしか見えない。
   → 斑の中心をトーラス周期の低周波ノイズ (密度場) で間引く。境界に掛かった斑は丸ごと刷られるので、
     輪郭は円弧の連なりのままで、密度だけが場所によって変わる。 */
// C.cell は塊の差し渡し (512px・scale 1.0 基準の px)。斑の半径 L.r と同じ単位で持ち、
// 格子分割数はそこから求める。「キャンバスを何分割するか」で持つと、斑だけが u = (w/512)/scale で
// 縮んで塊が縮まず、スケールを上げるほど塊が図案に対して不釣り合いに巨大化する
// (scale 0.7 → 2.0 で斑の等価半径が 1/3 になっても塊りの強さがほぼ変わらないことを実測で確認)
function clumpField(x, y, w, h, u, C, seed){
  const cellPx = Math.max(1, (C.cell ?? 170) * u);
  // 分割数は整数でなければトーラス周期にならないので丸める。スケールを連続に動かすと
  // 塊の寸法は階段状に変わるが、周期性を保つ以上これは避けられない
  const nx = Math.max(1, Math.round(w / cellPx));
  const ny = Math.max(1, Math.round(h / cellPx));
  // 2 オクターブ。1 段目が塊の位置、2 段目が塊の縁の崩れ (実物の塊は輪郭が滑らかではない)
  return 0.72 * pvnoise(x/w*nx, y/h*ny, nx, ny, seed)
       + 0.28 * pvnoise(x/w*nx*2, y/h*ny*2, nx*2, ny*2, seed + 977);
}
// 候補点を採るか。soft > 0 なら閾値付近を確率的にぼかす。
// 判定に rng() を使わず hash2 を使うのは、clump を持たない既存プリセット (フロッグスキン系) の
// 乱数消費順を 1 回も変えないため (タイガーストライプの slopeLock で踏んだ轍を避ける)
function clumpAccept(cx, cy, w, h, u, C, seed){
  const f = clumpField(cx, cy, w, h, u, C, seed);
  const thr = C.thr ?? 0.5, soft = C.soft ?? 0.15;
  if(soft <= 0) return f >= thr;
  const p = (f - thr) / soft;
  if(p >= 1) return true;
  if(p <= 0) return false;
  return hash2(cx|0, cy|0, seed ^ 0x51ed) < p;
}
/* 下の色に応じて色を選ぶ斑 (L.on)。
   エルプセンムスター 44 の小斑は、茶の上では淡色か暗緑、淡色の上では茶か暗緑、というように必ず下と違う色で
   刷られ、下の塊が替わる所で斑の色も切り替わる。層ごとに色を 1 つ持つ配置ではこの相関が出ない。
   → 小斑の層は色を持たず、中心の下にある色から L.on[下の色] = {斑の色: 重み} で選ぶ。斑は 1 個の中では色を変えない。
   L.zone {cell, gain} は色ごとの低周波の場で重みを増減し、同じ色の斑を隣どうしに集める (実物は淡色の斑が
   続く面と暗緑の斑が続く面に分かれる)。rng を使わず座標のハッシュで選ぶ */
function spotColorOn(under, cx, cy, w, h, u, L, seed){
  const opts = Object.entries(L.on[under]).map(([c, p]) => {
    const f = L.zone ? clumpField(cx, cy, w, h, u, L.zone, seed ^ Math.imul(+c + 1, 0x3d4d)) - 0.5 : 0;
    return [+c, p * Math.exp((L.zone?.gain ?? 0) * f)];
  });
  let t = hash2(cx|0, cy|0, seed ^ 0x2f6b) * opts.reduce((s, o) => s + o[1], 0);
  for(const [c, p] of opts) if((t -= p) < 0) return c;
  return opts[opts.length-1][0];
}
// L.on の層の近傍探索。小斑は 1 枚に数百〜数万個並ぶため、置いた斑を総当たりすると高い scale で秒単位になる。
// 升目の辺は間隔判定の最大距離以上に取るので、周囲 3×3 升だけ見れば判定に漏れがない
function spotGrid(w, h, reach){
  const nx = Math.max(1, Math.floor(w / reach)), ny = Math.max(1, Math.floor(h / reach));
  const cells = Array.from({length: nx*ny}, () => []);
  const at = (x, y) => [Math.min(nx-1, x/w*nx | 0), Math.min(ny-1, y/h*ny | 0)];
  return {
    add(q){ const [i, j] = at(q.cx, q.cy); cells[j*nx + i].push(q); },
    near(x, y){
      const [i, j] = at(x, y), ids = new Set();
      for(let dj=-1;dj<=1;dj++) for(let di=-1;di<=1;di++) ids.add(wrapI(j+dj, ny)*nx + wrapI(i+di, nx));
      return [...ids].flatMap((k) => cells[k]);
    },
  };
}
/* ドット格子量子化 (P.dots)。
   フィンランド M05 は図案を「六方格子上に並んだ円形ドットの集合」で描く点描様式で、斑の輪郭が円弧の
   連なりに階段化し、孤立した 1〜3 ドットの小片が散る。ドットは格子ピッチより大きい (半径 ≈ 0.65 ピッチ、
   六角セルの外接半径 0.577 ピッチを超える) ので内部は塗り潰され、輪郭だけがドットの形を残す。
   → 層スタンプ後の index マップを格子点でサンプリングし、格子点ごとに半径 r の円板を **layers の刷り順**
     (後の版が優先) で描き直す。後刷りの色が前刷りの色へ半ドットぶん膨らむのは実物の重ね刷りそのもの。
   rng を消費しないので、dots を持たない既存プリセットの出力は 1 bit も変わらない。 */
// src {index, w, h}: 色を拾う図 (基準寸法)。u もその px 単位で、out は src の kx / ky 倍の大きさ
function applyDots(out, W, H, u, P, wrap, src, kx, ky){
  const { index, w, h } = src;
  const D = P.dots;
  // ピッチは 512px・scale 1 基準 px。下限 3px は u が小さいとき (高 scale・小キャンバス) に点描が
  // 画素ノイズになるのを防ぐ (genRain の列間隔下限と同じ扱い)
  const pitch = Math.max(3, (D.pitch ?? 6.6) * u);
  const nx = Math.max(1, Math.round(w / pitch));
  // 行ピッチは pitch·√3/2 (正三角格子)。行数を偶数にして奇数行の半ピッチずれがトーラスで閉じるようにする。
  // 実ピッチは w/nx・h/ny (キャンバスを厳密に割り切り、タイル境界に格子ずれを出さない)
  const rowPitch = pitch * Math.sqrt(3) / 2;
  const ny = Math.max(2, 2 * Math.round(h / (2 * rowPitch)));
  const px = w / nx, py = h / ny;
  const r = (D.r ?? 0.65) * pitch * kx, r2 = r * r;
  // 版の優先順 = layers の刷り順 (地色 0 と層を持たない色は最下位)
  const prio = new Uint8Array(256);
  for(let li=0; li<P.layers.length; li++) prio[P.layers[li].color] = li + 1;
  for(const [a, b, c] of P.overprint ?? []) prio[c] = Math.max(prio[a], prio[b]);
  const res = new Uint8Array(W*H).fill(255);   // 255 = 未塗布 (どの円板にも覆われない画素の番兵)
  for(let j=0;j<ny;j++){
    const sy = (j + 0.5) * py;
    const iy = wrap ? wrapI(Math.floor(sy), h) : Math.min(h-1, Math.floor(sy));
    for(let i=0;i<nx;i++){
      const sx = (i + 0.5 + 0.5 * (j & 1)) * px;
      const ix = wrap ? wrapI(Math.floor(sx), w) : Math.min(w-1, Math.floor(sx));
      const c = index[iy*w + ix], pc = prio[c];
      const px0 = sx * kx, py0 = sy * ky;
      const y0 = Math.floor(py0 - r), y1 = Math.ceil(py0 + r);
      const x0 = Math.floor(px0 - r), x1 = Math.ceil(px0 + r);
      for(let y=y0;y<=y1;y++){
        const yy = wrap ? wrapI(y, H) : y;
        if(yy < 0 || yy >= H) continue;
        const dy = y + 0.5 - py0;
        for(let x=x0;x<=x1;x++){
          const xx = wrap ? wrapI(x, W) : x;
          if(xx < 0 || xx >= W) continue;
          const dx = x + 0.5 - px0;
          if(dx*dx + dy*dy > r2) continue;
          const k = yy*W + xx, cur = res[k];
          if(cur === 255 || pc > prio[cur]) res[k] = c;
        }
      }
    }
  }
  // r が六角セルの外接半径より小さいときだけ残る未塗布画素は元の値で埋める
  for(let i=0;i<res.length;i++) out[i] = res[i] === 255 ? out[i] : res[i];
}
/* ================= 融合する版 (L.fuse) =================
   プラタナス迷彩の実物は、斑を 1 つずつ刷る genSpots の基本形では次の 3 点が出ない:
     - 緑の塊が太い腕を伸ばし、分岐も接触部も丸く溶け合う (円を重ねただけだと鋭い切れ込みが残る)
     - 茶色の縁が塊どうしで 1 本につながり、上側が太く下側が細い (斑ごとの halo は後から刷る斑の縁が
       先の斑の緑を削り、太さも全周で同じになる)
     - 暗色の大きな塊は縁から楕円が突き出し、中に明るい楕円が刷り残されている
   → 層の全部品を 1 枚の距離場へ滑らかな最小値で集め、縁 → 本体の順に場から塗る。
   L: r [min,max] / fuse 溶け合う幅 / gap 同じ層の別の塊との隙間 (いずれも 512px・scale 1 基準 px。gap は負で接触可)
      aspect [min,max] 楕円の長短比 (省略時は円) / lobe 輪郭のゆがみ
      arm {n, r, step, fork} 部品を数珠つなぎにして腕を作る。n の下限を負にすると単独の割合が増える。fork は枝分かれの確率
      halo {color, width [min,max], shift [x,y]} 縁の太さは低周波で揺らし、shift の向きへ寄せる
      mass {n, r, cores, rim, hole} 512px 四方あたり n 個の大きな塊。cores 個の芯に rim 個の楕円を散らし、芯ごとに楕円を 1 つまで刷り残す */
function smoothMin(a, b, k){
  const t = Math.max(0, k - Math.abs(a - b));
  return Math.min(a, b) - t*t / (4*k);
}
// 楕円の部品。makeSpot の cos 2θ は長短比 1.5 を超えるとくびれるので、実物の楕円斑には使えない
function makeOval(rng, cx, cy, R, aspect, angle, lobe){
  const p3 = randRange(rng, 0, Math.PI*2), a3 = rng() * lobe;
  const radii = (R) => {
    const a = R * Math.sqrt(aspect), b = R / Math.sqrt(aspect);
    const N = Math.min(8192, Math.max(256, 1 << Math.ceil(Math.log2(7 * a + 1))));
    const lut = new Float32Array(N);
    for(let i=0;i<N;i++){
      const th = i * Math.PI*2 / N, c = Math.cos(th - angle) * b, s = Math.sin(th - angle) * a;
      lut[i] = a*b / Math.sqrt(c*c + s*s) * (1 + a3 * Math.cos(3*th + p3));
    }
    return lut;
  };
  const lut = radii(R);
  return {cx, cy, R, rMax: lut.reduce((m, r) => Math.max(m, r), 0), lut, radii};
}
// 部品の周囲 reach px の画素に、輪郭からの符号付き距離 (内側が負) を渡す
function eachNear(w, h, s, reach, wrap, fn){
  const E = s.rMax + reach, N = s.lut.length;
  for(let y=Math.floor(s.cy - E); y<=s.cy + E; y++){
    const yy = wrap ? wrapI(y, h) : y;
    if(yy < 0 || yy >= h) continue;
    const dy = y - s.cy;
    for(let x=Math.floor(s.cx - E); x<=s.cx + E; x++){
      const xx = wrap ? wrapI(x, w) : x;
      if(xx < 0 || xx >= w) continue;
      const dx = x - s.cx, d2 = dx*dx + dy*dy;
      if(d2 > E*E) continue;
      let th = Math.atan2(dy, dx); if(th < 0) th += Math.PI*2;
      fn(yy*w + xx, Math.sqrt(d2) - s.lut[Math.min(N-1, (th * N / (Math.PI*2)) | 0)]);
    }
  }
}
function fuseLayer(out, w, h, u, L, rng, wrap, seed){
  const field = new Float32Array(w*h).fill(1e6);   // 層の輪郭からの距離。0 以下が本体
  const k = Math.max(1, L.fuse * u), gap = (L.gap ?? 0) * u, H = L.halo, C = L.arm, M = L.mass;
  // 読み取り範囲は 2k。3 個以上が集まる所では、輪郭の少し外にある場も後の部品に引き下げられて輪郭になる。
  // k で打ち切ると、遠い部品の寄与が途中から欠け、輪郭に 1〜2px の段が出る
  const reach = 2*k + (H ? (H.width[1] + Math.hypot(H.shift[0], H.shift[1])) * u : 0) + 2;
  const target = L.frac * w * h, parts = [], holes = [];
  let painted = 0;
  const put = (s) => {
    parts.push(s);
    eachNear(w, h, s, reach, wrap, (i, d) => {
      const f = smoothMin(field[i], d, k);
      if(f <= 0 && field[i] > 0) painted++;
      field[i] = f;
    });
  };
  const at = (v, n) => wrap ? wrapI(v, n) : v;
  const aspect = () => L.aspect ? randRange(rng, L.aspect[0], L.aspect[1]) : 1;
  const oval = (x, y, R, angle) => put(makeOval(rng, x, y, R, aspect(), angle, L.lobe ?? 0));
  // (x,y) に半径 R を置いたとき、部品 0..n-1 との隙間の最小値
  const room = (x, y, R, n) => {
    let m = Infinity;
    for(let i=0;i<n;i++){
      const q = parts[i], dx = wrap ? wrapD(x - q.cx, w) : x - q.cx, dy = wrap ? wrapD(y - q.cy, h) : y - q.cy;
      m = Math.min(m, Math.sqrt(dx*dx + dy*dy) - R - q.R);
    }
    return m;
  };
  if(M){
    // 個数は面積に比例させ、端数は確率で切り上げる (スケールを変えても塊の割合が保たれる)
    // scale 1 未満では塊の無いシードも出る。必ず 1 個置くと、狭い範囲ほど塊の割合が増えてしまう
    const count = Math.floor(M.n * w * h / (512*512*u*u) + rng());
    for(let m=0;m<count;m++){
      const R = randRange(rng, M.r[0], M.r[1]) * u;
      let cx = 0, cy = 0, far = -Infinity;
      for(let c=0;c<8;c++){
        const x = rng()*w, y = rng()*h, d = room(x, y, R, parts.length);
        if(d > far){ far = d; cx = x; cy = y; }
      }
      // 芯をつなげて不定形にする。丸い芯 1 個に楕円を等間隔で並べると花の形に見えてしまう
      let th = rng() * Math.PI*2;
      const cores = [];
      for(let i=0;i<M.cores;i++){
        const c = makeOval(rng, cx, cy, R * randRange(rng, 0.75, 1.1), randRange(rng, 1, 1.4), rng() * Math.PI*2, 0.1);
        cores.push(c); put(c);
        th += randRange(rng, 0.3, 1.5);
        cx = at(cx + Math.cos(th)*R*1.15, w); cy = at(cy + Math.sin(th)*R*1.15, h);
      }
      for(let i=0;i<M.rim;i++){
        const c = cores[i % cores.length], a = rng() * Math.PI*2, d = c.R * randRange(rng, 0.85, 1.3);
        oval(at(c.cx + Math.cos(a)*d, w), at(c.cy + Math.sin(a)*d, h), randRange(rng, L.r[0], L.r[1])*u, a + randRange(rng, -0.9, 0.9));
      }
      // 刷り残し。向きは揃える (実物の 3 個は同じ傾き)
      const tilt = rng() * Math.PI*2;
      const own = [];
      for(const c of cores){
        const hr = randRange(rng, M.hole[0], M.hole[1])*u;
        const x = c.cx + randRange(rng, -0.25, 0.25)*c.R, y = c.cy + randRange(rng, -0.25, 0.25)*c.R;
        const o = makeOval(rng, x, y, hr, randRange(rng, 1.4, 1.8), tilt + randRange(rng, -0.3, 0.3), 0);
        // 抜けどうしが触れると 1 つの穴に見えるので、近すぎるものは抜かない
        const near = own.some((q) => {
          const dx = wrap ? wrapD(x - q.cx, w) : x - q.cx, dy = wrap ? wrapD(y - q.cy, h) : y - q.cy;
          return dx*dx + dy*dy < (o.rMax + q.rMax)**2;
        });
        if(!near) own.push(o);
      }
      holes.push(...own);
    }
  }
  let fails = 0;
  while(painted < target && fails < 400){
    const R = randRange(rng, L.r[0], L.r[1]) * u, before = parts.length;
    let x = 0, y = 0, far = -Infinity;
    for(let c=0;c<8;c++){
      const px = rng()*w, py = rng()*h, d = room(px, py, R, before);
      if(d >= gap && d > far){ far = d; x = px; y = py; }
    }
    if(far === -Infinity){ fails++; continue; }
    oval(x, y, R, rng() * Math.PI*2);
    if(!C) continue;
    // 腕: 直前の部品の縁へ、少しずつ向きを変えながら継ぎ足す。ほかの塊に近づきすぎる向きは捨てる
    const first = parts.length - 1;
    let th = rng() * Math.PI*2, r0 = R;
    for(let i=randInt(rng, C.n[0], C.n[1] + 1); i>0; i--){
      if(rng() < (C.fork ?? 0)){
        const q = parts[randInt(rng, first, parts.length)];
        x = q.cx; y = q.cy; r0 = q.R; th = rng() * Math.PI*2;
      }
      const r = R * randRange(rng, C.r[0], C.r[1]), step = (r0 + r) * randRange(rng, C.step[0], C.step[1]);
      for(let t=0;t<6;t++){
        const a = th + randRange(rng, -1, 1) * (0.7 + t*0.4), nx = x + Math.cos(a)*step, ny = y + Math.sin(a)*step;
        if(room(nx, ny, r, before) < gap) continue;
        x = at(nx, w); y = at(ny, h); th = a; r0 = r;
        oval(x, y, r, rng() * Math.PI*2);
        break;
      }
    }
  }
  paintFuse(out, w, h, u, L, field, holes, wrap, seed, w, h);
  return { parts, holes, k, reach };
}
// fuseLayer が決めた部品を、基準寸法 rw×rh から出力 w×h へ拡大して塗る (距離場は出力の画素で作り直す)
function drawFuse(out, w, h, u, L, plan, wrap, seed, rw, rh){
  const kx = w/rw, ky = h/rh, field = new Float32Array(w*h).fill(1e6);
  for(const s of plan.parts) eachNear(w, h, enlargeSpot(s, kx, ky), plan.reach*kx, wrap, (i, d) => { field[i] = smoothMin(field[i], d, plan.k*kx); });
  paintFuse(out, w, h, u, L, field, plan.holes.map(s => enlargeSpot(s, kx, ky)), wrap, seed, rw, rh);
}
// 距離場から縁 → 本体の順に塗る。u と、px へ丸める量 (ずらし・縁の下限) は基準寸法 rw×rh の px
function paintFuse(out, w, h, u, L, field, holes, wrap, seed, rw, rh){
  const H = L.halo, kx = w/rw, ky = h/rh;
  if(H){
    const sx = Math.round(Math.round(H.shift[0]*u)*kx), sy = Math.round(Math.round(H.shift[1]*u)*ky);
    const nx = Math.max(1, Math.round(rw / (90*u))), ny = Math.max(1, Math.round(rh / (90*u)));
    for(let y=0;y<h;y++) for(let x=0;x<w;x++){
      const fx = wrap ? wrapI(x - sx, w) : Math.min(w-1, Math.max(0, x - sx));
      const fy = wrap ? wrapI(y - sy, h) : Math.min(h-1, Math.max(0, y - sy));
      // 縁はどのスケールでも途切れさせない。幅は u で縮むのにずらす量は整数へ丸まるので、模様を細かくすると
      // 細い側が 0px になり、本体が地に直接触れる。輪郭のすぐ外 (斜め隣まで届く 1.5px) は必ず縁にする
      if(field[y*w + x] <= 1.5*kx){ out[y*w + x] = H.color; continue; }
      const f = field[fy*w + fx];
      if(f > H.width[1]*u*kx) continue;
      const v = pvnoise(x/w*nx, y/h*ny, nx, ny, seed ^ 0x3d1f);
      if(f <= (H.width[0] + (H.width[1] - H.width[0]) * v) * u*kx) out[y*w + x] = H.color;
    }
  }
  for(const s of holes) eachNear(w, h, s, 0, wrap, (i, d) => { if(d <= 0) field[i] = 1e6; });
  for(let i=0;i<field.length;i++) if(field[i] <= 0) out[i] = L.color;
}
// 本体 (color) に 4 近傍で触れている地 (0) の画素を縁の色にする
function keepEdge(out, w, h, color, edge, wrap){
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const i = y*w + x;
    if(out[i] !== 0) continue;
    const l = x > 0 ? i-1 : wrap ? i+w-1 : i, r = x < w-1 ? i+1 : wrap ? i-w+1 : i;
    const t = y > 0 ? i-w : wrap ? i+w*(h-1) : i, b = y < h-1 ? i+w : wrap ? i-w*(h-1) : i;
    if(out[l] === color || out[r] === color || out[t] === color || out[b] === color) out[i] = edge;
  }
}
/* ================= 四方へ腕を伸ばす融合版 (L.fuse + L.arm.limbs) =================
   M/98 の実物は、1 つの中心から数本の太い腕が四方へ伸びた少数の大きな塊でできている。fuseLayer の腕は
   直前の部品へ数珠つなぎに継ぎ足すので、この形にならない。塊が大きいぶん、1 個の増減で絵も面積比も変わる。
   → 部品を距離場で溶け合わせる所は fuseLayer と同じで、配置を下図 (makeSketch) で決め、面積は輪郭の内寄せで合わせる。
   L: r [min,max] / fuse 溶け合う幅 / gap 同じ層の別の塊との隙間 (いずれも 512px・scale 1 基準 px。gap は負で接触可)
      aspect [min,max] 楕円の長短比 (省略時は円) / lobe 輪郭のゆがみ
      arm {limbs, solo, bend, n, r, step} 中心の部品から limbs [min,max] 本の腕を四方へ伸ばす。n は腕 1 本の部品数、
        r は中心に対する半径比、step は部品の間隔 (半径の和に対する比)、bend は腕の曲がり (rad)。
        solo は短い腕が 1 本だけの小さな塊の割合 (中心の半径は 0.75 倍)
      under px 先に刷った fuse の層の下へ潜る版にする。塗るのは地色のままの画素だけで、frac は見えている面積になる。
        部品は上の版から「中心が隠れない」か「under px 以上離れる」位置だけに置く (細い三日月と細い隙間を作らない)
      fit 面積を frac に合わせるために輪郭を内側へ寄せてよい上限 px (省略時は寄せない)。
        幅が高さの 5×scale 倍を超える横長では、塊が画面の高さより大きくなり、上限まで寄せても面積は合わない */
// 塗る面積が target 以下になる最小の内寄せ量 (px、上限 max)。塊が大きい図案では最後の 1 個ぶんの塗りすぎが
// 面積比を 1 割近く動かすので、全体の輪郭を数 px 痩せさせて吸収する
function fitInset(field, target, max, free){
  const N = 256, bins = new Uint32Array(N);
  let n = 0;
  for(let i=0;i<field.length;i++) if(field[i] <= 0 && free(i)){ n++; bins[Math.min(N-1, Math.floor(-field[i] / max * N))]++; }
  let b = 0;
  while(n > target && b < N) n -= bins[b++];
  return max * b / N;
}
// 配置を決める下図。塗った画素数で打ち切ると、丸めの差で部品が 1 個増減し、以降の乱数がずれて寸法ごとに別の絵になる。
// → 配置は出力寸法によらない幅 512 の下図で決め、出力寸法では同じ部品を拡大して塗るだけにする。
// w×h は基準寸法。縦横比は 4% 刻みに丸める。opt.ref が無い呼び出しでも、整数への丸めで比がわずかに違う寸法どうしの下図が
// 揃いやすくなる (揃わないのは、2 つの比が丸めの境目をまたぐ場合だけ)
function makeSketch(w, h, scale){
  const W = 512, H = Math.max(1, Math.round(W * Math.exp(Math.round(Math.log(h / w) / 0.04) * 0.04)));
  return {w: W, h: H, u: 1 / scale, out: new Uint8Array(W*H), parts: []};
}
// placeLimbs が決めた部品を、下図から w×h へ拡大して刷る。sketch は同じ絵の層で共有する
function limbLayer(out, w, h, u, L, {parts, field}, wrap, sketch){
  if(w === sketch.w && h === sketch.h){ paintFused(out, field, u, L); return; }
  const sx = w / sketch.w, sy = h / sketch.h, k = Math.max(1, L.fuse * u);
  const full = new Float32Array(w*h).fill(1e6);
  for(const {cx, cy, R, make} of parts)
    eachNear(w, h, make((cx + 0.5)*sx - 0.5, (cy + 0.5)*sy - 0.5, R*sx), 2*k + 2, wrap, (i, d) => { full[i] = smoothMin(full[i], d, k); });
  paintFused(out, full, u, L);
}
function paintFused(out, field, u, L){
  const free = L.under !== undefined ? (i) => out[i] === 0 : () => true;
  const level = L.fit ? -fitInset(field, L.frac * field.length, L.fit * u, free) : 0;
  for(let i=0;i<field.length;i++) if(field[i] <= level && free(i)) out[i] = L.color;
}
// 下図の上で部品を置く。部品と、下図の寸法の距離場を返す
function placeLimbs(sketch, L, rng, wrap){
  const {w, h, u, out, parts: above} = sketch, parts = [];
  const field = new Float32Array(w*h).fill(1e6);   // 層の輪郭からの距離。0 以下が本体
  const k = Math.max(1, L.fuse * u), gap = (L.gap ?? 0) * u, C = L.arm;
  // 読み取り範囲は 2k。3 個以上が集まる所では、輪郭の少し外にある場も後の部品に引き下げられて輪郭になる。
  // k で打ち切ると、遠い部品の寄与が途中から欠け、輪郭に 1〜2px の段が出る
  const reach = 2*k + 2;
  const target = L.frac * w * h;
  const under = L.under !== undefined, free = under ? (i) => out[i] === 0 : () => true;
  let painted = 0;
  const put = (s) => {
    parts.push(s);
    eachNear(w, h, s, reach, wrap, (i, d) => {
      const f = smoothMin(field[i], d, k);
      if(f <= 0 && field[i] > 0 && free(i)) painted++;
      field[i] = f;
    });
  };
  const at = (v, n) => wrap ? wrapI(v, n) : v;
  const aspect = () => L.aspect ? randRange(rng, L.aspect[0], L.aspect[1]) : 1;
  const oval = (x, y, R, angle) => {
    const e = aspect(), v = [rng(), rng()];
    // 出力寸法でも同じ形を作れるよう、形の乱数を控えておく
    const make = (cx, cy, r) => { let i = 0; return makeOval(() => v[i++], cx, cy, r, e, angle, L.lobe ?? 0); };
    put({...make(x, y, R), make});
  };
  // (x,y) に半径 R を置いたとき、部品 0..n-1 との隙間の最小値
  const room = (x, y, R, n, list=parts) => {
    let m = Infinity;
    for(let i=0;i<n;i++){
      const q = list[i], dx = wrap ? wrapD(x - q.cx, w) : x - q.cx, dy = wrap ? wrapD(y - q.cy, h) : y - q.cy;
      m = Math.min(m, Math.sqrt(dx*dx + dy*dy) - R - q.R);
    }
    return m;
  };
  // 上の版との位置関係が「中心は見えている」か「十分離れている」なら置ける
  const clear = (x, y, R) => {
    if(!under) return true;
    const d = room(x, y, 0, above.length, above);
    return d >= 0 && (d <= R*0.7 || d >= R + L.under * u);
  };
  const failLimit = under ? 3000 : 400;            // 下へ潜る版は置ける場所が少なく、候補の大半が捨てられる
  let fails = 0;
  while(painted < target && fails < failLimit){
    const R = randRange(rng, L.r[0], L.r[1]) * u, before = parts.length;
    let x = 0, y = 0, far = -Infinity;
    // 枝分かれした塊は 1 個が大きく、偏るとタイルの繰り返しが目立つので、候補を増やして均す
    for(let c=0;c<32;c++){
      const px = rng()*w, py = rng()*h, d = room(px, py, R, before);
      if(d >= gap && d > far && clear(px, py, R)){ far = d; x = px; y = py; }
    }
    if(far === -Infinity){ fails++; continue; }
    // 2 個目からは、確率 solo で小さな豆形の塊にする
    const solo = before > 0 && rng() < (C.solo ?? 0);
    oval(x, y, solo ? R*0.75 : R, rng() * Math.PI*2);
    const count = solo ? 1 : randInt(rng, C.limbs[0], C.limbs[1] + 1), turn = rng() * Math.PI*2, bend = C.bend ?? 0.4;
    for(let j=0;j<count;j++){
      let ax = x, ay = y, ar = R, a = turn + (j + randRange(rng, -0.3, 0.3)) * Math.PI*2 / count;
      const root = parts.length;
      for(let i=solo ? 1 : randInt(rng, C.n[0], C.n[1] + 1); i>0; i--){
        if(L.fit && painted >= target) break;
        const q = R * randRange(rng, C.r[0], C.r[1]), step = (ar + q) * randRange(rng, C.step[0], C.step[1]);
        let next = null;
        for(let t=0;t<8;t++){
          const b = a + randRange(rng, -1, 1) * bend * (1 + t*0.3), nx = ax + Math.cos(b)*step, ny = ay + Math.sin(b)*step;
          // 自分の中心や別の腕に先端が触れると、湾が閉じて穴になる
          if(room(nx, ny, q, before) < gap || !clear(nx, ny, q)) continue;
          if(parts.length > root && parts.slice(before, root).some((o) => room(nx, ny, q, 1, [o]) < gap)) continue;
          // 下へ潜る版は、上の版に接する向きを優先する (実物は 2 色が長い境界で噛み合う)
          const touch = !under || room(nx, ny, 0, above.length, above) <= q*0.7;
          if(touch || !next) next = [nx, ny, b];
          if(touch) break;
        }
        if(!next) break;
        ax = at(next[0], w); ay = at(next[1], h); a = next[2]; ar = q;
        oval(ax, ay, q, rng() * Math.PI*2);
      }
    }
  }
  paintFused(out, field, u, L);
  above.push(...parts);
  return {parts, field};
}
// P.layers を版の順に処理する。各層: color (index 値) / frac (塗る面積比。後の版に覆われる分を含む) /
// r [min,max] (平均半径、512px・scale 1 基準 px) / elong / lobe (高調波振幅の範囲) /
// gap (同層の中心間距離の下限 = (R1+R2)·(1+gap)。負なら重なって融合する) /
// over (他の斑点層との重なり許容 = (R1+R2)·(1-over) 未満に近づかない。1 で無制限) /
// patch: true なら「地の色むら」扱いで、他層の間隔制約に参加しない /
// halo {color, grow} なら、その斑を刷る直前に同じ形を (1+grow) 倍で halo.color として刷る。
//   実物の重ね刷りで暗色の斑の周りに一段明るい版が縁として残る構造 (フロッグスキンの
//   ブラウン斑をグリーンが縁取る、など)。層間の相関を独立配置のまま表現する最小の手段 /
// clump {cells, thr, soft, field} なら斑の中心を低周波の密度場で間引く (上記 clumpField 参照)。
//   field を同じ値にした層は同一の密度場を共有する (フレックターンの黒とダークグリーンが
//   同じ暗色域に固まる構造)。省略時は層 index ごとに独立した場になる /
// halo.p (既定 1) は halo を付ける斑の割合 /
// lobes {n [min,max], r [min,max], out, smooth} なら主斑の縁に小さい斑を n 個付けて溶け合わせる (上記 makeLobes)。
//   n の下限を負にすると房なしの割合が増える。r は主斑に対する半径比、out は縁から外へ出す量 (房の半径比)、smooth は溶け合う幅 (主斑の半径比) /
// P.overprint [[a, b, c], ...] なら色 a と b が重なった所を独立した色 c にする (上記 overprintTable)。
//   色は組の中でも組の間でも重複させず、c は層に使わない (違反は例外)。c も colors の 1 色なので、配色を変えても重なりの形は残り、色だけを差し替えられる /
// fuse があれば、斑を 1 つずつ刷る代わりに層全体を距離場で溶け合わせる (上記 fuseLayer。間隔制約も層の中で完結する) /
//   arm.limbs もあれば、中心から四方へ腕を伸ばす大きな塊にする (上記 limbLayer) /
// rough なら輪郭に細かいぎざつきを足す (上記 makeSpot 参照) /
// on {下の色: {斑の色: 重み}} なら color の代わりに、下にある色から斑の色を選ぶ (上記 spotColorOn 参照)。
//   間隔は同じ層の斑どうしだけで取り、下の塊には制約されない。zone は色ごとの偏り、
//   fill は斑を置く前に近傍の色へ併合する欠片の面積 (512px・scale 1 基準 px²) /
// P.dots {pitch, r} なら全層のスタンプ後に六方格子のドットで描き直す (M05 の点描輪郭。上記 applyDots 参照)
export function genSpots(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const rng = mulberry32(seed ^ 0x5b0d);
  // 斑の配置は基準寸法の図 out で決める (面積目標は塗った画素数で見るので、出力の画素で数えると斑の数が変わる)。
  // 出力寸法が違うときは、同じ斑を拡大して big にも刷り、big を結果にする
  const { rw, rh, kx, ky } = refSize(w, h, opt), W = w, H = h;
  const big = kx === 1 && ky === 1 ? null : new Uint8Array(W*H);
  w = rw; h = rh;
  const out = new Uint8Array(w*h);            // 0 = 地色
  const u = (w/512) / scale;                  // 特徴サイズの単位 (scale 大 = 模様細かい、他手法と同じ規約)
  const dist2 = (ax, ay, bx, by) => {
    const dx = wrap ? wrapD(ax-bx, w) : ax-bx, dy = wrap ? wrapD(ay-by, h) : ay-by;
    return dx*dx + dy*dy;
  };
  checkOverprint(P);
  const layers = P.layers;
  let sketch = null;                          // arm.limbs の層が共有する下図 (後の L.under が先の部品を避ける)
  // 配置済みの斑点 {cx, cy, R, li, patch} は升目に入れ、候補の近くから外へ順に調べる。
  // 総当たりだと scale の 4 乗で遅くなる (斑点数が scale² で増えるため)
  const cellPx = Math.min(...layers.filter(L => L.r).map(L => L.r[0] + L.r[1])) * u;
  const gnx = Math.max(1, Math.min(512, Math.floor(w/cellPx))), gny = Math.max(1, Math.min(512, Math.floor(h/cellPx)));
  const cells = Array.from({length: gnx*gny}, () => []);
  const cellMin = Math.min(w/gnx, h/gny), ringMax = wrap ? Math.max(gnx, gny) >> 1 : Math.max(gnx, gny) - 1;
  // 房 (makeLobes) の中心は画面の外へ出ることがある。タイルでは反対側の升へ、それ以外は端の升へ入れる
  const cellOf = (t, n) => { const c = Math.floor(t*n); return wrap ? wrapI(c, n) : Math.max(0, Math.min(n-1, c)); };
  const cellX = (x) => cellOf(x/w, gnx), cellY = (y) => cellOf(y/h, gny);
  let maxR = 0;
  for(let li=0; li<layers.length; li++){
    const L = layers[li];
    if(progress) progress(li / layers.length);
    if(L.arm?.limbs){                         // fuse も持つので、fuseLayer より先に判定する
      sketch ??= makeSketch(w, h, scale);
      const plan = placeLimbs(sketch, L, rng, wrap);
      limbLayer(out, w, h, u, L, plan, wrap, sketch);
      if(big) limbLayer(big, W, H, u*kx, L, plan, wrap, sketch);
      continue;
    }
    if(L.fuse){
      const plan = fuseLayer(out, w, h, u, L, rng, wrap, seed);
      if(big) drawFuse(big, W, H, u, L, plan, wrap, seed, w, h);
      continue;
    }
    const target = L.frac * w * h;
    const rLo = L.r[0]*u, rHi = L.r[1]*u;
    const gap = L.gap ?? 0.1, over = L.over ?? 0.4;
    // clump 層は候補の大半が密度場に弾かれるため、面積目標に届く前に安全弁が働かないよう上限を上げる
    const failLimit = L.clump ? 2000 : 400;
    // 密度場のシード。L.clump.field が同じ層は同一の場を共有する
    const clumpSeed = L.clump ? (seed ^ 0x9e37 ^ Math.imul((L.clump.field ?? li) + 1, 0x2545)) : 0;
    const mix = overprintTable(P, L.color), haloMix = L.halo ? overprintTable(P, L.halo.color) : null;
    // 小斑を置く前に、下の塊の円弧どうしの隙間に残った細い地を埋める (実物の塊の中は一様で、隙間は無い)
    if(L.on && L.fill){
      cleanupFragments(out, w, h, L.fill * u * u, wrap, P.colors.length);
      if(big) cleanupFragments(big, W, H, L.fill * u * u * kx * ky, wrap, P.colors.length);
    }
    const grid = L.on ? spotGrid(w, h, 2*rHi*(1+gap)) : null;
    let painted = 0, fails = 0;
    // 候補 8 点から「既存斑点との最短距離が最大」のものを採る (Mitchell's best-candidate)。
    // 一様なダーツ投げより間隔が均され、捺染図案の「斑点が散在するが偏らない」配置になる
    // fails は成功時にリセットしない「累積失敗」カウンタ (連続失敗ではない)。gap/over が厳しく
    // 面積目標に届く前に置き場所が尽きる異常系の安全弁で、通常は面積目標到達が先に来て消費されない
    while(painted < target && fails < failLimit){
      const R = randRange(rng, rLo, rHi);
      let best = null, bestD = -1;
      for(let c=0;c<8;c++){
        const cx = rng()*w, cy = rng()*h;
        if(L.clump && !clumpAccept(cx, cy, w, h, u, L.clump, clumpSeed)) continue;
        let ok = true, minD = Infinity;
        const visit = (list) => {
          for(const q of list){
            const d2 = dist2(cx, cy, q.cx, q.cy), lim = R + q.R;
            let need;
            if(q.li === li) need = lim*(1+gap);
            else if(L.patch || q.patch) continue;    // 地の色むら層は間隔制約に参加しない
            else need = lim*(1-over);
            if(need > 0 && d2 < need*need){ ok = false; return; }
            if(d2 < minD) minD = d2;
          }
        };
        if(grid) visit(grid.near(cx, cy));   // 下の色で斑の色を選ぶ層 (L.on) は、同じ層の近くの斑だけを見る
        else {
          const gx = cellX(cx), gy = cellY(cy), reach = (R + maxR) * Math.max(1+gap, 1-over);
          for(let k=0; k<=ringMax && ok; k++){
            // k 周目の升にある斑点は (k-1) 升ぶん以上離れている。間隔制約にも最短距離にも効かなければ終わり
            const far = (k-1)*cellMin - 1e-6;
            if(far > reach && far*far > minD) break;
            for(let j=-k; j<=k && ok; j++){
              let y = gy+j;
              if(wrap) y = wrapI(y, gny); else if(y < 0 || y >= gny) continue;
              for(let i=-k; i<=k && ok; i += (j === -k || j === k) ? 1 : 2*k){
                let x = gx+i;
                if(wrap) x = wrapI(x, gnx); else if(x < 0 || x >= gnx) continue;
                visit(cells[y*gnx + x]);
              }
            }
          }
        }
        if(ok && minD > bestD){ bestD = minD; best = {cx, cy}; }
      }
      if(!best){ fails++; continue; }
      const s = makeSpot(rng, best.cx, best.cy, R, L);
      const halo = L.halo && hash2(best.cx|0, best.cy|0, seed ^ 0x71a3) < (L.halo.p ?? 1) ? L.halo : null;
      // 縁取りを持つ斑には房を付けない (実物の輪の中は単純な楕円)
      const parts = L.lobes && !halo ? makeLobes(rng, s, L) : [s];
      const fine = big && parts.map(q => enlargeSpot(q, kx, ky));
      const smooth = parts.length > 1 ? Math.max(1, R * (L.lobes.smooth ?? 0.4)) : 0;
      const print = (img, iw, ih, ps, k, color, grow, mix) => ps.length > 1
        ? stampLobes(img, iw, ih, ps, color, wrap, k, mix)
        : stampSpot(img, iw, ih, ps[0], color, wrap, grow, mix);
      const stamp = (color, grow, mix) => {
        if(big) print(big, W, H, fine, smooth*kx, color, grow, mix);
        return print(out, w, h, parts, smooth, color, grow, mix);
      };
      // halo は先に刷る (下の版)。halo の画素は自層の面積目標には数えない
      if(halo) stamp(halo.color, halo.grow, haloMix);
      const color = L.on ? spotColorOn(out[(s.cy|0)*w + (s.cx|0)], s.cx, s.cy, w, h, u, L, seed) : L.color;
      painted += stamp(color, 0, L.on ? overprintTable(P, color) : mix);
      // 間隔判定は halo を含んだ外形で行う (縁まで含めて他の斑と離す)
      for(const q of parts){
        const spot = {cx: q.cx, cy: q.cy, R: q.R * (1 + (halo?.grow ?? 0)), li, patch: !!L.patch};
        cells[cellY(spot.cy)*gnx + cellX(spot.cx)].push(spot);
        maxR = Math.max(maxR, spot.R);
        grid?.add(spot);
      }
    }
  }
  // 後の版の斑点 2 個が前の版の斑点を挟むと、前の色が細い三日月や微小片として残る
  // (捺染の実物では版ずれ以外にこの形は出ない)。P.minFrag (512px・scale 1 基準の px²) 未満の欠片は
  // 近傍多数色へ併合する。それ以外の後処理 (平滑化・多数決) は要らない: 輪郭は解析形状で最初から滑らか
  // 不動点ループ: cleanupFragments は 1 走査で併合先を決めるため、「欠片 A を欠片 B の色へ併合 → 直後に
  // B 自体が別の色へ併合」の順で A の画素が 1 px 取り残されることがある (2048px・scale 0.7 で実際に発生)。
  // 3 個以上の欠片が数珠つなぎに連鎖する稀なケースにも対応できるよう、変化がなくなるまで繰り返す
  // (実測では 2 パス目で収束。上限 8 は理論上の異常系向けの安全弁で通常消費されない)
  // 値の統合 (P.remap): 同じ図案を少ない色数で刷った派生迷彩を、元図案の版構成で合成してから
  // index を写像する (クイルト系の DDPM と同じ考え方)。M/84 系はドイツ フレックターンの 5 版を
  //   {地} / {グリーン + レッドブラウン} / {ダークグリーン + ブラック}
  // の 3 群にまとめた色替えで、群の切り方は 6 種の配色すべてで共通だった (画素単位の交差集計で確認)。
  // 欠片除去より「前」に写像するのは、統合で消える境界 (同じ群どうしの接触) を欠片と誤判定させないため。
  // 写像後は色数が減るので cleanupFragments の色数も写像後の値で数える
  // ドット格子量子化 (P.dots) は remap・欠片除去より前。格子点のサンプリングは元図案の版構成で行い、
  // 円板の重ね順も層の刷り順で決めるため。円板化で新たに生じる欠片 (高優先の円板に囲まれて削られた
  // 低優先の孤立ドット) は後段の minFrag で併合する
  const res = big ?? out;
  if(P.dots) applyDots(res, W, H, u, P, wrap, {index: out, w, h}, kx, ky);
  if(P.remap) for(let i=0;i<res.length;i++) res[i] = P.remap[res[i]];
  if(P.minFrag){
    const minArea = P.minFrag * u * u * kx * ky;
    for(let p=0; p<8; p++){
      if(!cleanupFragments(res, W, H, minArea, wrap, P.colors.length)) break;
    }
    // 後の版に切られた縁の数 px の断片が欠片として地へ併合されると、そこだけ本体が地に触れる
    // (scale 4 以上でまれに起きる)。その画素は縁へ戻す
    for(const L of layers) if(L.fuse && L.halo) keepEdge(res, W, H, L.color, L.halo.color, wrap);
  }
  if(progress) progress(1);
  return {type:'spots', w: W, h: H, index: res};
}

/* ================= 幾何ハードエッジ (スプリンター系) =================
   実物構造: ドイツ WWII スプリンター (Splittertarnmuster) は、有機的な斑ではなく
   「直線だけで囲まれた多角形」で平面を隙間なく分割した図案。
   参照画像で確認できる識別点は 3 つ:
     - 輪郭が全て直線。曲線・ギザギザ (デジタル系の階段) が一切ない
     - 3 つの領域が 1 点で出会う三重点が多い = 重ね刷りの「乗せ」ではなく平面の「分割」
     - 破片は 1 個の凸多角形ではなく、いくつかの多角形が同色でつながった非凸の塊。
       角が鋭く辺が長い (M81 のような入り組んだ輪郭とは統計が別)
   → 斑を 1 つずつ置く genSpots でも、ソース図案を継ぎ合わせる genQuilt でもなく、
     平面をセルに分割してからセルへ色を割り当てる手法が構造的に合う。
   ソース図案を持たない完全手続き生成なので、参照画像の派生データはアプリに同梱しない。 */

// 周期境界のパワー図 (重み付きボロノイ) で平面をセルに分割する。
//   - 素のボロノイは平均 120° の鈍角セルに寄り、実物の鋭角が出ない。サイトごとに重み wt を振った
//     距離 d = |Δ|² − wt (ラゲール距離) にすると、二等分線は直線のままで (= ハードエッジを保ったまま)
//     重みの小さいサイトが細長い楔セルになり鋭角が現れる
//   - サイトはジッタ格子に置く。格子分割数を w / h の約数になるよう丸めるのでトーラス上で閉じ、
//     タイル境界に継ぎ目も格子ずれも出ない (applyChips と同じ手口)
// ow×oh: 描く画素数。サイトの配置は w×h (基準寸法) で決まり、ow×oh では標本化の細かさだけが変わる
// 戻り値: cell (画素 → サイト ID) / area (サイトごとの画素数) / n (サイト数)
function splinterCells(w, h, seed, S, ow=w, oh=h){
  const { u, cellR, aniso, tilt, wrap } = S;
  // jitter / wtVar の上限クランプ: 下の探索は ±2 リング (5×5 近傍) 固定で、サイトが自セルを
  // 大きくはみ出す (jitter 過大) か遠方サイトが重みで逆転する (wtVar 過大) と 5×5 の外に
  // 最近傍が出て取りこぼす。スプリンター (jitter 1.5・wtVar 0.9) は
  // scale 0.7/1.0/2.0 × wrap true/false × 65536px の全サイト走査比較で不一致 0 件を確認済みで、
  // その値をクランプの上限にしても出力は変わらない
  const jitter = Math.min(S.jitter, 2.0);
  const wtVar = Math.min(S.wtVar, 1.0);
  const nx = S.nx ?? Math.max(2, Math.round(w / (cellR * u)));
  const ny = S.ny ?? Math.max(2, Math.round(h / (cellR * u)));
  const cw = w / nx, ch = h / ny;
  const n = nx * ny;
  const sx = new Float64Array(n), sy = new Float64Array(n), wt = new Float64Array(n);
  // 重みの上限はセル間隔の wtVar 倍の 2 乗。これを超えると重みで遠方サイトが勝ち、
  // 下の 5×5 近傍探索が最近傍を取り逃してセルが破綻する
  const wtMax = (wtVar * cellR * u) * (wtVar * cellR * u);
  for(let gy=0; gy<ny; gy++){
    for(let gx=0; gx<nx; gx++){
      const i = gy*nx + gx;
      sx[i] = (gx + 0.5 + jitter*(hash2(gx, gy, seed ^ 0x1f13) - 0.5)) * cw;
      sy[i] = (gy + 0.5 + jitter*(hash2(gx, gy, seed ^ 0x7c29) - 0.5)) * ch;
      wt[i] = wtMax * hash2(gx, gy, seed ^ 0x2b55);
    }
  }
  // 全体異方フレーム: 距離を測る前に tilt 回転 + aniso 伸長する。線形変換したパワー図は
  // 元の座標系でも辺が直線なので、ハードエッジのまま「辺が長い」側に寄せられる。
  // サイトごとに違う計量 (異方ボロノイ) は二等分線が曲線になるため採らない
  const cs = Math.cos(tilt), sn = Math.sin(tilt);
  const ia2 = 1 / (aniso*aniso);
  const cell = new Int32Array(ow*oh);
  const area = new Int32Array(n);
  const ci = new Int32Array(25), cx = new Float64Array(25), cw2 = new Float64Array(25), cys = new Float64Array(25), cyc = new Float64Array(25);
  for(let py=0; py<oh; py++){
    const y = py*h/oh, gy0 = Math.floor(y / ch);
    let near = -1, m = 0;   // 近傍のサイトと縦の項は、同じ行・同じ格子列の間は変わらない
    for(let px=0; px<ow; px++){
      const x = px*w/ow, gx0 = Math.floor(x / cw);
      if(gx0 !== near){
        near = gx0; m = 0;
        for(let oy=-2; oy<=2; oy++){
          let gy = gy0 + oy;
          if(wrap) gy = wrapI(gy, ny); else if(gy < 0 || gy >= ny) continue;
          for(let ox=-2; ox<=2; ox++){
            let gx = gx0 + ox;
            if(wrap) gx = wrapI(gx, nx); else if(gx < 0 || gx >= nx) continue;
            const i = gy*nx + gx, dy = wrap ? wrapD(sy[i] - y, h) : sy[i] - y;
            ci[m] = i; cx[m] = sx[i]; cw2[m] = wt[i]; cys[m] = dy*sn; cyc[m] = dy*cs; m++;
          }
        }
      }
      let best = -1, bd = Infinity;
      for(let q=0; q<m; q++){
        const dx = wrap ? wrapD(cx[q] - x, w) : cx[q] - x;
        const rx = dx*cs + cys[q], ry = -dx*sn + cyc[q];
        const d = rx*rx*ia2 + ry*ry - cw2[q];
        if(d < bd){ bd = d; best = ci[q]; }
      }
      cell[py*ow + px] = best;
      area[best]++;
    }
  }
  return { cell, area, n, nx, ny };
}

// セルの隣接グラフ (トーラス)。色割当が「隣接セルを同色にまとめて破片を大きくする」ために使う
function cellAdjacency(cell, w, h, n, wrap){
  const adj = [];
  for(let i=0;i<n;i++) adj.push(new Set());
  const link = (a, b) => { adj[a].add(b); adj[b].add(a); };
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){
      const a = cell[y*w + x];
      let b;
      if(x+1 < w) b = cell[y*w + x+1]; else if(wrap) b = cell[y*w]; else b = a;
      if(b !== a) link(a, b);
      if(y+1 < h) b = cell[(y+1)*w + x]; else if(wrap) b = cell[x]; else b = a;
      if(b !== a) link(a, b);
    }
  }
  return adj;
}

// セルへの色割当。既定は「面積目標の不足が最大の色」を採り、確率 merge で
// 「既に色が付いた隣接セルのうち最も多い色」に合わせる (= 隣接セルの統合)。
//   merge = 0 → 1 セル 1 色のモザイク、merge 大 → 数セルが同色につながった非凸の破片。
// 統合は面積目標を超えていない色にだけ許す。超過色への統合まで許すと 1 色が画面の半分を覆う
// (不足率の差は色が均衡した後は 0.01 未満しかなく、統合項を足し込む形にすると必ず統合が勝つ)。
// 走査順は mulberry32 でシャッフルする (格子順のままだと同色の帯が左上から右下へ流れる)
function assignCellColors(area, adj, n, seed, frac, merge, total){
  const nc = frac.length;
  const col = new Int32Array(n).fill(-1);
  const target = new Float64Array(nc), got = new Float64Array(nc);
  for(let c=0;c<nc;c++) target[c] = Math.max(1, frac[c] * total);
  const rng = mulberry32(seed ^ 0x3d71);
  const order = new Int32Array(n);
  for(let i=0;i<n;i++) order[i] = i;
  for(let i=n-1;i>0;i--){ const j = Math.floor(rng()*(i+1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
  const cnt = new Float64Array(nc);
  for(let k=0;k<n;k++){
    const i = order[k];
    cnt.fill(0);
    for(const j of adj[i]) if(col[j] >= 0) cnt[col[j]]++;
    let best = -1;
    if(rng() < merge){
      let bc = -1;
      for(let c=0;c<nc;c++) if(cnt[c] > 0 && got[c] < target[c] && (bc < 0 || cnt[c] > cnt[bc])) bc = c;
      best = bc;
    }
    if(best < 0){
      let bs = -Infinity;
      for(let c=0;c<nc;c++){
        const s = (target[c] - got[c]) / target[c];
        if(s > bs){ bs = s; best = c; }
      }
    }
    col[i] = best;
    got[best] += area[i];
  }
  return col;
}

// 画面プレビュー (長辺 768px) の 1px にあたる長さ (px)。細い線や点の下限をこの倍数で決めると、
// 768px 以上のどの出力でも下限の効き方が同じになり、プレビューと書き出しで線や点の位置が揃う
function previewPx(w, h){ return Math.max(1, Math.max(w, h) / 768); }

// 雨線 (Regenmuster): スプリンター系に重なる縦の短い破線。実物は多角形の版とは別に
// 細い縦線の版を重ね刷りしたもので、遠距離で多角形の輪郭を溶かす役割を持つ。
// 色は R.color。スプリンターは緑の版と同じ色、ズンプフムスター 43 は緑の上でも見える別の色を使う。
// P.rain: {color, spacing, len, gap, thick, density, jitter, floor} — 長さは 512px・scale 1.0 基準 px
//   floor: 線の間隔の下限 (previewPx の倍数)。無ければ太さの 4 倍
// 線の数・位置・太さは基準寸法 rw×rh (u もその単位) で決め、出力へは kx / ky 倍して描く
function applyRain(index, w, h, seed, u, R, wrap, { rw, rh, kx, ky }){
  const seg = (R.len + R.gap) * u;
  // floor があるときは太さの下限も previewPx に合わせる (大きい出力の scale 大で、線だけが細く薄くなるのを防ぐ)
  const px = R.floor ? previewPx(rw, rh) : 1;
  const th = Math.max(1, Math.round(Math.max((R.thick ?? 1) * u, px)));
  // 線の太さは 1px より細くできないので、u が小さい (scale 大 / 小さいキャンバス) とき
  // 間隔だけが縮んで雨線が塗り潰しになる。間隔の下限を太さの 4 倍に切り、被覆率を保つ。
  // 太さは画素に丸まるので、この下限は出力サイズによって効いたり効かなかったりし、列数が変わる。
  // もともと間隔の広い雨線は 4 倍まで詰まると濃くなることもあり、floor で丸めに依らない広い下限を使う
  const nx = Math.max(1, Math.round(rw / Math.max(R.spacing * u, R.floor ? R.floor * px : 4 * th)));
  const ny = Math.max(1, Math.round(rh / seg));
  const cw = w / nx, ch = h / ny, thick = Math.max(1, Math.round(th * kx));
  const dens = R.density ?? 1, jit = R.jitter ?? 0.8;
  const duty = R.len / (R.len + R.gap);
  for(let gy=0; gy<ny; gy++){
    for(let gx=0; gx<nx; gx++){
      if(hash2(gx, gy, seed ^ 0x51a7) > dens) continue;
      const x0 = Math.round((gx + 0.5 + jit*(hash2(gx, gy, seed ^ 0x6e11) - 0.5)) * cw);
      // 線の長さは平均の 0.5〜1.5 倍に散らす (実物の雨線は長短が混じる)
      const len = Math.max(1, Math.round(ky * Math.max(Math.round(2 * px), Math.round(R.len * u * (0.5 + hash2(gx, gy, seed ^ 0x2c4d))))));
      const y0 = Math.round((gy + hash2(gx, gy, seed ^ 0x91b3) * (1 - duty)) * ch);
      for(let k=0;k<len;k++){
        let y = y0 + k;
        if(wrap) y = wrapI(y, h); else if(y < 0 || y >= h) continue;
        for(let t=0;t<thick;t++){
          let x = x0 + t;
          if(wrap) x = wrapI(x, w); else if(x < 0 || x >= w) continue;
          index[y*w + x] = R.color;
        }
      }
    }
  }
}

// 画素ごとの「color の画素までの距離」(px)。縦に最近の行を求め、横は放物線の下側包絡で厳密に求める (画素数に線形)。
// wrap 時は左右を折り返して延長した行で計算するので、タイルの継ぎ目でも距離が切れない。color が無ければ全画素 Infinity
function distanceTo(index, w, h, color, wrap){
  const D = new Float32Array(w*h);
  const g = new Float32Array(w*h).fill(Infinity);   // 整数か Infinity なので単精度で足りる
  for(let x=0;x<w;x++){
    // 2 周走査して、上端 (下端) の画素にも反対側からの距離を行き渡らせる
    for(let pass=0;pass<2;pass++){
      let d = Infinity;
      for(let k=0;k<(wrap ? 2*h : h);k++){
        const y = pass ? h - 1 - k%h : k%h, i = y*w + x;
        d = index[i] === color ? 0 : d + 1;
        if(d < g[i]) g[i] = d;
      }
    }
  }
  const pad = wrap ? (w >> 1) + 1 : 0, m = w + 2*pad;
  const f = new Float64Array(m), v = new Int32Array(m), z = new Float64Array(m + 1);
  for(let y=0;y<h;y++){
    let k = -1;
    for(let q=0;q<m;q++){
      const gq = g[y*w + wrapI(q - pad, w)];
      f[q] = gq*gq;
      if(f[q] === Infinity) continue;
      let s = -Infinity;
      while(k >= 0){
        s = (f[q] + q*q - f[v[k]] - v[k]*v[k]) / (2*(q - v[k]));
        if(s > z[k]) break;
        k--;
      }
      if(k < 0) s = -Infinity;
      v[++k] = q; z[k] = s;
    }
    const top = k;
    k = 0;
    for(let x=0;x<w;x++){
      if(top < 0){ D[y*w + x] = Infinity; continue; }
      const q = x + pad;
      while(k < top && z[k+1] <= q) k++;
      D[y*w + x] = Math.sqrt((q - v[k])*(q - v[k]) + f[v[k]]);
    }
  }
  return D;
}

// 片側だけの網点の縁 (Sumpfmuster 43)。from (緑) の面に接する多角形の縁を、幅 width の帯に置き換える。
// 帯は ground (地の黄褐色) の上に点を打ったもので、点の密度は緑との境目で最大、内側へ向かって減る:
//   - 緑の側は元の多角形の直線がそのまま残って硬く、内側だけがぼける
//   - 帯の内側の端は、多角形を縮めた形の硬い輪郭になる (赤褐色が一回り小さく、黄褐色に縁取られて見える)
// 中間色は使わず、点の有無だけで濃淡を作るので、index は colors の範囲に収まる。
// P.stipple: {from, ground, width, skew, pitch, density, own} — 長さは 512px・scale 1.0 基準 px
//   skew [x, y]: 帯の幅を向きで変える。縮める円の中心をずらすので、|skew| < width なら帯は途切れない
//   density [外, 内]: 点の打たれる確率。own: 赤褐色の多角形の帯で、緑ではなく元の色の点になる割合
// 点の数と間隔は基準寸法 rw×rh (u もその px 単位) で決め、出力へは kx / ky 倍して打つ
function applyStipple(index, w, h, seed, u, E, wrap, { rw, rh, kx, ky }){
  const D = distanceTo(index, w, h, E.from, wrap);
  const band = E.width * u * kx;
  const ox = Math.round(Math.round(E.skew[0] * u) * kx), oy = Math.round(Math.round(E.skew[1] * u) * ky);
  const src = index.slice();
  // ずらした位置での緑までの距離。band 未満なら帯の中 (大きい出力で配列を増やさないよう、都度求める)
  const shifted = (x, y) => {
    const xx = wrap ? wrapI(x + ox, w) : Math.min(w-1, Math.max(0, x + ox));
    const yy = wrap ? wrapI(y + oy, h) : Math.min(h-1, Math.max(0, y + oy));
    return D[yy*w + xx];
  };
  for(let y=0;y<h;y++)
    for(let x=0;x<w;x++) if(src[y*w + x] !== E.from && shifted(x, y) < band) index[y*w + x] = E.ground;
  // 点は格子に 1 つずつ置き、位置を散らす。閾値はブルーノイズなので、薄い所でも固まらず、縞にもならない。
  // 格子の間隔はプレビューの 2px を下限にする: それより細かいと点が画素より小さくなり、白色ノイズに見える
  const pitch = Math.max(2 * previewPx(rw, rh), E.pitch * u);
  const nx = Math.max(2, Math.round(rw / pitch)), ny = Math.max(2, Math.round(rh / pitch));
  const cw = w / nx, ch = h / ny, blue = blueNoise();
  for(let gy=0;gy<ny;gy++){
    for(let gx=0;gx<nx;gx++){
      const cx = (gx + 0.5 + 0.7*(hash2(gx, gy, seed ^ 0x4d17) - 0.5)) * cw;
      const cy = (gy + 0.5 + 0.7*(hash2(gx, gy, seed ^ 0x2e93) - 0.5)) * ch;
      const px = Math.floor(cx), py = Math.floor(cy), c = py*w + px;
      // 中心が緑側にある点も帯へはみ出す分を打つ。省くと境目のすぐ内側だけ点が抜けて、明るい筋になる
      const d = src[c] === E.from ? 0 : shifted(px, py);
      if(d >= band) continue;
      const t = D[c] / (D[c] + band - d);   // 帯の中での位置 0 (緑との境目) .. 1 (内側の端)
      if(blue[(gy & 63)*64 + (gx & 63)] >= E.density[0] + (E.density[1] - E.density[0])*t) continue;
      const ink = src[c] !== E.ground && hash2(gx, gy, seed ^ 0x63b5) < E.own ? src[c] : E.from;
      const r = pitch * kx * (0.42 + 0.2*hash2(gx, gy, seed ^ 0x18c1));
      for(let y=Math.floor(cy - r); y<=cy + r; y++){
        for(let x=Math.floor(cx - r); x<=cx + r; x++){
          const dx = x + 0.5 - cx, dy = y + 0.5 - cy;
          if((x !== px || y !== py) && dx*dx + dy*dy > r*r) continue;
          if(!wrap && (x < 0 || y < 0 || x >= w || y >= h)) continue;
          const xx = wrapI(x, w), yy = wrapI(y, h), i = yy*w + xx;
          if(src[i] !== E.from && shifted(xx, yy) < band) index[i] = ink;   // 帯の外へはみ出した分は塗らない (緑側と内側の輪郭を硬く保つ)
        }
      }
    }
  }
}

// P.cellR (セル間隔) / jitter (格子ジッタ) / wtVar (重みの散らし = 鋭角の出方) /
// aniso・tilt (全体異方フレーム) / merge (隣接セルの統合の強さ) / frac (面積比) /
// minFrag (欠片除去閾値 px²) / rain (雨線。無ければ描かない) で図案を決める。
// cells: 多角形へ割り当てる面積比。後の版 (stipple / rain) が面積を変える図案だけ frac と別に持つ (既定は frac)。
// stipple: 片側だけの網点の縁 (無ければ描かない)。assignW: 色割当に使う下絵の幅 (無ければ実寸)
// ソース図案を持たず計算量が画素数に線形なので opt.baseMax は参照せず常に実寸で生成する
// (縮小生成 → 拡大の経路を通らないため、ハードエッジが最近傍拡大で階段化する問題が起きない)
export function genSplinter(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const ref = refSize(w, h, opt), { rw, rh, kx, ky } = ref;
  const u = (rw/512) / scale;             // 特徴サイズの単位 (scale 大 = 模様細かい、他手法と同じ規約)。基準寸法の px
  const S = {
    u, wrap, cellR: P.cellR,
    jitter: P.jitter ?? 0.9, wtVar: P.wtVar ?? 0.5,
    aniso: P.aniso ?? 1, tilt: P.tilt ?? 0,
  };
  // 用紙の縦横比は px に丸めた寸法ごとにわずかに違い、行数の四捨五入の境目に当たると全体が別の絵になる (Letter の scale 3)。
  // 縦横比を 1/50 に丸めてから行数を決める。50 は A4・A3・Letter・生地の比がどれも丸めの境目から離れる値
  if(P.assignW) S.ny = Math.max(2, Math.round(512*scale/P.cellR * Math.round(50*rh/rw)/50));
  // セルの面積と隣接は基準寸法の画素で数える (出力の画素で数えると、色の割り当てが寸法で変わる)
  const { cell, area, n, nx, ny } = splinterCells(rw, rh, seed, S);
  if(progress) progress(0.3);
  // 色割当は面積の不足をわずかな差で比べるので、画素数の丸めだけで選ばれる色が変わり、出力サイズごとに別の絵になる。
  // assignW があれば、面積と隣接をその幅の下絵で数える (格子の分割数 nx / ny をそろえるので、セルの番号はそのまま対応する)
  // 下絵の高さは rh ではなく分割数から決める。高さの丸めは出力サイズごとに違い、縦長・横長で 1px ずれる
  const aw = P.assignW ?? rw, ah = P.assignW ? Math.max(1, Math.round(aw * ny / nx)) : rh;
  const draft = aw === rw && ah === rh ? { cell, area } : splinterCells(aw, ah, seed, {...S, u: (aw/512) / scale, nx, ny});
  const adj = cellAdjacency(draft.cell, aw, ah, n, wrap);
  if(progress) progress(0.75);
  const col = assignCellColors(draft.area, adj, n, seed, P.cells ?? P.frac, P.merge ?? 0.5, aw*ah);
  const fine = kx === 1 && ky === 1 ? cell : splinterCells(rw, rh, seed, S, w, h).cell;
  const out = new Uint8Array(w*h);
  for(let i=0;i<w*h;i++) out[i] = col[fine[i]];
  if(progress) progress(0.9);
  // 楔セルが細く潰れると 1〜2px の欠片として残るので近傍多数色へ併合する。
  // 雨線はこの後に描く (先に描くと細い線が欠片と判定されて消える)
  if(P.minFrag){
    const minArea = P.minFrag * u * u * kx * ky;
    for(let p=0; p<8; p++){
      if(!cleanupFragments(out, w, h, minArea, wrap, P.frac.length)) break;
    }
  }
  // 点も欠片と見分けがつかないので、雨線と同じく欠片除去の後に打つ
  if(P.stipple) applyStipple(out, w, h, seed, u, P.stipple, wrap, ref);
  if(P.rain) applyRain(out, w, h, seed, u, P.rain, wrap, ref);
  if(progress) progress(1);
  return {type:'splinter', w, h, index: out};
}

/* ================= 破片図案 (genShards、M90 系) ================= */
// スウェーデン M90: 直線の多角形だけで組まれた 4 色の「分割」図案。実物の布地写真で見える特徴と、それを担う仕組み:
//   - 図形どうしが頂点と辺を共有し、1 本の辺は必ず図形の角で終わる (画面を貫く直線が無い)
//     → 歪ませた三角形メッシュを 1 枚だけ張り、全ての図形を「三角形の合併」として作る。輪郭は共有辺の連なりになる
//   - 暗色と明色は「折れた帯」。幅がほぼ一定の帯が 1〜3 回折れ、端は尖るか斜めに断ち切られる。同色の帯は接しない
//     → 隣の三角形へ進む歩行 (bands)。向きを保って進み、区間ごとに turn 度折れる
//   - 2 つの緑は帯の間を埋める大きな塊で、帯より幅が広く、互い違いに並ぶ
//     → 残りの三角形を、まとまりを優先して合併する塊 (fill)。隣と違う緑を選びやすくする (repel)
//   - 辺の向きは全方向に散り、鋭い楔は少数だけ出る
//     → メッシュは格子から始めて頂点移動と対角線の交換で崩し、三角形の最小高さ minH で針を禁じる
// 図形を先に決めて辺を後から切る (パワー図・直線族・再帰分割) のではなく、辺の候補を先に張って
// 図形をその上で選ぶ点が genSplinter と違う。楔や凹みは合併の仕方から自然に出る。
// 長さの単位は edge (平均の辺長、512px・scale 1.0 基準 px)。bands の len / seg と minH / maxL / jit は edge の倍数、
// minA と fill の size は三角形の平均面積の倍数。メッシュは常にトーラス上で閉じるので opt.tileable は参照しない
// (false でも周期的な図案になるだけで破綻しない)。ラスタ化は最後の 1 回だけなので opt.baseMax も参照しない。
// メッシュ (shardMesh) とラスタ化 (rasterShards) を分けて公開するのは、全画素がちょうど 1 回塗られることをテストで見るため。
export function genShards(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const rng = mulberry32(seed ^ 0x3c6e);

  /* --- 1. メッシュ: 三角格子を頂点移動と対角線の交換で崩す --- */
  // メッシュと色は基準寸法 rw×rh で決め、最後に頂点を出力寸法へ伸ばして塗る
  const { rw, rh, kx, ky } = refSize(w, h, opt);
  const mesh = shardMesh(rw, rh, seed, scale, P, rng);
  const { nt, s, a0, X, Y, T, N, dx, dy, triArea, fans } = mesh;
  const triOf = k => (k/3) | 0;
  const wrapD = (d, n) => d - n*Math.round(d/n);
  if(progress) progress(0.2);

  /* --- 2. 三角形を図形へ束ねる --- */
  const cx = new Float64Array(nt), cy = new Float64Array(nt), area = new Float64Array(nt);
  for(let t=0; t<nt; t++){
    const a = 3*t, b = a+1, c = a+2;
    cx[t] = X[T[a]] + (dx(a, b) + dx(a, c))/3;
    cy[t] = Y[T[a]] + (dy(a, b) + dy(a, c))/3;
    area[t] = triArea(a, b, c);
  }
  const tdx = (a, b) => wrapD(cx[b]-cx[a], rw), tdy = (a, b) => wrapD(cy[b]-cy[a], rh);
  const nbr = (t, e) => triOf(N[3*t+e]);
  const nc = P.colors.length, total = rw*rh;
  const col = new Int16Array(nt).fill(-1), own = new Int32Array(nt).fill(-1);
  const got = new Float64Array(nc);
  let shapes = 0;
  const paint = (t, c, id) => {
    if(col[t] >= 0) got[col[t]] -= area[t];
    col[t] = c; own[t] = id; got[c] += area[t];
  };
  // t を色 c にすると、辺ではなく頂点 1 つだけで同色に触れるか。点接触は砂時計形のくびれになり、
  // 実物には稀なので避ける。同じ頂点を囲む扇の中で辺伝いに同色が続いていれば点接触ではない
  const pinched = (t, c) => {
    for(let e=0; e<3; e++){
      const fan = fans[T[3*t+e]], seen = [t];
      for(let i=0; i<seen.length; i++) for(let f=0; f<3; f++){
        const r = nbr(seen[i], f);
        if(col[r] === c && fan.includes(r) && !seen.includes(r)) seen.push(r);
      }
      if(fan.some(r => col[r] === c && !seen.includes(r))) return true;
    }
    return false;
  };
  const touch = P.touch ?? 0.1;
  for(const B of P.bands){
    const goal = B.frac*total;
    for(let guard=0; got[B.color] < goal && guard < nt*8; guard++){
      let cur = Math.floor(rng()*nt);
      if(col[cur] >= 0 || [0, 1, 2].some(e => col[nbr(cur, e)] === B.color)) continue;
      if(pinched(cur, B.color) && rng() > touch) continue;
      const id = shapes++, len = randRange(rng, B.len[0], B.len[1])*s;
      let th = rng()*Math.PI*2, side = rng() < 0.5 ? 1 : -1;
      let run = 0, tot = 0, seg = randRange(rng, B.seg[0], B.seg[1])*s;
      paint(cur, B.color, id);
      while(tot < len){
        let best = -1, bs = -0.3, bl = 0;       // 真後ろに近い向きへは進まない
        for(let e=0; e<3; e++){
          const r = nbr(cur, e);
          if(col[r] >= 0) continue;
          // 別の帯と辺で接すると 1 つの大きな塊に見える
          if([0, 1, 2].some(f => { const z = nbr(r, f); return col[z] === B.color && own[z] !== id; })) continue;
          if(pinched(r, B.color) && rng() > touch) continue;
          const ex = tdx(cur, r), ey = tdy(cur, r), l = Math.hypot(ex, ey);
          const sc = (ex*Math.cos(th) + ey*Math.sin(th)) / l;
          if(sc > bs){ bs = sc; best = r; bl = l; }
        }
        if(best < 0) break;
        paint(best, B.color, id);
        cur = best; tot += bl; run += bl;
        if(run > seg){
          run = 0; seg = randRange(rng, B.seg[0], B.seg[1])*s;
          th += side*randRange(rng, B.turn[0], B.turn[1])*Math.PI/180;
          if(rng() < 0.7) side = -side;          // 折れる向きを交互に寄せてジグザグにする
        }
      }
    }
  }
  if(progress) progress(0.4);
  const G = P.fill, compact = P.compact ?? 0.7;
  const order = Array.from({length: nt}, (_, i) => i);
  for(let i=nt-1; i>0; i--){
    const j = Math.floor(rng()*(i+1)), v = order[i];
    order[i] = order[j]; order[j] = v;
  }
  for(const q0 of order){
    if(col[q0] >= 0) continue;
    let g = G[0], gs = -Infinity;
    for(const c of G){
      let near = 0;
      for(let e=0; e<3; e++) if(col[nbr(q0, e)] === c.color) near++;
      const sc = 1 - got[c.color]/(c.frac*total) - near*(P.repel ?? 1.5);
      if(sc > gs){ gs = sc; g = c; }
    }
    const id = shapes++, goal = randRange(rng, g.size[0], g.size[1])*a0;
    const mem = [q0];
    let ar = area[q0], sx = 0, sy = 0;
    paint(q0, g.color, id);
    while(ar < goal){
      let best = -1, bs = Infinity;
      for(const m of mem) for(let e=0; e<3; e++){
        const r = nbr(m, e);
        if(col[r] >= 0) continue;
        let shared = 0;
        for(let f=0; f<3; f++) if(own[nbr(r, f)] === id) shared++;
        const d = Math.hypot(tdx(q0, r) - sx/mem.length, tdy(q0, r) - sy/mem.length) / s;
        const sc = d*(0.75 + 0.5*rng()) - shared*compact + (pinched(r, g.color) ? 1 : 0);
        if(sc < bs){ bs = sc; best = r; }
      }
      if(best < 0) break;
      paint(best, g.color, id);
      mem.push(best); ar += area[best]; sx += tdx(q0, best); sy += tdy(q0, best);
    }
  }
  // 緑どうしの境界に残る三角形 1 個ぶんの歯を相手側へ倒す。残すと輪郭が鋸歯になり、
  // 実物の「長い辺が数本」の境界に見えない
  for(let p=0; p<(P.smooth ?? 4); p++) for(const t of order){
    const g = G.find(c => c.color === col[t]);
    if(!g) continue;
    const cnt = new Array(nc).fill(0);
    for(let e=0; e<3; e++) cnt[col[nbr(t, e)]]++;
    const o = G.find(c => c !== g && cnt[c.color] === 2 && cnt[g.color] === 1 && got[c.color] < c.frac*total*1.1);
    if(o) paint(t, o.color, -1);
  }
  if(progress) progress(0.6);

  /* --- 3. ラスタ化 --- */
  const out = new Uint8Array(w*h);
  const drawn = {...mesh, X: X.map(v => v*kx), Y: Y.map(v => v*ky), dx: (a, b) => dx(a, b)*kx, dy: (a, b) => dy(a, b)*ky};
  rasterShards(drawn, w, h, (i, t) => { out[i] = col[t]; });
  if(progress) progress(1);
  return {type:'shards', w, h, index: out};
}

// 三角形メッシュ。w×h のトーラスを隙間も重なりも無く覆う三角形 nt 個を返す。
// 三角形 t の頂点 e の座標は (X[T[3t+e]] + w*KX[3t+e], Y[T[3t+e]] + h*KY[3t+e])。周期番号 KX / KY を持つのは、
// 短辺が数段しかない横長・縦長では「最も近い像」が正しい頂点とは限らず、裏返った三角形を正常と誤認するため。
// N[3t+e] は頂点 e の対辺を共有する相手の 3t'+e'。向きは全て同じ (面積が正)
export function shardMesh(w, h, seed, scale, P, rng = mulberry32(seed ^ 0x3c6e)){
  const edge = P.edge * (w/512) / scale, ROW = Math.sqrt(3)/2;   // ROW: 正三角格子の段の高さ / 辺長
  // 厳密割り切り格子。段数は偶数 (1 段ごとに半個ずらすため)
  let nx = Math.max(6, Math.round(w / edge)), ny = 2 * Math.max(3, Math.round(h / (2*ROW*edge)));
  // 短辺が 6 段に満たないと上の下限でセルが潰れ、図形が帯状に伸びる。1.5 倍を超えて潰れるときは 4 段まで減らし、
  // それでも収まらない分は辺を縮めてセルを正三角形に保つ。短辺方向の周期より大きい図形はタイル可能な図案では
  // 作れないので、縮みは避けられない。2 段にすると縮みは減るが、帯が短辺を貫いて縦縞に見える
  const flat = (w/nx) / (h/ny) * ROW;
  if(flat > 1.5){
    ny = 2 * Math.max(2, Math.round(h / (2*ROW*edge)));
    nx = Math.max(4, Math.round(w / (h/ny / ROW)));
  } else if(flat < 1/1.5){
    nx = Math.max(4, Math.round(w / edge));
    ny = 2 * Math.max(2, Math.round(h / (2*ROW * w/nx)));
  }
  const cw = w/nx, ch = h/ny, nv = nx*ny, nt = 2*nv;
  const s = Math.sqrt(cw*ch / ROW);              // 正三角格子に直したときの辺長
  const a0 = cw*ch/2;                            // 三角形の平均面積
  const X = new Float64Array(nv), Y = new Float64Array(nv);
  const T = new Int32Array(nt*3 + 1), KX = new Int32Array(nt*3 + 1), KY = new Int32Array(nt*3 + 1);   // 末尾は作業用
  const N = new Int32Array(nt*3);
  const put = (k, i, j) => {
    T[k] = wrapI(j, ny)*nx + wrapI(i, nx); KX[k] = Math.floor(i/nx); KY[k] = Math.floor(j/ny);
  };
  // 上向き 2v と下向き 2v+1 が格子点 v に 1 組ずつ付く
  const tri = (i, j, down) => 3*(2*(wrapI(j, ny)*nx + wrapI(i, nx)) + down);
  for(let j=0; j<ny; j++) for(let i=0; i<nx; i++){
    const o = j & 1, v = j*nx + i, up = tri(i, j, 0), dn = tri(i, j, 1);
    X[v] = (i + o*0.5)*cw; Y[v] = j*ch;
    put(up, i, j); put(up+1, i+1, j); put(up+2, i+o, j+1);
    put(dn, i, j); put(dn+1, i+o, j+1); put(dn+2, i+o-1, j+1);
    N[up] = tri(i+1, j, 1) + 1; N[up+1] = dn + 2; N[up+2] = tri(i+o, j-1, 1);
    N[dn] = tri(i+o-1, j+1, 0) + 2; N[dn+1] = tri(i-1, j, 0); N[dn+2] = up + 1;
  }
  const dx = (i, j) => X[T[j]] - X[T[i]] - w*(KX[i]-KX[j]);
  const dy = (i, j) => Y[T[j]] - Y[T[i]] - h*(KY[i]-KY[j]);
  const triArea = (a, b, c) => (dx(a, b)*dy(a, c) - dy(a, b)*dx(a, c)) / 2;
  // 針のような三角形は、辺がほぼ重なって走る「線」に見えるので作らせない
  const minA = P.minA*a0, minH = P.minH*s, maxL = (P.maxL ?? 2.2)*s;
  const sound = (a, b, c) => {
    const A = triArea(a, b, c);
    if(A < minA) return false;
    const L = Math.max(Math.hypot(dx(a, b), dy(a, b)), Math.hypot(dx(b, c), dy(b, c)), Math.hypot(dx(c, a), dy(c, a)));
    return 2*A/L > minH && L < maxL;
  };
  const fansOf = () => {
    const F = Array.from({length: nv}, () => []);
    for(let k=0; k<nt*3; k++) F[T[k]].push((k/3) | 0);
    return F;
  };
  const passes = P.passes ?? 6, jit = P.jit*s, flip = P.flip, D = nt*3;
  for(let pass=0; pass<passes; pass++){
    const F = fansOf();
    for(let v=0; v<nv; v++){
      const ox = X[v], oy = Y[v], a = rng()*Math.PI*2, m = Math.sqrt(rng())*jit;
      X[v] = ox + m*Math.cos(a); Y[v] = oy + m*Math.sin(a);
      if(!F[v].every(t => sound(3*t, 3*t+1, 3*t+2))){ X[v] = ox; Y[v] = oy; }
    }
    for(let k=0; k<nt*3; k++){
      if(rng() > flip) continue;
      // 三角形 q=(a,b,c) と r=(d,c,b) が作る四角形の対角線を bc から ad へ替える
      const q = k - k%3, e = k%3, o = N[k], r = o - o%3, f = o%3;
      const b = q + (e+1)%3, c = q + (e+2)%3;
      // d を q の周期番号に合わせる (r の側の b とのずれを足す)
      const rb = r + (f+2)%3;
      T[D] = T[o]; KX[D] = KX[o] + KX[b] - KX[rb]; KY[D] = KY[o] + KY[b] - KY[rb];
      if(!sound(k, b, D) || !sound(k, D, c)) continue;
      const nCA = N[b], nAB = N[c], nBD = N[r + (f+1)%3], nDC = N[rb];
      // 段数が少ないと q と r が 2 辺以上を共有しうる。つなぎ替えの相手が自分自身になるので見送る
      if([nCA, nAB, nBD, nDC].some(n => n - n%3 === q || n - n%3 === r)) continue;
      const C = [k, b, D, k, D, c].map(i => [T[i], KX[i], KY[i]]);
      C.forEach(([v, kx, ky], i) => { const n = (i < 3 ? q : r - 3) + i; T[n] = v; KX[n] = kx; KY[n] = ky; });
      const pair = (i, j) => { N[i] = j; N[j] = i; };
      pair(q, nBD); pair(q+2, nAB); pair(q+1, r+2); pair(r, nDC); pair(r+1, nCA);
    }
  }
  return {nx, ny, nv, nt, s, a0, X, Y, T, N, dx, dy, triArea, fans: fansOf()};
}

// 三角形ごとに、中心が内側にある画素を fill(画素番号, 三角形番号) へ渡す。
// 画素中心がちょうど辺に乗ると、丸め誤差しだいで両側から漏れたり二重に塗られたりする。動かなかった格子の辺で
// 実際に起きるので、判定点を丸め誤差より十分大きく画素より十分小さい量 (EX ≫ EY) だけ右下へずらして避ける
export function rasterShards(mesh, w, h, fill){
  const { nt, X, Y, T, dx, dy } = mesh, EX = 1e-6, EY = 1e-8;
  for(let t=0; t<nt; t++){
    const a = 3*t, x0 = X[T[a]], y0 = Y[T[a]];
    const px = [x0, x0+dx(a, a+1), x0+dx(a, a+2)], py = [y0, y0+dy(a, a+1), y0+dy(a, a+2)];
    const y1 = Math.ceil(Math.max(...py));
    for(let y=Math.floor(Math.min(...py)); y<=y1; y++){
      const yc = y + 0.5 + EY;
      let lo = Infinity, hi = -Infinity;
      for(let e=0; e<3; e++){
        const f = (e+1)%3;
        if((py[e] <= yc) === (py[f] <= yc)) continue;
        const x = px[e] + (yc - py[e])/(py[f] - py[e])*(px[f] - px[e]);
        if(x < lo) lo = x;
        if(x > hi) hi = x;
      }
      const row = wrapI(y, h)*w, x1 = Math.ceil(hi - 0.5 - EX);
      for(let x=Math.ceil(lo - 0.5 - EX); x<x1; x++) fill(row + wrapI(x, w), t);
    }
  }
}

/* ================= 鱗図案 (genCells、wz.89 Puma 系) ================= */
// ポーランド wz.89 Puma: 明るい網目が暗いセルを区切る 2 色の爬虫類図案。実物の布地写真で見える特徴と、それを担う仕組み:
//   - 鱗の大きさが場所で連続的に変わり、大きい鱗の帯と細かい鱗の帯ができる
//     → 低周波の周期ノイズ (size) で最小間隔 r を変えた点群 (ポアソンディスク) を置き、最寄りの点で平面を分ける
//   - 大きい鱗の間は細い線、細かい鱗の間は太い地になり、最も細かい所では離れた粒に見える
//     → 線の半幅 line を size に連動させ、別の低周波ノイズと鱗ごとの差 (vary) で揺らす
//   - 角は丸く、辺は少し曲がり、くびれた鱗や細長い鱗が混じる
//     → 「2 番目に近い鱗までの距離」を滑らかな最小値で取って角を丸め (round)、座標を小さく歪ませ (warp)、
//       隣り合う 2 点を 1 枚の鱗にまとめる (merge)
//   線の判定は (2 番目に近い鱗までの距離 − 最寄りの鱗までの距離) / 2。辺の中ほどでは二等分線までの距離に等しく、
//   鱗の角に近づくほど小さくなるので、線が 3 本集まる所が自然に太る。まとめた鱗の内側でも段差が出ない
// genSplinter のパワー図は輪郭が直線で、間隔もキャンバス全体で一定 (ジッタ格子) なので使えない。
// 図案は u ではなく「512px・scale 1.0 基準の単位」の W×H トーラス上で組み、画素数はラスタ化にだけ使う。
// 点の取捨が画素数に左右されないので、縦横比の丸め (cellSites) が一致する限りプレビューと書き出しの配置は同じになる。
// トーラス上で閉じるので opt.tileable は参照せず、縮小生成もしないので opt.baseMax も参照しない。
export function cellSites(w, h, seed, scale, P){
  // 縦横比は 2 の対数で 1/24 刻みに丸める (丸めによる伸縮は最大 1.5%)。縮小プレビューは高さの丸めで縦横比が
  // 僅かにずれ、そのまま使うと点の採否が変わって別の配置になる。よく使う比 (1:1 / 5:4 / 4:3 / √2 / 3:2 / 16:9 / 2:1 /
  // Letter) は境目から離れているが、丸めの境目に近い比 (1200×1024 など) では寸法ごとに両側に分かれうる。
  // アプリは基準寸法 (opt.ref) を渡して防ぐ
  const ar = 2 ** (Math.round(Math.log2(h/w)*24)/24);
  // 短辺に大きい鱗が 1 枚は収まる広さを確保する。短辺が足りない横長と低スケールでは、その分だけ図案を縮める。
  // この間はスケールを変えても絵が変わらない。範囲は「横 ÷ 縦 × 0.29」以下 (16:9 は ×0.52、4:1 は ×1.17、8:1 は ×2.3、16:1 は ×4.7 まで)
  const W = 512*scale*Math.max(1, (P.minSpan ?? 150) / (512*scale*Math.min(1, ar))), H = W*ar;
  // 周期ノイズの格子数。軸ごとに 3 以上を保証し、低スケールや細長いキャンバスで場が一定値に潰れるのを防ぐ
  const gx = c => Math.max(3, Math.round(W/c)), gy = c => Math.max(3, Math.round(H/c));
  // grad: 値ではなく勾配を補間する (-1..1)。輪郭の歪みに値の補間を使うと、縦横に引き伸ばされた鱗が目立つ
  const noise = (cell, salt, grad) => {
    // 1 画素で 7 回引くので、pvnoise と同じ補間を格子点の値を先に並べた表で行う
    const nx = gx(cell), ny = gy(cell), s = seed ^ salt, ax = nx/W, ay = ny/H;
    const tab = new Float64Array(nx*ny);
    for(let j=0; j<ny; j++) for(let i=0; i<nx; i++) tab[j*nx+i] = hash2(i, j, s);
    const gc = tab.map(v => Math.cos(v*Math.PI*2)*1.5), gs = tab.map(v => Math.sin(v*Math.PI*2)*1.5);
    return (x, y) => {
      const X = x*ax, Y = y*ay, ix = Math.floor(X), iy = Math.floor(Y);
      const i0 = wrapI(ix, nx), i1 = i0+1 < nx ? i0+1 : 0, j0 = wrapI(iy, ny)*nx, j1 = j0+nx < tab.length ? j0+nx : 0;
      const fx = X-ix, fy = Y-iy, u = fade(fx), v = fade(fy);
      if(grad){
        const g = (k, dx, dy) => gc[k]*dx + gs[k]*dy;
        const p = g(j0+i0, fx, fy), q = g(j1+i0, fx, fy-1);
        const t = p + (g(j0+i1, fx-1, fy) - p)*u;
        return t + (q + (g(j1+i1, fx-1, fy-1) - q)*u - t)*v;
      }
      const a = tab[j0+i0], c = tab[j1+i0];
      const t = a + (tab[j0+i1]-a)*u;
      return t + (c + (tab[j1+i1]-c)*u - t)*v;
    };
  };
  const n1 = noise(P.size.cell, 0x4d1b), n2 = noise(P.size.cell*0.5, 0x2e97);
  const raw = (x, y) => n1(x, y) + 0.35*n2(x, y);
  // 順位で 0..1 の一様分布に直す。シードや格子数によらず、細かい所と大きい所が必ず同じ割合で出る
  const Q = 64, smp = new Float64Array(Q*Q);
  for(let j=0; j<Q; j++) for(let i=0; i<Q; i++) smp[j*Q+i] = raw((i+0.5)/Q*W, (j+0.5)/Q*H);
  smp.sort();
  const lo = smp[0], step = (smp[Q*Q-1] - lo)/255 || 1, rank = new Float64Array(257);
  for(let b=0, k=0; b<257; b++){
    while(k < Q*Q && smp[k] < lo + b*step) k++;
    rank[b] = k/(Q*Q);
  }
  const size = (x, y) => {                       // 0 = 最も細かい所、1 = 最も大きい所
    const t = Math.min(255.999, Math.max(0, (raw(x, y) - lo)/step)), b = t | 0;
    return sstep(P.size.lo, P.size.hi, rank[b] + (rank[b+1] - rank[b])*(t - b));
  };
  const [r0, r1] = P.r, spread = P.spread ?? 0;
  // 最小間隔つきの点群。候補数を先に決め、候補ごとの乱数消費を一定にする
  const rng = mulberry32(seed ^ 0x71c5);
  const B = r1*(1 + spread)*1.25, bx = Math.max(1, Math.floor(W/B)), by = Math.max(1, Math.floor(H/B));
  const bins = Array.from({length: bx*by}, () => []);
  const sites = [];
  const binAt = (x, y) => Math.min(by-1, (y/H*by) | 0)*bx + Math.min(bx-1, (x/W*bx) | 0);
  // (x, y) の周囲 ring 区画にある点を、周期像 (mx, my) つきで渡す。fn が false を返したら打ち切る
  const around = (x, y, ring, fn) => {
    const ix = Math.floor(x/W*bx), iy = Math.floor(y/H*by);
    for(let j=iy-ring; j<=iy+ring; j++) for(let i=ix-ring; i<=ix+ring; i++){
      const mx = Math.floor(i/bx), my = Math.floor(j/by);
      for(const s of bins[(j-my*by)*bx + i-mx*bx]) if(fn(s, s.x + mx*W, s.y + my*H, mx, my) === false) return false;
    }
    return true;
  };
  const tries = Math.ceil((P.tries ?? 9)*W*H/(r0*r0));
  for(let k=0; k<tries; k++){
    const x = rng()*W, y = rng()*H, r = r0*(r1/r0)**size(x, y)*(1 + spread*(2*rng() - 1));
    if(!around(x, y, 1, (s, X, Y) => (X-x)**2 + (Y-y)**2 >= (r + s.r)**2/4)) continue;
    const s = {x, y, r, g: sites.length, kx: 0, ky: 0};
    sites.push(s); bins[binAt(x, y)].push(s);
  }
  // merge: 最寄りの点と 2 つで 1 枚にする。g は鱗の番号、(kx, ky) は相手から見た周期のずれ
  const paired = new Uint8Array(sites.length);
  for(const s of sites){
    if(paired[s.g] || hash2(s.g, 1, seed ^ 0x5b3d) >= (P.merge ?? 0)) continue;
    let best = null, bd = Infinity, bmx = 0, bmy = 0;
    around(s.x, s.y, 1, (o, X, Y, mx, my) => {
      const d = (X-s.x)**2 + (Y-s.y)**2;
      if(o !== s && !paired[o.g] && d < bd){ bd = d; best = o; bmx = mx; bmy = my; }
    });
    if(!best) continue;
    paired[s.g] = paired[best.g] = 1;
    best.g = s.g; best.kx = bmx; best.ky = bmy;
  }
  return {W, H, sites, around, binAt, size, noise};
}
export function genCells(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh } = refSize(w, h, opt);
  const { W, H, around, binAt, size, noise } = cellSites(rw, rh, seed, scale, P);
  if(progress) progress(0.2);
  const warps = P.warp.map(({cell, amp}, i) => ({
    amp, u: noise(cell, 0x1a35 + i*17, true), v: noise(cell, 0x6c71 + i*17, true)}));
  const reach = P.warp.reduce((a, q) => a + q.amp, 0)*Math.SQRT2;
  const [k0, k1] = P.round, kmax = Math.max(k0, k1);
  const [t0, t1] = P.line, wob = noise(P.wobble.cell, 0x3f09), wa = P.wobble.amp, vary = P.vary ?? 0;
  // 線の幅は 1 画素を下回らせない。画素の中心 1 点で判定するので、細いと線が途切れて鱗どうしがつながる
  // 基準寸法の画素も下回らせない (書き出しだけ線が細くならないように)
  const tmin = 0.5*Math.max(W/Math.min(w, rw), H/Math.min(h, rh));
  const tmax = Math.max(tmin, Math.max(t0, t1)*(1 + vary)*(1 + wa)), w0 = P.warpMin ?? 1;
  const ux = W/w, uy = H/h, out = new Uint8Array(w*h);
  // 画素を区画に分け、届きうる点だけへ候補を絞ってから塗る。点の格子 1 マス分の候補は使い回す
  const bw = Math.max(4, Math.round(12/ux)), pool = new Map();
  // 番号が同じでも周期像が違えば別の鱗
  const same = (a, b) => a.g === b.g && a.kx === b.kx && a.ky === b.ky;
  const cand = [], cx = [], cy = [], cg = [], cv = [], gd = [];
  for(let y0=0; y0<h; y0+=bw){
    const y1 = Math.min(h, y0+bw);
    for(let x0=0; x0<w; x0+=bw){
      const x1 = Math.min(w, x0+bw);
      const mx = (x0+x1)/2*ux, my = (y0+y1)/2*uy, home = binAt(mx, my);
      let near = pool.get(home);
      if(!near){
        near = [];
        around(mx, my, 2, (s, X, Y, ix, iy) => { near.push({X, Y, g: s.g, kx: ix-s.kx, ky: iy-s.ky, d: 0}); });
        pool.set(home, near);
      }
      let first = near[0], second = Infinity;
      for(const a of near){ a.d = Math.hypot(a.X-mx, a.Y-my); if(a.d < first.d) first = a; }
      for(const a of near) if(a.d < second && !same(a, first)) second = a.d;
      const lim = second + Math.hypot((x1-x0)*ux, (y1-y0)*uy) + 2*reach + 5*kmax;
      let n = 0, ng = 0;
      for(const a of near){
        if(a.d > lim) continue;
        let g = -1;
        for(let i=0; i<n && g < 0; i++) if(same(a, cand[i])) g = cg[i];
        cx[n] = a.X; cy[n] = a.Y; cand[n] = a;
        cg[n++] = g < 0 ? ng : g;
        if(g < 0) cv[ng++] = 1 + vary*(2*hash2(a.g, 2, seed ^ 0x5b3d) - 1);
      }
      for(let y=y0; y<y1; y++) for(let x=x0; x<x1; x++){
        const px = (x+0.5)*ux, py = (y+0.5)*uy;
        let qx = px, qy = py;
        const f = size(px, py), m = w0 + (1 - w0)*f;
        for(const q of warps){ qx += m*q.amp*q.u(px, py); qy += m*q.amp*q.v(px, py); }
        for(let i=0; i<ng; i++) gd[i] = Infinity;
        for(let i=0; i<n; i++){
          const dx = cx[i]-qx, dy = cy[i]-qy, d = dx*dx + dy*dy;
          if(d < gd[cg[i]]) gd[cg[i]] = d;
        }
        let a = 0;
        for(let i=1; i<ng; i++) if(gd[i] < gd[a]) a = i;
        const da = Math.sqrt(gd[a]);
        let b = Infinity;
        for(let i=0; i<ng; i++) if(i !== a && gd[i] < b) b = gd[i];
        // 滑らかな最小値は本来の最小値より最大でも k·ln(枚数) しか小さくならない。鱗の奥はここで決まる
        if((Math.sqrt(b) - da - kmax*Math.log(ng))/2 > tmax) continue;
        const k = k0 + (k1 - k0)*f;
        let sum = 0;
        for(let i=0; i<ng; i++) if(i !== a) sum += Math.exp((da - Math.sqrt(gd[i]))/k);
        const half = Math.max(tmin, (t1 + (t0 - t1)*f) * cv[a] * (1 + wa*2*(wob(px, py) - 0.5)));
        // 他の鱗が無い (キャンバス全体が 1 枚) ときは線を引かない
        out[y*w + x] = sum > 0 && -k*Math.log(sum)/2 < half ? 1 : 0;
      }
    }
    if(progress) progress(0.2 + 0.8*y1/h);
  }
  return {type:'cells', w, h, index: out};
}

/* ================= 雨線図案 (genRain、シュトリヒタルン系) ================= */
// 東ドイツ Strichtarn / ポーランド Deszczyk などの「レインパターン」: 無地の地色の上に、
// 細く短い縦ダッシュ (Strich) を 1 方向へ密に刷った 2 色図案。参照写真 (refs/private/strichtarn.jpg
// を 512px 換算) で見える実物の特徴と、それを担う仕組み:
//   - ダッシュは縦の「列 (レーン)」に緩く揃う。完全な格子ではなく列ごとに x が微妙にずれ、
//     列内の縦位置も列ごとに位相が違う → 列レーン (laneJit) + 列位相 (phase) + ダッシュ個別の小ジッタ (dashJit)
//   - 同じ列の上下のダッシュは接触せず、必ず隙間がある (実測 中央 18px) → セル高 = len + gap とし、
//     長さを「セル高 − 最小隙間」以下に clamp して構造的に非重複にする
//   - 長さは 0.6〜1.4 倍程度に散り、太さは ±20%。傾きは中央 −2.5° でほぼ平行 (q10〜q90 で 10° 幅)
//     → 各値を hash2 で一様に散らす。tiltVar を大きくすると扇状に交差して別物になる
//   - 端は角ばらず丸い (スクリーン刷りの丸端) → 線分から半径 th/2 のカプセルとして塗る
// genSplinter の applyRain (1px 固定幅・傾きなし) の一般化だが、applyRain を置き換えると
// splinter の出力ハッシュが変わるため別関数にしている (docs/01-tech-verification.md「決定性と互換」)。
// 長さの単位は全て 512px・scale 1.0 基準 px。opt.baseMax は参照せず常に実寸で生成する
// (計算量はダッシュの被覆画素数に線形で、縮小 → 拡大の経路を通らないので丸端が階段化しない)。
export function genRain(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh, kx, ky } = refSize(w, h, opt);   // 以下の寸法・座標は基準寸法の px。画素を塗る所だけ出力へ換算する
  const u = (rw/512) / scale;
  const th0 = Math.max(1, P.thick * u);
  // 厳密割り切り格子 (トーラス上で閉じるので、タイル境界に継ぎ目も格子ずれも出ない)。
  // 列間隔は太さの 3 倍を下限にし、u が小さいとき (scale 大 / 小キャンバス) に隣列と融合して
  // 塗り潰しになるのを防ぐ (applyRain と同じ理由)
  const nx = Math.max(1, Math.round(rw / Math.max(P.spacing * u, 3 * th0)));
  const cellH = (P.len + P.gap) * u;
  const ny = Math.max(1, Math.round(rh / cellH));
  const cw = rw / nx, ch = rh / ny;
  // ch * 0.5 を上限にするのは、極端なパラメータ (小さい ch や大きい P.minGap) で
  // ch - minGap が負になり、下の len clamp が破綻する (負の長さ・負の起点範囲) のを防ぐため。
  // 通常のパラメータ (ch ≈ len+gap の実寸、minGap は gap の数分の1) では ch*0.5 に届かず無効
  const minGap = Math.min(Math.max(2, (P.minGap ?? P.gap * 0.4) * u), ch * 0.5);
  const dens = P.density ?? 1;
  const laneJit = P.laneJit ?? 0.3, dashJit = P.dashJit ?? 0.15;
  const lenVar = P.lenVar ?? 0.4, thVar = P.thickVar ?? 0.2;
  const tilt0 = (P.tilt ?? 0) * Math.PI / 180, tiltVar = (P.tiltVar ?? 0) * Math.PI / 180;
  const color = P.color ?? 1;
  const out = new Uint8Array(w*h);   // 0 = 地色
  for(let gx=0; gx<nx; gx++){
    // 列ごとの定数: レーンの x オフセットと縦位相。定数シフトなので周期境界は保たれる
    const laneX = (gx + 0.5 + laneJit * (hash2(gx, 0, seed ^ 0x1e57) - 0.5)) * cw;
    const phase = hash2(gx, 1, seed ^ 0x4b2d);
    for(let gy=0; gy<ny; gy++){
      if(hash2(gx, gy, seed ^ 0x2f83) > dens) continue;
      const cx = laneX + dashJit * (hash2(gx, gy, seed ^ 0x6a19) - 0.5) * cw;
      let len = P.len * u * (1 + lenVar * (2 * hash2(gx, gy, seed ^ 0x5c71) - 1));
      // 下限は th0 ではなく 1: 「同じ列は接触しない」構造的保証を優先する。ch - minGap が th0 を
      // 下回るほど極端なパラメータでは、ダッシュは太さより短い点に退化する (通常パラメータでは
      // ch - minGap >> th0 なので、この下限変更で結果は変わらない)
      len = Math.max(1, Math.min(len, ch - minGap));
      const th = th0 * (1 + thVar * (2 * hash2(gx, gy, seed ^ 0x3e0b) - 1));
      // 起点はセル内で「長さを引いた残り」に収める → 同一列のダッシュは接触しない
      const y0 = (gy + phase) * ch + hash2(gx, gy, seed ^ 0x7d45) * (ch - len);
      const a = tilt0 + tiltVar * (2 * hash2(gx, gy, seed ^ 0x0c97) - 1);
      const dx = Math.sin(a), dy = Math.cos(a);
      const r = th / 2, r2 = r * r;
      const x1 = cx + dx * len, y1 = y0 + dy * len;
      const bx0 = Math.floor((Math.min(cx, x1) - r)*kx), bx1 = Math.ceil((Math.max(cx, x1) + r)*kx);
      const by0 = Math.floor((Math.min(y0, y1) - r)*ky), by1 = Math.ceil((Math.max(y0, y1) + r)*ky);
      for(let y=by0; y<=by1; y++){
        let yy = y; if(wrap) yy = wrapI(y, h); else if(y < 0 || y >= h) continue;
        for(let x=bx0; x<=bx1; x++){
          let xx = x; if(wrap) xx = wrapI(x, w); else if(x < 0 || x >= w) continue;
          // 画素中心から線分への距離が r 以下ならカプセル内部
          const px = (x + 0.5)/kx - cx, py = (y + 0.5)/ky - y0;
          let t = px * dx + py * dy; if(t < 0) t = 0; else if(t > len) t = len;
          const ex = px - dx * t, ey = py - dy * t;
          if(ex*ex + ey*ey <= r2) out[yy*w + xx] = color;
        }
      }
    }
    if(progress && (gx & 7) === 7) progress(gx / nx);
  }
  if(progress) progress(1);
  return {type:'rain', w, h, index: out};
}

/* ================= 格子図案 (genGrid、デザートナイト系) ================= */
// 米陸軍 Desert Night Camouflage (1980 年代、暗視装置対策のオーバーガーメント): 暗いオリーブの地に
// 明るいカーキの正方形が等間隔の格子状に並び、その格子が丸ごと欠落する不規則な暗斑が重なる 2 色図案。
// 参照写真 (refs/private/desert_night.jpg、6000×4000 布地写真を render.mjs --compare と同じ cover 換算
// 4000 → 512 の 0.128 倍) で見える実物の特徴と、それを担う仕組み:
//   - 明色は「線」ではなく正方形セル側。格子の暗線 (幅 0.4 ピッチ) が明の正方形 (0.6 ピッチ) を区切る
//     → 1 ピッチを sub セルに分け、先頭 sq セルを明・残りを暗にする (sub 5 / sq 3 = duty 0.6)
//   - 格子自体は等間隔・等幅。参照で格子が波打つのは布地の歪みで、印刷の揺らぎではない → ジッタは入れない
//     (均一セル幅を前提にする SVG 出力 gridToSvg の契約とも両立する)
//   - 暗斑は 1〜2 ピッチの小欠落から 10 ピッチ超の大斑まで幅広く、縁はギザギザで正方形が部分的に欠ける
//     → セル座標の周期 fbm を quantile で被覆目標に閾値化 (サブセル粒度なので正方形が縁で部分欠けする)
//   - 暗斑の周辺では正方形が「薄く残る」ゴースト域があり、2 色に量子化すると正方形単位でまばらに欠けて見える
//     → 閾値の上側 soft 帯で正方形単位に hash2 確率脱落 (サブセル粒度の確率脱落は砂粒ノイズになる)
// 暗斑の寸法は canvas 分割数や 512 基準 px ではなくピッチ単位 (P.blotch.size) で持ち、ノイズ格子数 nx を
// 正方形数 nSq から求める。オクターブは nx·lac^i を整数に丸めるので周期が閉じ、scale 追従は構造的に保たれる
// (docs/01-tech-verification.md「斑点の塊がスケールに追従しない」の轍を避ける)。
// セルグリッド構造なので genGrowth と同じ grid を返し SVG 出力に対応する。index は grid の最近傍展開で、
// PNG と SVG は同じ図形になる。rng は使わず hash2 / pvnoise / vnoise だけで決定的。opt.baseMax は参照しない。
export function genGrid(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh } = refSize(w, h, opt);
  const u = (rw/512) / scale;
  const sub = P.sub ?? 5, sq = P.sq ?? 3;
  const pitchPx = P.pitch * u;
  // 正方形数はキャンバスを厳密に割り切る (トーラス上で格子が閉じる)。上限 floor(w/sub) はセル幅 ≥ 1px の
  // 下限クランプ: これを超える scale ではサブピクセルのセルが最近傍展開で飛び、正方形や線が欠ける
  // (genRain の「列間隔の下限」と同じ判断)。以降は同じ出力になる
  const nSqX = Math.max(1, Math.min(Math.round(rw / pitchPx), Math.floor(rw / sub)));
  const nSqY = Math.max(1, Math.min(Math.round(rh / pitchPx), Math.floor(rh / sub)));
  const gw = nSqX * sub, gh = nSqY * sub;
  const B = P.blotch;
  // 暗斑ノイズの 1 段目格子数 (ピッチ単位の差し渡し B.size で割る)。整数でなければ周期にならない
  const nx0 = Math.max(1, Math.round(nSqX / B.size)), ny0 = Math.max(1, Math.round(nSqY / B.size));
  const oct = B.oct ?? 4, gain = B.gain ?? 0.5, lac = B.lac ?? 2;
  const field = new Float32Array(gw*gh);
  for(let gy=0; gy<gh; gy++){
    const fy = (gy + 0.5) / gh;
    for(let gx=0; gx<gw; gx++){
      const fx = (gx + 0.5) / gw;
      let amp = 1, f = 1, sum = 0, norm = 0;
      for(let o=0; o<oct; o++){
        const nx = Math.max(1, Math.round(nx0 * f)), ny = Math.max(1, Math.round(ny0 * f));
        sum += amp * (wrap ? pvnoise(fx*nx, fy*ny, nx, ny, seed + o*101)
                           : vnoise(fx*nx, fy*ny, seed + o*101));
        norm += amp; amp *= gain; f *= lac;
      }
      field[gy*gw+gx] = sum / norm;
    }
    if(progress && (gy & 15) === 15) progress(0.6 * gy / gh);
  }
  // 被覆目標の分位点を閾値にする (seed で被覆が振れない)。soft 帯は正方形単位の確率脱落
  const thr = quantile(field, B.cover);
  const soft = B.soft ?? 0;
  const grid = new Uint8Array(gw*gh);   // 0 = 地色 (線 + 暗斑)、1 = 明の正方形
  for(let gy=0; gy<gh; gy++){
    if((gy % sub) >= sq) continue;      // 横線の行
    const sy = Math.floor(gy / sub);
    for(let gx=0; gx<gw; gx++){
      if((gx % sub) >= sq) continue;    // 縦線の列
      const i = gy*gw + gx;
      if(field[i] <= thr) continue;     // 暗斑の芯 (サブセル粒度)
      if(soft > 0){
        // 正方形の中心セルの値で判定し、正方形全体を同じ結果にする
        const sx = Math.floor(gx / sub);
        const cx = sx*sub + (sq >> 1), cy = sy*sub + (sq >> 1);
        const p = (field[cy*gw + cx] - thr) / soft;
        if(p < 1 && hash2(sx, sy, seed ^ 0x6d1d) >= p) continue;
      }
      grid[i] = 1;
    }
  }
  if(progress) progress(0.8);
  const index = new Uint8Array(w*h);
  for(let y=0;y<h;y++){
    const gy = Math.min(gh-1, Math.floor(y*gh/h));
    for(let x=0;x<w;x++){
      const gx = Math.min(gw-1, Math.floor(x*gw/w));
      index[y*w+x] = grid[gy*gw+gx];
    }
  }
  if(progress) progress(1);
  return {type:'grid', w, h, index, grid:{gw, gh, cellPx: w/gw, cellColor: grid}};
}

/* ================= 虫食い縞図案 (genWorm、wz.68 Moro 系) ================= */
// ポーランドの wz.68 Moro: 明るい地に、虫食い状の暗い短線が一方向へ密に並ぶ 2 色図案。
// 実物で見える特徴と、それを担う仕組み (長さの単位は縞の間隔 = 1 ピッチ):
//   - 縞は平行だが周期はすぐに乱れ、端が隣とつながったり二股に分かれたりする
//     → 白色ノイズを横方向だけ帯域制限 (細い山 − 広い山) し、縦方向に len だけ引き伸ばして閾値で切る。
//       帯域が 1 つに絞られた場は縞の間隔がそろい、縞のずれる所が連結と分岐になる。
//       genWoodland / genDigital (退役) の fbm 閾値は幅の違う成分が混ざるのでこの形にならない
//   - 線の縁は数珠のようにこぶ立ち、線の間に小さな点、線の中に小さな穴が散る
//     → 向きを持たない細かい帯域のノイズ (lump) を rough の強さで足す
//   - 線の向きは場所ごとに少し傾き、ゆるく波打つ → 低周波ノイズで横へずらして読む (sway / wave)。
//     横方向の波長を縦の 2 倍に取るのは、ずらし量が横に急変すると縞の間隔が伸び縮みして太い塊ができるため
// 場は 1 ピッチ = WORM_CELLS セルの格子で作り、画素へは 2 次 B スプラインで補間する。格子はピッチ数
// (wormGrid) だけで決まるので、768px のプレビューと大きな書き出しで形が変わらず、輪郭も階段化しない。
// 四則演算と平方根しか使わない (Math.sin などはエンジンによって末尾の桁が違い得る)。opt.baseMax は参照しない
const WORM_CELLS = 8;
const WORM_MIN_PX = 4;      // 1 ピッチの下限 (線幅が約 2px)。これより細かいと線が画素ノイズに潰れる
const WORM_EDGE = 768;      // 格子を決める基準の長辺。src/lib/generate.ts の PREVIEW_EDGE と同じ値にする
// 縞の本数 (横 nx / 縦 ny)。書き出しの画素数から直接決めると、プレビュー寸法の丸めだけで ny が 1 ずれ、
// 別の絵になることがある。そこで src/lib/generate.ts の previewSize と同じ式で長辺を WORM_EDGE に縮め、
// その寸法から決める。細かさの下限もこの寸法で見るので、上限に当たる scale でもプレビューと一致する。
// アプリは基準寸法 (opt.ref) を渡すので常に揃う。渡さない呼び出し (tools/render.mjs など) では、長辺が WORM_EDGE 未満の画像や、
// 縮小を重ねて縦横比が丸め 1 回分ずれた画像どうしで、1 本ずれて別の絵になることがある
export function wormGrid(w, h, scale, P){
  const k = Math.min(1, WORM_EDGE / Math.max(w, h));
  const cw = Math.max(1, Math.round(w*k)), ch = Math.max(1, Math.round(h*k));
  const nx = Math.max(2, Math.round(Math.min(512*scale/P.pitch, cw/WORM_MIN_PX)));
  return {nx, ny: Math.max(2, Math.round(nx*ch/cw))};
}
// 半径 r セル、総和 1 の釣鐘形 (1-t^2)^3
function wormKernel(r){
  const n = Math.ceil(r) - 1, k = new Float32Array(2*n+1);
  let s = 0;
  for(let i=-n;i<=n;i++){ const t = 1 - (i/r)*(i/r); k[i+n] = t*t*t; s += k[i+n]; }
  for(let i=0;i<k.length;i++) k[i] /= s;
  return k;
}
// 周期境界の 1 次元畳み込み (縦 / 横)
function wormBlur(src, W, H, r, vertical){
  const k = wormKernel(r), n = k.length >> 1, dst = new Float32Array(W*H);
  if(vertical){
    for(let y=0;y<H;y++) for(let i=-n;i<=n;i++){
      const a = y*W, b = wrapI(y+i, H)*W, c = k[i+n];
      for(let x=0;x<W;x++) dst[a+x] += c * src[b+x];
    }
  } else {
    const line = new Float32Array(W + 2*n);
    for(let y=0;y<H;y++){
      for(let x=-n;x<W+n;x++) line[x+n] = src[y*W + wrapI(x, W)];
      for(let x=0;x<W;x++){
        let s = 0;
        for(let i=0;i<k.length;i++) s += k[i] * line[x+i];
        dst[y*W+x] = s;
      }
    }
  }
  return dst;
}
// a − b を標準偏差 1 にそろえる
function wormBand(a, b){
  let s = 0;
  for(let i=0;i<a.length;i++){ a[i] -= b[i]; s += a[i]*a[i]; }
  s = Math.sqrt(s / a.length) || 1;
  for(let i=0;i<a.length;i++) a[i] /= s;
  return a;
}
// 閾値の両側それぞれで、min セル未満の孤立した点を反対側へ倒す (画素化したとき 1px の砂粒になる)
function wormDespeckle(f, W, H, thr, min){
  const seen = new Uint8Array(f.length), list = [];
  for(let s=0;s<f.length;s++){
    if(seen[s]) continue;
    const on = f[s] > thr;
    list.length = 0; list.push(s); seen[s] = 1;
    for(let q=0;q<list.length;q++){
      const i = list[q], x = i % W, y = (i-x)/W;
      for(let d=0;d<4;d++){
        const j = d === 0 ? y*W + wrapI(x+1, W) : d === 1 ? y*W + wrapI(x-1, W)
                : d === 2 ? wrapI(y+1, H)*W + x : wrapI(y-1, H)*W + x;
        if(!seen[j] && f[j] > thr === on){ seen[j] = 1; list.push(j); }
      }
    }
    if(list.length < min) for(const i of list) f[i] = on ? thr - 0.1 : thr + 0.1;
  }
}
export function genWorm(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  // ピッチ数はキャンバスを厳密に割り切る (トーラス上で縞が閉じる)
  const { rw, rh } = refSize(w, h, opt), q = WORM_CELLS, {nx, ny} = wormGrid(rw, rh, scale, P);
  // 非タイル生成では周囲に余白 M セルを足して作り、畳み込みの回り込みが画面に入らないようにする
  const M = wrap ? 0 : Math.ceil(q * (Math.max(P.len, P.wide, 2*P.lump) + P.sway/2)) + 2;
  const gw = nx*q, gh = ny*q, W = gw + 2*M, H = gh + 2*M;
  const noise = salt => {
    const f = new Float32Array(W*H);
    for(let y=0,i=0;y<H;y++) for(let x=0;x<W;x++,i++) f[i] = hash2(x-M, y-M, seed ^ salt) - 0.5;
    return f;
  };
  const strip = wormBlur(noise(0x51f3), W, H, P.len*q, true);
  const field = wormBand(wormBlur(strip, W, H, P.line*q, false), wormBlur(strip, W, H, P.wide*q, false));
  if(progress) progress(0.3);
  const grain = noise(0x2b7d);
  const iso = r => wormBlur(wormBlur(grain, W, H, r, true), W, H, r, false);
  const lump = wormBand(iso(P.lump*q), iso(2*P.lump*q));
  for(let i=0;i<field.length;i++) field[i] += P.rough * lump[i];
  if(progress) progress(0.6);
  // 面積比は分位点で合わせる (シードで振れない)
  const thr = quantile(field, 1 - P.dark);
  wormDespeckle(field, W, H, thr, P.minCells);
  if(progress) progress(0.7);
  // ずらしは波長の違う 2 段の平均。1 段だと格子の行にそろって折れ目が並び、横の帯に見える
  const bends = [1, 1.6].map((m, i) => ({
    nx: Math.max(2, Math.round(nx / (2*m*P.wave))), ny: Math.max(2, Math.round(ny / (m*P.wave))), seed: seed ^ (0x77a1 + i)}));
  const bend = (u, v) => {
    let s = 0;
    for(const b of bends) s += wrap ? pvnoise(u*b.nx, v*b.ny, b.nx, b.ny, b.seed) : vnoise(u*b.nx, v*b.ny, b.seed);
    return (s/2 - 0.5) * P.sway * q;
  };
  const out = new Uint8Array(w*h), row = new Float32Array(W);   // 0 = 地色
  const at = wrap ? wrapI : (v, n) => v < 0 ? 0 : v >= n ? n-1 : v;
  for(let y=0;y<h;y++){
    const v = (y + 0.5) / h, gy = v*gh - 0.5 + M, iy = Math.floor(gy + 0.5), fy = gy - iy;
    const a0 = 0.5*(0.5-fy)*(0.5-fy), a2 = 0.5*(0.5+fy)*(0.5+fy), a1 = 1 - a0 - a2;
    const r0 = at(iy-1, H)*W, r1 = at(iy, H)*W, r2 = at(iy+1, H)*W;
    for(let x=0;x<W;x++) row[x] = a0*field[r0+x] + a1*field[r1+x] + a2*field[r2+x];
    for(let x=0;x<w;x++){
      const u = (x + 0.5) / w;
      const gx = u*gw - 0.5 + M + bend(u, v), ix = Math.floor(gx + 0.5), fx = gx - ix;
      const b0 = 0.5*(0.5-fx)*(0.5-fx), b2 = 0.5*(0.5+fx)*(0.5+fx);
      if(b0*row[at(ix-1, W)] + (1-b0-b2)*row[at(ix, W)] + b2*row[at(ix+1, W)] > thr) out[y*w+x] = 1;
    }
    if(progress && (y & 63) === 63) progress(0.7 + 0.3*y/h);
  }
  if(progress) progress(1);
  return {type:'worm', w, h, index: out};
}

/* ================= 多層グラデーション (マルチカム系) ================= */
// 実物の識別点は「輪郭はくっきり、面の中は無段階に色が移る」こと。離散色の帯では階調が等高線に見えるため、
// index の n 以上を「2 色の中間」に割り当てて階調を表す: 組 (lo < hi) を辞書順に並べ、各組 BLEND_STEPS 段。
// 復号に要るのは色数 n だけなので、形状と着色の分離は保たれる (Uint8 に収まるのは n <= 7)。
const BLEND_STEPS = 11;
export function blendIndex(n, lo, hi, step){   // step 1..BLEND_STEPS (大きいほど hi 寄り)
  return n + (lo*(2*n-1-lo)/2 + (hi-lo-1))*BLEND_STEPS + step - 1;
}
// 周期 gradient noise。value noise (pvnoise) は閾値で切ると格子に沿った角張りが輪郭に出る
function pgnoise(gx, gy, nx, ny, seed){ return pgnoiseOf(nx, ny, seed)(gx, gy); }
// 同じ格子のノイズを走査順に何度も引く用。直前と同じ升なら四隅の勾配 (重い三角関数) を使い回す
function pgnoiseOf(nx, ny, seed){
  let cx = NaN, cy = NaN, ax = 0, ay = 0, bx = 0, by = 0, qx = 0, qy = 0, dx = 0, dy = 0;
  const angle = (i, j) => hash2(wrapI(i, nx), wrapI(j, ny), seed) * Math.PI*2;
  return (gx, gy) => {
    const ix = Math.floor(gx), iy = Math.floor(gy), fx = gx-ix, fy = gy-iy;
    if(ix !== cx || iy !== cy){
      cx = ix; cy = iy;
      let t = angle(ix, iy);     ax = Math.cos(t); ay = Math.sin(t);
      t = angle(ix+1, iy);       bx = Math.cos(t); by = Math.sin(t);
      t = angle(ix, iy+1);       qx = Math.cos(t); qy = Math.sin(t);
      t = angle(ix+1, iy+1);     dx = Math.cos(t); dy = Math.sin(t);
    }
    const u = fade(fx), v = fade(fy);
    const a = ax*fx + ay*fy, b = bx*(fx-1) + by*fy;
    const c = qx*fx + qy*(fy-1), d = dx*(fx-1) + dy*(fy-1);
    return (a + (b-a)*u)*(1-v) + (c + (d-c)*u)*v;
  };
}
function sstep(a, b, x){ x = (x-a)/(b-a); x = x<0 ? 0 : x>1 ? 1 : x; return x*x*(3-2*x); }
// 64x64 のブルーノイズ閾値表 (最大の空隙へ順に打つ)。階調の段の境目を散らす (白色ノイズだと粒が溜まって見える)
let BLUE = null;
function blueNoise(){
  if(BLUE) return BLUE;
  const n = 64, N = n*n, e = new Float64Array(N), k = new Float64Array(N), o = new Float32Array(N);
  for(let i=0;i<N;i++){
    const x = i%n, y = (i/n)|0, dx = Math.min(x, n-x), dy = Math.min(y, n-y);
    e[i] = hash2(x, y, 0x5eed)*1e-3;
    k[i] = Math.exp(-(dx*dx+dy*dy)/4.5);
  }
  for(let r=0;r<N;r++){
    let m = 0;
    for(let i=1;i<N;i++) if(e[i] < e[m]) m = i;
    o[m] = (r+.5)/N;
    const mx = m%n, my = (m/n)|0;
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) e[y*n+x] += k[((y-my+n)&63)*n + ((x-mx+n)&63)];
  }
  return BLUE = o;
}
/* --- 筆致。図形はすべて円の列 [x, y, r, 横伸び] で表し、円の包絡が輪郭になる --- */
// 折れ点を Catmull-Rom で結び、半径を滑らかに変えながら円を並べる
function inkLine(pts, rad, out){
  const n = pts.length, P = i => pts[Math.max(0, Math.min(n-1, i))];
  const cr = (a, b, c, d, t) => .5*(2*b + (c-a)*t + (2*a-5*b+4*c-d)*t*t + (3*b-a-3*c+d)*t*t*t);
  for(let i=0;i<n-1;i++){
    const a = P(i-1), b = P(i), c = P(i+1), d = P(i+2);
    const m = Math.max(2, Math.ceil(Math.hypot(c[0]-b[0], c[1]-b[1])/4));
    for(let s=0;s<=m;s++){
      const t = s/m;
      out.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), Math.max(2, rad[i] + (rad[i+1]-rad[i])*fade(t)), 1]);
    }
  }
  return out;
}
// inkLine の円は 4 du おきで、太い胴では重なりすぎて遅い。輪郭の誤差が 0.2 du 以下になる間隔まで間引く
function inkThin(shape){
  let last = null;
  return shape.filter(c => {
    if(last && c[2] > 6 && Math.hypot(c[0]-last[0], c[1]-last[1]) < c[2]*.15) return false;
    last = c;
    return true;
  });
}
const INK = {
  // 太筆の斑: 横へ流れる背骨 + 上下非対称のこぶ + 枝。両端は丸く、太さが途中で変わる
  brush(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]);
    const n = Math.max(2, Math.round(len/randRange(r, 38, 62)));
    const sl = randRange(r, L.slope?.[0] ?? -.22, L.slope?.[1] ?? .22), bow = randRange(r, -1, 1)*len*(L.bow ?? .1);
    const pts = [], rad = [], out = [];
    for(let i=0;i<=n;i++){
      const t = i/n - .5;
      pts.push([t*len + randRange(r, -8, 8), t*len*sl + bow*(1-4*t*t) + randRange(r, -1, 1)*th*.55]);
      rad.push(th*(i===0 || i===n ? randRange(r, .42, .72) : randRange(r, .55, 1.15)));
    }
    inkLine(pts, rad, out);
    const lobes = Math.round(len/60*randRange(r, .6, 1.6)*(L.lobes ?? 1));
    for(let k=0;k<lobes;k++){
      const q = pts[Math.min(n, 1 + ((r()*(n-1))|0))];
      out.push([q[0] + randRange(r, -18, 18), q[1] + (r()<.5 ? -1 : 1)*th*randRange(r, .5, 1), th*randRange(r, .45, .8), randRange(r, 1.1, 1.9)]);
    }
    const br = L.branch ? Math.floor(L.branch) + (r() < L.branch%1 ? 1 : 0) : 0;
    for(let k=0;k<br;k++){
      const q = pts[(r()*(n+1))|0], bl = len*randRange(r, .28, .5), dir = r()<.5 ? -1 : 1;
      // steep: 焦茶の一部は横棒から縦に立ち上がって L 字・T 字になる
      const a = (L.steep && r()<.5 ? randRange(r, 1.1, 1.5) : randRange(r, .12, .5)) * (r()<.5 ? -1 : 1);
      const e = [q[0] + dir*bl*Math.cos(a), q[1] + bl*Math.sin(a)];
      const m = [(q[0]+e[0])/2 + randRange(r, -10, 10), (q[1]+e[1])/2 + randRange(r, -12, 12)];
      inkLine([q, m, e], [th*randRange(r, .6, .9), th*randRange(r, .45, .85), th*randRange(r, .35, .75)], out);
    }
    return out;
  },
  // 段違いの塊: 短い太筆を少しずつ横へずらして積む。段差と入隅のある輪郭になる。周りに点が散る
  clod(r, L){
    const out = [], n = L.k[0] + Math.floor(r()*(L.k[1]-L.k[0]+1)), dir = r()<.5 ? -1 : 1;
    let x = 0, y = 0, x0 = 0, x1 = 0, y1 = 0;
    for(let i=0;i<n;i++){
      const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), tilt = randRange(r, -.22, .22), pts = [], rad = [];
      const m = Math.max(2, Math.round(len/34));
      for(let j=0;j<=m;j++){
        const t = j/m - .5;
        pts.push([x + t*len, y + t*len*tilt + randRange(r, -.35, .35)*th]);
        rad.push(th*(j===0 || j===m ? randRange(r, .45, .8) : randRange(r, .6, 1.2)));
      }
      inkLine(pts, rad, out);
      x0 = Math.min(x0, x-len/2); x1 = Math.max(x1, x+len/2); y1 = y;
      x += (r()<.75 ? dir : -dir)*len*randRange(r, .3, .8); y += th*randRange(r, 1.1, 1.9);
    }
    const sat = Math.floor(randRange(r, L.sat[0], L.sat[1]+1));
    for(let i=0;i<sat;i++){
      const side = r()<.5 ? x0 - randRange(r, 18, 70) : x1 + randRange(r, 18, 70);
      INK.dot(r, {r: [L.r[0]*.45, L.r[0]*.95]}, r()<.6 ? side : randRange(r, x0, x1), r()<.6 ? randRange(r, -20, y1+20) : (r()<.5 ? -1 : 1)*randRange(r, 34, 52) + y1/2, out);
    }
    return out;
  },
  // 横長の丸い点
  dot(r, L, ox=0, oy=0, out=[]){
    const R = randRange(r, L.r[0], L.r[1]), an = randRange(r, -.25, .5), e = R*randRange(r, .1, .5), q = randRange(r, .054, .108);
    for(let i=-2;i<=2;i++) out.push([ox + i/2*e*Math.cos(an), oy + i/2*e*Math.sin(an), R*(1-q*i*i), 1.25]);
    return out;
  },
  // 横に 3〜4 個並ぶ点
  row(r, L){
    const out = [], n = 3 + ((r()*2)|0);
    for(let i=0, x=0;i<n;i++, x+=randRange(r, 44, 66)) INK.dot(r, L, x, randRange(r, -7, 7), out);
    return out;
  },
  // 草の茎: ほぼ垂直の細い棒。半分ほどは短い横枝を持つ
  stalk(r, L){
    const len = randRange(r, L.len[0], L.len[1]), wd = randRange(r, L.r[0], L.r[1]), a = randRange(r, -.13, .13);
    const p = [], q = [];
    for(let i=0;i<=4;i++){
      const t = i/4 - .5;
      p.push([t*len*Math.sin(a) + randRange(r, -3, 3), t*len*Math.cos(a)]);
      q.push(wd*randRange(r, .7, 1.15));
    }
    const out = inkLine(p, q, []);
    if(r() < .55){
      const k = p[(r()*4)|0], d = r()<.5 ? -1 : 1, l = randRange(r, 35, 80);
      inkLine([k, [k[0]+d*l, k[1]+randRange(r, -14, 8)]], [wd*.8, wd*.45], out);
    }
    return out;
  },
  // DPM の筆の運び: 弓なりに払った太い線。根元寄りが太く、先は細い丸い舌になる。
  // fork: 途中から同じ側へ小さい角度で分かれる指 (草の束・枝)。angle は水平からの傾き (負が右上がり)
  sweep(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), out = [];
    const a0 = randRange(r, L.angle[0], L.angle[1]) + (r()<.5 ? Math.PI : 0), bend = randRange(r, -1, 1)*(L.bend ?? .8);
    const n = Math.max(3, Math.round(len/Math.max(26, th*1.1)));
    const stroke = (x, y, a, l, m, w, turn) => {
      const pts = [[x, y]], rad = [w*randRange(r, .45, .8)];
      for(let i=1;i<=m;i++){
        const t = i/m, d = a + turn*t + randRange(r, -1, 1)*(L.wave ?? .3);
        x += Math.cos(d)*l/m; y += Math.sin(d)*l/m;
        pts.push([x, y]);
        rad.push(w*(i===m ? randRange(r, .22, .42) : (1.12 - .55*t)*randRange(r, .72, 1.18)));
      }
      inkLine(pts, rad, out);
      return pts;
    };
    const x0 = -Math.cos(a0+bend/2)*len/2, y0 = -Math.sin(a0+bend/2)*len/2;
    const pts = stroke(x0, y0, a0, len, n, th, bend);
    const k = Math.floor(L.fork ?? 0) + (r() < (L.fork ?? 0)%1 ? 1 : 0), side = r()<.5 ? -1 : 1;
    for(let i=0;i<k;i++){
      const j = Math.min(n-1, 1 + Math.floor(r()*(n-1)*.8)), q = pts[j], s = r()<.8 ? side : -side;
      stroke(q[0], q[1], a0 + bend*j/n + s*randRange(r, .5, L.spread ?? 1.3), len*randRange(r, .28, .6), 3, th*randRange(r, .45, .85), -s*randRange(r, 0, .7));
    }
    return out;
  },
  // 牙・笹の葉 (陸自 1 型系): いびつな胴から、根元が太く先が針のように尖る腕が横へ伸びる。同じ側に 2 本並ぶと、
  // 付け根に狭い入江ができる。slope: 腕の傾きの範囲 (左右どちら向きでも下がりが正)、steep: 縦へ伸びる腕の割合、fork: 腕の途中で枝分かれする確率
  fang(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), out = [];
    // 腕・枝: 曲がりながら単調に細る。根元の半径 w、先端は 1.5 du
    const claw = (x, y, a, l, w, fork) => {
      const m = Math.max(4, Math.round(l/Math.max(12, w*.55))), turn = randRange(r, -.55, .55), pts = [], rad = [], pow = randRange(r, .75, 1.35);
      const p1 = randRange(r, 0, 6.28), p2 = randRange(r, .7, 1.3);
      for(let i=0;i<=m;i++){
        const t = i/m, d = a + turn*t + .3*Math.sin(p1 + t*5*p2);
        if(i){ x += Math.cos(d)*l/m; y += Math.sin(d)*l/m; }
        pts.push([x, y]);
        rad.push(1.5 + (w-1.5)*Math.pow(1-t, pow)*(1 + .22*Math.sin(p1*2 + t*9*p2)*Math.min(1, 3*t)));
        if(fork && i === Math.round(m*.35)) claw(x, y, d + (r()<.5 ? -1 : 1)*randRange(r, .45, .95), l*randRange(r, .35, .6), w*randRange(r, .45, .65), false);
      }
      inkLine(pts, rad, out);
    };
    // 胴: 向きは問わず、幅が大きく変わる。hook: 一方へ曲がる量。曲がりは片側 1.3 rad までにし、輪に閉じるのを防ぐ
    const a0 = randRange(r, 0, Math.PI), bl = len*(L.body ?? .4), n = Math.max(2, Math.round(bl/(th*.8))), pts = [], rad = [], hook = randRange(r, -1, 1)*(L.hook ?? 0);
    let x = -Math.cos(a0)*bl/2, y = -Math.sin(a0)*bl/2, a = a0;
    for(let i=0;i<=n;i++){
      pts.push([x, y]); rad.push(th*randRange(r, .6, 1.2));
      a = Math.max(a0-1.3, Math.min(a0+1.3, a + randRange(r, -.5, .5) + hook/n)); x += Math.cos(a)*bl/n; y += Math.sin(a)*bl/n;
    }
    inkLine(pts, rad, out);
    // 胴の両端も腕と同じく細らせ、円い端を残さない
    for(const [i, b] of [[0, a0+Math.PI], [n, a]]) claw(pts[i][0], pts[i][1], b + randRange(r, -.4, .4), rad[i]*randRange(r, 2.4, 4), rad[i]*.96, false);
    const k = L.arms[0] + Math.floor(r()*(L.arms[1]-L.arms[0]+1));
    let side = r()<.5 ? -1 : 1;
    for(let i=0;i<k;i++){
      const j = Math.min(n, Math.floor((i + r())/k*(n+1))), up = r() < (L.steep ?? 0);
      const s = randRange(r, L.slope[0], L.slope[1]), dir = up ? (r()<.5 ? -1 : 1)*(Math.PI/2 + randRange(r, -.45, .45)) : side<0 ? Math.PI - s : s;
      const w = rad[j]*randRange(r, .6, 1.05);
      claw(pts[j][0] + (up ? 0 : side*(rad[j]-w)*.6), pts[j][1] + randRange(r, -.6, .6)*rad[j], dir, len*randRange(r, .4, .75)*(up ? .7 : 1), w, r() < (L.fork ?? 0));
      if(r() < .6) side = -side;
    }
    return inkThin(out);
  },
  // 途切れ途切れの枝 (2015M 系): 緩く曲がる 1 本の筋を、長さの不揃いな片に切って並べる。片の間には下の色が cut (du) だけのぞく。
  // chip: 片の長さ (太さ r に対する比)、head: 先頭の片が筋の半分ほどの長い枝になる確率、lanes: 並べる筋の数。複数なら扇形に開き、片を横にも散らして石を撒いたような群れにする
  trail(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), out = [];
    const a0 = randRange(r, 0, Math.PI*2), bend = randRange(r, -1, 1)*(L.bend ?? .8), lanes = L.lanes ? L.lanes[0] + Math.floor(r()*(L.lanes[1]-L.lanes[0]+1)) : 1;
    // 筋の上の点。曲率が一定の弧で、s は端からの長さ、o は横へのずれ
    const at = (s, o) => {
      const t = s/len, a = a0 + bend*(t-.5), k = Math.abs(bend) < .01 ? null : len/bend;
      const x = k ? k*(Math.sin(a) - Math.sin(a0)) : Math.cos(a0)*(s-len/2), y = k ? k*(Math.cos(a0) - Math.cos(a)) : Math.sin(a0)*(s-len/2);
      return [x - Math.sin(a)*o, y + Math.cos(a)*o];
    };
    for(let k=0;k<lanes;k++){
      const lane = (k - (lanes-1)/2)*(th*2 + (L.cut[0]+L.cut[1])/2);
      let s = lanes > 1 ? randRange(r, 0, .4)*len : 0, first = r() < (L.head ?? 0);
      while(s < len){
        const w = th*(first ? 1 : randRange(r, .45, 1.15)), l = first ? len*randRange(r, .35, .6) : w*randRange(r, L.chip[0], L.chip[1]);
        const m = Math.max(2, Math.round(l/(th*2))), pts = [], rad = [], skew = randRange(r, -.8, .8)*w, off = lane*(.6 + .8*s/len) + randRange(r, -1, 1)*(lanes > 1 ? .85 : .35)*w;
        for(let i=0;i<=m;i++){
          const t = i/m;
          pts.push(at(s + w*.6 + t*l, off + (t-.5)*skew + (first ? randRange(r, -.3, .3)*w : 0)));
          rad.push(w*(i===0 || i===m ? randRange(r, .4, .85) : randRange(r, .75, 1.2)));
        }
        if(lanes === 1 || r() < .72) inkLine(pts, rad, out);   // 群れでは所々を抜く。抜かないと格子に並んで見える
        s += l + w*1.2 + randRange(r, L.cut[0], L.cut[1]);
        first = false;
      }
    }
    return out;
  },
  // 両端の細い横長の葉
  leaf(r, L){
    const len = randRange(r, L.len[0], L.len[1]), wd = randRange(r, L.r[0], L.r[1]), dy = len/2*Math.sin(randRange(r, -.3, .12));
    return inkLine([[-len/2, -dy], [randRange(r, -10, 10), randRange(r, -4, 4)], [len/2, dy]], [wd*.45, wd, wd*.4], []);
  },
  // 直線の辺と尖った角を持つ三角片 (BME 系)。内心から各頂点へ半径を 0 まで縮める内接円の列は、合わせるとちょうど三角形になる。
  // 角を残すには、版の側を ripple:0, round:0 にする
  tri(r, L){
    const R = randRange(r, L.r[0], L.r[1]), a0 = randRange(r, 0, Math.PI*2), out = [];
    const v = [0, 1, 2].map(k => { const a = a0 + (k + randRange(r, -.16, .16))*Math.PI*2/3; return [Math.cos(a)*R, Math.sin(a)*R]; });
    const side = v.map((_, k) => Math.hypot(v[(k+1)%3][0]-v[(k+2)%3][0], v[(k+1)%3][1]-v[(k+2)%3][1])), sum = side[0]+side[1]+side[2];
    const cx = v.reduce((a, p, k) => a + p[0]*side[k], 0)/sum, cy = v.reduce((a, p, k) => a + p[1]*side[k], 0)/sum;
    const area = Math.abs((v[1][0]-v[0][0])*(v[2][1]-v[0][1]) - (v[2][0]-v[0][0])*(v[1][1]-v[0][1])), m = Math.ceil(R/2);
    for(const [x, y] of v) for(let i=0;i<=m;i++) out.push([cx + (x-cx)*i/m, cy + (y-cy)*i/m, area/sum*(1-i/m), 1]);
    return out;
  },
  // 平筆を下へ引いた跡 (縦リザード系)。毛 1 束を縦の列 1 本とし、列を隙間なく並べて面にする。
  // 引き始め (上端) は 1 本の滑らかな線でそろい、引き終わりは束ごとに長さが違うので、先の細い指と、離れた短い線に割れる。
  // 毛はどの筆跡でもほぼ真下を向く。幅の狭い筆は縦の縞に、上端を大きく傾けた幅広の筆は斜めの帯になり、帯でも掠れは下へ垂れる。
  // wide: 筆の幅、len: 引く長さ、slant: 上端の傾き (右下がりが正)、r: 束の太さ (半径)、fray: 掠れる長さ (len 比)、
  // taper: 左右の端の列を短くする量 (0 で同じ長さ、1 で端が 0)、dash: 指の先に短い線が続く確率、
  // slit: 面の中に残る縦の抜けの数、fringe: 横の縁に沿って短い線が並ぶ確率 (左右それぞれ)
  broom(r, L){
    const wide = randRange(r, L.wide[0], L.wide[1]), len = randRange(r, L.len[0], L.len[1]), slant = randRange(r, L.slant[0], L.slant[1]);
    const R = randRange(r, L.r[0], L.r[1]), m = Math.max(3, Math.round(wide/(R*1.2))), out = [];
    const lean = randRange(r, -.09, .09), amp = Math.min(wide*.13, len*.07), bow = randRange(r, -.12, .12)*wide;
    // 左右の縁は別々にうねる。間の列は両者の中間を通るので、筆跡の幅が途中で変わる
    const wave = () => { const a = r()*6.28, b = r()*6.28, f = randRange(r, 3, 6)/len, g = randRange(r, 10, 16)/len; return y => amp*(Math.sin(a + y*f) + .35*Math.sin(b + y*g)); };
    const eL = wave(), eR = wave();
    const at = (t, y) => (t-.5)*wide + lean*y + eL(y)*(1-t) + eR(y)*t;
    // 列の上端。両端は左右で違う量だけ落とす (そろえると、どの縞も墓石のような丸い頭になる)
    const drop = [r(), r()*.35].map(v => v*Math.min(wide*.45, len*.3));
    if(r() < .5) drop.reverse();
    const top = t => (t-.5)*wide*slant + bow*(1-4*(t-.5)*(t-.5)) + drop[t<.5 ? 0 : 1]*Math.pow(Math.abs(2*t-1), 2.2) - len/2;
    const line = (t, a, b, w0, w1, curl=0) => {   // 縦の線 1 本。半径を w0 から w1 へ細らせ、先を curl だけ横へ曲げる
      const n = Math.max(1, Math.ceil((b-a)/(Math.min(w0, w1*2)*.6)));
      for(let i=0;i<=n;i++){ const v = i/n, y = a + (b-a)*v; out.push([at(t, y) + curl*v*v, y, w0 + (w1-w0)*Math.pow(v, 1.6), 1]); }
    };
    const slits = Array.from({length: Math.floor(L.slit*r()*2)}, () => ({i: 1 + Math.floor(r()*(m-1)), w: r()<.6 ? 1 : 2, a: randRange(r, .25, .85), l: randRange(r, .06, .2)}));
    const p1 = r()*6.28, p2 = r()*6.28, p3 = r()*6.28, head = [];
    let left = 0, reach = 1, curl = 0;
    for(let i=0;i<=m;i++){
      const t = i/m, a = top(t);
      head.push([at(t, a), a]);
      const l = len*(.82 + .16*Math.sin(p1 + t*3.1) + .1*Math.sin(p2 + t*7.3))*(1 - L.taper*Math.pow(Math.abs(2*t-1), 2.5));
      const fray = l*randRange(r, L.fray[0], L.fray[1])*(.7 + .3*Math.sin(p3 + t*4));
      // 指: 1〜3 列ずつまとまって伸びる
      if(left-- <= 0){ left = Math.floor(r()*3); reach = r()<.4 ? randRange(r, 0, .3) : randRange(r, .45, 1); curl = randRange(r, -1.8, 1.8)*R; }
      const solid = a + l - fray, end = solid + fray*reach*randRange(r, .8, 1.05);
      const cuts = slits.filter(s => i >= s.i && i < s.i + s.w).map(s => [a + l*s.a + randRange(r, -.02, .02)*len, a + l*(s.a + s.l*randRange(r, .7, 1.1))]).sort((p, q) => p[0]-q[0]);
      let y = a;
      for(const [c0, c1] of cuts) if(c0 > y && c1 < solid){ line(t, y, c0, R, R*.75); y = c1; }
      line(t, y, solid, R, R);
      if(end > solid + R) line(t, solid, end, R, R*.45, curl);
      // 筆が離れた後に残る短い線
      for(let q = end + randRange(r, 1.6, 3.5)*R;r() < L.dash && q < a + l*1.25;){
        const d = randRange(r, 1.5, 7)*R;
        line(t + randRange(r, -.2, .2)/m, q, q + d, R*randRange(r, .5, .75), R*.42, randRange(r, -.6, .6)*R);
        q += d + randRange(r, 1.6, 3.5)*R;
      }
    }
    inkLine(head, head.map(() => R), out);
    // 横の縁に沿う短い線。毛先が浮いた側に 1〜4 列並ぶ
    for(const s of [0, 1]) if(r() < L.fringe){
      const a = top(s), k = 1 + Math.floor(r()*4), y0 = a + len*randRange(r, .05, .4), y1 = y0 + len*randRange(r, .3, .55);
      for(let c=1;c<=k;c++) for(let y=y0 + r()*R*8;y<y1;){
        const d = randRange(r, 3, 11)*R;
        if(r() < .8) line(s + (s ? 1 : -1)*(.9 + c*1.75)*R/wide, y, y + d, R*randRange(r, .5, .75), R*.42, randRange(r, -.6, .6)*R);
        y += d + randRange(r, 1.5, 4)*R;
      }
    }
    return out;
  },
  // 枝状の塊 (Soldier 2000 系): 向きを決めずに曲がる太い背骨に、こぶと腕が付く。
  // comb: 端の片側が裂けて、ほぼ平行な細い指が並ぶ確率。teeth: 縁から出る短い歯の数
  // armR: 腕の太さ (背骨の太さ比の範囲)。指定すると腕の先も背骨と同じ end で丸く止まり、先細りしない
  limb(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), out = [];
    const walk = (x, y, a, l, w, bend, end) => {
      const m = Math.max(2, Math.round(l/Math.max(24, w*1.15))), pts = [[x, y]], rad = [w*randRange(r, .4, .85)], dir = [a];
      let k = randRange(r, -1, 1);
      for(let i=1;i<=m;i++){
        k = Math.max(-1, Math.min(1, k*.55 + randRange(r, -.9, .9)));   // 曲がる向きに少し慣性を持たせ、S 字と鉤の両方を出す
        a += k*bend;
        x += Math.cos(a)*l/m; y += Math.sin(a)*l/m;
        pts.push([x, y]); dir.push(a);
        rad.push(w*(i===m ? end*randRange(r, .6, 1.2) : randRange(r, .45, 1.3)));
      }
      inkLine(pts, rad, out);
      return {pts, rad, dir};
    };
    const a0 = randRange(r, 0, Math.PI*2);
    const B = walk(-Math.cos(a0)*len/2, -Math.sin(a0)*len/2, a0, len, th, L.bend ?? .6, L.end ?? .5), n = B.pts.length;
    const pick = () => (r()*n)|0, sgn = () => r()<.5 ? -1 : 1;
    const count = v => Math.floor(v) + (r() < v%1 ? 1 : 0);
    const [arm0, arm1] = L.armR ?? [.4, .7], armEnd = L.armR ? L.end ?? .5 : .5;
    for(let k=count((L.lobes ?? 1)*len/th/3);k>0;k--){
      const i = pick(), a = B.dir[i] + sgn()*randRange(r, 1, 1.9), R = B.rad[i]*randRange(r, .45, .75);
      const d = B.rad[i]*randRange(r, .6, 1.05);
      out.push([B.pts[i][0] + Math.cos(a)*d, B.pts[i][1] + Math.sin(a)*d, R, 1]);
    }
    for(let k=count(L.arms ?? 0);k>0;k--){
      const i = pick();
      walk(B.pts[i][0], B.pts[i][1], B.dir[i] + sgn()*randRange(r, .7, 1.7), len*randRange(r, .25, .45), th*randRange(r, arm0, arm1), .5, armEnd);
    }
    if(r() < (L.comb ?? 0)){
      // 指は塊の端から同じ向きへ伸び、先へ細る。根元は塊の中に置き、間の溝が奥まで切れ込む
      const i = n-1, a = B.dir[i] + randRange(r, -.35, .35), k = 3 + ((r()*2)|0), gap = randRange(r, 31, 37);
      const [x, y] = B.pts[i], c = sgn()*randRange(r, .05, .2), R = Math.max(B.rad[i], gap*(k-1)/2);
      out.push([x, y, R, 1]);
      for(let f=0;f<k;f++){
        const o = (f - (k-1)/2)*gap, l = R*.7 + randRange(r, 55, 150), b = a + (f - (k-1)/2)*.05 + randRange(r, -.05, .05);
        const g = randRange(r, -.5, .3)*R, px = x - Math.sin(a)*o + Math.cos(a)*g, py = y + Math.cos(a)*o + Math.sin(a)*g, q = l*.55;
        inkLine([[px, py], [px + Math.cos(b)*q, py + Math.sin(b)*q], [px + Math.cos(b+c)*l, py + Math.sin(b+c)*l]],
                [gap*.5, randRange(r, 9.5, 12.5), randRange(r, 6.5, 9)], out);
      }
    }
    for(let k=count(L.teeth ?? 0);k>0;k--){   // 2〜3 本ずつ同じ向きに並ぶ
      const i = Math.min(n-2, pick()), s = sgn(), a = B.dir[i+1] + s*randRange(r, 1.1, 1.9), g = 2 + ((r()*2)|0);
      for(let t=0;t<g;t++){
        const v = (t+.5)/g, x = B.pts[i][0] + (B.pts[i+1][0]-B.pts[i][0])*v, y = B.pts[i][1] + (B.pts[i+1][1]-B.pts[i][1])*v;
        const e = Math.max(B.rad[i], B.rad[i+1]) + randRange(r, 9, 34);
        inkLine([[x, y], [x + Math.cos(a)*e, y + Math.sin(a)*e]], [randRange(r, 9, 13), randRange(r, 5, 8)], out);
      }
    }
    return out;
  },
  // アメーバ (ソ連 MKK 系): 短く曲がった太い胴の全周から、先の丸い突起が並んで伸びる。突起は付け根が細く先が膨らむので、
  // 突起の間の湾は口が狭く奥が丸い。胴を円にすると花やヒトデに見えるので、長さを持たせて曲げる。
  // step: 突起の間隔 (胴の縁に沿った du)、arm: 胴の縁から頭の中心までの長さ、head: 頭の半径、bay: 突起の頭どうしの隙間の下限、
  // fork: 突起の先がもう 1 つに分かれる確率
  amoeba(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), out = [];
    const a0 = randRange(r, 0, Math.PI*2), turn = randRange(r, -1, 1)*(L.bend ?? .8), n = 4, pts = [], rad = [], dir = [], heads = [];
    let x = 0, y = 0;
    for(let i=0;i<=n;i++){
      const a = a0 + turn*(i/n - .5);
      if(i){ x += Math.cos(a)*len/n; y += Math.sin(a)*len/n; }
      pts.push([x, y]); dir.push(a); rad.push(th*randRange(r, .75, 1.1));
    }
    for(const p of pts){ p[0] -= x/2; p[1] -= y/2; }
    inkLine(pts, rad, out);
    // 胴の縁を一周する道のり: 片側 → 端の半円 → 反対側 → 端の半円
    const cap = Math.PI*th, C = 2*(len + cap), k = Math.max(4, Math.round(C/L.step)), s0 = r()*C;
    for(let j=0;j<k;j++){
      const s = (s0 + (j + randRange(r, -.22, .22))*C/k + C) % C, back = s >= len + cap, q = back ? s - len - cap : s;
      const t = Math.min(1, q/len)*n, i = Math.min(n-1, Math.floor(t)), f = t - i;
      const at = g => back ? n - g : g, u = at(i), v = at(i + 1);   // 反対側は胴を逆向きにたどる
      const px = pts[u][0] + (pts[v][0]-pts[u][0])*f, py = pts[u][1] + (pts[v][1]-pts[u][1])*f, w = rad[u] + (rad[v]-rad[u])*f;
      const a = dir[u] + (dir[v]-dir[u])*f + (back ? Math.PI/2 : -Math.PI/2) + Math.max(0, q - len)/th + randRange(r, -.22, .22);
      const o = w*.5, neck = randRange(r, .7, .95);
      // ほかの突起の頭に触れる向きは引き直す。触れると湾が閉じて穴になる
      const free = (x, y, R) => heads.every(q => Math.hypot(x-q[0], y-q[1]) > R + q[2] + L.bay);
      for(let g=0;g<12;g++){
        const head = randRange(r, L.head[0], L.head[1])*(1 - g*.04), l = w + randRange(r, L.arm[0], L.arm[1])*(1 - g*.05), b = a + randRange(r, -.35, .35);
        const e = [px + Math.cos(b)*l, py + Math.sin(b)*l, head];
        if(!free(...e)) continue;
        inkLine([[px + Math.cos(a)*o, py + Math.sin(a)*o], [px + Math.cos(a)*(o + (l-o)*.5), py + Math.sin(a)*(o + (l-o)*.5)], e], [head*neck, head*neck, head], out);
        if(r() < (L.fork ?? 0)){
          const c = b + (r()<.5 ? -1 : 1)*randRange(r, .7, 1.2), h = head*randRange(r, .75, .95), d = (head + h)*randRange(r, .8, 1.05);
          const f = [e[0] + Math.cos(c)*d, e[1] + Math.sin(c)*d, h];
          if(free(...f)){ inkLine([e, f], [h*.8, h], out); heads.push(f); }
        }
        heads.push(e);
        break;
      }
    }
    return inkThin(out);
  },
  // 切れ込みのある葉 (ワインリーフ系): 葉軸の両側に裂片を並べ、縁に丸い歯 (teeth: inkFrill の書式) を植える。
  // 裂片は葉先寄りへ傾けて根元で融け合わせるので、裂片と裂片の間だけが深い切れ込みで残る。葉軸は縦から tilt だけ傾け、上下は半々にする。
  // len: 葉の長さ、wide: 幅 / 長さ、side: 片側の裂片の数、vary: 裂片を短くする量の最大 / 葉の半幅 (不ぞろいさ)、rib: 葉脈の長さ / 葉の長さ。葉脈は shape.vein に入れ、版の vein が別の色で刷る
  blade(r, L){
    const len = randRange(r, L.len[0], L.len[1]), half = len*randRange(r, L.wide[0], L.wide[1])/2, bow = randRange(r, -1, 1)*len*.09;
    const axis = t => [bow*(1 - 4*(t-.5)*(t-.5)), (t-.5)*len];
    const body = inkLine([axis(.2), axis(.45), axis(.72)], [half*.28, half*.34, half*.24], []);
    for(const dir of [-1, 1]){
      const n = L.side[0] + ((r()*(L.side[1]-L.side[0]+1))|0), pitch = len*.74/n;
      for(let k=0;k<n;k++){
        const t = .1 + (k + .5 + randRange(r, -.16, .16))*.74/n, R = pitch*randRange(r, .27, .43);
        const w = half*(t < .4 ? .74 + .65*t : 1 - .62*(t-.4)/.6)*randRange(r, .84, 1.12) - R*1.1, lift = randRange(r, .25, .7);
        const [x, y] = axis(t), l = Math.max(R, w - randRange(r, 0, L.vary)*half);
        const e = [x + dir*l, y + l*lift];
        inkLine([[x, y - pitch*.1], [x + dir*l*.55, y + l*.55*lift*.6], e], [R*1.15, R*1.1, R*.85], body);
        // 裂片の先は、大きさの違う 2〜3 の角に分かれる
        for(let c=-1;c<=1;c++){
          if(c === 0 && r() < .4) continue;
          const b = lift + c*randRange(r, .6, 1), g = R*randRange(r, .75, 1.35);
          inkLine([e, [e[0] + dir*Math.cos(b)*g, e[1] + Math.sin(b)*g]], [R*.6, R*randRange(r, .2, .42)], body);
        }
      }
    }
    const tip = axis(1), R = half*randRange(r, .2, .28);
    inkLine([axis(.7), [tip[0]*.5 + randRange(r, -.1, .1)*half, tip[1] - R]], [half*.3, R], body);
    const a = randRange(r, L.tilt[0], L.tilt[1])*(r()<.5 ? -1 : 1) + (r()<.5 ? Math.PI : 0), c = Math.cos(a), s = Math.sin(a);
    const turn = q => [q[0]*c - q[1]*s, q[0]*s + q[1]*c, q[2], 1];
    // 大きな円にほぼ収まる円 (はみ出しが 1 du 未満) は輪郭に効かない。1 枚の円の数を減らし、葉が千枚を超える高スケールの描画を速くする
    const out = [];
    for(const q of inkFrill(r, inkThin(body), L.teeth).map(turn).sort((a, b) => b[2]-a[2]))
      if(!out.some(o => Math.hypot(o[0]-q[0], o[1]-q[1]) + q[2] < o[2] + 1)) out.push(q);
    if(L.rib){
      const m = randRange(r, L.rib[0], L.rib[1]), t0 = randRange(r, .08, Math.max(.08, .9 - m)), sway = randRange(r, -.04, .04)*len;
      out.vein = inkLine([0, .33, .67, 1].map((f, i) => { const q = axis(t0 + m*f); return [q[0] + (i%2 ? sway : 0), q[1]]; }), [1, 1, 1, 1], []).map(turn);
    }
    return out;
  },
  // 小枝 (ワインリーフ系): 折れながら伸びる枝から、左右交互に細い枝が斜め前へ出る。根元が太く、先は細く尖る
  twig(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), n = 5, a0 = r()*Math.PI*2, out = [];
    const run = (x, y, a, l, w, bend, root=1) => {   // 1 本の枝。通った点と向きを返す
      const pts = [[x, y]], k = Math.max(2, Math.round(l/(len/n)));
      for(let i=0;i<k;i++){
        const b = a + bend*(i/k) + (i%2 ? -1 : 1)*randRange(r, .12, .4);
        pts.push([pts[i][0] + Math.cos(b)*l/k, pts[i][1] + Math.sin(b)*l/k, b]);
      }
      inkLine(pts, pts.map((_, i) => w*(1 - .72*i/k)*(i ? 1 : root)*randRange(r, .85, 1.15)), out);
      return pts;
    };
    const stem = run(0, 0, a0, len, th, randRange(r, -.5, .5), .5);
    let d = r()<.5 ? -1 : 1;
    for(let i=1;i<n;i++, d=-d){
      const p = stem[i], b = p[2] + d*randRange(r, .6, 1.1), w = th*(1 - .72*i/n)*.85;
      const q = run(p[0], p[1], b, len*randRange(r, .26, .46), w, -d*randRange(r, 0, .7));
      if(r() < (L.fork ?? 0)) run(q[1][0], q[1][1], b + d*randRange(r, .5, 1), len*randRange(r, .1, .18), w*.7, 0);
    }
    const mx = stem[n][0]/2, my = stem[n][1]/2;
    for(const q of out){ q[0] -= mx; q[1] -= my; }
    return out;
  },
  // 小斑 (Soldier 2000 系): 楕円・途中で切れた鉤・穴のある輪
  fleck(r, L){
    const R = randRange(r, L.r[0], L.r[1]), a0 = randRange(r, 0, Math.PI*2), out = [], t = r();
    if(t < (L.oval ?? .5)){
      const e = R*randRange(r, .2, .7);
      for(let i=-2;i<=2;i++) out.push([Math.cos(a0)*e*i/2, Math.sin(a0)*e*i/2, R*(.62 - .03*i*i), 1]);
      return out;
    }
    // 輪と鉤は太さを片側へ寄せ、穴を中心から外す (実物は太い点を白く抜いたような手描きの形)
    const span = t < (L.oval ?? .5) + (L.hook ?? .3) ? randRange(r, 3, 4.6) : Math.PI*2;
    const sq = randRange(r, .65, 1), thin = randRange(r, .22, .32), fat = randRange(r, .15, .36);
    for(let i=0;i<=14;i++){
      const v = i/14, a = a0 + span*v;
      out.push([Math.cos(a)*R, Math.sin(a)*R*sq, R*(thin + fat*Math.sin(Math.PI*v)), 1]);
    }
    return out;
  },
};
// 細かくちぎれた縁 (版の frill、Flächentarn 系): 図形の輪郭に沿って小さい円を植える。円どうしは触れ合うか離れるので、
// 外へは丸い粒が並び、粒の間には鋭い切れ込みが残る。ノイズで輪郭を揺らすと (ripple) 凸も凹も同じ丸さになり、この差が出ない。
// F: 大きい粒から順に 1 段ずつ植える。{r: 粒の半径, step: 粒の間隔 (半径比), out: 中心を輪郭から外へ出す量 (半径比), drop: 縁から離れた粒の割合}
function inkFrill(r, shape, F){
  // 太筆の円は 4 du おきに並ぶ。包絡がほぼ変わらない間隔まで間引いて、判定と描画の回数を減らす
  const body = [], loose = [];
  for(const s of shape){
    const q = body[body.length-1];
    if(!q || Math.hypot(s[0]-q[0], s[1]-q[1]) + Math.abs(s[2]-q[2]) > q[2]*.12) body.push(s);
  }
  // 円や点を CELL du の升目で引く。円は外接する正方形の升すべてに入れるので、ある点を覆う円は、その点の升だけを見れば足りる
  const CELL = 24, key = v => Math.floor(v/CELL), into = (map, x, y, R, v) => {
    for(let j=key(y-R);j<=key(y+R);j++) for(let i=key(x-R);i<=key(x+R);i++){
      const k = j*4096+i;
      if(map.has(k)) map.get(k).push(v); else map.set(k, [v]);
    }
  };
  const cover = new Map(), none = [], find = (map, x, y) => map.get(key(y)*4096 + key(x)) ?? none;
  for(const s of body) into(cover, s[0], s[1], s[2], s);
  // 輪郭を順にたどるので、直前に当たった円がたいてい次の点も覆っている
  let last = body[0];
  const inside = (x, y) => {
    const hit = q => { const dx = x-q[0], dy = y-q[1], R = q[2]*.985; return dx*dx + dy*dy <= R*R; };
    if(hit(last)) return true;
    for(const q of find(cover, x, y)) if(hit(q)){ last = q; return true; }
    return false;
  };
  for(const L of F){
    const rim = [], placed = new Map(), mid = (L.r[0]+L.r[1])/2, reach = L.r[1]*L.step;
    for(const [x, y, R] of body){
      const m = Math.max(5, Math.round(2*Math.PI*R/(mid*.8))), a0 = r()*Math.PI*2;
      for(let k=0;k<m;k++){
        const cx = Math.cos(a0 + k/m*2*Math.PI), cy = Math.sin(a0 + k/m*2*Math.PI), px = x + cx*R, py = y + cy*R;
        if(!inside(px, py)) rim.push([px, py, cx, cy, r()]);
      }
    }
    rim.sort((a, b) => a[4]-b[4]);
    for(const [px, py, cx, cy] of rim){
      const R = randRange(r, L.r[0], L.r[1]), far = R*L.step;
      if(find(placed, px, py).some(q => Math.hypot(px-q[0], py-q[1]) < (far + q[2])/2)) continue;
      into(placed, px, py, reach, [px, py, far]);
      const off = r() < (L.drop ?? 0), d = R*(off ? randRange(r, 1.2, 1.9) : randRange(r, L.out[0], L.out[1]));
      const s = [px + cx*d, py + cy*d, off ? R*.7 : R, 1];
      if(off){ loose.push(s); continue; }
      body.push(s);
      into(cover, s[0], s[1], R, s);
    }
  }
  return body.concat(loose);
}
// 長さの単位 du: 512px・scale 1.0 で 1024 du 四方 (1 du = 0.5px)。P の寸法はすべて du。
// 図形と地は間引いた格子の「符号付き距離」として作り、出力画素では B-spline 補間して重ねる。
// 輪郭が出力解像度によらず滑らかで、8192px でも全画素分の実数配列を持たない
/* ---- 境界の片側だけに付く縁 (ジグソー系。P.flat の図案だけで使う) ----
   どちらも「番号の大きい色が上に載る」とみなし、下の色の側だけを塗る。上の色の輪郭は動かない。長さは du。
   P.shade {color, shift:[x,y], size, gate:[a,b], round, min}: 影。上の色の形を shift だけずらして重ね、下の色へはみ出した
     部分だけを残す。ずらす量は低周波の場 (size) で変え、符号も反転させる (|場| が a 以下で 0、b 以上で shift いっぱい)。
     縦向きにずらすと水平に近い境界だけに付き、縦の境界へ回り込む所で先細りになって消える。
     round は端を丸める半径、min より小さい切れ端 (512px・scale 1 基準の px²) は周りの色に戻す
   P.glint {color, width:[min,max], hair, skew:[x,y], size}: 白い細線。上の色の縁を幅 width の円でなぞり、円の中心を skew だけ
     ずらす。skew の側は太く、反対側は細くなるか途切れる (width の下限が負の所も途切れる)。hair は線が付く所での最小の幅。
     影の版より後に刷り、影の縁にも付く */
const GLINT_THIN = 3.5;   // 間引きで残す線の、本来の太さの上限 (du)
// px: 線幅の下限 (出力 px)。view: 長辺 768px の画面での 1px にあたる出力の画素数 (1 未満もある)
function printGlint(out, w, h, u, G, f, wrap, px, view){
  const src = out.slice(), skew = Math.hypot(G.skew[0], G.skew[1])*u, hair = G.hair*u;
  // 線は px より細くできない。高スケールで白が増えないよう、本来の太さが足りない所は線を付けない。
  // 768px 未満の出力でも 768px のときと同じ所を間引く (小さい画像だけ線の位置が変わるのを防ぐ)
  const thin = Math.max(hair, Math.min(view, GLINT_THIN/.6*u))*.6;
  const nbs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const put = (x, y, c) => {
    if(wrap){ x = wrapI(x, w); y = wrapI(y, h); }
    else if(x < 0 || y < 0 || x >= w || y >= h) return;
    if(src[y*w + x] < c) out[y*w + x] = G.color;
  };
  const disc = (cx, cy, R, c) => {
    for(let y=Math.ceil(cy-R);y<=cy+R;y++){
      const d = Math.sqrt(R*R - (y-cy)*(y-cy));
      for(let x=Math.ceil(cx-d);x<=cx+d;x++) put(x, y, c);
    }
  };
  // 輪郭の向きは周りの円周 16 点で見る。隣の画素だけで決めると、階段の段ごとに線が付いたり消えたりして点が散る
  const ring = Array.from({length:16}, (_, k) => {
    const dx = Math.cos(k*Math.PI/8), dy = Math.sin(k*Math.PI/8), R = Math.max(2*px, 6*u);
    return [dx, dy, Math.round(dx*R), Math.round(dy*R)];
  });
  const lower = (x, y, c) => {
    if(wrap){ x = wrapI(x, w); y = wrapI(y, h); }
    else if(x < 0 || y < 0 || x >= w || y >= h) return false;
    return src[y*w + x] < c;
  };
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const c = src[y*w + x];
    if(!c || !nbs.some(([dx, dy]) => lower(x+dx, y+dy, c))) continue;
    const r = Math.max(0, G.width[0] + (G.width[1]-G.width[0])*(.5 + f(x, y)))*u;
    let nx = 0, ny = 0;
    for(const [dx, dy, ax, ay] of ring) if(lower(x+ax, y+ay, c)){ nx += dx; ny += dy; }
    const l = Math.hypot(nx, ny);
    if(r + (l > .01 ? (G.skew[0]*nx + G.skew[1]*ny)/l*u : 0) <= thin) continue;
    // 線が付く所では、模様をどれだけ細かくしてもプレビューの 1px は必ず塗る
    disc(x, y, Math.max(px, hair), c);
    // 円の中心は半径より遠くへずらさない。細い所で円が輪郭から離れ、線の端が千切れるのを防ぐ
    const k = Math.min(1, r/skew)*u;
    if(r > 0) disc(x + G.skew[0]*k, y + G.skew[1]*k, r + .5*px, c);
  }
}

const LAYER_GRID_MAX = 1536;
// genLayered の saw が使う歯の長さ (du)。t は歯の並び (1 で 1 本)、v は縦の区画。1 本の中では先端が最も長い三角形になる。
// 長さは歯 1 本ごとに変え、縦には滑らかに変える (上下に離れた塊で同じ歯並びを繰り返さない)。wrap なら横 nx 本・縦 ny 区画で繰り返す
export function sawTooth([lo, hi], nx, ny, seed, wrap){
  const size = (i, j) => hash2(wrap ? wrapI(i, nx) : i, wrap ? wrapI(j, ny) : j, seed);
  return (t, v) => {
    const t0 = Math.floor(t), v0 = Math.floor(v), b = sstep(0, 1, v-v0), tip = 1 - Math.abs(2*(t-t0) - 1);
    return tip*(lo + (hi-lo)*(size(t0, v0)*(1-b) + size(t0, v0+1)*b));
  };
}
export function genLayered(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  // 図形の配置・被覆率の調整は格子点の値で決まるので、格子は基準寸法 rw×rh から作る。出力寸法は最後の補間だけに効く
  const { rw, rh } = refSize(w, h, opt);
  const u = (w/512) / scale / 2, ru = (rw/512) / scale / 2, W = rw/ru, H = rh/ru;   // u, ru: 1 du の画素数 (出力、基準)
  const node = Math.max(1, 2*ru, Math.sqrt(rw*rh)/LAYER_GRID_MAX);
  const gw = Math.max(4, Math.round(rw/node)), gh = Math.max(4, Math.round(rh/node)), N = gw*gh;
  const sx = W/gw, sy = H/gh;
  const at = (i, j) => wrap
    ? wrapI(j, gh)*gw + wrapI(i, gw)
    : Math.min(gh-1, Math.max(0, j))*gw + Math.min(gw-1, Math.max(0, i));
  const jobs = P.patches.length + P.marks.length;
  let done = 0;
  const tick = () => { if(progress) progress(++done/jobs * .6); };

  const noise = (lx, ly, salt, oct=1, gain=.5, warp=null) => {
    const f = new Float32Array(N);
    let amp = 1;
    for(let o=0;o<oct;o++, amp*=gain){
      const nx = wrap ? Math.max(2, Math.round(W*(1<<o)/lx)) : 1<<30, ny = wrap ? Math.max(2, Math.round(H*(1<<o)/ly)) : 1<<30;
      const kx = wrap ? nx/W : (1<<o)/lx, ky = wrap ? ny/H : (1<<o)/ly;
      const at = pgnoiseOf(nx, ny, (seed^salt) + o*101);
      for(let j=0;j<gh;j++) for(let i=0;i<gw;i++){
        const k = j*gw+i;
        const x = i*sx + (warp ? warp.x[k]*warp.ax : 0), y = j*sy + (warp ? warp.y[k]*warp.ay : 0);
        f[k] += amp*at(x*kx + .37*o, y*ky + .61*o);
      }
    }
    return f;
  };
  // 被覆率 cover の等値線を 0 とし、輪郭付近の平均勾配で割って du の距離に近づける
  const toDist = (f, cover) => {
    const t = quantile(f, 1-cover);
    let g = 0, n = 0;
    for(let k=0;k<N;k+=7){
      if(Math.abs(f[k]-t) > .08) continue;
      const i = k%gw, j = (k/gw)|0;
      g += Math.hypot((f[at(i+1, j)]-f[at(i-1, j)])/(2*sx), (f[at(i, j+1)]-f[at(i, j-1)])/(2*sy));
      n++;
    }
    g = n && g > 0 ? g/n : 1e-3;
    for(let k=0;k<N;k++) f[k] = (f[k]-t)/g;
    return f;
  };
  // 距離を ±lim で切ってぼかす: 入隅にインク溜まりの丸みが付き、鋭い角が消える (手描きの輪郭)
  const rounded = (f, lim, rad) => {
    const o = new Float32Array(N);
    for(let k=0;k<N;k++) o[k] = Math.max(-lim, Math.min(lim, f[k]));
    for(let pass=0;pass<2;pass++) for(const vert of [false, true]){
      const r = Math.round(rad/(vert ? sy : sx));
      if(r < 1) continue;
      const n = vert ? gh : gw, m = vert ? gw : gh, buf = new Float32Array(n);
      const pos = Int32Array.from({length: n+2*r+1}, (_, t) => vert ? at(0, t-r) : at(t-r, 0));   // 窓の端 → 要素位置
      for(let l=0;l<m;l++){
        const b = vert ? l : l*gw;
        let s = 0;
        for(let t=0;t<=2*r;t++) s += o[b+pos[t]];
        for(let t=0;t<n;t++){ buf[t] = s/(2*r+1); s += o[b+pos[t+2*r+1]] - o[b+pos[t]]; }
        for(let t=0;t<n;t++) o[vert ? t*gw+l : l*gw+t] = buf[t];
      }
    }
    return o;
  };
  // 仕上がった場は Int16 で持つ (最大出力でのメモリを半減)
  const fields = [];
  const keep = (f, range) => {
    const q = new Int16Array(N), k = 32767/range;
    for(let i=0;i<N;i++) q[i] = Math.round(Math.max(-range, Math.min(range, f[i]))*k);
    return fields.push({ q, k: 1/k }) - 1;
  };

  /* --- 地: 大きな場 zone を共有し、茶の領域と淡色・緑の領域が大きく分かれるようにする --- */
  const zone = noise(760, 400, 0x21);
  const warp = { x: noise(170, 120, 0x11), y: noise(210, 150, 0x12), ax: P.warp?.[0] ?? 70, ay: P.warp?.[1] ?? 46 };
  // comb: 行ごとに横へずらす細かい歪み。輪郭が横向きの炎状にほつれる (スコーピオン系の地)
  if(P.comb){
    const c = noise(P.comb[1], P.comb[2], 0x14, 2, .6);
    for(let k=0;k<N;k++) warp.x[k] += c[k]*P.comb[0]/warp.ax;
  }
  const iSoft = keep(noise(300, 220, 0x41), 1);
  const iTone = [keep(noise(330, 230, 0x42), 1), keep(noise(420, 200, 0x43), 1)];
  // 布を貫く帯状の階調 (bands)。axis 'x' は縦縞、'y' は横縞。蛇行 sway つきの波を順位で 0..1 にそろえ、
  // どのシード・スケールでも両端の色が同じ割合で出るようにする。tone は 2 始まりでこの帯を指す
  // (0 と 1 は iTone の等方な場)。patches の band: [番号, 強さ] は 0 始まりで、版を帯に寄せる
  const bands = (P.bands ?? []).map((B, bi) => {
    const horiz = B.axis === 'x', lng = horiz ? W : H, ls = B.sway[0];
    const f = noise(ls, ls, 0x71+bi*2), fadeN = noise(ls*1.3, ls*1.3, 0x81+bi*2);
    // タイルを閉じるときだけ本数を整数に丸める。非タイルで丸めると、短い辺に 1 周期が圧縮されて細い帯になる
    const n = wrap ? Math.max(1, Math.round(lng/B.len)) : lng/B.len, ph = hash2(bi, 7, seed ^ 0x73);
    const dn = wrap ? Math.max(1, Math.round(lng/(B.len*1.7))) : lng/(B.len*1.7), dw = wrap ? dn : 1<<30;
    // 小さなタイルでは周期化でうねりの波長が縮むぶん振幅を落とす (帯が曲がって見えないように)
    const k0 = wrap ? Math.min(1, Math.min(W, H)/2/ls) : 1;
    const phase = Float64Array.from({length: horiz ? gw : gh}, (_, i) => {
      const t = i*(horiz ? sx : sy)/lng;
      return t*n + ph + pgnoise(t*dn, .5, dw, 1, seed ^ (0x72+bi*2))*.7;
    });
    for(let k=0;k<N;k++){
      f[k] = Math.cos(2*Math.PI*(phase[horiz ? k%gw : (k/gw)|0] + f[k]*B.sway[1]*k0))
           + fadeN[k]*B.sway[2]*k0;   // 帯を所々で弱める (広く敷いたときのチェック柄を防ぐ)
    }
    if(!wrap){   // 縞の一部だけが写ることがあるので、画面内の順位でなく波そのものの位置で 0..1 にする
      for(let k=0;k<N;k++) f[k] = 1 - Math.acos(Math.max(-1, Math.min(1, f[k])))/Math.PI;
      iTone.push(keep(f, 1));
      return f;
    }
    // 標本は黄金比の列で散らす (等間隔だと列に揃って値が偏り、帯に段が出る)
    const q = Array.from({length: 4096}, (_, i) => f[Math.floor(((i+.5)*.6180339887498949 % 1)*N)]);
    q.sort((a, b) => a-b);
    for(let k=0;k<N;k++){
      let lo = 0, hi = q.length-1;
      while(hi-lo > 1){ const m = (lo+hi)>>1; if(q[m] <= f[k]) lo = m; else hi = m; }
      f[k] = Math.max(0, Math.min(1, (lo + (q[hi] > q[lo] ? (f[k]-q[lo])/(q[hi]-q[lo]) : 0))/(q.length-1)));
    }
    iTone.push(keep(f, 1));
    return f;
  });
  const layers = [];
  let onBrown = null;
  P.patches.forEach((L, li) => {
    const f = noise(L.size[0], L.size[1], 0x31+li, P.oct ?? 4, L.rough ?? .5, warp);
    for(let k=0;k<N;k++) f[k] += zone[k]*L.zone;
    if(L.band) for(let k=0;k<N;k++) f[k] += (bands[L.band[0]][k]-.5)*L.band[1];
    toDist(f, L.cover);
    if(li === 0) onBrown = f;
    layers.push({ ...L, iWide: keep(f, 256), iEdge: keep(rounded(f, 12, P.round ?? 5), 16) });
    tick();
  });

  /* --- 図形: 版ごとに散らして描く --- */
  const ripple = noise(P.rippleSize?.[0] ?? 58, P.rippleSize?.[1] ?? 44, 0x13, 2, .45);      // 輪郭の細かい揺れ
  const dens = noise(520, 380, 0x61);              // 前景の粗密
  const area = W*H/(1024*1024);
  const inks = P.marks.map(() => new Float32Array(N).fill(-40));
  // vein {color, r}: 図形ごとの葉脈 (shape.vein)。葉と同じ色の下地が見えている所にだけ刷るので、後に刷る版の葉には隠れる (同じ版の葉どうしでは隠れない)。
  // hair (版の指定): 小枝の細い先。どちらも resize のある版だけで使い、描く格子と縮小プレビューの 1 画素を割って途切れないよう、半径に下限 thin (du) を置く
  const thin = .7*Math.max(sx, sy, previewPx(rw, rh)/ru), veins = P.marks.map(M => M.vein ? new Float32Array(N).fill(-40) : null);
  // plan (du): 配置の判定だけを、出力の画素数に依存しない間隔の格子で行う。描く格子は 1 画素より細かくできず、
  // 高スケールでは縮小プレビューと書き出しで間隔が違う。大きな図形を他の版へ寄せる・避けさせる図案では、
  // その差で候補の順位が入れ替わり、別の絵になる。
  // 細長い画像の高スケールでは布が広くなりすぎるので、描く格子と同じ節点数で頭打ちにする (間隔は W と H だけで決まる)
  const G = {gw, gh, sx, sy};
  const step = P.plan && Math.max(P.plan, Math.sqrt(W*H)/LAYER_GRID_MAX);
  const PG = P.plan ? {gw: Math.max(4, Math.round(W/step)), gh: Math.max(4, Math.round(H/step))} : G;
  if(P.plan){ PG.sx = W/PG.gw; PG.sy = H/PG.gh; }
  const plans = P.plan ? P.marks.map(M => M.on == null ? new Float32Array(PG.gw*PG.gh).fill(-40) : null) : inks;
  const cellIn = (g, x, y) => wrapI(Math.round(y/g.sy), g.gh)*g.gw + wrapI(Math.round(x/g.sx), g.gw);
  const draw = (F, shape, ox, oy, {gw, gh, sx, sy} = G) => {
    for(const s of shape){
      const x = s[0]+ox, y = s[1]+oy, r = s[2], ax = s[3], R = r+18, bx = R*ax;
      for(let j=Math.floor((y-R)/sy);j<=(y+R)/sy;j++){
        if(!wrap && (j<0 || j>=gh)) continue;
        const row = wrapI(j, gh)*gw, dy = j*sy-y, top = r - Math.abs(dy);
        for(let i=Math.floor((x-bx)/sx);i<=(x+bx)/sx;i++){
          if(!wrap && (i<0 || i>=gw)) continue;
          const k = row + (i >= 0 && i < gw ? i : wrapI(i, gw));
          if(top <= F[k]) continue;   // 横のずれを足さなくても届かない点は、平方根を計算しない
          const d = r - Math.hypot((i*sx-x)/ax, dy);
          if(d > F[k]) F[k] = d;
        }
      }
    }
  };
  // 配置済みの点を最大間隔の升目で引く。間隔以上に離れた点は評価に効かないので、周囲 3x3 で足りる
  const buckets = (size) => {
    const bw = Math.max(1, Math.floor(W/size)), bh = Math.max(1, Math.floor(H/size)), cells = new Map();
    const bx = x => Math.min(bw-1, Math.floor(x/W*bw)), by = y => Math.min(bh-1, Math.floor(y/H*bh));
    const span = (c, m) => m < 3 ? [...Array(m).keys()]
      : [c-1, c, c+1].map(v => wrap ? wrapI(v, m) : v).filter(v => v >= 0 && v < m);
    return {
      add(p){ const k = by(p[1])*bw + bx(p[0]); if(cells.has(k)) cells.get(k).push(p); else cells.set(k, [p]); },
      around(x, y, fn){
        const xs = span(bx(x), bw);
        for(const j of span(by(y), bh)) for(const i of xs) for(const p of cells.get(j*bw+i) ?? []) fn(p);
      },
    };
  };
  // 候補 14 点から「重ならず・近すぎず・粗密の場に乗る」ものを採る
  const place = (rng, mi, D, list, avoid, held) => {
    const F = plans[mi];
    const n = Math.max(1, Math.round(D.n*area)), own = [], beside = D.beside == null ? null : plans[D.beside];
    for(let c=0;c<n;c++){
      const shape = INK[D.ink](rng, D);
      let best = null, top = D.force ? -Infinity : -3;
      for(let t=0;t<(D.tries ?? 14);t++){
        const x = rng()*W, y = rng()*H;
        let hit = 0, near = Infinity, touch = 0;
        for(let q=0;q<shape.length;q+=3){
          const px = shape[q][0]+x, py = shape[q][1]+y, k = cellIn(PG, px, py);
          if(D.clear == null){ if(F[k] > -18) hit++; }
          else for(let a=0;a<8;a++){   // clear: 円の中心ではなく縁で見て、先に置いた図形との間が 18 + clear du 以上空く位置を優先する (空きが無ければ近づく)
            if(F[cellIn(PG, px + Math.cos(a*Math.PI/4)*(shape[q][2]+D.clear), py + Math.sin(a*Math.PI/4)*(shape[q][2]+D.clear))] > -18){ hit++; break; }
          }
          if(avoid) for(const A of avoid) if(A[k] > -4) hit += .6;
          if(D.onBrown && onBrown[cellIn(G, px, py)] < 0) hit += .4;
          if(beside && beside[k] > 0) touch++;
        }
        list.around(x, y, p => {
          let dx = Math.abs(p[0]-x), dy = Math.abs(p[1]-y);
          if(wrap){ dx = Math.min(dx, W-dx); dy = Math.min(dy, H-dy); }
          near = Math.min(near, dx*dx + dy*dy*(P.iso ? 1 : 2.89));
        });
        let score = Math.min(1, Math.sqrt(near)/D.gap) - hit/shape.length*27 + (D.clump ?? 0)*dens[cellIn(G, x, y)];
        // beside: 指定した版に 3 割ほど掛かる位置を好む (2 つの塊が縁を接して並ぶ図案)
        if(beside) score += 1.5*(1 - Math.min(1, Math.abs(touch/Math.ceil(shape.length/3) - .3)/.3));
        if(score > top){ top = score; best = [x, y]; }
      }
      if(!best) continue;
      draw(F, shape, best[0], best[1], PG);
      if(held) held.push([shape, best[0], best[1]]);
      else if(P.plan) draw(inks[mi], shape, best[0], best[1]);
      list.add(best); own.push(best);
    }
    return own;
  };
  const beads = [];
  P.marks.forEach((M, mi) => {
    if(M.on != null) return tick();
    const F = inks[mi], rng = mulberry32((seed ^ (0x51 + mi*0x10)) >>> 0), list = buckets(Math.max(...M.draw.map(D => D.gap)));
    const avoid = M.avoid == null ? null : [].concat(M.avoid).map(i => plans[i]), held = M.frill || M.resize ? [] : null;   // frill / resize は plan のある図案専用 (胴体と描画の格子を分けて持つため)
    if(M.beads){   // 茎に沿って縦に並ぶ点
      beads.forEach((p, k) => {
        if(k%2) return;
        for(let y=-randRange(rng, 90, 130);y<130;y+=randRange(rng, 55, 105))
          if(rng() < .8) draw(F, INK.dot(rng, M.beads), p[0]+randRange(rng, -7, 7), p[1]+y);
      });
    }
    for(const D of M.draw){
      const own = place(rng, mi, D, list, avoid, held);
      if(D.beaded) beads.push(...own);
    }
    // 低スケールでは個数の端数切りや、重なりすぎで候補がすべて捨てられることで図形が足りなくなる。
    // 後段のずらし幅で届かない分だけ描き足す。force: 重なっていても最良の候補に必ず置く (色が欠けるのを防ぐ)
    if(M.cover) for(let k=0;k<6 && quantile(plans[mi], 1-M.cover) < -12;k++) place(rng, mi, {...M.draw[0], n:0, force:true}, list, avoid, held);
    // frill: 面積は縁の粒を植える前の胴体で合わせる。粒を植えてから cover で太らせると、粒の間の切れ込みが埋まって滑らかな縁に戻る
    if(M.frill){
      const T = plans[mi], puff = M.frill.reduce((a, L) => a + (L.r[0]+L.r[1])*(L.out[0]+L.out[1]+1.45)*.25, 0);   // 粒が輪郭を押し出す量の目安。先に引いておく
      let d = M.cover ? -quantile(T, 1-M.cover) : puff;
      // 低スケールでは塊 1 つで目標の面積を超える。細らせて合わせると胴体が無くなり、粒だけの数珠になるので、塊ごと縮める
      for(let k=0;k<6 && d < puff*.25;k++){
        T.fill(-40);
        for(const [shape, x, y] of held){
          for(const s of shape){ s[0] *= .88; s[1] *= .88; s[2] *= .94; }
          draw(T, shape, x, y, PG);
        }
        d = -quantile(T, 1-M.cover);
      }
      d = Math.min(30, d);
      for(let k=0;k<T.length;k++) T[k] += d;
      for(const [shape, x, y] of held){
        for(const s of shape) s[2] = Math.max(3, s[2] + d - puff);
        draw(F, inkFrill(rng, shape, M.frill), x, y);
      }
    }
    // resize [最小, 最大]: 面積を、輪郭の太らせ / 細らせ (cover) ではなく図形ごとの拡大縮小で合わせる。1 枚に数個しか入らない
    // 大きな図形は個数の端数で面積が 2 割ほどずれ、輪郭で合わせると突起が針金や団子になる。残りの差だけを cover に任せる
    if(M.resize){
      const T = plans[mi], sized = (shape, z) => shape.map(q => [q[0]*z, q[1]*z, q[2]*z, q[3]]);
      let z = 1;
      for(let k=0;k<5;k++){
        let on = 0;
        for(let q=0;q<T.length;q++) if(T[q] > 0) on++;
        const prev = z;
        z = Math.max(M.resize[0], Math.min(M.resize[1], z*Math.sqrt(M.cover*T.length/Math.max(1, on))));
        if(z === prev) break;   // 上限か下限に張り付いたら、T はもうこの大きさで描いてある
        T.fill(-40);
        for(const [shape, x, y] of held) draw(T, sized(shape, z), x, y, PG);
      }
      for(const [shape, x, y] of held){
        const S = sized(shape, z);
        if(M.hair) for(const q of S) q[2] = Math.max(q[2], thin);
        draw(F, S, x, y);
        if(M.vein) draw(veins[mi], shape.vein.map(q => [q[0]*z, q[1]*z, Math.max(M.vein.r, thin), 1]), x, y);
      }
    }
    tick();
  });
  // 乾いた筆の掠れ (dry: 掠れの幅 du、無指定なら何もしない)。輪郭の上側か下側の片方だけを細かい粒で崩し、鋸歯と離れた点を作る (DPM 系の縁)。
  // どちら側をどこで崩すかは大きな場 (side) が決める。格子の間隔 sx (du) は scale と出力解像度で決まり、
  // 粒が格子より細かくなる組み合わせでは弱めて消す (sx 4 から弱まり 7 で無くなる)
  const dryK = Math.min(1, Math.max(0, (7-sx)/3));
  const side = P.marks.some(M => M.dry) && dryK > 0 ? noise(260, 260, 0x91) : null, grain = side && noise(6.5, 5.5, 0x92);
  const dryEdge = (f, amp) => {
    const o = new Float32Array(N);
    for(let k=0;k<N;k++){
      o[k] = f[k];
      if(f[k] <= -13 || f[k] >= 13) continue;
      const i = k%gw, j = (k/gw)|0;
      const m = sstep(.07, .24, side[k]*(f[at(i, j+1)] - f[at(i, j-1)])/(2*sy));
      if(m > 0) o[k] += m*amp*dryK*(grain[k]*2.6 - .15);
    }
    return o;
  };
  // 縦の鋸歯 (saw: [{dir, len, pitch, gate}])。塊の上の縁 (dir:-1) か下の縁 (dir:1) から、縦に尖った歯を並べて伸ばす (スイスの TAZ 90 系)。
  // 塊を列ごとに違う長さ e だけ縦へずらし、元の塊と合わせる。ずらす向きに面した縁だけが歯になり、反対側と縦の縁は滑らかなまま残る。
  // len: 歯の長さの範囲、pitch: 歯の間隔 (du)、gate: [a, b] は歯が出る場所。大きな場が a 以下の所では歯が無く、b 以上で len いっぱい。
  // 輪郭を丸めた後に掛ける (先に掛けると歯が丸まって消える)。歯が描画格子より細かくなる高スケールや、基準寸法が小さい画像では dryK で弱めて消す
  const sawEdge = (E, S, salt) => {
    let f = E;
    S.forEach((T, ti) => {
      const nx = Math.max(2, Math.round(W/T.pitch)), ny = Math.max(2, Math.round(H/170)), tooth = sawTooth(T.len, nx, ny, seed ^ (salt + ti*0x101), wrap);
      // 版の刻み (0x10) と重ならないよう、2 つの場の種は 8 だけ離す
      const gate = noise(330, 250, 0xd1 + salt + ti*0x101), lean = noise(T.pitch*3.2, 420, 0xd9 + salt + ti*0x101);
      const o = f.slice();
      for(let j=0;j<gh;j++){
        for(let i=0;i<gw;i++){
          const k = j*gw+i, g = sstep(T.gate[0], T.gate[1], gate[k])*dryK;
          if(g <= 0) continue;
          const e = g*tooth(i/gw*nx + lean[k]*1.1, j/gh*ny);
          const y = j - T.dir*e/sy, j0 = Math.floor(y), a = y-j0;
          const d = f[at(i, j0)]*(1-a) + f[at(i, j0+1)]*a;
          if(d > o[k]) o[k] = d;
        }
      }
      f = o;
    });
    return f;
  };
  // 小斑 (on: 載せる版の番号、-1 は地)。仕上がった輪郭の内側に余白 margin (du) を残して収まる所だけに置く。
  // on を持つ版は marks の末尾にまとめる。載せる先と、上に重なる塊の輪郭がすべて仕上がっている必要があるため
  // 1 升に候補 1 つの升目から置き、候補の採否が互いに影響しないようにする。順に置くと、格子の粗さの違いで
  // 1 つの採否が変わっただけで後続がすべて動き、プレビューと書き出しの絵が変わる
  if(P.marks.some((M, i) => M.on == null && P.marks[i-1]?.on != null)) throw new Error('marks: on を持つ版は末尾にまとめる');
  const flecks = (M, mi, F) => {
    const jit = M.jitter ?? .29, big = layers.filter(L => L.on == null);
    const zx = Math.max(2, Math.round(W/420)), zy = Math.max(2, Math.round(H/420));   // zone: 小斑が出る場所を固める場
    const val = (L, x, y) => {
      const f = fields[L.iEdge], i = Math.round(x/sx), j = Math.round(y/sy);
      return f.q[at(i, j)]*f.k;
    };
    const first = P.patches.length + M.on;
    const clear = (x, y) => (M.on < 0 || val(layers[first], x, y) > 0) && big.every((L, i) => i <= first || val(L, x, y) < 0);
    // rim (du): 塊の縁から rim より内側だけに載せる版 (地に載せる on: -1 では使えない)。depth は、載せる塊の縁と、上に重なる塊の縁までの距離のうち近い方。
    // 後の欠片除去 (minFrag) で消える小さな塊に載せると、小斑だけが別の色の上に残るので、先に外す。
    // 小斑に覆われて残りが小さくなる分も見込み、除去の下限の 1.4 倍までを外す
    let depth = null;
    if(M.rim){
      depth = Float32Array.from({length: N}, (_, k) => {
        const x = k%gw*sx, y = ((k/gw)|0)*sy;
        return big.reduce((d, L, i) => i <= first ? d : Math.min(d, -val(L, x, y)), val(layers[first], x, y));
      });
      const host = Uint8Array.from(depth, d => d > 0 ? 1 : 0);
      cleanupFragments(host, gw, gh, 1.4*Math.min((P.minFrag ?? 0)*4, W*H*.02)/(sx*sy), wrap, 2);
      for(let k=0;k<N;k++) if(!host[k]) depth[k] = -40;
    }
    const fits = (x, y) => depth ? depth[at(Math.round(x/sx), Math.round(y/sy))] > 0 : clear(x, y);
    const pass = (k) => {   // k: 図形・余白・升目の縮尺
      const nx = Math.max(1, Math.round(W/M.cell/k)), ny = Math.max(1, Math.round(H/M.cell/k));
      for(let cy=0;cy<ny;cy++) for(let cx=0;cx<nx;cx++){
        const r = mulberry32((hash2(cx, cy, seed ^ (0xa1+mi))*4294967296) >>> 0);
        if(r() >= M.p) continue;
        if(M.zone != null && pgnoise((cx+.5)/nx*zx, (cy+.5)/ny*zy, zx, zy, seed ^ 0xb7) < M.zone) continue;
        const ox = (cx + .5 + randRange(r, -jit, jit))*W/nx, oy = (cy + .5 + randRange(r, -jit, jit))*H/ny;
        const shape = INK[M.ink](r, M), pad = M.margin*k;
        if(k < 1) for(const s of shape){ s[0] *= k; s[1] *= k; s[2] *= k; }
        if(shape.every(([x, y, R], q) => {
          if(q%2 && shape.length > 5) return true;
          for(let a=0;a<8;a++) if(!fits(ox + x + Math.cos(a*Math.PI/4)*(R+pad), oy + y + Math.sin(a*Math.PI/4)*(R+pad))) return false;
          return true;
        })) draw(F, shape, ox, oy);
      }
      if(depth) for(let i=0;i<N;i++) F[i] = Math.min(F[i], depth[i] - M.rim);
    };
    pass(1);
    // least: 面積比の下限の目安。低スケールや細長い画像では、載せる塊の数が少なく、細らせた塊に小斑が収まらずに色ごと消えることがある。
    // 下限に届かない間だけ、図形と升目を縮めて置き足す
    const share = () => { let c = 0; for(let i=0;i<N;i++) if(F[i] > 0) c++; return c/N; };
    if(M.least) for(let k=.8; k>.1 && share() < M.least; k*=.8) pass(k);
  };
  P.marks.forEach((M, mi) => {
    const F = inks[mi];
    if(M.on != null) flecks(M, mi, F);
    for(let k=0;k<N;k++) F[k] += ripple[k]*M.ripple*2;
    // cover: 輪郭を等距離に太らせる / 細らせて被覆率を寄せる。大きな図形が数個しか入らない図案は、
    // 個数だけで決めると面積比がシードごとに大きく振れる。太らせるのは形が崩れない 12 du まで。
    // 細らせる側は制限しない: 低スケールでは筆 1 本が布より大きく、制限すると 1 色が画面を覆ったままになる
    if(M.cover && !M.hair){   // hair: 細らせると枝先が途切れるので、面積は resize だけで合わせる
      const d = Math.min(12, -quantile(F, 1-M.cover));
      for(let k=0;k<N;k++) F[k] += d;
    }
    const E = rounded(F, M.round ? 18 : 14, M.round ?? 3);   // round: 尖った入隅・先端を丸める強さ (du)
    // bare {w, vary, shift}: 塊のまわりに地を細く抜く。塊の形を w ± vary だけ太らせ、shift だけずらして抜く。
    // 抜きの太さが場所で変わり、版ずれのように片側に寄るので、地の線は所々で途切れる
    let iBare = null;
    if(M.bare){
      const B = M.bare, di = B.shift[0]/sx, dj = B.shift[1]/sy, i0 = Math.floor(di), j0 = Math.floor(dj), a = di-i0, b = dj-j0, S = new Float32Array(N);
      for(let j=0;j<gh;j++) for(let i=0;i<gw;i++)
        S[j*gw+i] = B.w + (E[at(i-i0, j-j0)]*(1-a) + E[at(i-i0-1, j-j0)]*a)*(1-b) + (E[at(i-i0, j-j0-1)]*(1-a) + E[at(i-i0-1, j-j0-1)]*a)*b + ripple[j*gw+i]*B.vary;
      iBare = keep(S, 32);
    }
    layers.push({ ...M, iBare, iVein: M.vein ? keep(veins[mi], 40) : null, iEdge: keep(M.dry && side ? dryEdge(E, M.dry) : M.saw && dryK > 0 ? sawEdge(E, M.saw, 0x100 + mi*0x10) : E, 16) });
    inks[mi] = veins[mi] = null;
  });

  /* --- 重ね合わせ: 画素ごとに各色の重みを積み、2 色の中間 index に落とす --- */
  const n = P.colors.length, out = new Uint8Array(w*h), wt = new Float64Array(n), bn = blueNoise(), base = P.base;
  const nf = fields.length, rows = fields.map(() => new Float32Array(gw+3)), v = new Float32Array(nf);
  // overprint (flat 専用): 半透明の版。書式と意味は genSpots と同じ (overprintTable)。刷り順が marks の並びで決まっているので、
  // 1 つの色を複数の組に使ってよい。重なりの色を次の版の下の色にもできる (白 → 白+赤 → その上の黒)。
  // どの画素も 1 色だけを持つことが前提なので、base や to (2 色の混色) とは併用できない
  if(P.flat && P.overprint) for(const L of layers) L.mix = overprintTable(P, L.color);
  const guard = P.marks.some(M => M.on != null) ? new Uint8Array(w*h) : null;   // 小斑と、輪の穴を欠片除去から守る
  const ribs = layers.some(L => L.iVein != null) ? new Uint8Array(w*h) : null;   // 葉脈の通る画素。値は葉の版の番号 + 1
  const spline = t => [(1-t)*(1-t)*(1-t)/6, (3*t*t*t-6*t*t+4)/6, (-3*t*t*t+3*t*t+3*t+1)/6, t*t*t/6];
  const colI = new Int32Array(w), colB = new Float32Array(w*4);
  for(let x=0;x<w;x++){ const g = x/w*gw; colI[x] = Math.floor(g); colB.set(spline(g-colI[x]), x*4); }
  for(let y=0;y<h;y++){
    const g = y/h*gh, j = Math.floor(g), b = spline(g-j);
    const r0 = at(0, j-1), r1 = at(0, j), r2 = at(0, j+1), r3 = at(0, j+2);
    for(let f=0;f<nf;f++){
      const { q, k } = fields[f], R = rows[f];
      for(let i=0;i<gw+3;i++){
        const c = at(i-1, 0);
        R[i] = (q[r0+c]*b[0] + q[r1+c]*b[1] + q[r2+c]*b[2] + q[r3+c]*b[3])*k;
      }
    }
    for(let x=0;x<w;x++){
      const i = colI[x], c0 = colB[x*4], c1 = colB[x*4+1], c2 = colB[x*4+2], c3 = colB[x*4+3];
      for(let f=0;f<nf;f++){ const R = rows[f]; v[f] = R[i]*c0 + R[i+1]*c1 + R[i+2]*c2 + R[i+3]*c3; }
      if(guard) for(const L of layers) if(L.on != null && v[L.iEdge] > -9) guard[y*w+x] = 1;
      wt.fill(0); wt[0] = 1;
      if(base){ const t = sstep(base.ramp[0], base.ramp[1], v[iTone[base.tone]])*base.ramp[2]; wt[0] = 1-t; wt[base.to] = t; }
      for(const L of layers){
        if(L.iBare != null && v[L.iBare] >= 0){ wt.fill(0); wt[0] = 1; }
        // 硬い縁 (出力 1 画素の幅で中間色にして階段を消す) と、溶ける縁を場所によって切り替える
        let al = Math.min(1, Math.max(0, .5 + v[L.iEdge]*u)), melt = 0;
        if(L.soft){
          const s = sstep(L.soft[0], L.soft[1], v[iSoft])*L.soft[2];
          if(s > 4){ melt = sstep(4, 24, s); al += (sstep(-s, s, v[L.iWide]) - al)*melt; }
        }
        if(al > 0 && al < 1){
          // 下が既に混色なら縁を締める。3 色の混合は index で表せず、色が濁るため
          let mx = 0;
          for(let q=0;q<n;q++) if(wt[q] > mx) mx = wt[q];
          // 帯の階調は面の縁まで続くので、載せる側が混色のときも締める (しないと縁に 1px の明るい線が出る)。
          // base を持たないマルチカム風には効かせない (既存の共有 URL の出力を変えないため)
          if(base && L.to != null){
            const t = sstep(L.ramp[0], L.ramp[1], v[iTone[L.tone]])*L.ramp[2];
            mx = Math.min(mx, Math.max(t, 1-t));
          }
          if(mx < .98) al = Math.min(1, Math.max(0, .5 + (al-.5)/Math.max(.04, 5*mx-4)));
        }
        if(P.flat) al = al >= .5 ? 1 : 0;
        // halo (幅 du、flat 専用): 先に刷った色との境に、地色の細い線を残す。幅を場 iSoft で変え、線を所々で途切れさせる
        if(al <= 0 && L.halo && wt[0] < 1 && v[L.iEdge] > -L.halo*sstep(-.25, .2, v[iSoft])){ wt.fill(0); wt[0] = 1; }
        if(al <= 0) continue;
        if(ribs) ribs[y*w+x] = L.iVein != null && v[L.iVein] > 0 ? layers.indexOf(L) + 1 : 0;
        if(L.mix){ const o = L.mix[wt.indexOf(1)]; wt.fill(0); wt[o] = 1; continue; }
        for(let q=0;q<n;q++) wt[q] *= 1-al;
        const t = L.to == null ? 0 : sstep(L.ramp[0], L.ramp[1], v[iTone[L.tone]])*L.ramp[2]*(1-melt);
        wt[L.color] += al*(1-t);
        if(t) wt[L.to] += al*t;
      }
      // 重い順に 2 色 (m, p) を選び、3 位の重みを両方から引いて按分する。2 色だけの所では正確な比になり、
      // 順位が入れ替わる境目では比が 0 (または 1/2) で連続につながる。確率で配分すると砂目の帯が出る
      let m = 0, p = -1, w3 = 0;
      for(let q=1;q<n;q++) if(wt[q] > wt[m]) m = q;
      for(let q=0;q<n;q++) if(q !== m && wt[q] > 0 && (p < 0 || wt[q] > wt[p])) p = q;
      for(let q=0;q<n;q++) if(q !== m && q !== p && wt[q] > w3) w3 = wt[q];
      let o = m;
      if(p >= 0){
        const a = wt[m]-w3, c = wt[p]-w3, t = a+c > 1e-9 ? c/(a+c) : 0;
        if(t > .02){
          const st = Math.min(BLEND_STEPS, Math.floor(t*(BLEND_STEPS+1) + bn[(y&63)*64 + (x&63)]));
          if(st > 0) o = m < p ? blendIndex(n, m, p, st) : blendIndex(n, p, m, BLEND_STEPS+1-st);
        }
      }
      out[y*w+x] = o;
    }
    if(progress && (y&63) === 63) progress(.6 + .4*(y+1)/h*.999);
  }
  // flat: 階調の無い平塗りの図案。index は色そのものだけになるので、欠片除去 (minFrag、512px・scale 1 基準の px²) も掛けられる
  // 下限は画面の 2% まで。低スケールの小さい布で、版の唯一の図形まで欠片とみなして消さないため
  const minFrag = P.flat && P.minFrag ? Math.min(P.minFrag*4*u*u, w*h*.02) : 0;
  if(minFrag) for(let p=0;p<8;p++) if(!cleanupFragments(out, w, h, minFrag, wrap, n, guard)) break;
  // 葉脈も欠片除去の後に刷る。葉が欠片として消えた所には残さない
  if(ribs) for(let i=0;i<out.length;i++){
    const L = ribs[i] && layers[ribs[i]-1];
    if(L && out[i] === L.color) out[i] = L.vein.color;
  }
  // 縁の版は欠片除去の後に刷る。細い線は面積が小さく、欠片と見分けがつかない
  // 格子上の場を画素の位置で引く (双一次)
  const pick = (f, x, y) => {
    const gx = x/w*gw, gy = y/h*gh, i = Math.floor(gx), j = Math.floor(gy), a = gx-i, b = gy-j;
    return (f[at(i, j)]*(1-a) + f[at(i+1, j)]*a)*(1-b) + (f[at(i, j+1)]*(1-a) + f[at(i+1, j+1)]*a)*b;
  };
  if(P.shade){
    // 低い布では大塊が縦に詰まる (格子数の下限)。影も同じ比で薄くしないと、塊の間が影で埋まる
    const squash = wrap ? Math.min(1, ...P.patches.map(L => H/2/L.size[1])) : 1;
    const S = P.shade, src = out.slice(), f = noise(S.size[0], S.size[1], 0xc1, 2, .35);
    const color = (x, y) => wrap ? src[wrapI(Math.round(y), h)*w + wrapI(Math.round(x), w)]
      : src[Math.min(h-1, Math.max(0, Math.round(y)))*w + Math.min(w-1, Math.max(0, Math.round(x)))];
    const base = new Uint8Array(N), hit = new Float32Array(N);
    for(let j=0;j<gh;j++) for(let i=0;i<gw;i++){
      const k = j*gw+i, x = i/gw*w, y = j/gh*h, t = sstep(S.gate[0], S.gate[1], Math.abs(f[k]))*Math.sign(f[k])*squash*u;
      base[k] = color(x, y);
      hit[k] = color(x - S.shift[0]*t, y - S.shift[1]*t) > base[k] ? 1 : -1;
    }
    const near = rounded(hit, 1, S.round*squash);
    // 影と上の色をまとめた面を丸める。影だけを丸めると、上の色との間に隙間が空く
    for(let c=0;c<P.colors.length;c++){
      if(!P.patches.some(L => L.color > c)) continue;
      const m = rounded(hit.map((v, k) => base[k] > c || (base[k] === c && v > 0) ? 1 : -1), 1, S.round*squash);
      for(let y=0;y<h;y++) for(let x=0;x<w;x++)
        if(src[y*w + x] === c && pick(m, x, y) > 0 && pick(near, x, y) > -.98) out[y*w + x] = S.color;
    }
    cleanupFragments(out, w, h, S.min*squash*squash*4*u*u, wrap, n);
  }
  if(P.glint){
    const f = noise(P.glint.size[0], P.glint.size[1], 0xc2, 2, .35);
    printGlint(out, w, h, u, P.glint, (x, y) => pick(f, x, y), wrap, Math.max(1, previewPx(rw, rh)*w/rw), Math.max(rw, rh)/768*w/rw);
  }
  if(progress) progress(1);
  return { w, h, index: out };
}

/* ================= 蔓縞図案 (genVine、ダラー・ムンガリル系) ================= */
// インドネシア Loreng Darah Mengalir: 縦に流れる太い縞が主役の 4 色図案。参照 2 枚で見える実物の特徴と、それを担う仕組み:
//   - 焦げ茶の太い縞が 1 辺に 1.5 本ほど。蔓のように蛇行し、途中で 2〜4 本に割れてまた合流する
//     → 縞 1 本を「幹」とし、幹に沿う数本の筋 (ink) の和集合で描く。筋の間隔 (open) と幅が別々に変わるので、
//       閉じた所は 1 本の太縞、開いた所は枝分かれになり、筋の間に両端の尖った縦長の穴が残る
//   - 穴からは下の版 (緑・クリーム) が見える → 版ごとに独立した形を作り、クリーム → 緑 → 赤 → 焦げ茶の順に刷る
//   - 縞の内側に、縁がちぎれた細い裂け目や炎形の抜きがある → 幅がほとんどの所で負になる筋を抜き (cut) に使う
//   - 緑は縞に寄り添う大きな塊で、縁がゆるく波打つ。赤は短い縦の筆跡
//     → 同じ筋の式で、緑は 2 次元の揺れ (edge) を大きく、赤は幅の変化を速くして途中で途切れさせる
// 異方性ノイズの閾値で縞を作る案 (docs/01-tech-verification.md「使わない手法」) との違いは、縞の中心線・幅・開き方を
// 縦座標の関数として別々に持つ点。幅だけを変調しても出ない枝分かれと穴が、筋の重なり方から出る。
// 長さの単位は縞の間隔 (幹と幹の距離)。幹はキャンバスの幅を割り切る本数にし、縦方向の節点もキャンバスの高さを
// 割り切るので、縞は上下左右でつながる。周期的にしか作らないので opt.tileable は欠片除去だけに効く。
// 計算量が画素数に線形なので opt.baseMax は参照せず常に実寸で生成する。
export function genVine(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  // 本数と節点数は、基準寸法 (opt.ref) を長辺 768px に縮めた縦横比から決める。出力の画素数から決めると、
  // 端数の丸めで本数が 1 つずれ、プレビューと書き出しが別の絵になる。opt.ref が無い呼び出しでも
  // 寸法違いで本数が揃いやすいように、長辺 / 短辺をさらに 1/24 刻みに丸める
  const {rw, rh} = refSize(w, h, opt);
  const shrink = 768 / Math.max(rw, rh), pw = Math.max(1, Math.round(rw*shrink)), ph = Math.max(1, Math.round(rh*shrink));
  const aspect = Math.round(Math.max(pw, ph)/Math.min(pw, ph)*24)/24;
  const ratio = ph >= pw ? aspect : 1/aspect;
  // 横長では高さが間隔の minTall 倍を下回らないように本数を増やす (縦に節点が足りないと蛇行も穴も出ない)
  const least = P.minTall/ratio;
  const n = Math.max(1, Math.round(least), Math.round(Math.max(512/P.pitch, least)*scale));
  const tall = n*ratio;   // キャンバスの高さ (間隔単位)。横座標 X は 0..n、縦座標 t は 0..1
  const count = (len, f) => Math.max(2, Math.round(len*f));   // 節点が 1 つだと場が定数に潰れる

  // 縦座標だけの周期曲線 (-1..1 の節点を Catmull-Rom で結ぶ)。f = 間隔あたりの節点数
  const curve = (f, id, i) => {
    const K = count(tall, f), s = seed ^ Math.imul(id + 1, 0x5bd1e9), v = new Float64Array(K);
    for(let k=0;k<K;k++) v[k] = 2*hash2(k, i, s) - 1;
    return (t) => {
      const g = t*K, j = Math.floor(g), x = g - j;
      const a = v[wrapI(j-1, K)], b = v[wrapI(j, K)], c = v[wrapI(j+1, K)], d = v[wrapI(j+2, K)];
      return b + 0.5*x*(c - a + x*(2*a - 5*b + 4*c - d + x*(3*(b - c) + d - a)));
    };
  };
  // 周期 gradient noise (pgnoise と同じ場)。行単位で引けるよう勾配を表にして、三角関数を画素ごとに呼ばない
  const noise = (f, s) => {
    const nx = count(n, f), ny = count(tall, f), gx = new Float64Array(nx*ny), gy = new Float64Array(nx*ny);
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){
      const a = hash2(i, j, s)*Math.PI*2;
      gx[j*nx + i] = Math.cos(a); gy[j*nx + i] = Math.sin(a);
    }
    return (t) => {
      const y = t*ny, iy = Math.floor(y), fy = y - iy, v = fade(fy);
      const r0 = wrapI(iy, ny)*nx, r1 = wrapI(iy + 1, ny)*nx;
      return (X) => {
        const x = X/n*nx, ix = Math.floor(x), fx = x - ix, u = fade(fx), i0 = wrapI(ix, nx), i1 = wrapI(ix + 1, nx);
        const a = gx[r0 + i0]*fx + gy[r0 + i0]*fy, b = gx[r0 + i1]*(fx - 1) + gy[r0 + i1]*fy;
        const c = gx[r1 + i0]*fx + gy[r1 + i0]*(fy - 1), d = gx[r1 + i1]*(fx - 1) + gy[r1 + i1]*(fy - 1);
        return (a + (b - a)*u)*(1 - v) + (c + (d - c)*u)*v;
      };
    };
  };

  // 幹: 縞 1 本の中心線と、筋どうしの開き方。全ての版の筋がこれに沿うので、緑と赤も縞と一緒に流れる
  const trunks = [];
  for(let i=0;i<n;i++){
    const slow = curve(P.sway[0], 1, i), fast = curve(P.sway[0]*2.3, 2, i), open = curve(P.open, 3, i);
    const x0 = i + 0.5 + 0.12*(2*hash2(i, 0, seed ^ 0x71) - 1);
    trunks.push({
      x: (t) => x0 + P.sway[1]*(slow(t) + 0.3*fast(t)),
      open: (t) => Math.max(0, 0.6 + 0.75*open(t)),
    });
  }
  let id = 10;
  // 筋: 中心 x(t)、半幅 hw(t) (負の区間は途切れる)、傾きの補正 k(t) (斜めの区間でも見た目の太さを保つ)
  const strands = (defs = []) => defs.flatMap((D) => {
    const base = id;
    id += 3;
    return trunks.map((T, i) => {
      const wob = curve(D.wob[0], base, i), wide = curve(D.w[0], base + 1, i), fine = curve(D.w[0]*2.7, base + 2, i);
      const x = (t) => T.x(t) + D.at + (D.slot ?? 0)*T.open(t) + D.wob[1]*wob(t);
      const e = 1e-3;
      return {
        x,
        // cap: 太さの頭打ち。無いと途切れる筋は中央だけ膨らんだ菱形になる (赤の筆跡は太さがほぼ一定)
        hw: (t) => { const v = D.w[1] + D.w[2]*(wide(t) + 0.25*fine(t)); return D.cap && v > 0 ? v/(1 + v/D.cap) : v; },
        k: (t) => { const m = (x(t + e) - x(t - e))/(2*e*tall); return 1/Math.sqrt(1 + m*m); },
      };
    });
  });
  const plates = P.plates.map((D, p) => ({
    color: D.color, area: D.area, edge: D.edge, ink: strands(D.ink), cut: strands(D.cut), grow: 0,
    rough: noise(D.edge[0], seed ^ Math.imul(p + 1, 0x2f6b)),
    fine: noise(D.edge[0]*3, seed ^ Math.imul(p + 1, 0x51d7)),
  }));
  const swirl = noise(P.warp[0], seed ^ 0x3d17);

  const FAR = -9, REACH = 0.3;   // REACH: 輪郭の外側をどこまで計算するか (edge と grow で輪郭が動く余地)
  // 版 1 枚の 1 行。out > 0 が刷る画素
  const row = (pl, t, X, warp, out) => {
    const m = X.length, dx = n/m;
    out.fill(FAR);
    const lay = (S, cut) => {
      const hw = S.hw(t), pad = cut ? 0 : REACH;
      if(hw + pad <= 0) return;
      // 筋の端と継ぎ目を丸める。丸めないと、先端と枝の股が定規で引いたような楔になる
      const c = S.x(t), k = S.k(t), r = cut ? 0.008 : 0.03, soft = 0.025;
      const R = (hw + pad)/k + P.warp[1];
      const j0 = Math.floor((c - R)/dx), j1 = Math.min(j0 + m - 1, Math.ceil((c + R)/dx));
      for(let j=j0;j<=j1;j++){
        const q = wrapI(j, m);
        let d = X[q] + warp[q] - c;
        d = (d - n*Math.round(d/n))*k;
        const f = hw + r - Math.sqrt(d*d + r*r);
        if(cut){ if(f > 0) out[q] = FAR; continue; }
        const o = out[q], z = soft - Math.abs(f - o);
        out[q] = (f > o ? f : o) + (z > 0 ? z*z/(4*soft) : 0);
      }
    };
    for(const S of pl.ink) lay(S, false);
    // 縁の揺れ。左右の縁に別々に効くので、平行な 2 本線 (機械的な波線) にならない
    const amp = pl.edge[1] + pl.edge[2], rough = pl.rough(t), fine = pl.fine(t);
    for(let q=0;q<m;q++){
      const o = out[q] + pl.grow;
      out[q] = o > -amp && o < amp ? o + pl.edge[1]*rough(X[q]) + pl.edge[2]*fine(X[q]) : o;
    }
    for(const S of pl.cut) lay(S, true);
  };
  const axis = (m) => { const X = new Float64Array(m); for(let q=0;q<m;q++) X[q] = (q + 0.5)*n/m; return X; };
  const warpRow = (t, X, warp) => { const f = swirl(t); for(let q=0;q<X.length;q++) warp[q] = P.warp[1]*f(X[q]); };

  // 面積合わせ: 上に刷る版から順に、見える面積が area になるまで輪郭を一律に太らせる (細らせる)。
  // 出力の寸法に関係なく同じ粗い標本で測るので、プレビューと書き出しで同じ値になる
  {
    const mx = Math.min(512, 96*n), my = Math.min(1024, Math.round(mx*ratio));
    const X = axis(mx), warp = new Float64Array(mx), line = new Float64Array(mx), taken = new Uint8Array(mx*my);
    for(let p=plates.length-1;p>=0;p--){
      const val = new Float64Array(mx*my), free = [];
      for(let y=0;y<my;y++){
        const t = (y + 0.5)/my;
        warpRow(t, X, warp); row(plates[p], t, X, warp, line); val.set(line, y*mx);
      }
      for(let i=0;i<val.length;i++) if(!taken[i]) free.push(val[i]);
      free.sort((a, b) => b - a);
      const cut = Math.max(-REACH, free[Math.min(free.length - 1, Math.round(plates[p].area*mx*my))]);
      plates[p].grow = -cut;
      for(let i=0;i<val.length;i++) if(val[i] > cut) taken[i] = 1;
    }
  }
  if(progress) progress(0.1);

  const out = new Uint8Array(w*h);   // 0 = 地色
  const X = axis(w), warp = new Float64Array(w), line = new Float64Array(w);
  for(let y=0;y<h;y++){
    const t = (y + 0.5)/h;
    warpRow(t, X, warp);
    for(const pl of plates){
      row(pl, t, X, warp, line);
      for(let x=0;x<w;x++) if(line[x] > 0) out[y*w + x] = pl.color;
    }
    if(progress && (y & 63) === 63) progress(0.1 + 0.7*(y + 1)/h);
  }
  const u = w/n/P.pitch;
  for(let p=0;p<8;p++) if(!cleanupFragments(out, w, h, P.minFrag*u*u, wrap, P.colors.length)) break;
  if(progress) progress(1);
  return {type:'vine', w, h, index: out};
}

/* ================= 滴る版の図案 (genDrip、Leibermuster 系) ================= */
// 1945 年の Leibermuster。参照布で見える特徴と、それを担う仕組み:
//   - 黒が最上層で、太い弧から指のような滴が真下へ垂れる → 背骨 1 本に、下側だけから出る先細りの滴を足した線の集合
//   - 緑と赤は丸いこぶの連なり。上下の縁だけが細い縦の歯になり、左右の縁は滑らか
//     → 円の集まりで面を作り、列ごとに長さの違う歯のぶんだけ上下へ引き伸ばす。横へは動かさないので側面は滑らかに残る
//   - 緑と赤が重なる所は焦げ茶 (色の重ね刷り) → 2 枚の版を独立に置き、重なりに専用の色を割り当てる
//   - 小石のような粒が群れ、上端が白く光り、下端が濃く沈む。赤や焦げ茶の上では粒も焦げ茶に沈み、光らない
// 寸法はすべて du (参照布の 1px。scale 1 のキャンバス幅 = P.view)。配置も面積合わせも du だけで行い、出力の画素数を
// 見ないので、プレビューと書き出しが同じ絵になる。周期的にしか作らないため opt.tileable は欠片除去だけに効く。
// 計算量が画素数に線形なので opt.baseMax は参照せず常に実寸で生成する。
export function genDrip(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  // 縦横比が僅かでも違うと個数が変わり、別の絵になるので、比は基準寸法 (opt.ref) から取る。
  // opt.ref が無い呼び出しでも大半の寸法で揃うよう、長辺 768px に縮めてから 1/24 刻みに丸める
  const {rw: fw, rh: fh} = refSize(w, h, opt);
  const shrink = 768/Math.max(fw, fh), pw = Math.max(1, Math.round(fw*shrink)), ph = Math.max(1, Math.round(fh*shrink));
  const aspect = Math.round(Math.max(pw, ph)/Math.min(pw, ph)*24)/24, ratio = ph >= pw ? aspect : 1/aspect;
  const W = Math.max(P.view*scale, P.least/Math.min(1, ratio)), H = W*ratio;   // 短辺が図形 1 つ分を下回らないようにする

  // 周期 gradient noise。行単位で引けるよう勾配を表にする (pgnoise は画素ごとに三角関数を呼ぶ)
  const noise = (sx, sy, salt) => {
    const nx = Math.max(2, Math.round(W/sx)), ny = Math.max(2, Math.round(H/sy)), g = new Float64Array(nx*ny*2);
    for(let k=0;k<nx*ny;k++){
      const a = hash2(k%nx, (k/nx)|0, seed ^ salt)*Math.PI*2;
      g[k*2] = Math.cos(a); g[k*2+1] = Math.sin(a);
    }
    return (Y) => {
      const y = Y/H*ny, iy = Math.floor(y), fy = y-iy, v = fade(fy), r0 = wrapI(iy, ny)*nx, r1 = wrapI(iy+1, ny)*nx;
      return (X) => {
        const x = X/W*nx, ix = Math.floor(x), fx = x-ix, u = fade(fx), i0 = wrapI(ix, nx), i1 = wrapI(ix+1, nx);
        const a = g[(r0+i0)*2]*fx + g[(r0+i0)*2+1]*fy, b = g[(r0+i1)*2]*(fx-1) + g[(r0+i1)*2+1]*fy;
        const c = g[(r1+i0)*2]*fx + g[(r1+i0)*2+1]*(fy-1), d = g[(r1+i1)*2]*(fx-1) + g[(r1+i1)*2+1]*(fy-1);
        return (a + (b-a)*u)*(1-v) + (c + (d-c)*u)*v;
      };
    };
  };
  const axis = (m) => Float64Array.from({length: m}, (_, q) => (q+.5)*W/m);

  /* --- 線の集合 (黒と粒)。両端で半径の違う線分 (x0, y0, r0, x1, y1, r1 を 6 個ずつ並べた配列) を滑らかにつなぐ --- */
  const REACH = 14;   // 輪郭の外側をどこまで計算するか
  const strokes = (segs, soft) => {
    const nb = Math.max(1, Math.ceil(H/64)), bh = H/nb, bins = Array.from({length: nb}, () => []);
    for(let s=0;s<segs.length;s+=6){   // 帯には番号と周期だけを置く (線は数十万本になりうる)
      const y0 = segs[s+1], y1 = segs[s+4], R = Math.max(segs[s+2], segs[s+5]) + REACH, a = Math.floor((Math.min(y0, y1)-R)/bh), b = Math.floor((Math.max(y0, y1)+R)/bh);
      for(let k=a;k<=b;k++) bins[wrapI(k, nb)].push(s, Math.floor(k/nb));
    }
    // out[q] = 横位置 (q+.5)*W/m + dx での、輪郭までの符号付き距離 (内側が正)
    return (Y, out, dx=0) => {
      const m = out.length, step = W/m, y = Y - Math.floor(Y/H)*H;
      out.fill(-REACH);
      const bin = bins[Math.min(nb-1, Math.floor(y/bh))];
      for(let c=0;c<bin.length;c+=2){
        const s = bin[c], x0 = segs[s], y0 = segs[s+1], r0 = segs[s+2], x1 = segs[s+3], y1 = segs[s+4], r1 = segs[s+5];
        const py = y + bin[c+1]*H, R = Math.max(r0, r1) + REACH;
        if(py < Math.min(y0, y1)-R || py > Math.max(y0, y1)+R) continue;
        const ex = x1-x0, ey = y1-y0, L = ex*ex + ey*ey || 1e-9, qy = py-y0;
        const a = Math.ceil((Math.min(x0, x1)-R-dx)/step-.5), b = Math.min(a+m-1, Math.floor((Math.max(x0, x1)+R-dx)/step-.5));
        for(let j=a;j<=b;j++){
          const qx = (j+.5)*step + dx - x0;
          let t = (qx*ex + qy*ey)/L;
          t = t < 0 ? 0 : t > 1 ? 1 : t;
          const vx = qx-ex*t, vy = qy-ey*t, f = r0 + (r1-r0)*t - Math.sqrt(vx*vx + vy*vy);
          const k = wrapI(j, m), o = out[k], z = soft - Math.abs(f-o);
          out[k] = (f > o ? f : o) + (z > 0 ? z*z/(4*soft) : 0);
        }
      }
    };
  };

  /* --- 黒: 図形を大きい順に置く。du の粗い升目で混み具合を測り、空いた所を選ぶ --- */
  const segs = [], cell = 10, ow = Math.max(4, Math.round(W/cell)), oh = Math.max(4, Math.round(H/cell)), near = new Uint8Array(ow*oh);
  const line = (p, out) => { for(let i=1;i<p.length;i++) out.push([...p[i-1], ...p[i]]); };
  const rng = mulberry32((seed ^ 0x1eb3) >>> 0), rr = (v) => randRange(rng, v[0], v[1]);
  // 滴: 根元から真下へ。中ほどで僅かに細り、先は丸い
  const drip = (x, y, len, r, out) => {
    const j = randRange(rng, -.12, .12)*len;
    line([[x, y, r*1.35], [x+j*.4, y+len*.55, r*.95], [x+j, y+len, r*randRange(rng, .55, .8)]], out);
  };
  // 角: 節から上へ伸びる細い枝。節くれだち、先が短く二股に分かれる
  const horn = ([x, y, r], len, out) => {
    const a = randRange(rng, -.5, .5), p = [[x, y, r*.7]];
    for(let i=1;i<=3;i++) p.push([x + Math.sin(a)*len*i/3 + randRange(rng, -6, 6), y - Math.cos(a)*len*i/3, randRange(rng, 4.5, 9)]);
    line(p, out);
    fork(p[3], out);
  };
  const fork = ([x, y, r], out) => {
    for(const s of [-1, 1]) if(rng() < .55) out.push([x, y, r*.8, x+s*randRange(rng, 5, 13), y-randRange(rng, 7, 20), randRange(rng, 3, 4.5)]);
  };
  const SHAPE = {
    // 弧: 左の裾から上がり、うねりながら横へ渡り、右の裾へ下りる背骨。裾の長さは左右で違い、片方だけのこともある。
    // 太さは節ごとに変わり、上側にこぶと角、下側に滴が付く
    arch(D){
      const out = [], pts = [], n = Math.max(2, Math.round(rr(D.len)/29)), legs = [rr(D.leg), rr(D.leg)], foot = randRange(rng, .35, .6);
      let x = 0, y = 0, slope = randRange(rng, -.9, 0);
      const leg = (l, side) => {   // 裾の節を、横棒の端から足先の順に返す
        const m = Math.round(l/26), o = [];
        for(let i=1;i<=m;i++) o.push([side*i*randRange(rng, -2, 5), l*i/m, rr(D.r)*(1-(1-foot)*i/m)]);
        return o;
      };
      for(const [lx, ly, r] of leg(legs[0], -1).reverse()) pts.push([lx, ly, r]);
      const i0 = pts.length;
      for(let i=0;i<=n;i++){
        pts.push([x, y, rr(D.r)]);
        slope = Math.max(-.9, Math.min(.9, slope*.6 - y/160 + randRange(rng, -.4, .75)));   // 高さが元の線へ戻る向きに引き、斜めの棒にしない
        x += 29*randRange(rng, .75, 1.1); y += 29*slope;
      }
      const i1 = pts.length-1, [ex, ey] = pts[i1];
      for(const [lx, ly, r] of leg(legs[1], 1)) pts.push([ex+lx, ey+ly, r]);
      line(pts, out);
      for(let i=1;i<pts.length-1;i++) if(rng() < .4){   // こぶ
        const [px, py, r] = pts[i], a = randRange(rng, -2.6, -.5), d = r*.8;
        out.push([px, py, r*.6, px+Math.cos(a)*d, py+Math.sin(a)*d, r*randRange(rng, .45, .65)]);
      }
      const m = Math.max(1, Math.round((ex-pts[i0][0])/rr(D.gap)));
      for(let k=0;k<=m;k++){
        if(rng() < .18) continue;
        const g = i0 + Math.max(0, Math.min(1, (k + randRange(rng, -.3, .3))/m))*(i1-i0), i = Math.min(i1-1, Math.floor(g)), q = g-i;
        const at = c => pts[i][c] + (pts[i+1][c]-pts[i][c])*q;
        drip(at(0), at(1)+at(2)*.35, at(2)*.65 + rr(D.drip), rr(D.dr), out);
      }
      if(rng() < D.horn) horn(pts[i0 + Math.floor(rng()*(i1-i0+1))], rr(D.antler), out);
      const mx = (pts[0][0]+pts[pts.length-1][0])/2, my = ey/2;
      return out.map(s => [s[0]-mx, s[1]-my, s[2], s[3]-mx, s[4]-my, s[5]]);
    },
    // 縦の筆: 上下へ伸びる節くれだった線。頭が二股、足が細い
    stem(D){
      const out = [], len = rr(D.len), n = Math.max(2, Math.round(len/24)), pts = [];
      let x = 0;
      for(let i=0;i<=n;i++){
        pts.push([x, (i/n-.5)*len, rr(D.r)*(i === n ? .4 : i === 0 ? .6 : 1)]);
        x += randRange(rng, -13, 13);
      }
      line(pts, out);
      fork(pts[0], out);
      if(rng() < .5){ const p = pts[Math.floor(n/2)]; drip(p[0]+(rng() < .5 ? -1 : 1)*p[2], p[1], randRange(rng, 18, 34), 4.5, out); }
      return out;
    },
  };
  const small = Math.min(1, Math.min(W, H)/P.view*1.6);   // 小さな布では、図形が自分自身と重ならない大きさまで縮める
  // 線分 s を (x, y) に置いたとき、半径 R 以内に掛かる升目を列挙する
  const cells = (s, x, y, R, fn) => {
    const n = Math.max(1, Math.ceil(Math.hypot(s[3]-s[0], s[4]-s[1])/cell)), e = Math.ceil(R/cell);
    for(let q=0;q<=n;q++){
      const cx = Math.floor((x + s[0] + (s[3]-s[0])*q/n)/W*ow), cy = Math.floor((y + s[1] + (s[4]-s[1])*q/n)/H*oh);
      for(let j=-e;j<=e;j++) for(let i=-e;i<=e;i++) fn(wrapI(cy+j, oh)*ow + wrapI(cx+i, ow));
    }
  };
  for(const D of P.black.draw){
    const n = Math.max(1, Math.round(D.n*W*H/(P.view*P.view*small*small)));   // 縮めたぶん数を増やし、黒の面積を保つ
    for(let c=0;c<n;c++){
      const flip = rng() < .5 ? -1 : 1;
      const S = SHAPE[D.shape](D).map(s => s.map((v, k) => v*small*(k%3 === 0 ? flip : 1)));
      let best = null, top = Infinity;
      for(let t=0;t<P.black.tries;t++){
        const x = rng()*W, y = rng()*H;
        let hit = 0, all = 0;
        for(const s of S) cells(s, x, y, 0, k => { hit += near[k]; all++; });
        if(hit/all < top){ top = hit/all; best = [x, y]; }
      }
      const mark = new Set(), [bx, by] = best;
      for(const s of S){
        segs.push(s[0]+bx, s[1]+by, s[2], s[3]+bx, s[4]+by, s[5]);
        cells(s, bx, by, Math.max(s[2], s[5])+P.black.room, k => mark.add(k));
      }
      for(const k of mark) if(near[k] < 255) near[k]++;
    }
  }
  const black = strokes(segs, 6), wob = noise(23, 23, 0x91);

  /* --- 粒: 群れの場が濃い升にだけ、1〜3 個つながった丸を置く --- */
  const G = P.beads, gx = Math.max(2, Math.round(W/G.cell)), gy = Math.max(2, Math.round(H/G.cell)), herd = noise(G.herd, G.herd, 0xb1);
  const grit = [], thick = new Float64Array(gx*gy), many = Math.max(2, Math.round(gx*gy*G.p));
  for(let j=0;j<gy;j++){
    const f = herd((j+.5)*H/gy);
    for(let i=0;i<gx;i++) thick[j*gx+i] = f((i+.5)*W/gx) + .22*hash2(i, j, seed ^ 0xb2);
  }
  // 濃い順に many 個。升が 100 万を超えることがあるので、全升を並べ替えず、境の値以上の升だけを拾う
  const least = Float64Array.from(thick).sort()[gx*gy-many], spots = [];
  for(let k=0;k<thick.length;k++) if(thick[k] >= least) spots.push(k);
  spots.sort((a, b) => thick[b]-thick[a] || a-b);
  for(const k of spots.slice(0, many)){
    const i = k%gx, j = (k/gx)|0;
    const r = mulberry32((hash2(i, j, seed ^ 0xb3)*4294967296) >>> 0);
    let x = (i + .5 + randRange(r, -.3, .3))*W/gx, y = (j + .5 + randRange(r, -.3, .3))*H/gy;
    for(let k=1 + ((r()*2.2)|0);k>0;k--){
      const a = randRange(r, .2, 2.4), l = randRange(r, 5, 10), x1 = x+Math.cos(a)*l, y1 = y+Math.sin(a)*l;
      grit.push(x, y, randRange(r, G.r[0], G.r[1]), x1, y1, randRange(r, G.r[0], G.r[1]));
      x = x1; y = y1;
    }
  }
  const beads = strokes(grit, 2);

  /* --- 緑と赤: 大きな場が濃い升にだけ、大きさの揃った丸を置く。丸がつながって、縁に丸いこぶの並ぶ面になる。
     場の値で半径を変えると、薄い所に小さな水玉が散り、面の縁も溶ける --- */
  const plates = P.plates.map((D, p) => {
    const salt = 0x31 + p*0x10, nx = Math.max(4, Math.round(W/D.cell)), ny = Math.max(4, Math.round(H/D.cell)), cx = W/nx, cy = H/ny;
    const big = noise(D.size[0], D.size[1], salt), mid = noise(D.size[0]*.45, D.size[1]*.45, salt+1), balls = new Float64Array(nx*ny*3), dense = new Float32Array(nx*ny);
    for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){
      const rnd = q => hash2(i, j, seed ^ (salt+q)), x = (i + .5 + .7*(rnd(2)-.5))*cx, y = (j + .5 + .7*(rnd(3)-.5))*cy;
      balls.set([x, y, D.cell*randRange(() => rnd(4), .5, .85)], (j*nx+i)*3);
      dense[j*nx+i] = big(y)(x) + .5*mid(y)(x);
    }
    const thin = quantile(dense, 1-D.fill);
    // 升ごとに、周囲 3x3 升の丸を周期ぶんずらした座標で並べる。縦長の高スケールでは升が 100 万に達するので、
    // 参照された升の段だけを作り、直近の KEEP 段を残して捨てる (歯と歪みで 1 行が参照するのは上下 2 段まで)
    const KEEP = 16, rows = new Map();
    const listRow = (j) => {
      let R = rows.get(j);
      if(R) return R;
      if(rows.size >= KEEP) rows.delete(rows.keys().next().value);
      R = Array.from({length: nx}, (_, i) => listAt(i, j));
      rows.set(j, R);
      return R;
    };
    const listAt = (i, j) => {
      const o = [];
      for(let b=j-1;b<=j+1;b++) for(let a=i-1;a<=i+1;a++){
        const q = wrapI(b, ny)*nx + wrapI(a, nx);
        if(dense[q] >= thin) o.push(balls[q*3] + Math.floor(a/nx)*W, balls[q*3+1] + Math.floor(b/ny)*H, balls[q*3+2]);
      }
      return Float64Array.from(o);
    };
    // 丸のままだと水玉に見えるので、位置を緩く歪ませる。歪みは丸の並びに掛け、歯は真っ直ぐ縦に残す
    const bend = [noise(34, 34, salt+7), noise(34, 34, salt+8)];
    // 歯: 列の幅は一定で、長さは列ごとに違う。edge の場が濃い所だけ長くなり、残りは滑らかな縁になる
    const lanes = Math.max(8, Math.round(W/D.tooth[0])), edge = noise(D.tooth[2], D.tooth[2], salt+5), vy = Math.max(2, Math.round(H/60));
    // 点 (x, y) の、丸の集まりの輪郭までの距離。cut を超えたと分かった時点で打ち切る
    const value = (x, y, cut) => {
      x -= Math.floor(x/W)*W; y -= Math.floor(y/H)*H;
      const L = listRow(Math.min(ny-1, Math.floor(y/cy)))[Math.min(nx-1, Math.floor(x/cx))];
      let m = -99;
      for(let k=0;k<L.length;k+=3){
        const dx = x-L[k], dy = y-L[k+1], f = L[k+2] - Math.sqrt(dx*dx + dy*dy), z = 6 - Math.abs(f-m);
        if(f > m) m = f;
        if(z > 0) m += z*z/24;   // 丸と丸の間の入隅を埋めて、インクの溜まった丸い縁にする
        if(m > cut) return m;
      }
      return m;
    };
    return (Y, X, out, cut=Infinity) => {
      const e = edge(Y), bx = bend[0](Y), by = bend[1](Y), gy = Y/H*vy, row = Math.floor(gy), mix = fade(gy-row);
      for(let q=0;q<X.length;q++){
        const x = X[q], g = x/W*lanes, i = Math.floor(g), s0 = hash2(i, wrapI(row, vy), seed ^ (salt+6));
        const s = s0 + (hash2(i, wrapI(row+1, vy), seed ^ (salt+6)) - s0)*mix;   // 段の境で長さが飛ぶと、歯が横一線に切れる
        const t = sstep(-.18, .12, e(x))*D.tooth[1]*(.25 + .75*s*s)*Math.max(0, 1 - 2.1*Math.abs(g-i-.5));
        const x1 = x + D.bend*bx(x), y1 = Y + D.bend*by(x);
        let v = value(x1, y1-t, cut);
        if(t > 0 && v <= cut) v = Math.max(v, value(x1, y1+t, cut));
        out[q] = v;
      }
    };
  });

  // 面積合わせ: 出力の寸法によらない粗い標本で測り、輪郭を一律に太らせる (細らせる)
  // 黒を太らせるのは 6 du まで。それ以上は滴の間が埋まり、弧が塊になる
  const grow = (() => {
    const mx = Math.round(Math.min(480, Math.max(160, W/2.5))), my = Math.max(40, Math.round(mx*Math.min(4, ratio)));
    const X = axis(mx), buf = new Float32Array(mx), val = new Float32Array(mx*my);
    const fit = (row, area) => {
      for(let y=0;y<my;y++){ row((y+.5)*H/my); val.set(buf, y*mx); }
      return -quantile(val, 1-area);
    };
    return {
      black: Math.min(6, fit(Y => black(Y, buf), P.black.area)),
      plates: plates.map((row, p) => fit(Y => row(Y, X, buf), P.plates[p].area)),
    };
  })();
  if(progress) progress(.1);

  const [GROUND, GREEN, RED, BOTH, BEAD, SHADE, LIGHT, BLACK] = [0, 1, 2, 3, 4, 5, 6, 7];
  const out = new Uint8Array(w*h), X = axis(w), [ink, body, cap, foot, a, b] = Array.from({length: 6}, () => new Float32Array(w));
  for(let y=0;y<h;y++){
    const Y = (y+.5)*H/h, n = wob(Y);
    black(Y, ink); beads(Y, body); beads(Y-G.light[1], cap, -G.light[0]); beads(Y+G.shade[1], foot, G.shade[0]);
    plates[0](Y, X, a, -grow.plates[0]); plates[1](Y, X, b, -grow.plates[1]);
    for(let x=0;x<w;x++){
      const d = ink[x] + grow.black;
      if(d > -P.black.wob && d + P.black.wob*n(X[x]) > 0){ out[y*w+x] = BLACK; continue; }
      const g = a[x] > -grow.plates[0], r = b[x] > -grow.plates[1], c = r ? (g ? BOTH : RED) : g ? GREEN : GROUND;
      out[y*w+x] = body[x] <= 0 ? c : r ? BOTH : cap[x] <= 0 ? LIGHT : foot[x] <= 0 ? SHADE : BEAD;
    }
    if(progress && (y&63) === 63) progress(.1 + .8*(y+1)/h);
  }
  // 面に開いた針穴と、切れ端を消す。粒とその光は小さくて当然なので守る
  const u = w/W, keep = out.map(c => c === BEAD || c === SHADE || c === LIGHT ? 1 : 0);
  for(let p=0;p<4;p++) if(!cleanupFragments(out, w, h, P.minFrag*u*u, wrap, P.colors.length, keep)) break;
  if(progress) progress(1);
  return {type:'drip', w, h, index: out};
}

/* ================= 小斑の競り合い (genMottle、NFP 系) ================= */
// オランダ軍 NFP。参照画像で見える特徴と、それを担う仕組み:
//   - 図案の最小単位は差し渡し 5px ほどの丸い小斑だけで、大きな塊も小斑の集まりでできている。塊の縁は小斑の単位で
//     崩れ、その外側へ同じ色の小斑が散っていく → 揺らした六方配置の点を小斑とし、点ごとに色を競わせる
//   - 地色が無い。どの色も塊になり、小斑にもなる → 色ごとに点数を付け、最も高い色を採る。点数は粗さの違う低周波の場と
//     点ごとの乱数の和。低周波が勝つ所は一面の塊に、拮抗する所は小斑の混ざりになり、大・中・小の階層が 1 つの式から出る
//   - 暗い色どうし、明るい色どうしが隣り合いやすい → 全色に共通の明暗の場 (tone) を、色ごとの重みで足す
//   - 輪郭は丸く、直交する段が無い → 点の値を画素へ滑らかに補間してから色を決める。点が格子に乗らないので向きも揃わない
// 寸法はすべて参照画像の px (scale 1 のキャンバス幅 = P.view)。点の配置と面積合わせは
// 基準寸法 (refSize) から決め、画素を塗る所だけが出力の画素数を見る。周期的にしか作らないため opt.tileable は欠片除去だけに効く。
// 計算量が画素数に線形なので opt.baseMax は参照せず常に実寸で生成する。
//
// 21 式星空迷彩のための追加 (既定は無効):
//   pixel   = 小斑を、縦横に揃った正方形にする。点の値をそのまま正方形 1 個の色に使うので、1 個だけの飛沫もつぶれず、
//             輪郭に縦横の段が出る。正方形の格子 (grid) を返すので SVG でも書き出せる。reach と minFrag は使わない
//   stretch = 低周波の場の横縦比。塊の面積を変えずに横長にする
export function genMottle(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh } = refSize(w, h, opt);
  // 短辺が小斑の集まりより狭くならないようにする
  const W = Math.max(P.view*scale, P.least*Math.max(1, rw/rh)), H = W*rh/rw;
  // 小斑の間隔はプレビューで 2.5px を下回らせない (NFP では ×2.1 から効く)。それより細かいと画素ごとの砂目になる
  const grain = Math.max(P.grain, 2.5*previewPx(rw, rh)*W/rw);
  // 行を半分ずつずらした三角格子。上下でつながるよう行数は偶数にする (pixel は正方格子)
  const pixel = !!P.pixel;
  const nx = Math.max(3, Math.round(W/grain)), ny = pixel ? Math.max(3, Math.round(H/grain)) : 2*Math.max(2, Math.round(H/(grain*Math.sqrt(3))));
  const n = nx*ny, K = P.colors.length, shift = (j) => pixel ? 0.5 : 0.25 + 0.5*(j & 1);

  // 周期 gradient noise。x, y は 0..1 (点は枠の外へ少しはみ出すので折り返す)
  const wide = Math.sqrt(P.stretch ?? 1);
  const noise = (cell, salt) => {
    const gx = Math.max(2, Math.round(W/(cell*wide))), gy = Math.max(2, Math.round(H*wide/cell)), g = new Float32Array(gx*gy*2);
    for(let k=0;k<gx*gy;k++){
      const a = hash2(k%gx, (k/gx)|0, seed ^ salt)*Math.PI*2;
      g[k*2] = Math.cos(a)*1.5; g[k*2+1] = Math.sin(a)*1.5;
    }
    return (x, y) => {
      const X = x*gx, Y = y*gy, ix = Math.floor(X), iy = Math.floor(Y), fx = X-ix, fy = Y-iy;
      const i0 = wrapI(ix, gx), i1 = wrapI(ix+1, gx), r0 = wrapI(iy, gy)*gx, r1 = wrapI(iy+1, gy)*gx, u = fade(fx), v = fade(fy);
      const a = g[(r0+i0)*2]*fx + g[(r0+i0)*2+1]*fy, b = g[(r0+i1)*2]*(fx-1) + g[(r0+i1)*2+1]*fy;
      const c = g[(r1+i0)*2]*fx + g[(r1+i0)*2+1]*(fy-1), d = g[(r1+i1)*2]*(fx-1) + g[(r1+i1)*2+1]*(fy-1);
      return (a + (b-a)*u)*(1-v) + (c + (d-c)*u)*v;
    };
  };
  const px = new Float32Array(n), py = new Float32Array(n), val = new Float32Array(n*K);
  for(let j=0;j<ny;j++) for(let i=0;i<nx;i++){
    px[j*nx+i] = i + shift(j) + P.jitter*(hash2(i, j, seed ^ 0x1f3b) - 0.5);
    py[j*nx+i] = j + 0.5 + P.jitter*(hash2(i, j, seed ^ 0x2e75) - 0.5);
  }
  const tone = P.tone.map(([cell, amp], o) => ({amp, f: noise(cell, 0x7a11 + o*101)}));
  P.mix.forEach((C, k) => {
    const own = P.fields.map(([cell, amp], o) => ({amp: amp*(C.mass ?? 1), f: noise(cell, (k*16 + o + 1)*0x1f35)}));
    for(let i=0;i<n;i++){
      const x = px[i]/nx, y = py[i]/ny;
      // 点ごとの乱数は正規分布。裾があるので、塊の内側にも別の色の小斑がまれに残る
      let v = P.speck*(C.speck ?? 1)*Math.sqrt(-2*Math.log(1 - hash2(i, k, seed ^ 0x33a1)*0.9999))*Math.cos(Math.PI*2*hash2(i, k, seed ^ 0x44c7));
      for(const q of own) v += q.amp*q.f(x, y);
      if(C.tone) for(const q of tone) v += C.tone*q.amp*q.f(x, y);
      val[i*K+k] = v;
    }
  });
  if(progress) progress(0.2);

  // (X, Y) = 点の格子の座標での各色の点数。半径 P.reach (点の間隔の倍数) にある点を、距離の重みで混ぜる。
  // 重みは半径の端でちょうど 0 になる形にする。途中で打ち切ると、近傍が入れ替わる所で輪郭に細かい欠けが出る
  const sum = new Float64Array(K), sy = (H/ny)/(W/nx), q = 1/(P.reach*P.reach);
  const score = (X, Y) => {
    sum.fill(0);
    const iy = Math.floor(Y);
    let total = 0;
    for(let dj=-2;dj<=2;dj++){
      const j = wrapI(iy+dj, ny), ix = Math.floor(X - shift(j) + 0.5);
      for(let di=-2;di<=2;di++){
        const i = wrapI(ix+di, nx), k = j*nx+i;
        const dx = px[k] + (ix+di-i) - X, dy = (py[k] + (iy+dj-j) - Y)*sy, t = 1 - (dx*dx + dy*dy)*q;
        if(t <= 0) continue;
        const e = t*t*t*t*t*t;
        total += e;
        for(let c=0;c<K;c++) sum[c] += e*val[k*K+c];
      }
    }
    for(let c=0;c<K;c++) sum[c] /= total;
  };
  // 面積合わせ: 色ごとの下駄を、出力の画素数によらない標本で決める
  const M = 128, smp = new Float32Array(M*M*K), bias = new Float64Array(K);
  for(let j=0;j<M;j++) for(let i=0;i<M;i++){
    if(pixel){
      const k = Math.floor((j + hash2(i, j, 6))/M*ny)*nx + Math.floor((i + hash2(i, j, 5))/M*nx);
      smp.set(val.subarray(k*K, k*K+K), (j*M+i)*K);
      continue;
    }
    score((i + hash2(i, j, 5))/M*nx, (j + hash2(i, j, 6))/M*ny);
    smp.set(sum, (j*M+i)*K);
  }
  const best = (a, o) => { let m = 0; for(let c=1;c<K;c++) if(a[o+c] + bias[c] > a[o+m] + bias[m]) m = c; return m; };
  for(let it=0;it<60;it++){
    const got = new Float64Array(K);
    for(let i=0;i<M*M;i++) got[best(smp, i*K)]++;
    for(let c=0;c<K;c++) bias[c] += (it < 30 ? 0.12 : 0.04)*Math.log(P.mix[c].area/Math.max(1e-3, got[c]/(M*M)));
  }
  if(progress) progress(0.3);

  const out = new Uint8Array(w*h);
  if(pixel){
    const cells = Uint8Array.from({length: n}, (_, k) => best(val, k*K));
    for(let y=0;y<h;y++){
      const r = Math.floor((y + .5)*ny/h)*nx;
      for(let x=0;x<w;x++) out[y*w+x] = cells[r + Math.floor((x + .5)*nx/w)];
    }
    if(progress) progress(1);
    return {type:'mottle', w, h, index: out, grid: {gw: nx, gh: ny, cellPx: w/nx, cellColor: cells}};
  }
  for(let y=0;y<h;y++){
    for(let x=0;x<w;x++){ score((x + 0.5)/w*nx, (y + 0.5)/h*ny); out[y*w+x] = best(sum, 0); }
    if(progress && (y & 63) === 63) progress(0.3 + 0.65*y/h);
  }
  // 3 色以上が拮抗する所に残る、小斑より小さい点を隣の色にする
  const least = P.minFrag*(grain/P.grain*w/W)**2;
  for(let p=0;p<8;p++) if(!cleanupFragments(out, w, h, least, wrap, K)) break;
  if(progress) progress(1);
  return {type:'mottle', w, h, index: out};
}

/* ドイツ フレックターンの版構成。M/84 系・中国 Tibetarn・商用 Arid など多数の迷彩が
   「この図案の配色替え」なので、層定義を 1 か所に置いて参照で共有する。
   各層の意図は PRESETS.flecktarn のコメントを参照。配色違い側は colors (と必要なら remap) だけ差し替える。
   **この配列を変えると共有している全プリセットの生成結果が変わる**（スナップショットで検知される）。 */
const FLECKTARN_LAYERS = [
  // グリーンとレッドブラウンは全面に散り、偏在しない (参照の塊り比 34.6 / 33.0 で 5 版中最小)
  {color: 1, frac: 0.47, r: [6, 34], elong: [0.16, 0.46], lobe: [0.12, 0.30], wobble: 0.12, gap: -0.40, over: 0.8},
  {color: 2, frac: 0.42, r: [6, 32], elong: [0.16, 0.46], lobe: [0.12, 0.30], wobble: 0.12, gap: -0.38, over: 0.8},
  // 暗色 2 版は同じ密度場 (field: 0) を共有して同じ塊に集まるが、強さが違う。
  // ダークグリーンは塊の外縁まで散り (thr 低め・soft 広め)、ブラックはその内側の芯にだけ乗る
  // (thr 0.62・soft 0.06 のほぼハード閾値。参照左上の黒い大領域を作るのはこの設定)。
  // cell を 170 → 210 と大きく取るのは、黒の塊を他の版より一段大きい単位にするため
  {color: 3, frac: 0.22, r: [6, 30], elong: [0.16, 0.46], lobe: [0.12, 0.30], wobble: 0.12, gap: -0.38, over: 0.8,
   clump: {cell: 170, thr: 0.36, soft: 0.26, field: 0}},
  {color: 4, frac: 0.068, r: [8, 34], elong: [0.16, 0.44], lobe: [0.12, 0.28], wobble: 0.12, gap: -0.44, over: 0.8,
   clump: {cell: 210, thr: 0.62, soft: 0.06, field: 0}},
];
/* M/84 系がフレックターンの 5 版を 3 群にまとめる写像。
   {地} / {グリーン + レッドブラウン} / {ダークグリーン + ブラック} の 3 群で、
   デンマーク M/84・M/01・T/99、ロシア Flectar-D、Schneetarn、M84 Urban の 6 配色すべてで
   群の切り方が同一だった (基準スウォッチとの画素単位の交差集計で 74〜100% 一致)。
   統合後の面積比は 0.208 / 0.521 / 0.270 で、これは実物 M/84 の実測 0.248 / 0.609 / 0.143〜
   0.285 / 0.534 / 0.181 (参照 2 枚) と整合する。
   注意: 群と色の対応は明度順ではない。M/84 ではドイツ版の**地色**が黒に、**暗色 2 版**が
   ライトグリーンになる (明度が反転する)。明度で対応付けると別物になる */
const M84_REMAP = [0, 1, 1, 2, 2];

/* 07 式の版構成 2 種。通用と荒漠、海洋と林地と城市がそれぞれ同一図案の配色替えなので参照で共有する。
   通用型と海洋型は互いの色替えではない (各層の意図は PRESETS.pla07 / pla07_ocean のコメント)。
   **この配列を変えると共有している全プリセットの生成結果が変わる**。下の EMR_LAYERS も同じ */
const PLA07_LAYERS = [
  {color: 1, ratio: 0.545, eat: [0], min: 0.0025, max: 0.009, compact: 1.7, drift: 1.6, jitter: 1.1, wander: 0.25, stratify: 5},
  {color: 3, ratio: 0.11, eat: [1], seedNear: 1, min: 0.001, max: 0.004, compact: 1.6, drift: 1.4, jitter: 1.0, wander: 0.25},
  {color: 2, ratio: 0.11, eat: [0,1], seedNear: 1, min: 0.0008, max: 0.0035, compact: 1.4, drift: 2.6, jitter: 1.0, wander: 0.30},
];
const PLA07_SPECKLE = [
  {on: 1, dot: 0, density: 0.05}, {on: 0, dot: 1, density: 0.04},
  {on: 3, dot: 1, density: 0.04}, {on: 2, dot: 0, density: 0.03},
];

const PLA07_OCEAN_LAYERS = [
  {color: 1, ratio: 0.33, eat: [0], min: 0.004, max: 0.02, compact: 1.2, drift: 2.4, jitter: 1.2, wander: 0.4, stratify: 5},
  {color: 2, ratio: 0.16, eat: [0], min: 0.0004, max: 0.003, compact: 1.3, drift: 1.8, jitter: 1.1, wander: 0.3, stratify: 8},
  {color: 3, ratio: 0.12, eat: [0,1], seedNear: 1, min: 0.003, max: 0.012, compact: 1.5, drift: 1.4, jitter: 1.0, wander: 0.25},
];
const PLA07_OCEAN_SPECKLE = [
  {on: 1, dot: 0, density: 0.09}, {on: 0, dot: 1, density: 0.06},
  {on: 2, dot: 0, density: 0.04}, {on: 3, dot: 1, density: 0.08},
];

const EMR_LAYERS = [
  {color: 1, ratio: 0.52, eat: [0], min: 0.0003, max: 0.0015, compact: 1.3, drift: 1.2, jitter: 1.2, wander: 0.25, elongY: 1.8, stratify: 6},
  {color: 2, ratio: 0.15, eat: [0,1], seedNear: 1, min: 0.0002, max: 0.0009, compact: 1.4, drift: 1.0, jitter: 1.0, wander: 0.22, elongY: 1.8},
  {color: 3, ratio: 0.06, eat: [1,2], seedNear: 2, min: 0.00012, max: 0.0005, compact: 1.5, drift: 1.0, jitter: 1.0, wander: 0.22, elongY: 1.8},
];
const EMR_SPECKLE = [
  {on: 1, dot: 0, density: 0.10}, {on: 0, dot: 1, density: 0.10},
  {on: 2, dot: 1, density: 0.07}, {on: 3, dot: 1, density: 0.06},
];

/* ================= プリセット ================= */
/* M89 と M-MDU-02 の図案。2 色の布は写る範囲が違うが、参照 2 枚を 178.5 度回して 1.04 倍で重ねると (重なりは 27%)、版が 1 対 1 で
   対応する (一致は版ごとに 67〜92%。鏡像ではどの角度・位置でも対応しない)。色替えなので 1 つを共有する。
   対応は名前の近い色どうしではない: M89 の赤褐色が M-MDU-02 の黒、M89 の暗褐色が M-MDU-02 の茶になる。
   実物の特徴 (参照 2 枚の一辺 600px を色分けして測った値):
     - 5 版の面積がほぼ揃い (2 枚の平均で 0.19 / 0.24 / 0.19 / 0.20 / 0.18)、黒も他の色と同じ大きさの塊になる。枝状の黒は無い
       → 全版を同じ図形・同じ寸法で刷り、cover だけを変える。上の版に覆われる分を足し、残る面積を揃える
     - 塊は横へ流れながら段違いにずれ (水平な境界は垂直な境界の 1.4 倍)、上下に太い舌を出す → 横長の clod と、向きを問わない limb の混合
     - 縁はオークの葉のように、浅い湾と丸い突起が 30〜50px おきに並ぶ → 大きめの rippleSize と、強めの ripple
   minFrag は塊どうしの隙間に残る細い切れ端 (参照には無い) を消す大きさ */
const M89_MARK = (color, cover, n) => ({color, cover, ripple:22, round:8, draw:[
  {ink:'clod', n:n*.7, len:[160,340], r:[34,60], k:[2,4], sat:[0,0], gap:400, tries:40},
  {ink:'limb', n:n*.5, len:[180,360], r:[34,58], bend:.8, end:.7, lobes:1.6, arms:1.6, gap:400, tries:40}]});
const M89_PATTERN = {
  flat:true, iso:true, plan:8, minFrag:2400, rippleSize:[72,60],
  patches:[],
  marks:[M89_MARK(1, .55, 6), M89_MARK(2, .31, 3), M89_MARK(3, .245, 2.4), M89_MARK(4, .18, 1.9)],
};
/* 小斑の競り合い (genMottle) の図案。view 640 は参照 (960×640px) の高さ。NFP のグリーンとネイビーは同じ図案の色替えなので、1 つを共有する。
   参照 2 枚 (同じ画角) を重ねると、7 色が 1 対 1 で対応する。残る 1 色はグリーンの灰茶とネイビーのグレーベージュで、
   グリーン単独では隣のオリーブやグレーに紛れるが、ネイビーのグレーベージュの位置を見ると独立した 1 色だと分かる */
const NFP_PATTERN = {
  view:640, least:200, grain:4.4, jitter:0.8, reach:1.55, speck:0.6, minFrag:7,
  // [むらの差し渡し, 強さ]。粗い段ほど強くすると一面の塊が増える
  fields:[[130, 0.95], [60, 0.7], [28, 0.55], [13, 0.4]],
  tone:[[130, 0.45], [45, 0.35], [18, 0.25]],
  // area は参照の面積比 (2 枚の RGB をまとめて 8 色に分けた値)。tone は負が暗い所、正が明るい所に集まる。
  // 灰茶だけは参照に大きな塊が無く、小斑としてだけ散るので、低周波の場を弱める
  mix:[
    {area:0.200, tone:-1.7}, {area:0.112, tone:-1.0}, {area:0.206, tone:-0.5, mass:0.8}, {area:0.122, tone:0.1, mass:0.9},
    {area:0.075, mass:0.35, speck:1.15}, {area:0.094, tone:0.6}, {area:0.096, tone:1.0}, {area:0.095, tone:1.4},
  ],
};
// ミッチェルの雲の縁。半径 15〜35px (512px・scale 1.0) の弧が並ぶ
const MITCHELL_ARCS = [{r:[30,70], step:1.3, out:[-.55,.1]}];

// ワインリーフの大きな葉。n は枚数
const WINE_LEAF = (n, len=[330,460]) => ({ink:'blade', n, len, wide:[.7,.95], side:[3,4], vary:.45, tilt:[.05,.85], rib:[.5,.8], teeth:[{r:[6,15], step:2.3, out:[-.45,.3]}], gap:420, tries:40});

/* スイスの TAZ 90 / TAZ 07 / MUT 16 が共有する図案 (genLayered の平塗り)。資料は 3 つを同じ図案の配色違いとする
   (英語版 Wikipedia の TAZ 90、kamouflage.net)。手元の布の写真は写っている範囲が重ならず、版の位置合わせでは確かめられない。
   実物の特徴と、それを担う仕組み:
     - 4 色の面積がほぼ同じで、地のタンも広い面として残る
     - 茶と濃紺の塊は、上下の縁が縦の鋸歯になる。左右の縁は滑らか → saw
     - 緑は歯が無く、先の丸い腕を伸ばして最上層に載る
   TAZ 83 のソース図案は使わない: 資料は TAZ 90 を旧図案の配色替えとするが、布の写真では一致を確かめられなかった。写真の緑・茶・濃紺を TAZ 83 の版に総当たりで重ねても一致せず (粗い格子の相関は高くて 0.59、細かく合わせ直すと 0.45。
   同じ布どうしなら 0.9 を超える)、
   TAZ 83 の毛羽は細かい下向きだけで、大きな鋸歯が出ない。参照は CC BY-SA か権利表記の無い写真 (PD の 1 枚は 174×197px) なので、
   ソース図案は作らず、目視比較と実測だけに使う。寸法は taz90.jpg の一辺 (600px) を ×1 の 512px とみなした見え方に合わせた。
   参照の面積比 (地 / 茶 / 濃紺 / 緑): TAZ 90 0.29 / 0.23 / 0.25 / 0.23、TAZ 07 0.32 / 0.22 / 0.22 / 0.25、平塗りの図 (taz07_2) 0.30 / 0.24 / 0.23 / 0.23。
   MUT 16 の布は拡大写真で写る塊が少なく、面積比の根拠にしない */
const TAZ90_PATTERN = {
  flat:true, iso:true, plan:8, minFrag:260,
  patches:[],
  marks:[
    // 茶と濃紺は、短い太筆を段違いに積んだ塊 (clod) と小さい塊。濃紺は茶を避け、2 色の塊が隣り合う。
    // saw: 歯は上下どちらの縁にも出る。taz90.jpg に合わせ、茶は下、濃紺は上を多めにする
    {color:1, ripple:5, round:4, cover:.345, saw:[{dir:1, len:[3,32], pitch:13, gate:[-.04,.14]}, {dir:-1, len:[3,26], pitch:13, gate:[.02,.2]}], draw:[
      {ink:'clod', n:8, k:[2,4], len:[80,170], r:[24,40], sat:[0,1], gap:300, tries:24},
      {ink:'limb', n:6, len:[40,110], r:[17,28], bend:.5, lobes:1.5, gap:220}]},
    {color:2, ripple:5, round:4, cover:.30, avoid:0, saw:[{dir:-1, len:[3,32], pitch:13, gate:[-.04,.14]}, {dir:1, len:[3,26], pitch:13, gate:[.02,.2]}], draw:[
      {ink:'clod', n:8, k:[2,4], len:[80,170], r:[24,40], sat:[0,1], gap:300, tries:24},
      {ink:'limb', n:8, len:[30,100], r:[15,26], bend:.5, lobes:1.5, gap:200}]},
    // 緑は最上層。歯が無く、先の丸い腕と指を伸ばす。細長い葉のような小片が散る
    {color:3, ripple:5, round:6, cover:.235, draw:[
      {ink:'limb', n:5, len:[260,440], r:[25,40], bend:.5, lobes:1, arms:6, comb:.5, armR:[.42,.7], end:.6, gap:360, tries:24},
      {ink:'limb', n:5, len:[80,170], r:[11,18], bend:.4, lobes:.5, gap:240}]},
  ],
};
/* DPCU (Auscam) の図案。DPDU は同じ図案の色替えなので、1 つを共有する */
const AUSCAM_PATTERN = {
  src: 'auscam',
  // ソース図案の生成:
  //   node tools/gen-src.mjs refs/auscam.jpg src/core/auscamsrc.js 5 AUSCAM --blur=1.2 --flatten=120 --thin=5
  //   (参照はスウォッチではなく着用中の布地写真。--blur: 織り目を落とさないと k-means が
  //    設計色ではなく明度で切る。--flatten=120: たたみ皺の陰影を残すとサンド地が
  //    「明部サンド + 暗部サンド」に分かれて 5 色目が失われる。--thin=5: 皺の稜線と影が
  //    細帯・縁取りとして残るとパッチがそれを拾い、出力に直線状の筋が並ぶ)
  // kBase 1.0: ソース図案 (640px) を等倍参照する。実物と同じ「512px の画面に斑が 10 個前後」の
  // 見え方になる倍率。1 未満 (拡大参照) は最近傍サンプリングで輪郭が階段化し、
  // 1.4 超は多数決ミップの発動域に入るため 1.0〜1.35 の帯に収める
  // patchR 150: 斑の大きさはソース図案側で決まるので patchR は継ぎ目の頻度だけを決める。
  // ソースが 640px と小ぶりなので、DCU と同じ 150 でパッチ / キャンバス比を揃える
  kBase: 1.0, patchR: 150, organic: true,
  // frac はソース図案の実測面積比 (tools/gen-src.mjs の出力)。
  // divw[3] 1.6: ミッドブラウンは面積が最小 (10%) なので重みを足す。重みが 1 のままだと
  // シェイプ完走が大面積色を優遇する性質で更に痩せる (jgsdf2 の黒と同じ扱い)。
  // ただし DCU と同様に候補選択は境界リング誤差項に支配されるので、この重みを 2.4 に
  // 上げても出力の面積比はシード依存の振れ (ブラウン 0.04〜0.08) に埋もれる
  frac: [0.269, 0.207, 0.220, 0.101, 0.202], divw: [1, 1, 1, 1.6, 1],
};

/* ベトナム人民軍の K17 (2017〜)。資料 (Camopedia) は全配色を同じ原図とするので、海軍型と沿岸警備隊型で図案を共有する。
   ただし 2 枚の布地写真を重ねても一致する位置は見つからず、版と色の対応は面積比と明るさで決めた。
   実物の特徴 (海軍型の布の実測面積比: タン 34 / 青 33 / 黒 13 / 淡い水色 21%):
     - どの色の塊も縦に長く、うねりながら噛み合う → 縦向きの sweep を主にし、短い limb でつなぐ
     - 淡い水色は、先の尖った縦の筋と、黒や青に載る丸い島の 2 種類 → 縦の腕だけを持つ fang と、短い limb。最後に刷る
     - 輪郭は丸いが、直線的な部分が少ない → ripple を強くし、rippleSize を塊の幅と同じくらいにする
   寸法は海軍型の布の一辺を 1024 du とみなした。沿岸警備隊型の写真は同じ柄を約 2 倍の大きさで写している */
const K17_PATTERN = {
  flat:true, iso:true, plan:8, minFrag:220, rippleSize:[64,74], patches:[],
  marks:[
    {color:1, ripple:13, round:6, cover:.54, draw:[
      {ink:'sweep', n:13, len:[240,420], r:[30,50], angle:[1.25,1.9], bend:.8, wave:.5, fork:1.4, spread:.9, gap:230, tries:30},
      {ink:'limb', n:9, len:[70,170], r:[24,38], bend:.8, end:.9, lobes:1.2, arms:.6, armR:[.6,.9], gap:200, tries:30}]},
    {color:2, ripple:13, round:6, cover:.185, draw:[
      {ink:'sweep', n:6, len:[240,430], r:[28,44], angle:[1.2,1.95], bend:.8, wave:.5, fork:1.1, spread:.9, gap:300, tries:30},
      {ink:'limb', n:4, len:[50,120], r:[24,36], bend:.8, end:.9, lobes:1, gap:260, tries:30}]},
    {color:0, ripple:12, round:5, cover:.09, draw:[
      {ink:'limb', n:10, len:[70,170], r:[17,32], bend:.8, end:.8, lobes:1.2, arms:.6, armR:[.5,.9], gap:210, tries:30}]},
    {color:3, ripple:13, round:4, cover:.21, draw:[
      {ink:'fang', n:7, len:[230,380], r:[26,42], arms:[1,2], slope:[-1.2,1.2], steep:.95, body:.3, gap:240, tries:30},
      {ink:'sweep', n:5, len:[130,300], r:[18,32], angle:[1.2,1.95], bend:.9, wave:.6, fork:1.1, spread:.9, gap:230, tries:30},
      {ink:'limb', n:9, len:[30,90], r:[19,32], bend:.8, end:.9, lobes:1, gap:180, tries:30}]},
  ],
};
export const PRESETS = {
  woodland: {
    // topLayer: 黒は実物でも最後に刷る版なので、パッチ輪郭に切られず丸ごと乗る (v21/v22)
    name: 'ウッドランド (M81)', kind: 'quilt', src: 'm81', ref: 'm81',
    kBase: 0.95, patchR: 185, organic: true, topLayer: 3,
    frac: [0.24, 0.27, 0.333, 0.157], divw: [1, 1, 1, 2.4],
    colors: [
      {name:'サンド',  hex:'#9c8f6f'},
      {name:'グリーン', hex:'#4c5f49'},
      {name:'ブラウン', hex:'#5f5345'},
      {name:'ブラック', hex:'#3a3e3d'},
    ],
  },
  cce: {
    // CCE (Camouflage Centre-Europe、フランス 1990 年代〜現用): M81 の図案を横に伸ばした派生。
    // 4 色構成も M81 と同系統なので、ソースは m81 を流用し srcAspect で横長ブロブを作る。
    // 色は M81 よりグリーンが明るく、カーキが灰味 (参照画像からの実測値)
    name: 'CCE (フランス)', kind: 'quilt', src: 'm81', ref: 'cce',
    // patchR は M81 と同値。パッチも srcAspect 倍の楕円になるので 1 パッチが参照するソース面積は M81 と同じ
    kBase: 0.95, patchR: 185, organic: true, srcAspect: 1.5, topLayer: 3,
    frac: [0.305, 0.254, 0.277, 0.165], divw: [1, 1, 1, 2.4],
    colors: [
      {name:'ライトカーキ', hex:'#a29275'},
      {name:'グリーン',   hex:'#4f5c40'},
      {name:'ブラウン',    hex:'#614f3d'},
      {name:'ブラック',    hex:'#2d2d2d'},
    ],
  },
  erdl: {
    // ERDL (米陸軍工兵研究開発研究所が 1948 年に設計、ベトナム戦期に採用)。M81 の原型。実物の特徴:
    //   - M81 は ERDL を拡大した図案 (倍率 1.6 は二次資料による値)。4 色の役割は同じで、ERDL は
    //     パッチが小さく密
    //   - 最後に刷る黒が細い枝状で、幹から短い小枝が何本も出る。これが識別の核
    //   - 最初に配備された緑優勢 (lowland) は、葉のハイライトが黄緑
    // 専用ソースを持つ理由: m81src は同じ図案 (180° 回転) の横幅 1/3 しか含まない。縮小参照
    // (kBase 1.52 = 0.95 × 1.6) では同じ黒枝が画面内で反復し、小枝も潰れて太く見えた
    name: 'ERDL 風 (lowland)', kind: 'quilt', src: 'erdl', ref: 'erdl',
    // ソース図案の生成:
    //   node tools/gen-src.mjs refs/private/erdl.png src/core/erdlsrc.js 4 ERDL
    //   参照はベタ塗り 4 色の SVG スウォッチを幅 1608px の PNG にし、左上 (4,4) から 1600×700 を
    //   切り出したもの。図案は縦に約 445px 周期で反復するので 700px で 1 リピート以上ある。
    //   端の画素は背景と混色するため必ず落とす (残すと縁で切れた黒が「縁に接しない成分」と判定され、
    //   topLayer が直線の断面を持つ黒を刷る)
    // kBase 1.0: M81 との大きさの比を 1.6 倍 (二次資料による値) に合わせる倍率。m81src を 180° 回転して
    //   重ねると、この図案の幅 1600px 換算で横約 1.45 倍・縦約 1.60 倍に写っている (4 値の一致率 78%
    //   前後。縦横同じ倍率では 6 割台までしか合わない)。その幾何平均 1.52 を採り、0.95 / 1.52 × 1.6 = 1.0
    // patchR 155: 512px に貼る枚数が M81 と同値 (185) より増えて面積比の偏差が減り、
    //   輪状のハイライトなどのモチーフもまだパッチに収まる
    // topLayer 3: 黒は M81 と同じく最後に刷る版。枝を丸ごと乗せる
    kBase: 1.0, patchR: 155, organic: true, topLayer: 3,
    // frac はソース図案の実測面積比 (tools/gen-src.mjs の出力)
    frac: [0.210, 0.321, 0.302, 0.167], divw: [1, 1, 1, 2.4],
    // 実測: node tools/extract-palette.mjs refs/private/erdl.png 4 --max-edge=1100 --core=2
    colors: [
      {name:'ライトグリーン', hex:'#778a5d'},
      {name:'ブラウン',       hex:'#5c5946'},
      {name:'グリーン',       hex:'#4b5e48'},
      {name:'ブラック',       hex:'#393d3c'},
    ],
  },
  erdl_highland: {
    // ERDL の褐色優勢 (highland) 版。lowland と同じ版を刷り色だけ替えたもの (黄緑 → ライトタン、
    // 茶は赤みが強い) で輪郭は一致する。形状パラメータは erdl と同値に保つこと
    name: 'ERDL 風 (highland)', kind: 'quilt', src: 'erdl', ref: 'erdl_highland',
    kBase: 1.0, patchR: 155, organic: true, topLayer: 3,
    frac: [0.210, 0.321, 0.302, 0.167], divw: [1, 1, 1, 2.4],
    // 実測: node tools/extract-palette.mjs refs/private/erdl_highland.png 4 --max-edge=1100 --core=2
    colors: [
      {name:'ライトタン', hex:'#9c8f6f'},
      {name:'ブラウン',   hex:'#5f5345'},
      {name:'グリーン',   hex:'#4c5f49'},
      {name:'ブラック',   hex:'#393d3c'},
    ],
  },
  vegetato: {
    // Vegetato (イタリア陸軍、2004 年に一般支給)。実物の特徴:
    //   - 縁が苔・葉状に細かく波打つ不定形のパッチ。M81 のような枝分かれや長い掃引は無い
    //   - グリーンとブラウンは同程度の面積で互いに食い込み、島と飛沫を散らす
    //   - カーキは輪郭のはっきりした塊で、内側に暗色やブラウンの点が抜ける
    //   - 最後に刷るダークブラウンは画面に散る大きな塊
    name: 'ベジェタート風', kind: 'quilt', src: 'vegetato', ref: 'vegetato',
    // ソース図案は砂漠版 (Vegetato deserto) の布写真から起こす。森林版の参照は 284×275px しかなく、
    // 縁で切れた塊ばかりでパッチが取れない。両者が同一図案という確証は無い (回転・鏡映・倍率を
    // 振った重ね合わせで一致しなかった) が、輪郭の作り・飛沫・4 版の役割は共通で、対応は縁の性質で決めた:
    //   白 → カーキ (縁がはっきりした塊)、タン → ブラウン・黄土 → グリーン (互いに食い込む 2 版)、焦茶 → 焦茶
    //   1. 元画像の (10,10) から 1970×1712 を切り出す (外周の余白を落とす)
    //   2. node tools/gen-src.mjs <切り出し> src/core/vegetatosrc.js 4 VEGETATO \
    //        --resize=1200 --median=9 --chroma=3 --thin=4
    //   白とタンは明度差が小さく、RGB の量子化では照明ムラで場所ごとに入れ替わるため --chroma が要る
    // kBase 1.2: 512px が森林版の参照 1 枚ぶんの範囲に当たる。両写真のリップストップの格子間隔
    //   (森林版 15.5px、砂漠版は 1200px 幅で 33px。同じ織り仕様と仮定) から換算した
    // patchR 80: カーキの塊がソースの右端に偏るので、パッチが大きいと中心がそこへ届かない。185 では 1〜4% しか出ず、
    //   110 でも scale 0.4〜0.6 や横長のキャンバスでほぼ消える。60 まで下げると輪郭が細切れになり比率も安定しない
    // topTurn: 縁に接しない焦茶の大きな塊が 4 つしかなく、反転だけでは同じ形の反復が目立つ
    // fragK 0.25: 径 8px 前後の飛沫を残す。scale 2 以上の絶対下限にも掛けるのは意図どおり
    //   (高スケールでも砂目状にはならず、飛沫が残るほうが図案らしい)
    kBase: 1.2, patchR: 80, organic: true, topLayer: 3, topTurn: true, fragK: 0.25,
    // frac は森林版の参照の実測面積比 (ソースの砂漠版は [0.091, 0.241, 0.421, 0.246] でカーキが少ない):
    //   node tools/gen-src.mjs refs/private/vegetato.jpg /dev/null 4 VW --median=5 --chroma=3
    //   出力は明度降順でグリーンが 2 番目・ブラウンが 3 番目に出るので、colors の並びに合わせて入れ替えている
    //   (ダークブラウンの 0.199 は合計が 1 になるよう 0.200)
    // divw[0] 4: ソースに少ないカーキを含むパッチを優先して、面積比を参照へ寄せる
    frac: [0.179, 0.278, 0.343, 0.200], divw: [4, 1, 1, 1],
    // 実測: node tools/extract-palette.mjs refs/private/vegetato.jpg 4 --max-edge=284 --median=5 --chroma=3 --core=2
    colors: [
      {name:'カーキ',         hex:'#e1dcc5'},
      {name:'ブラウン',       hex:'#a17a6a'},
      {name:'グリーン',       hex:'#959166'},
      {name:'ダークブラウン', hex:'#644b5f'},
    ],
  },
  wz93: {
    // wz.93 Pantera (ポーランド軍、1993 年〜)。実物の特徴:
    //   - カーキとダークグリーンの大きな面の上に、ブラウンとブラックの独立した塊が載る 4 色
    //   - ブラックは塊ごとに形が違う: 鉤形に折れ曲がる枝、瘤が連なる山形、横枝の出る縦長の塊
    //   - ブラウンは内側にカーキの窓が抜けた塊と、途中に突起のある横長の塊
    //   - 輪郭は丸く膨らんだ指状。DPM の筆致 (尖った先端・掠れ) は無い
    name: 'wz.93 パンテラ風', kind: 'quilt', src: 'wz93', ref: 'wz93',
    // ソース図案は米陸軍の写真 (パブリックドメイン) に写る 2 人の背中から起こす。Commons の布見本・
    // 作図はどれも CC BY-SA で、起こしたマップが派生物になるため目視比較と実測にだけ使う。
    //   写真: https://commons.wikimedia.org/wiki/File:Battle_Group_Poland_US_National_Guard_citizen_soldiers_teach_active_threat_response_(6904272).jpg
    //   1. 線形 RGB の log(R/G)・log(B/G)・明度で 4 版に分類し、照明成分 (滑らかな場) と交互に推定する
    //   2. 半径 7px のオープニングで残らない細い縁 (版と版の混色) を最寄りの版へ吸収する
    //   3. 図案は縦に反復するので、同じモチーフの間隔が一定になる 3 次多項式で背中の丸みを伸ばす。
    //      横の縮尺は布見本で測ったモチーフ長とリピート長の比に合わせる
    //   4. 2 人ぶんを重なる範囲で継ぎ、肩線で欠ける所と縦 1400px までを 1 リピート隣から埋める
    //   5. node tools/gen-src.mjs refs/private/wz93_map.png src/core/wz93src.js 4 WZ93 --resize=800
    // kBase 1.2: 512px に縦 1.4 リピートが入る
    // patchR 220: ブラウンの塊がパッチに丸ごと収まる。150〜200 では塊が切れて継ぎ目の欠片が増える
    // topLayer 3: ブラックは塊の形が識別点なので、丸ごと刷ってパッチの輪郭で切らせない
    kBase: 1.2, patchR: 220, organic: true, topLayer: 3,
    // frac はソース図案の実測面積比 (tools/gen-src.mjs の出力)。別作者の作図 (Wz. 93 Pantera.png) の
    // 実測 [0.406, 0.130, 0.323, 0.141] とも 1pt 以内で一致する
    frac: [0.410, 0.123, 0.324, 0.143], divw: [1, 1, 1, 1],
    // 実測: node tools/extract-palette.mjs refs/private/wz93.jpg 4 --max-edge=700 --median=9 --chroma=3 --core=6
    //   (布の接写 WZ.93 Pantera.jpg。織り目の明暗が強く、RGB のままだと 4 色とも明度で割れる)
    colors: [
      {name:'カーキ',         hex:'#747558'},
      {name:'ブラウン',       hex:'#503e2b'},
      {name:'ダークグリーン', hex:'#35422e'},
      {name:'ブラック',       hex:'#1e2022'},
    ],
  },
  marpat: {
    name: 'MARPAT ウッドランド', kind: 'growth', ref: 'marpat',
    cell: 4, growDither: 1,
    layers: [
      {color: 1, ratio: 0.44, eat: [0], min: 0.006, max: 0.028, compact: 1.2, drift: 2.2, jitter: 1.3, wander: 0.4, stratify: 5},
      {color: 2, ratio: 0.24, eat: [0,1], seedNear: 1, min: 0.002, max: 0.016, compact: 1.6, drift: 1.2, jitter: 1.2, wander: 0.35},
      {color: 3, ratio: 0.17, eat: [0,1,2], seedNear: 2, min: 0.004, max: 0.022, compact: 1.2, drift: 2.7, jitter: 0.9, wander: 0.32},
    ],
    growSpeckle: [
      {on: 1, dot: 0, density: 0.06}, {on: 0, dot: 1, density: 0.05},
      {on: 2, dot: 3, density: 0.05}, {on: 3, dot: 2, density: 0.04},
    ],
    colors: [
      {name:'タン',       hex:'#7e6a58'},
      {name:'ライトグリーン', hex:'#5d6656'},
      {name:'ダークグリーン', hex:'#454c40'},
      {name:'ブラウンブラック', hex:'#32323a'},
    ],
  },
  marpat_desert: {
    name: 'MARPAT デザート', kind: 'growth', ref: 'marpat_desert',
    cell: 4, growDither: 1,
    layers: [
      {color: 1, ratio: 0.40, eat: [0], min: 0.004, max: 0.02, compact: 1.2, drift: 2.0, jitter: 1.3, wander: 0.4, stratify: 6},
      {color: 2, ratio: 0.20, eat: [0,1], seedNear: 1, min: 0.0015, max: 0.01, compact: 1.5, drift: 1.3, jitter: 1.2, wander: 0.35},
      {color: 3, ratio: 0.08, eat: [0,1,2], seedNear: 2, min: 0.001, max: 0.006, compact: 1.3, drift: 2.0, jitter: 1.0, wander: 0.4},
    ],
    growSpeckle: [
      {on: 1, dot: 0, density: 0.06}, {on: 0, dot: 1, density: 0.05},
      {on: 2, dot: 3, density: 0.05}, {on: 3, dot: 2, density: 0.05},
    ],
    colors: [
      {name:'ライトサンド', hex:'#9e9e8d'},
      {name:'サンド',     hex:'#8c8873'},
      {name:'ブラウン',    hex:'#7a6749'},
      {name:'ダークブラウン', hex:'#63462d'},
    ],
  },
  aor1: {
    name: 'AOR1 (デザート)', kind: 'quilt', src: 'aor1', ref: 'aor1',
    kBase: 1.5, patchR: 170, organic: false, cellSrc: 10,   // cellSrc: ソース図案の 1 セル ≈ 10 px (960px スウォッチ実測)
    frac: [0.42, 0.325, 0.214, 0.041], divw: [1, 1, 1.3, 2.6],
    colors: [
      {name:'ライトタン',  hex:'#b5a78c'},
      {name:'タン',       hex:'#958268'},
      {name:'ブラウン',    hex:'#776140'},
      {name:'ダークブラウン', hex:'#5b442b'},
    ],
  },
  aor2: {
    name: 'AOR2 (ウッドランド)', kind: 'quilt', src: 'aor2', ref: 'aor2',
    kBase: 1.5, patchR: 170, organic: false, cellSrc: 10,   // cellSrc: ソース図案の 1 セル ≈ 10 px (960px スウォッチ実測)
    frac: [0.043, 0.289, 0.454, 0.214], divw: [2, 1, 1, 1.3],
    colors: [
      {name:'タン',       hex:'#a39678'},
      {name:'カーキ',     hex:'#7f7852'},
      {name:'グリーン',    hex:'#5c6844'},
      {name:'ブラック',    hex:'#2b2220'},
    ],
  },
  ucp: {
    name: 'UCP (ACU)', kind: 'growth', ref: 'ucp',
    cell: 5, growDither: 1,
    layers: [
      {color: 1, ratio: 0.30, eat: [0], min: 0.004, max: 0.02, compact: 1.4, drift: 1.6, jitter: 1.1, wander: 0.3, elongX: 2.0, stratify: 5},
      {color: 2, ratio: 0.36, eat: [0,1], min: 0.004, max: 0.022, compact: 1.4, drift: 1.6, jitter: 1.1, wander: 0.3, elongX: 2.0, stratify: 5},
    ],
    growSpeckle: [
      {on: 1, dot: 0, density: 0.05}, {on: 2, dot: 1, density: 0.05},
      {on: 0, dot: 2, density: 0.03},
    ],
    colors: [
      {name:'デザートサンド', hex:'#d1cfab'},
      {name:'アーバングレー', hex:'#9ca88b'},
      {name:'フォリッジグリーン', hex:'#798d72'},
    ],
  },
  cadpat: {
    // CADPAT TW (温帯林、カナダ)。MARPAT の原型なのでピクセル粒度は同等 (cell 4)。
    // 実物の特徴 (refs/cadpat.png の 4 色実測。面積比 17 / 44 / 29 / 10%):
    //   - 緑 3 段 + タンの構成で、MARPAT のような明るいタン地を持たない。
    //     ミッドグリーンが最大面積 (44%) を占め、全体が緑に寄る
    //   - ダークグリーンは MARPAT のブラウンブラック (17%) より広い 29% で、
    //     枝状に細く散るのではなく大きめの塊として連なる → min/max を MARPAT より大きく、
    //     compact を上げて塊寄りにする
    //   - タンは最小面積 (10%)。緑の塊の縁に沿って点在するので seedNear でダークグリーンに寄せる
    name: 'CADPAT TW (カナダ)', kind: 'growth', ref: 'cadpat',
    cell: 4, growDither: 1,
    layers: [
      {color: 1, ratio: 0.74, eat: [0], min: 0.0015, max: 0.006, compact: 1.3, drift: 2.2, jitter: 1.3, wander: 0.4, stratify: 5},
      {color: 2, ratio: 0.36, eat: [0,1], seedNear: 1, min: 0.0012, max: 0.005, compact: 1.4, drift: 2.0, jitter: 1.1, wander: 0.35},
      {color: 3, ratio: 0.11, eat: [0,1,2], seedNear: 2, min: 0.0005, max: 0.0025, compact: 1.5, drift: 1.4, jitter: 1.0, wander: 0.30},
    ],
    growSpeckle: [
      {on: 1, dot: 0, density: 0.06}, {on: 0, dot: 1, density: 0.05},
      {on: 2, dot: 1, density: 0.05}, {on: 3, dot: 2, density: 0.04},
    ],
    colors: [
      {name:'ライトグリーン', hex:'#81925c'},
      {name:'ミッドグリーン', hex:'#525d3c'},
      {name:'ダークグリーン', hex:'#35392d'},
      {name:'タン',        hex:'#847b5d'},
    ],
  },
  pla07: {
    // 07 式 通用迷彩 (中国)。実物の特徴 (refs/pla07.jpg 実測。面積比 42 / 36 / 10 / 10%):
    //   - ライトグレーの地が最大面積で、明暗コントラストが MARPAT より強い
    //   - グリーンの塊は輪郭が整い、MARPAT のような細い蛇行が少ない
    //     → wander / drift を下げて compact を上げ、丸みのある塊にする
    //   - ブラックは緑塊の内側に落ちる (eat: [1] で緑だけを食う)。
    //     ブラウンは緑と地の境界を縫う細い帯 (eat: [0,1])
    //   - ピクセルが MARPAT より粗い (Issue #30) → cell 5。粗いセルでスペックルを強くすると
    //     微小点アーティファクトが目立つので density は MARPAT より低くする
    name: '07 式 通用迷彩 (中国)', kind: 'growth', ref: 'pla07',
    cell: 5, growDither: 1,
    layers: PLA07_LAYERS, growSpeckle: PLA07_SPECKLE,
    colors: [
      {name:'ライトグレー', hex:'#d8d7dc'},
      {name:'グリーン',   hex:'#48594f'},
      {name:'ブラウン',    hex:'#605645'},
      {name:'ブラック',    hex:'#292d30'},
    ],
  },
  pla07_ocean: {
    // 07 式 海洋迷彩 (中国海軍陸戦隊)。07 式ファミリーだが通用型 (pla07) の配色替えではない。
    // 実物の特徴 (refs/private/pla07_ocean.jpg = 制服写真、面積比は Skjoldbro スウォッチの実測 49 / 26 / 14 / 11%):
    //   - ブルーが地色 (約 半分) で、明色が地になっていない → NWU Type I と同じく index 0 を地色に割り当てる
    //   - ホワイトグレーの大きな塊とオリーブグリーンの塊が互いに独立して地に散る。
    //     通用型では黒が緑の内側に落ちるが、海洋型では緑は白の内側には現れない
    //     → 白と緑を別々に eat: [0] で成長させ、seedNear で連鎖させない
    //   - グリーンは塊の数が白の約 3 倍 (512px 換算で 283 vs 88 成分) で個々は小さい → min/max を白の 1/10〜1/7 に絞る
    //   - タンは最小面積で数が少なく (25 成分) 中程度の塊。白の縁に重なって地へはみ出す
    //     → eat: [0,1] / seedNear: 1 で白に寄せる
    //   - ピクセル粒度は 07 式共通 → cell 5 (通用型と同じ)。スペックルも通用型と同等に留める
    name: '07 式 海洋迷彩 (中国海軍)', kind: 'growth', ref: 'pla07_ocean',
    cell: 5, growDither: 1,
    layers: PLA07_OCEAN_LAYERS, growSpeckle: PLA07_OCEAN_SPECKLE,
    // 実測: 制服写真 3 枚 (Commons PD、2013 Harbin / 2014 Haikou / 2016 Hengshui) の順光部を色相ゲートで版ごとに集め、
    // 露出が飽和していない 2016 Hengshui (ヘルメットカバー + 胸ポケット) の中央値を採った。
    // 初版は 2013 Harbin の白飛びした 1 枚から測っており、ブルーが明るく紫寄り (#6699bc)、タンが灰寄りになっていた
    // (docs/01-tech-verification.md「参照画像とパレット実測」)。k-means は小面積の緑を青の影と混ぜるため使わない
    colors: [
      {name:'ブルー',        hex:'#5a7f95'},
      {name:'ホワイトグレー', hex:'#cdd2d8'},
      {name:'オリーブグリーン', hex:'#707b6d'},
      {name:'タン',          hex:'#c3b388'},
    ],
  },
  pla07_arid: {
    // 07 式 荒漠迷彩 (中国)。通用型と同一図案の 4 色配色替え。
    //   - 根拠: 同じ作者が同じ構図で描いたスウォッチ 2 枚 (Commons「Type 07 universal.jpg」と
    //     「Type 07 arid.jpg」、GTRus) をセル単位で交差集計すると、版が 1 対 1 に対応する
    //     (地 93% / 主版 87% / 茶 66% / 黒 92%。通用側は低解像度 JPEG)
    //   - **明度順では対応しない**。通用型で最明の地が中間のタンに、通用型の茶が最明のカーキになる
    name: '07 式 荒漠迷彩 (中国)', kind: 'growth', ref: 'pla07_arid',
    cell: 5, growDither: 1,
    layers: PLA07_LAYERS, growSpeckle: PLA07_SPECKLE,
    // 実測: node tools/extract-palette.mjs refs/private/pla07_arid.jpg 4 --max-edge=1172 --core=2
    colors: [
      {name:'タン',          hex:'#976945'},
      {name:'ダークブラウン',  hex:'#66412f'},
      {name:'ライトカーキ',    hex:'#cfb69a'},
      {name:'ブラック',       hex:'#2a2b2f'},
    ],
  },
  pla07_woodland: {
    // 07 式 林地迷彩 (中国)。**通用型ではなく海洋型**と同一図案の 4 色配色替え。
    //   - 根拠: 6 配色のズボンを並べて写した布の写真 (Commons「Variants of Chinese Type 07 camouflage
    //     patterns..jpg」) で、林地型を 180 度回すと海洋型と同じモチーフが重なる
    //     (斜めの帯とその縁の黒、離れ小島の並びまで一致)
    //   - 対応は {青→緑 (地), 白→茶, オリーブ→黒, タン→黄}。最明の版が最小面積の版に移る。
    //     画素単位の交差集計で決まるのは 青→緑 91% と 白→茶 81% だけ
    //   - **オリーブ→黒は目視で決めた** (集計は 2% で使えない。暗い茶や影と黒を色で分けられていないと見ている)。
    //     黒い塊が海洋型のオリーブの塊と同じ位置・同じ形にある
    //   - **タン→黄も目視で決めた** (集計は 54%、標本 354 画素)。黄の小島の並びがタンの小島と一致する
    name: '07 式 林地迷彩 (中国)', kind: 'growth', ref: 'pla07_woodland',
    cell: 5, growDither: 1,
    layers: PLA07_OCEAN_LAYERS, growSpeckle: PLA07_OCEAN_SPECKLE,
    // 実測: 上の写真の版ごとの平坦部の中央値に、同じ写真に写る通用・荒漠のズボンを基準にした
    // チャンネル別ゲイン (R 1.36 / G 1.28 / B 1.15) を掛けた値。基準はそれぞれのプリセットの実測色。
    // 平坦な林地型スウォッチが無いための近似値
    colors: [
      {name:'グリーン',      hex:'#3f604c'},
      {name:'ブラウン',      hex:'#533d37'},
      {name:'ブラック',      hex:'#262d35'},
      {name:'ペールイエロー', hex:'#c5b490'},
    ],
  },
  pla07_urban: {
    // 07 式 城市迷彩 (中国空軍)。林地型と同じく**海洋型**と同一図案の 4 色配色替え。
    //   - 根拠: 林地型と同じ写真で、城市型と海洋型のズボンが回転なしで重なる
    //     (画素単位の交差集計で 青→スレート 78%、白→ネイビー 87%、オリーブ→黒緑 65%)
    //   - **タン→ペールブルーグレーは目視で決めた** (集計は 32%、標本 246 画素。白とも 30% 重なり、集計では
    //     決まらない)。縦長の淡色の塊とその脇の小片が、海洋型のタンと同じ位置・同じ形にある
    //   - **明度順では対応しない**。海洋型で最明の白い塊が、城市型ではネイビーになる
    //   - Commons の「Type 07 urban」スウォッチ (灰地に茶) は、空軍の実物写真と色が違うので使わない
    name: '07 式 城市迷彩 (中国空軍)', kind: 'growth', ref: 'pla07_urban',
    cell: 5, growDither: 1,
    layers: PLA07_OCEAN_LAYERS, growSpeckle: PLA07_OCEAN_SPECKLE,
    // 実測: pla07_woodland と同じ写真・同じ補正
    colors: [
      {name:'スレートグレー',   hex:'#789099'},
      {name:'ネイビーブルー',   hex:'#0f3c65'},
      {name:'ダークグリーン',   hex:'#183138'},
      {name:'ペールブルーグレー', hex:'#c7d7d4'},
    ],
  },
  emr: {
    // EMR (デジタルフローラ、ロシア)。実物の特徴 (refs/emr.png 実測。面積比 43 / 42 / 10 / 6%):
    //   - カーキとダークグリーンがほぼ同面積で噛み合い、地色がどちらとも言えない
    //   - ピクセルが極小 (参照スウォッチで幅の約 1/290) → cell 3
    //   - クラスタが縦方向へ細長く伸びる。UCP の横長 (elongX) と対称に elongY を使う。
    //     縦異方性を蛇行で崩さないよう drift を MARPAT より下げ、
    //     縦縞の反復に退化しないよう elongY は 1.8 に留めて min/max の分散で崩す
    //   - ブラウンとブラックは緑の縁に沿う細片なので seedNear で連鎖させる
    name: 'EMR (ロシア)', kind: 'growth', ref: 'emr',
    cell: 2, growDither: 1,
    layers: EMR_LAYERS, growSpeckle: EMR_SPECKLE,
    colors: [
      {name:'カーキ',      hex:'#7d7d50'},
      {name:'ダークグリーン', hex:'#434e38'},
      {name:'ブラウン',     hex:'#513d32'},
      {name:'ブラック',     hex:'#302d31'},
    ],
  },
  emr_desert: {
    // EMR デザート (ロシア、2010 年代。シリア派遣部隊が着用)。EMR と同一図案を 3 色で刷った配色替え。
    //   - 根拠: Commons の 4 色版「Russian Armed Forces EMR patten.png」(Grieferus) と 3 色版「Desert E.M.R.
    //     camouflage pattern of the Russian Armed Forces.png」(Youri BRIAND) が画素単位で重なり、
    //     版の写像は {カーキ} / {緑} / {茶 + 黒} (一致率 93%) → 4 色のまま成長させて remap で茶と黒を 1 色にまとめる
    //   - 色数は 3 色版スウォッチに従う。英語版 Wikipedia の説明文は 4 色とも読めるが、パルミラでの着用写真
    //     (Commons「Demining of Palmyra 2017 14.jpg」) で見分けられるのは砂地・淡いピンク・茶の 3 色。
    //     解像度と影のため、茶が 2 色に分かれている可能性は写真だけでは否定できない
    name: 'EMR デザート (ロシア)', kind: 'growth', ref: 'emr_desert',
    cell: 2, growDither: 1,
    layers: EMR_LAYERS, growSpeckle: EMR_SPECKLE, remap: [0, 1, 2, 2],
    // 実測: node tools/extract-palette.mjs refs/private/emr_desert.png 3 --max-edge=2880 --core=2
    colors: [
      {name:'サンド',       hex:'#cbb288'},
      {name:'ピンクブラウン', hex:'#b87f63'},
      {name:'ブラウン',     hex:'#9a6d4e'},
    ],
  },
  nwu1: {
    // NWU Type I (米海軍、2008〜2019)。実物の特徴 (refs/nwu1.jpg 実測。面積比 48 / 31 / 17 / 4%):
    //   - 唯一の寒色デジタル。ネイビーブルーが地色 (48%) で、他のデジタル系のように
    //     明色が地になっていない。そこで grid の 0 (成長前の初期値) をネイビーに割り当て、
    //     グレー → ライトブルー → ダークネイビーの順に上へ成長させる
    //     (colors の並びも明度降順ではなく「地色が先頭」にしている)
    //   - ピクセルが MARPAT より粗く塊も大きい (Issue #53) → cell 6、min/max も MARPAT より大きめ
    //   - ライトブルーの塊はグレーの内側〜縁に現れる → seedNear: 1 でグレーに寄せる
    //   - ダークネイビーは最小面積 (4%) で、ライトブルーの塊のすぐ脇に高コントラストの点として散る
    //     → eat: [0,2] / seedNear: 2 でライトブルーに連鎖させる
    //   - 4 色すべて低彩度の寒色でコントラストが低いため、スペックルを強くすると
    //     クラスタ境界が溶けて識別できなくなる。density は MARPAT と同等に留める
    name: 'NWU Type I (米海軍)', kind: 'growth', ref: 'nwu1',
    cell: 6, growDither: 1,
    layers: [
      {color: 1, ratio: 0.40, eat: [0], min: 0.0012, max: 0.0065, compact: 1.3, drift: 2.0, jitter: 1.2, wander: 0.35, stratify: 12},
      {color: 2, ratio: 0.20, eat: [0,1], seedNear: 1, min: 0.0006, max: 0.0045, compact: 1.5, drift: 1.4, jitter: 1.1, wander: 0.30},
      {color: 3, ratio: 0.05, eat: [0,2], seedNear: 2, min: 0.0002, max: 0.0010, compact: 1.5, drift: 1.2, jitter: 1.0, wander: 0.25},
    ],
    growSpeckle: [
      {on: 1, dot: 0, density: 0.06}, {on: 0, dot: 1, density: 0.05},
      {on: 2, dot: 1, density: 0.05}, {on: 3, dot: 1, density: 0.04},
    ],
    // 実測: node tools/extract-palette.mjs refs/private/nwu1.jpg 4 --core
    // (--core = 領域内部の中央値。素の k-means 重心だと最小面積のダークネイビーが
    //  ネイビーとの混色に吸収され #3d4a57 まで持ち上がり、実物の黒に近い版を再現できない)
    colors: [
      {name:'ネイビーブルー',   hex:'#4f5d77'},
      {name:'グレー',         hex:'#7f919a'},
      {name:'ライトブルー',     hex:'#c2d6dd'},
      {name:'ダークネイビー',   hex:'#333f46'},
    ],
  },
  mm14: {
    // MM-14 (ウクライナ、2014〜)。5 色のピクセル迷彩。参照は布地写真 (refs/private/mm14.jpg)。再現する特徴:
    //   - 褐色寄りの緑が地 (約 45%)。その上にライトベージュとライトグリーンの大きな塊 (各約 20%) と、
    //     青みのスワンプグリーンの塊 (約 10%) が独立に載り、どの塊も地に直接触れる。
    //     明度順の入れ子ではない: ぼけた写真を画素単位で隣接集計するとベージュと地の間に中間色が挟まって見えるが、
    //     境界から離れた画素どうしで比べるとベージュの隣の 3 割以上は地
    //   - 輪郭の段は写真幅 736px に対し約 7px (→ cell 5) と細かいが、穴や孤立点は 2〜3 セル角の正方形で、
    //     1 セルの点描は無い → brush: 2 と growClean、ディザ・スペックル無し
    //   - 塊は横に広がり縁がぎざつく → compact を低く、elongX。ベージュは塊のほかに横に走る細い筋を持つ (elongX 2.5 の層)
    //   - 塊の中に地色の角穴、ベージュの中にライトグリーンの角片が入る → 後から小さい層で刷り戻す
    //   - ダークグレーは約 3% と少なく、対角に伸びる階段状の鎖と孤立した角片に分かれ、下の色を選ばず載る
    //     → chain の層と、2 セル角の小片の層
    name: 'MM-14 (ウクライナ)', kind: 'growth', ref: 'mm14',
    cell: 5, growDither: 0, growClean: true,
    layers: [
      {color: 3, ratio: 0.210, eat: [0], brush: 2, min: 0.006, max: 0.040, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5, stratify: 3},
      {color: 2, ratio: 0.235, eat: [0,3], brush: 2, min: 0.004, max: 0.040, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5, stratify: 4},
      {color: 2, ratio: 0.030, eat: [0], brush: 2, min: 0.0004, max: 0.003, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5},
      {color: 1, ratio: 0.205, eat: [0,2,3], brush: 2, min: 0.004, max: 0.040, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5, stratify: 4},
      {color: 1, ratio: 0.035, eat: [0,2,3], brush: 2, min: 0.0004, max: 0.004, compact: 0.45, drift: 0.8, elongX: 2.5, jitter: 1.2, wander: 0.5},
      {color: 2, ratio: 0.020, eat: [1], brush: 2, min: 0.0004, max: 0.002, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5},
      {color: 0, ratio: 0.035, eat: [1,2,3], brush: 2, min: 0.0004, max: 0.002, compact: 0.45, drift: 0.8, elongX: 0.8, jitter: 1.2, wander: 0.5},
      {color: 4, ratio: 0.024, eat: [0,1,2,3], chain: true, min: 0.003, max: 0.006},
      {color: 4, ratio: 0.005, eat: [0,1,2,3], brush: 2, min: 0.0004, max: 0.0007},
    ],
    // 色は参照写真の実測: node tools/extract-palette.mjs refs/private/mm14.jpg 8 --chroma=2.5 --median=5 --core=2 --max-edge=992
    // 明るい方から 3 色と、地の緑が割れたクラスタのうち内部画素が最も多いものを採る。ダークグレーだけは折り目の影に沈んだ地色と混ざるので、
    // --flatten=150 を足して影を分けた最暗色を採る。色名は規格の Pantone 5 色の呼称を明度順に対応させた
    colors: [
      {name:'グレーグリーン',   hex:'#656a52'},
      {name:'ライトベージュ',   hex:'#b0b090'},
      {name:'ライトグリーン',   hex:'#959976'},
      {name:'スワンプグリーン', hex:'#7c886f'},
      {name:'ダークグレー',     hex:'#474d3c'},
    ],
  },
  rok_granite: {
    // 화강암 (花崗岩) パターン (韓国軍、Granite B)。5 色のピクセル迷彩。
    // 実物の特徴 (refs/private/rok_granite.jpg = 布地の接写 1370x960 を、陰影を推定して除いてから 5 版に分けて実測):
    //   - 面積比 グレーグリーン 56 / ベージュ 17 / ブラウン 19 / ブラック 7 / オリーブ 2%。グレーグリーンの地が 1 つに繋がり
    //     (最大成分が地のほぼ全部)、残り 4 版が島として載る → 地を index 0 に置く
    //   - 版の接し方が 2 系統に分かれる。ベージュは境界の 95% が地で、暗い版にほぼ触れない。ブラックは境界の
    //     約半分がブラウンで、ブラウンの塊に食い込む。オリーブはブラックとブラウンに付いて出る。
    //     ベージュとブラウンの混色は地の色に近く、ぼけた輪郭が地に見えうるので、輪郭を捨てた内部画素だけで引き直して確認した
    //     → ブラウンとブラックは rim: 1 でベージュから 1 セル離し、ブラックは seedNear: 2、オリーブは eat: [2,3] / seedNear: 3
    //   - 「花崗岩の斑」に見えるのは粒度の幅。同じ版に 100 セル級の塊、10〜30 セルの塊、数セルの欠片、1 セルの粒が共存し、
    //     1 セルの粒が成分数の約半分を占める。1 層の min〜max では一様分布になって中間サイズに寄る
    //     → 版ごとに層を分け、大 → 小の順に刷る。塊の内側に 1 セルだけ地が抜けた穴も最後の層 (color: 0) で刷る
    //   - 塊は凹凸が深く枝を出す → 大きい層ほど compact を下げる。輪郭は 1 セル単位で硬いので growDither は 0
    //   - 写真の幅 1370px に 98 セル (1 セル = 14px) → cell 5 で 512px に 102 セル。min / max の 0.0001 が 1 セルに当たる
    name: '花崗岩デジタル (韓国)', kind: 'growth', ref: 'rok_granite',
    cell: 5, growDither: 0, sizeByWidth: true,
    layers: [
      {color: 1, ratio: 0.090, eat: [0], min: 0.006, max: 0.0145, compact: 0.4, drift: 1.2, jitter: 1.0, wander: 0.6, stratify: 3},
      {color: 2, ratio: 0.090, eat: [0], rim: 1, min: 0.005, max: 0.0125, compact: 0.1, drift: 1.6, jitter: 1.0, wander: 0.6, stratify: 3},
      {color: 2, ratio: 0.110, eat: [0], rim: 1, min: 0.0008, max: 0.003, compact: 0.4, drift: 1.5, jitter: 1.0, wander: 0.6},
      {color: 3, ratio: 0.042, eat: [0,2], rim: 1, seedNear: 2, min: 0.0008, max: 0.004, compact: 0.7, drift: 1.8, jitter: 1.0, wander: 0.5},
      {color: 3, ratio: 0.030, eat: [2], seedNear: 2, min: 0.0001, max: 0.0006, compact: 1.0, drift: 1.2, jitter: 1.2},
      {color: 4, ratio: 0.009, eat: [2,3], seedNear: 3, min: 0.003, max: 0.005, compact: 0.8, drift: 2.0, jitter: 1.0, wander: 0.4},
      {color: 4, ratio: 0.009, eat: [2,3], seedNear: 3, min: 0.0001, max: 0.0002, compact: 1.0, drift: 1.0, jitter: 1.0},
      {color: 1, ratio: 0.045, eat: [0], rim: 1, min: 0.0008, max: 0.003, compact: 0.6, drift: 1.5, jitter: 1.0, wander: 0.6},
      {color: 1, ratio: 0.030, eat: [0], rim: 1, min: 0.0002, max: 0.0007, compact: 1.0, drift: 1.0, jitter: 1.3},
      {color: 2, ratio: 0.032, eat: [0], rim: 1, min: 0.0002, max: 0.0007, compact: 1.0, drift: 1.0, jitter: 1.3},
      {color: 1, ratio: 0.010, eat: [0], min: 0.0001, max: 0.0001},
      {color: 2, ratio: 0.010, eat: [0], min: 0.0001, max: 0.0001},
      {color: 3, ratio: 0.004, eat: [0,2], min: 0.0001, max: 0.0001},
      {color: 0, ratio: 0.003, eat: [1,2], min: 0.0001, max: 0.0001},
    ],
    // 測り方 (座標は左上原点の px。結果は目視で切り分けを確かめながら得たもので、専用スクリプトは無い):
    //   版の分け方 — 接写の全面 (1370x960) に 9px のバイラテラル。log(RGB) で「画素 = 版の色 + 照明」とみなし、
    //     版の割り当て (色味の差を明るさの差の約 10 倍重く見る) と、残差の平滑化 (中央値 31〜41px → ガウシアン σ8〜18) による
    //     照明の推定を 25 回くり返す。オリーブは照明に吸われるので、σ2.2 でぼかした ln((R+G)/2/B) > 0.09 の画素を別に拾う
    //   面積比・成分の大きさ — 上の割り当てをそのまま数える。1 セル = 14x14px に換算
    //   接触率 — 版ごとに 7x7 の開口で細い帯を落とし、残った内部から最近傍で塗り直して版どうしの境界画素を数える
    //     (開口 5 / 9px でも 94〜95%)
    // 色は 1 枚の写真から決めない。接写は 5 版とも読めるが彩度が低く青に寄り、着用写真 3 枚 (DVIDS の 2000px 版。
    // Public domain) は照明がばらばらで明るさを比べられない。そこで
    //   明るさ (G) — 接写の、推定した照明が平均的な部分の版ごとの中央値 (地から順に 123 / 178 / 88 / 78)。
    //     オリーブは粒が影に掛かるので、周囲の地に対する比 0.93 から 114
    //   地の色味 — 7942570 の上着 (75,880)-(150,1000) と (255,860)-(440,1000) を袖の国旗の白 (240,745)-(305,790) で割った値を軸に、
    //     接写と 7657814 も見て R/G 0.92・B/G 0.95 とした
    //   残り 4 版の色味 — 地に対する R/G・B/G の比の、写真間の中央値。接写と上の 2 か所のほか、7657814 の袖 (140,920)-(260,1130)、
    //     7685711 の膝 (1020,690)-(1140,780) と袖 (1490,890)-(1680,990)。各範囲を Lab の k-means (k=8) で分け、内部の中央値を採る。
    //     オリーブだけは範囲が小さいので、黄緑に寄った画素を直接拾った
    // extract-palette.mjs は使えない (地の影と黒が同じクラスタに入り、2% のオリーブが出ない)
    colors: [
      {name:'グレーグリーン', hex:'#717b75'},
      {name:'ベージュ',     hex:'#bfb2a8'},
      {name:'ブラウン',     hex:'#655858'},
      {name:'ブラック',     hex:'#434e4e'},
      {name:'オリーブグリーン', hex:'#667255'},
    ],
  },
  dcu: {
    // 3 カラーデザート (DCU / コーヒーステイン)。実物の特徴:
    //   - ブロブが M81 より大きく丸みが強く、輪郭の入り組みが少ない → 専用ソース図案 (dcusrc) が担う
    //     (クイルトは局所形状 = ソース図案そのものなので、丸みはパラメータでは作れない)
    //   - ライトタンとペールグリーンが大面積を分け合い、ブラウンは細いリボン状に走るだけ (実測 9%)
    name: '3 カラーデザート (DCU)', kind: 'quilt', src: 'dcu', ref: 'dcu',
    // kBase 1.35: ソース図案 (800px) を 1/1.35 に縮小参照する。DCU のブロブは M81 より
    // 大きいが、スウォッチ上ではさらに大きく写っている (M81 スウォッチの形状の約 2.5 倍) ため、
    // そのまま等倍参照すると 512px 出力に 2〜3 個しか入らない。1.35 は実物の見た目
    // (ブロブが画面の 1/3 前後 + ブラウンは細いリボン) に合う倍率で、
    // 多数決ミップマップの発動域 (k > 1.4) を避けて輪郭の階段化も出さない上限でもある。
    // patchR 150: 実物のブロブの大きさはソース図案側で決まるので、patchR は「継ぎ目の頻度」だけを
    // 決める。M81 (185) より小さくしている理由は、DCU では大きいパッチがトーラス上の切断面を招くこと:
    // patchR 230 だとブロブ半径が bRcap (0.42·短辺) に張り付き、完走帯 (OUT_HI 倍) がキャンバス一周を
    // 超えてパッチが自分自身と重なる → 縦継ぎ目の変化率が内部の 3 倍超になる (tests/tiling.test.ts)。
    // 150 なら 8 シードで最大 1.7 倍に収まり、面積比も測定値に最も近い
    kBase: 1.35, patchR: 150, organic: true,
    // frac / divw は 4 要素固定 (genQuilt が 4 色前提で走査する)。4 色目は 0 で無効化。
    // frac はソース図案の実測面積比 (tools/gen-src.mjs の出力) をそのまま置く。
    // ただし DCU では候補選択が境界リング誤差項に支配され (div 項は最大 0.07 対 ring*2.6 ≈ 0.8)、
    // frac / divw を動かしても出力は変わらない。実際の面積比はシード依存で
    // タン 0.27〜0.39 / グリーン 0.50〜0.57 / ブラウン 0.10〜0.16 に落ち着く
    // (完走がグリーンの地を優遇するため測定値よりグリーン寄りになる。既知の系統誤差)
    frac: [0.401, 0.506, 0.093, 0], divw: [1, 1, 1.8, 1],
    colors: [
      {name:'ライトタン',    hex:'#e9d1ae'},
      {name:'ペールグリーン', hex:'#bbb18d'},
      {name:'ブラウン',      hex:'#8f590b'},
    ],
  },
  jgsdf2: {
    // 陸上自衛隊 迷彩 2 型 (1991〜)。実物の特徴:
    //   - ブロブが M81 より丸く小ぶりで、輪郭から小さなローブ (斑点) が多数分岐する二重構造。
    //     クイルトは局所形状 = ソース図案そのものなので、この「丸み + 斑点」は専用ソース図案
    //     (jgsdf2src) が担う。パラメータ側では作れない
    //   - 4 色。緑が地を占め (実測 40%)、タン・ブラウン・黒に近いダークグリーンが上に乗る
    name: '陸自迷彩 2 型風', kind: 'quilt', src: 'jgsdf2', ref: 'jgsdf2',
    // ソース図案の生成:
    //   node tools/gen-src.mjs refs/jgsdf2.jpg src/core/jgsdf2src.js 4 JGSDF2 --resize=800 --blur=1.2 --flatten=80
    //   (参照がスウォッチではなく布地の写真なので前処理が要る。--blur: 織り目の斜め筋を
    //    落とさないと k-means が明度で切ってしまい茶が緑に吸収される。--flatten: 周辺減光を
    //    残すと四隅が丸ごと黒に量子化され、黒の面積比が 10% → 22% に膨らむ)
    // kBase 1.1: ソース図案 (800px) を 1/1.1 に縮小参照する。実物と同じ「512px の画面に
    // ブロブが 6〜7 個」の見え方になる倍率で、1 未満 (= ソースの拡大参照) にすると
    // 最近傍サンプリングで輪郭が階段化するため 1 以上に留める。多数決ミップの発動域
    // (k > 1.4) にも入らない
    // patchR 185: ブロブの大きさはソース図案側で決まるので patchR は「継ぎ目の頻度」だけを決める。
    // ソースが M81 と同じ 800px なので M81 と同値でパッチ / キャンバス比が揃う
    kBase: 1.1, patchR: 185, organic: true,
    // frac はソース図案の実測面積比 (tools/gen-src.mjs の出力)。
    // divw[3] 1.6: 黒は面積が小さい (10%) ので M81 (2.4) ほどではないが重みを足す。
    // 重みが 1 のままだと完走が大面積色を優遇する性質で黒がさらに痩せる
    frac: [0.240, 0.468, 0.186, 0.105], divw: [1, 1, 1, 1.6],
    // 実測: node tools/extract-palette.mjs refs/jgsdf2.jpg 4 --core --flatten=80
    // (--core = 領域内部の中央値。斑点が多い図案なので素の k-means 重心だと輪郭の混色に
    //  引かれて黒が緑寄り #464e45 になり、実物の黒に近い色を再現できない。
    //  --flatten はソースマップ生成と同じ値にして量子化とパレットの前提を揃える)
    colors: [
      {name:'タン',      hex:'#8d8b7f'},
      {name:'グリーン',   hex:'#5e775c'},
      {name:'ブラウン',   hex:'#74524e'},
      {name:'ブラック',   hex:'#46444b'},
    ],
  },
  dpm: {
    // 英軍 DPM (Disruptive Pattern Material、1960 年代〜2010 年頃)。実物の特徴:
    //   - M81 と同系の 4 色ブロブだが、輪郭が筆で描いたようなブラシ状で先端が尖る。
    //     ブロブの縁に刷毛目 (かすれ) が残る。クイルトは局所形状 = ソース図案そのものなので、
    //     この筆致は専用ソース図案 (dpmsrc) が担う
    //   - 黒がブラウン / グリーンの中に細長く入り込む「筆跡」が識別の核。実物は網版印刷で
    //     黒を最後に刷るためこの性質は topLayer (woodland / cce と同じ v21/v22 の構造) が
    //     合致するが、dpmsrc は不採用 (v26)。黒成分 18 個中 12 個が参照画像の縁で切れており
    //     applyTopLayer が除外するため usable 面積が目標の 15% しかなく、残り成分が 6〜7 回
    //     反復してしまう。代わりに下記 divw[3]: 2.4 で下刷りの黒を厚くして確保する
    name: 'DPM 風 (英国)', kind: 'quilt', src: 'dpm', ref: 'dpm',
    // ソース図案の生成:
    //   node tools/gen-src.mjs refs/dpm.jpg src/core/dpmsrc.js 4 DPM --resize=800 --blur=1.5 --flatten=250
    //   (参照は英国防省の布地接写写真 (OGL v1.0)。右側が暗く皺の陰影もあるので前処理が要る。
    //    --blur: 織り目を落とす。--flatten: 照明ムラの平坦化。ブロブが大きい (幅 200px 前後) ので
    //    jgsdf2 の sigma 80 だと図案そのものを照明成分と誤認して砂色が 3% に潰れる。
    //    250 以上で安定 (250 と 400 で面積比の差は 1pt 未満))
    // kBase 1.5: 参照が M81 スウォッチより 2 倍寄って撮られており、800px ソース上のブロブ幅 (200px 前後) が
    // patchR 185 のパッチと同程度になる。1.1 では継ぎ目がブロブ内部を横切り直線の切断面が多発した (v26)。
    // patchR 185: ソースが M81 / jgsdf2 と同じ 800px なので同値。
    // 1 未満 (ソースの拡大参照) にすると最近傍サンプリングで輪郭が階段化する (v25)
    kBase: 1.5, patchR: 185, organic: true,
    // frac はソース図案の実測面積比 (tools/gen-src.mjs の出力)。
    // divw[3] 2.4: topLayer は使えない (参照の黒成分が縁で切れていて反復する、v26) ので、M81 と同じ重みを与えて
    // 完走が大面積色を優遇する性質で痩せないようにする
    frac: [0.172, 0.289, 0.331, 0.208], divw: [1, 1, 1, 2.4],
    // 実測: ソース図案生成と同じ前処理・同じ k-means の量子化重心を採用 (stderr 出力より)
    //   node tools/gen-src.mjs refs/dpm.jpg src/core/dpmsrc.js 4 DPM --resize=800 --blur=1.5 --flatten=250
    //   → 量子化パレット (明度降順): #d8a858 #616022 #50311d #28221f
    // extract-palette.mjs --core は不採用: 照明ムラで砂色が明部 / 暗部の 2 クラスタに割れ、
    // k=4 では黒とブラウンが 1 色に融合する。k=6 なら分離するが砂色が明部側に寄る
    colors: [
      {name:'サンド',     hex:'#d8a858'},
      {name:'グリーン',   hex:'#616022'},
      {name:'ブラウン',   hex:'#50311d'},
      {name:'ブラック',   hex:'#28221f'},
    ],
  },
  tigerstripe: {
    // タイガーストライプ (ベトナム戦争期、1960 年代〜)。実物の特徴:
    //   - 横方向に流れる細長い縞。黒縞が主役で、太さが途中で変わり先端が鋭く尖る。
    //     縞は互いに噛み合い、緩やかにうねりながら分岐・合流する
    //   - 黒縞の縁からは「爪」状の細いフリンジが多数生える。これが識別の核で、
    //     異方性ノイズの閾値化 (等高線バンド) では原理的に出せない。局所形状が
    //     ソース図案そのものになるクイルトなら、この筆致がそのまま保たれる
    //   - グリーン面の内部には、さらに細いライトカーキの線が櫛状に走る。面積比は
    //     6% 弱しかないが、これが無いと「黒縞入りのウッドランド」に見えてしまう
    name: 'タイガーストライプ風', kind: 'quilt', src: 'tigerstripe', ref: 'tigerstripe',
    // ソース図案の生成:
    //   node tools/gen-src.mjs refs/private/tigerstripe.webp src/core/tigerstripesrc.js 4 TIGERSTRIPE
    //   (参照はフラットなスウォッチなので --blur / --flatten は不要。--resize も掛けない:
    //    600px に落とすとライトカーキ細線の面積比が 0.056 → 0.050 に痩せる)
    // slopeLock: 縞の傾きの向きを揃える (pick のコメント参照)。これが無いと mx·my = -1 のパッチで
    // 縞が逆傾きになり、隣接パッチで「く」の字に折れて長距離の流れが消える
    // patchR 120: M81 系 (185) より小さい。ソースの局所形状が「面」でなく「線」なので、パッチが
    // 大きいとソースの数枚のコピーになり面積比フィードバックが働かない (patchR 200 では 512px あたり
    // 5 枚しか貼られず divw が無効化した)。120 なら 14 枚前後で、黒の面積比が実測 0.455 に収束する
    // topLayer は不採用: 黒は縞として参照画像の端まで貫くため、applyTopLayer が除外しない
    // (= 縁に接しない) 黒成分の合計面積は全黒面積の 1.9% しかない (M81 は 0.82、DPM は 0.15 で破綻)。
    // 逆にライトカーキは 0.95 と十分だが、topLayer: 0 で刷ると細線でなく淡い塊が浮いて見える
    // fineDetail: グリーン面を走るライトカーキ細線 (幅 1〜2px、面積比 0.056) を後処理から守る (v34)
    kBase: 0.95, patchR: 120, organic: true, slopeLock: true, fineDetail: true,
    // frac はソース図案の実測面積比 (tools/gen-src.mjs の出力)
    frac: [0.056, 0.210, 0.279, 0.455], divw: [1, 1, 1, 2],
    // 実測: node tools/extract-palette.mjs refs/private/tigerstripe.webp 4 --max-edge=771 --core=2
    //   既定の --max-edge=256 では縞とライトカーキ細線が潰れて 4 色とも暗側に寄るため原寸で測る
    colors: [
      {name:'ライトカーキ', hex:'#9d977d'},
      {name:'カーキ',     hex:'#6f6953'},
      {name:'グリーン',    hex:'#515d49'},
      {name:'ブラック',    hex:'#2e3131'},
    ],
  },
  brushstroke: {
    // ローデシアン・ブラッシュストローク (1965〜1980)。実物の特徴:
    //   - 太い刷毛で斜めに掃いた大ぶりな筆跡。タイガーストライプより縞が太く短く、
    //     端は尖らず丸みを持つ。地色 (サンド) が広く見える
    //   - 筆跡の縁はドライブラシのかすれで毛先状に割れ、飛沫が飛ぶ。この筆致が識別の核で、
    //     ノイズ閾値では原理的に出せない → 局所形状がソース図案そのものになるクイルトを使う
    //   - グリーンをブラウンの上に重ね刷りした箇所が暗いオリーブになる。面積比 13.5% で、
    //     この 4 値目が無いとブラウン面が広がりすぎて「茶色い迷彩」に見える (k=3 で確認)
    name: 'ローデシアン・ブラッシュストローク風', kind: 'quilt', src: 'brushstroke', ref: 'brushstroke',
    // ソース図案の生成:
    //   node tools/gen-src.mjs refs/private/brushstroke.jpg src/core/brushstrokesrc.js 4 BRUSHSTROKE
    //   (参照はフラットなスウォッチなので --blur / --flatten は不要。--resize も掛けない:
    //    960×508 の中身は 480×254 の 1 リピートを 2×2 に敷いたもので、原寸のまま使うと
    //    パッチ窓をタイル境界にまたがせても図案が連続する)
    // slopeLock: 筆跡が斜めに走るため、mx·my = -1 のパッチで傾きが反転すると隣接パッチで
    //   「く」の字に折れて長距離の流れが消える (tigerstripe と同じ理由)
    // kBase 1.0 / patchR 130: kBase は「ソースもパッチ半径 (R = patchR/k) も同じ比で縮める」
    //   ズーム操作なので、図案とパッチの大小関係は patchR 側で決まる。1.0 = ソースを等倍参照
    //   する値で、これより上げると間引きで毛先のかすれ (ソース上 1〜2px) が落ちる。1 未満は
    //   最近傍の拡大階段が出る。R = 130 で 512px あたり 11 枚。色比フィードバック (divw) が
    //   働くには 10 枚以上が要る (v30) ので、これが patchR の上限側の制約になる
    //   (v34 の再現度スコアで kBase 1.2/patchR 155 = 86.0 → 1.0/130 = 91.5)
    // fineDetail: ドライブラシの毛先・掠れ・飛沫を後処理から守る (v34)
    kBase: 1.0, patchR: 130, organic: true, slopeLock: true, fineDetail: true,
    // frac はソース図案の実測面積比 (tools/gen-src.mjs の出力)
    frac: [0.311, 0.257, 0.298, 0.135], divw: [1, 1, 1, 1],
    // 実測: node tools/extract-palette.mjs refs/private/brushstroke.jpg 4 --max-edge=960 --core=2
    //   既定の --max-edge=256 では毛先のかすれが周囲と混色して 4 色とも中間色に寄るため原寸で測る
    colors: [
      {name:'サンド',         hex:'#cab17b'},
      {name:'グリーン',       hex:'#686947'},
      {name:'ブラウン',       hex:'#775539'},
      {name:'ダークオリーブ', hex:'#5a5b3b'},
    ],
  },
  lizard: {
    // フランス軍リザード TAP47 (1950 年代〜1980 年代)。タイガーストライプの原型。実物の特徴:
    //   - 水平寄りに長く伸びる筆跡。ブラッシュストロークより細く、地色の比率が小さい
    //   - 刷毛の毛先が分かれた跡が縞の内部を櫛状に走り、端では点状の飛沫になる
    //   - ブラウンをカーキ地に刷った部分とグリーンの上に刷った部分で明度が違う (重ね刷り)。
    //     この 2 種のブラウンを 1 色に潰すと平板になるため 4 値で扱う
    name: 'リザード (TAP47) 風', kind: 'quilt', src: 'lizard', ref: 'lizard',
    // ソース図案の生成:
    //   node tools/gen-src.mjs refs/private/lizard.png src/core/lizardsrc.js 4 LIZARD --resize=1200
    //   (参照は 11202×5000 と巨大なので縮小する。1200 で 47KB / frac は 1600 と 0.3pt 差、
    //    1600 は 75KB。飛沫の残り具合が同等なので小さい方を採る)
    //   k=3 は不可: グリーンが消えてブラウンが 2 クラスタに割れる
    // slopeLock: tigerstripe と同じ。水平寄りの長い流れを隣接パッチ間で保つ
    // kBase 1.15 / patchR 145: 縞幅は 15〜40px と tigerstripe と同オーダーだが、tigerstripe の
    //   patchR 120 では 1 パッチに縞が 2〜3 本しか入らず、長い水平の流れがパッチ境界で途切れて
    //   短くちぎれた縞に見えた。R = 145/1.15 ≈ 126 (512px あたり 11 枚) で流れが繋がる。
    //   kBase をこれ以上上げると多数決ミップマップが飛沫 (1〜2px) を落とす。1 未満は最近傍で階段化する
    // fineDetail: 刷毛目 (ストローク内部を櫛状に走る細線) と端の飛沫を後処理から守る (v34)
    kBase: 1.15, patchR: 145, organic: true, slopeLock: true, fineDetail: true,
    frac: [0.283, 0.261, 0.229, 0.227], divw: [1, 1, 1, 1],
    // 実測: node tools/extract-palette.mjs refs/private/lizard.png 4 --max-edge=1200 --core=2
    colors: [
      {name:'ライトカーキ',   hex:'#b9b18c'},
      {name:'ブラウン',       hex:'#90664c'},
      {name:'グリーン',       hex:'#6d7348'},
      {name:'ダークブラウン', hex:'#76523c'},
    ],
  },
  dbdu: {
    // 6 カラーデザート (DBDU / チョコレートチップ)。実物の特徴:
    //   - ブロブ層は DCU と同系の大ぶりで丸い形状 → ソース図案は dcu を共有する
    //     (DBDU 実物のフラットなスウォッチはパブリックドメインで入手できないため、
    //      同系統で PD の DCU 図案を流用している。基色は実物の 4 色に対し 3 色)
    //   - 識別点は「小石」を模した黒フチ付きの白い斑点がブロブ内部に散ること → chips 層が担う
    name: '6 カラーデザート (DBDU)', kind: 'quilt', src: 'dcu', ref: 'dbdu',
    kBase: 1.35, patchR: 150, organic: true,
    // frac/divw は dcu からそのまま流用 (dcu 側は blob 層専用パラメータで 4 要素)。
    // dbdu の blob 層が生成する値も 0..2 のみなので意味は保たれる。3 (小石ホワイト) /
    // 4 (黒縁) は下の chips 層が実寸 index に直接描く専用値で、frac/divw の制御対象外
    frac: [0.401, 0.506, 0.093, 0], divw: [1, 1, 1.8, 1],
    // 小石層。r / spacing は「512px・scale 1.0」基準 px、rim は小石半径に対する比。
    // 実物写真 (refs/dbdu.jpg) の見た目に合わせた: 小石はブロブ幅の 1/8 前後で大小が混在し、
    // 黒は全周の輪ではなく片側に寄った三日月として小石と同程度の面積を占める
    chips: {v: 3, rimV: 4, r: 8, rim: 0.42, spacing: 34, density: 0.72, pure: 0.9},
    // 色の並びは index 値の順。ソース図案 (dcu) の面積比が 0.40 / 0.51 / 0.09 なので、
    // 実物で支配的なペールタンを最大面積の値 1 に割り当てる (実物は淡色が地になる)
    colors: [
      {name:'ライトブラウン', hex:'#9a766b'},
      {name:'ペールタン',    hex:'#c6b5a4'},
      {name:'ブラウン',      hex:'#704c44'},
      {name:'小石ホワイト',   hex:'#e5d5cd'},
      {name:'ブラック',      hex:'#1d1f23'},
    ],
  },
  frogskin: {
    // 米軍 M1942 フロッグスキン (通称ダックハンター、1942〜) のグリーン面。実物の特徴:
    //   - 地色 (ライトグリーン) の上に、丸みのある独立した斑点が散る。斑点の輪郭は単純で、
    //     M81 のような枝分かれ・切り合いがない → クイルトではなく斑点を 1 つずつ置く genSpots
    //   - 版は 4 つ。ライム (地色よりやや暗い大きな色むら。斑点というより「地の二層目」) →
    //     タン (小さく少ない淡い斑点) → ダークグリーン (中サイズ) → ブラウン (最大。全面積の 3 割)。
    //     後の版が前の版に部分的に乗る (ブラウンがグリーンの縁に被る) のは捺染の重ね刷りそのもの
    //   - 参照画像 (refs/frogskin.jpg) は CC BY-SA のため量子化したソース図案はアプリに同梱しない。
    //     形状はここで手続き生成し、参照画像は目視比較とパレット実測にだけ使う
    name: 'フロッグスキン風 (M1942 ジャングル面)', kind: 'spots', ref: 'frogskin',
    // r は「512px・scale 1.0」基準の平均半径 px。参照画像 (610px 幅) を 512px に cover した寸法で、
    // ブラウン斑の外接矩形の中央値 37×52 → 最大 70×110 (半径換算 16〜34)、グリーン斑 38×47 (11〜22)、
    // タン斑はその半分程度、ライムの色むらは斑点の 2 倍前後で互いに融合する (gap < 0)。
    // frac は「その版が塗る面積比」(後の版に覆われる分を含む)。参照画像の量子化 (k=8, blur 2) の可視面積比
    // ブラウン 0.30 / グリーン 0.15 / ライム + タン 0.24 / 地 0.32 に、重ね刷りで隠れる分を足した値
    // orient π/2: ブラウン斑・グリーン斑は縦長に偏る (参照の外接矩形 49×94 / 47×95 / 69×109。捺染のロール方向)
    layers: [
      {color: 1, frac: 0.40, r: [30, 60], elong: [0.10, 0.40], lobe: [0.10, 0.25], gap: -0.35, patch: true},
      {color: 2, frac: 0.05, r: [7, 13],  elong: [0.05, 0.30], lobe: [0.05, 0.15], gap: 0.3, over: 0.6},
      {color: 3, frac: 0.18, r: [14, 28], elong: [0.15, 0.40], lobe: [0.08, 0.25], wobble: 0.10, gap: 0.15, over: 0.6, orient: Math.PI/2, orientJitter: 0.9},
      {color: 4, frac: 0.29, r: [22, 42], elong: [0.20, 0.40], lobe: [0.10, 0.25], wobble: 0.10, gap: 0.12, over: 0.6, orient: Math.PI/2, orientJitter: 0.5},
    ],
    // 重ね刷りで挟まれた薄片 (三日月・微小片) の除去閾値。512px・scale 1 基準の px²
    minFrag: 40,
    // 実測: node tools/extract-palette.mjs refs/frogskin.jpg 12 --core=2 --max-edge=610 --blur=2
    // (布地の写真で織り目と陰影が各版の色を 2〜3 クラスタに割るため k を多めに取り、
    //  役割ごとに内部画素数が最大のクラスタを採用。--blur 無しではブラウンが 3 分裂して代表色が定まらない)
    colors: [
      {name:'ライトグリーン', hex:'#93a587'},
      {name:'ライム',        hex:'#85926c'},
      {name:'タン',          hex:'#978d70'},
      {name:'ダークグリーン', hex:'#576b44'},
      {name:'ブラウン',      hex:'#7e6043'},
    ],
  },
  frogskin_beach: {
    // M1942 フロッグスキンのビーチ面 (リバーシブルの裏面)。実物の特徴:
    //   - ジャングル面と同じ「丸い独立した斑点」の設計言語だが、版が 5 → 4 に減り、
    //     地色がクリーム (淡タン) になる。砂浜・植生の乏しい地形向けの配色
    //   - 斑点はジャングル面よりやや小ぶりで、地色が斑の間を細い水路のようにつないで残る
    //     (実測: 地色の連結成分がほぼ 1 個 = 地が網目状につながっている)
    //   - 版は 3 つ。カーキ (小〜中サイズ) → グリーン (中サイズ) → ブラウン (最大) の順に刷り重ねる。
    //     ジャングル面のライムのような「地の二層目」に当たる大きな色むら層は無い
    // リファレンスは refs/private/ の実物スウォッチ (再配布不可)。ソース図案は持たず手続き生成する
    name: 'フロッグスキン風 (M1942 ビーチ面)', kind: 'spots', ref: 'frogskin_beach',
    // r は「512px・scale 1.0」基準の平均半径 px。参照スウォッチを 512px に拡大して測った
    // 等価半径 (√(面積/π)) の p10〜p90: カーキ 7.2〜17.4 / グリーン 6.6〜19.5 / ブラウン 4.8〜29.8。
    // frac は「その版が塗る面積比」(後の版に覆われる分を含む)。可視面積比の実測値
    // カーキ 0.117 / グリーン 0.221 / ブラウン 0.282 / 地 0.380 に重ね刷りで隠れる分を足した値
    // orient π/2: bbox の中央値がカーキ 29×33 / グリーン 31×43 / ブラウン 35×51 と縦長に偏る
    // (ジャングル面と同じ捺染のロール方向。ブラウンが最も強い)
    // ブラウン層の halo: 実物はブラウン斑の周りをグリーンが縁取り、地色は斑の間の細い水路として残る。
    // grow 0.22 は参照スウォッチの縁の太さ (斑半径の 2 割前後) に合わせた
    layers: [
      {color: 1, frac: 0.18, r: [7, 18],  elong: [0.05, 0.25], lobe: [0.08, 0.20], wobble: 0.08, gap: 0.2, over: 0.6},
      {color: 2, frac: 0.12, r: [7, 20],  elong: [0.10, 0.35], lobe: [0.08, 0.25], wobble: 0.10, gap: 0.15, over: 0.6, orient: Math.PI/2, orientJitter: 0.9},
      {color: 3, frac: 0.30, r: [10, 30], elong: [0.15, 0.40], lobe: [0.10, 0.25], wobble: 0.10, gap: 0.05, over: 0.7, orient: Math.PI/2, orientJitter: 0.6,
       halo: {color: 2, grow: 0.22}},
    ],
    minFrag: 40,
    // 実測: node tools/extract-palette.mjs refs/private/frogskin_beach.jpg 4 --core=2 --max-edge=294
    // (平坦なスウォッチなので --flatten / --blur は不要。k=6 まで上げても内部画素を持つクラスタは
    //  4 つのままで、インクが 4 色であることの確認になる)
    colors: [
      {name:'クリーム',      hex:'#e2cc9d'},
      {name:'カーキ',        hex:'#bfa96d'},
      {name:'グリーン',      hex:'#979467'},
      {name:'ブラウン',      hex:'#a98c6a'},
    ],
  },
  ddpm: {
    // 英軍デザート DPM (DDPM、1990 年代〜2010 年頃)。実物の特徴:
    //   - サンド地にブラウン 1 色の 2 色構成。図案は DPM と同じ設計言語 (筆致状の輪郭・細長い筆跡) で、
    //     実物も DPM の 4 版のうち明 2 色をサンド、暗 2 色をブラウンにまとめて刷った派生図案
    //   - ブロブの縁がハーフトーンの点描で崩れる (布地写真では点の群れとして見える。未再現)
    // → DPM のソース図案を 4 値のまま合成し、最後に remap で {サンド, グリーン} → 0 / {ブラウン, 黒} → 1 に統合する。
    //   面積比は DPM 実測 (0.172 + 0.289) : (0.331 + 0.208) = 0.46 : 0.54 で、DDPM 実物スキャンの実測
    //   0.45 : 0.55 (node tools/gen-src.mjs refs/ddpm.jpg /dev/null 2 X --resize=800 --blur=1.0) と一致する。
    //   DDPM スキャンから直接 2 値ソースを作る案は、2 値だと同色どうしの継ぎ目にコストが無く
    //   パッチ輪郭が矩形の切断面として残る (kBase 1.1〜1.8 / patchR 185〜320 で確認) ので採らない。
    //   Issue #26 当初案の「黒 + グリーン → ブラウン」だと 0.17 : 0.83 でサンド地にならない
    name: 'デザート DPM 風 (DDPM)', kind: 'quilt', src: 'dpm', ref: 'ddpm',
    // kBase / patchR / frac / divw は合成段階が DPM そのものなので dpm と同値
    kBase: 1.5, patchR: 185, organic: true,
    frac: [0.172, 0.289, 0.331, 0.208], divw: [1, 1, 1, 2.4],
    remap: [0, 0, 1, 1],
    // 実測: node tools/extract-palette.mjs refs/ddpm.jpg 2 --core
    colors: [
      {name:'サンド',   hex:'#d5d5c9'},
      {name:'ブラウン', hex:'#7a5825'},
    ],
  },
  auscam: {
    // オーストラリア DPCU (Auscam / 通称ヘリーテディー、1980 年代〜)。実物の特徴:
    //   - 5 色。サンド地に、ミッドグリーン / オレンジブラウン / ミッドブラウン / ダークグリーンの
    //     斑が「互いに離れて」置かれる。斑は M81 より小ぶりで丸く、輪郭の入り組みが浅い
    //     → クイルトは局所形状 = ソース図案そのものなので、この丸みと斑の孤立配置は
    //       専用ソース図案 (auscamsrc、5 値) が担う。パラメータでは作れない
    //   - Issue #27 の「パッチ密度を下げて地色を残す」案は現行の genQuilt では効かない:
    //     v17 以降ベースを敷かず全面をパッチで被覆する設計なので、patchR は継ぎ目の頻度しか
    //     決めない。地色比を決めるのはソース図案の面積比 (frac) と面積比フィードバック
    //   - オレンジブラウンの小斑が識別性の核 (jelly bean の由来)。5 色目が平滑化・欠片除去で
    //     消えないよう genQuilt は P.frac.length を色数として全経路に通している
    name: 'オーストラリア DPCU 風', kind: 'quilt', ref: 'auscam', ...AUSCAM_PATTERN,
    // 実測: node tools/extract-palette.mjs refs/auscam.jpg 5 --core --flatten=60
    // (--core = 領域内部の中央値。斑の輪郭が滲んだ写真なので素の重心だと混色に引かれる。
    //  --flatten は 256px 縮小後の px なので、640px でソースマップに使った 120 と相対値が揃う)
    // 参照写真は全体が青寄りに転んでおり、ダークグリーンが青緑 (#2d4d57) として出る。
    // 感覚で補正せず実測値のまま採用している (docs/01-tech-verification.md「参照画像とパレット実測」)
    colors: [
      {name:'サンド',        hex:'#a8a996'},
      {name:'ミッドグリーン',  hex:'#769b65'},
      {name:'オレンジブラウン', hex:'#a87c4f'},
      {name:'ミッドブラウン',  hex:'#765d3e'},
      {name:'ダークグリーン',  hex:'#2d4d57'},
    ],
  },
  taz83: {
    // TAZ 83 (スイス、通称アルペンフラージュ)。実物の特徴:
    //   - 6 色。タンの地に緑・赤・赤茶の斑、大きな黒、白の小斑
    //   - 赤がほかのどの森林迷彩より鮮やかで、緑・黒と直接ぶつかる
    //   - 緑・赤・赤茶の斑は下端だけが櫛の歯のように毛羽立つ。黒は毛羽が無く、下端が指状に垂れる
    //   - 白は小さな豆形。面積は 2% に満たないが、2〜3 個ずつ固まって目を引く
    // Issue #57 の「地 + genSpots」の 2 層は採らない: 櫛歯の縁と、垂れ下がる黒は解析形状の斑では出ない
    name: 'TAZ 83 アルペンフラージュ風', kind: 'quilt', src: 'taz83', ref: 'taz83',
    // ソース図案: Wikimedia Commons「Alpenflage pants - front (14439007577).jpg」(Andrew Toskin、CC BY 2.0)。
    // CC0 の TAZ-83 fullsize.jpg は雨具で、白の版が読み取れず皺と退色も強いので使わない (docs/01「参照画像」)。
    //   1. ズボンの布片 4 枚 (写真の右腰・左右の腿・右脛) には同じ図案の別の部分が写っている。ポケットと縫い目を
    //      避けて切り出し、SIFT の対応点で重ね、織りの向きを垂直に直して 790x1500px の 1 枚につなぐ
    //   2. Lab で 6 版へ割り当て (版ごとの中央値で初期化した k-means)、版の境の混色が作る細い縁取りを
    //      幅で落とし、0.9 倍の色分け画像 taz83_map.png にする
    //   3. node tools/gen-src.mjs refs/private/taz83_map.png src/core/taz83src.js 6 TAZ83
    // kBase 1.25: 512px に片脚の幅ほどの範囲が入り、黒の大きな塊が 3〜4 個見える。
    //   1.4 を超えると scale 1 でも多数決ミップが働いて櫛歯が潰れる
    // patchR 160: 220 だと同じ塊が鏡像で並んで見え、130 だと黒が細切れになる
    // upright: 櫛歯と黒の垂れの向きをそろえる
    // fragK 0.5: 既定の欠片除去だと scale 3 で白が半減する (0.017 → 0.008)。白と赤の小斑を残す
    kBase: 1.25, patchR: 160, organic: true, upright: true, fragK: 0.5,
    // frac はソース図案の実測面積比。divw: 白と赤茶は面積が小さく、重み 1 では候補選択で負けて痩せる
    frac: [0.016, 0.228, 0.179, 0.174, 0.099, 0.304], divw: [6, 1, 1, 1, 1.4, 1],
    // 実測: つないだ写真から外周の欠けを除いた範囲 (refs/private/taz83.png) に対して
    //   node tools/extract-palette.mjs refs/private/taz83.png 6 --core --blur=1.5 --max-edge=950
    // 「白」は実物でも黄緑寄りの淡色
    colors: [
      {name:'ホワイト',       hex:'#bee8ab'},
      {name:'タン',           hex:'#b49450'},
      {name:'グリーン',       hex:'#346f38'},
      {name:'レッド',         hex:'#ba2336'},
      {name:'レッドブラウン', hex:'#7b3833'},
      {name:'ブラック',       hex:'#363538'},
    ],
  },
  splinter: {
    // ドイツ WWII スプリンター (Splittertarnmuster、1931 年制定・1945 年まで)。実物の特徴:
    //   - 3 色。ライトタン地をグリーンとブラウンの多角形が分割する。破片は小ぶりで数が多い
    //   - 全面に細い縦の破線 (雨線 / Regenmuster) が重なる。1938 年以降のテント幕・スモックの識別点で、
    //     遠距離で多角形の輪郭を溶かすために足された版
    // リファレンスは refs/private/splinter.webp。ソース図案は持たず genSplinter で手続き生成する
    name: 'スプリンター風 (Splittertarn)', kind: 'splinter', ref: 'splinter',
    // cellR 14: 参照画像 (750px タイル) を 512px に合わせたときの 1 破片の差し渡し 27〜40px を、
    // merge 0.5 による 1〜3 セルの統合で作る寸法
    cellR: 14, jitter: 1.5, wtVar: 0.9, merge: 0.5,
    // 実測: node tools/gen-src.mjs refs/private/splinter.webp /dev/null 3 SP (量子化面積比)
    frac: [0.274, 0.311, 0.415],
    minFrag: 70,
    // 雨線は実物と同じくグリーンの版 (color 1)。spacing / len / gap は参照画像を 512px 換算した見え方に
    // 合わせた値 (線間隔 8px・線長 8〜24px・縦の間隔 16px・太さ 1px)。density 0.65 で列を間引き、
    // 全面を均一に覆わず「所々に降っている」濃淡を作る (0.45 では実物より疎、0.7 超で全面が縞に見える)
    rain: {color: 1, spacing: 8, len: 16, gap: 16, thick: 1, density: 0.65, jitter: 0.9},
    // 実測: node tools/extract-palette.mjs refs/private/splinter.webp 4 --core=2
    // (k=4 の 4 クラスタ目は参照画像の透かし文字で内部画素 0。実インクは 3 色)
    colors: [
      {name:'ライトタン', hex:'#dbb78c'},
      {name:'グリーン',   hex:'#9f9d70'},
      {name:'ブラウン',   hex:'#876246'},
    ],
  },
  m90: {
    // スウェーデン軍 M90。実物の特徴 (布地写真で確認): 直線の多角形だけの 4 色分割で、暗色と明色の折れた帯が
    // 2 色の緑の大きな塊を縫う。スプリンターと違い雨線は無く、図形は大きく、凹んだ角を持つ
    // → kind: 'shards' (genShards)。パワー図の genSplinter では凸のセルしか出ず帯にならない
    // 形状と色の参照は Wikimedia Commons の Public domain (米軍広報) の着用写真
    // 「Node operations in Sweden (8388321).jpg」(refs/private/m90.jpg)。派生データは同梱していない
    name: 'M90 風 (スウェーデン)', kind: 'shards', ref: 'm90',
    // edge: 参照写真の上衣 (両袖を含む身幅 = 1410px) を 512px に揃えたとき、図形の大きさが並ぶ細かさ
    edge: 38,
    // minH: 三角形の最小高さ。0.22 まで下げると楔だらけの破片になり、0.55 超では楔が消える
    jit: 0.6, flip: 0.3, minA: 0.12, minH: 0.48,
    // frac は Issue #75 に記録された値 (明 / 緑 / 暗緑 / 暗 = 0.142 / 0.400 / 0.295 / 0.163) をそのまま使う。
    // 平坦な再描画図案 (再配布不可) を `node tools/gen-src.mjs refs/private/m90.webp /dev/null 4 M9` で
    // 4 色に量子化した面積比で、この画像は手元に無く測り直していない。上の着用写真は影と縫製で図案が途切れるので使えない
    bands: [
      {color: 3, frac: 0.163, len: [1, 4],   seg: [0.8, 1.8], turn: [40, 110]},
      {color: 0, frac: 0.142, len: [1, 3.5], seg: [0.8, 1.8], turn: [40, 110]},
    ],
    fill: [
      {color: 1, frac: 0.400, size: [4, 10]},
      {color: 2, frac: 0.295, size: [4, 10]},
    ],
    // 実測: 参照写真を Commons の `Special:FilePath/…?width=3840` で取得した 3840×2560 で、次の矩形 (x,y,幅,高さ) ごとに
    // RGB 各成分の中央値を取り、色ごとに 3 か所を平均した値。補正・ぼかし・クラスタリングはしていない。
    // 着用写真は影と皺が広く、全面の k-means では同じインクが明部と暗部に割れるため、布の無地の部分を選んで測る
    //   ベージュ (2270,2270,70,110) (2630,1140,60,40) (2585,1620,60,35)
    //   緑       (2455,1780,120,150) (1980,1850,100,125) (2155,1550,85,100)
    //   暗緑     (2280,2430,80,110) (2550,2150,100,100) (2280,1750,70,100)
    //   紺       (2370,2140,70,110) (2430,1990,110,50) (2150,2320,50,65)
    colors: [
      {name:'グレーベージュ', hex:'#9fa18f'},
      {name:'グリーン',       hex:'#6f8151'},
      {name:'ダークグリーン', hex:'#51584e'},
      {name:'ダークネイビー', hex:'#41414e'},
    ],
  },
  strichtarn: {
    // 東ドイツ NVA シュトリヒタルン (Strichtarn、1965〜1990、通称レインパターン)。実物の特徴:
    //   - 2 色のみ。グレーベージュの地に、赤茶の細く短い縦ダッシュを 1 方向へ密に刷る (暗色比 ≈ 19%)
    //   - ダッシュは縦の列に緩く揃い、同じ列の上下は接触しない。傾きは僅かに左へ寄ってほぼ平行、端は丸い
    // → kind: 'rain' (genRain) を選ぶ理由: 図案の要素が「無地 + 独立した短線」だけで、ブロブ系
    //   (クイルト / 斑点) やセル分割 (成長 / スプリンター) の構造が無い。genSplinter の雨線 applyRain
    //   に最も近いが、太さ・傾き・列内非重複・丸端が要るので専用の生成関数にした
    // → ソース図案を作らない理由: 参照が CC BY-SA 3.0 の写真で、量子化マップの同梱は share-alike の
    //   派生物になる (docs/04-add-preset.md §1)。参照は目視比較・寸法実測・パレット実測にのみ使う
    // リファレンスは refs/private/strichtarn.jpg (Wikimedia Commons「Strichtarn.JPG」1024×768) と
    // 傍証の refs/private/rain_pattern.jpg (同「Rain pattern.jpg」再描画スウォッチ。寸法根拠には使わない)
    name: 'シュトリヒタルン風 (東ドイツ)', kind: 'rain', ref: 'strichtarn',
    // 寸法は写真の清浄部 (皺・影・ポケットを除いた 700×430 の切り出し) を 2 値化して連結成分で実測し、
    // render.mjs --compare と同じ「1024×768 を 512×512 に cover」の 0.667 倍で換算した値
    // (tools/analyze-rain.mjs --flatten=150 --blur=1.5。皺で切れた短い成分は q50 以上で読む):
    //   幅 中央 10.9px → thick 7、長さ 中央 ≈ 100px (q75 126) → len 67 / lenVar 0.5、
    //   列中心間隔 中央 24px → spacing 16、同一列の縦隙間 中央 37px → gap 30 / minGap 12 (長い成分 q90 158px → 105 を出すためセル高を確保し、隙間の下限で非接触を保つ)、
    //   傾き 中央 −2.5° (q10〜q90 で −7〜+3°) → tilt −2.5 / tiltVar 3
    spacing: 16, len: 67, gap: 30, minGap: 12, thick: 7,
    lenVar: 0.5, thickVar: 0.2, tilt: -2.5, tiltVar: 3,
    // laneJit 0.3: 列の x ずれ。dashJit 0.15: 列内の個別ずれ (大きいと隣列と融合する)
    laneJit: 0.3, dashJit: 0.15,
    // density: セル採用率。ダッシュ成分の面積比 (参照 0.19〜0.20) に合わせて決める
    density: 0.86,
    // 実測: node tools/extract-palette.mjs refs/private/strichtarn_crop2.jpg 2 --max-edge=1024 --core=2
    // (Rain pattern.jpg の k=2 実測 #a69887 / #735e4c とほぼ一致)
    colors: [
      {name:'グレーベージュ', hex:'#a69986'},
      {name:'レッドブラウン', hex:'#755a45'},
    ],
  },
  berezka: {
    // ベリョースカ (白樺) / KLMK オーバーオール、ソ連 1957〜。実物の特徴:
    //   - 2 色のみ。中間色の緑が地 (実測 77%)、その上に淡色の「葉/小枝」状シルエットが散る (23%)。
    //     色で溶け込むのではなく、明色の塊で人型シルエットを破断させる設計 (現行プリセット唯一の明色基調)
    //   - **輪郭が全て水平・垂直の細かい階段でできている**。粗いステンシル版で刷った由来の
    //     直交量子化で、これがベリョースカの視覚的署名。滑らかな曲線輪郭にすると別物に見える
    //   - シルエットは丸い斑ではなく、葉柄から小葉が分かれるような細い分岐形
    // → kind: 'growth' を選ぶ理由: genGrowth は「粗いセル格子でクラスタを成長させ最近傍で実寸に拡大」
    //   するエンジンなので、直交階段が後処理ではなく生成過程そのものから出る (実物のステンシル版と同じ構造)。
    //   クイルト系は不可: 局所形状 = ソース図案なのでパラメータでは分岐形を作れず、かつ 2 値クイルトは
    //   同色どうしの継ぎ目に誤差コストが無くパッチ輪郭が矩形の切断面として残る
    //   (docs/01-tech-verification.md「手法の選び方」)。その矩形が「意図した階段」と見分けられなくなる
    // → ソース図案 (berezkasrc.js) を作らない理由: 参照画像が CC BY-SA 4.0 で、量子化した
    //   インデックスマップを同梱すると share-alike の派生物になる (docs/04-add-preset.md §1、DBDU と同じ判断)。
    //   参照画像は目視比較とパレット実測にのみ使う
    name: 'ベリョースカ風 (KLMK)', kind: 'growth', ref: 'berezka',
    // cell 8: 実物の階段ステップは 785px 幅の参照写真上で 8〜12px。512px・scale 1.0 換算で 5.2〜7.8px。
    //   6 から始めたが --compare で実物より細かく見えたため 8 に上げた
    // growDither 0: 実物の段差は清潔で、境界にディザ的な孤立ピクセルが無い (MARPAT 系との識別点)。
    //   既定 1 を明示的に切る
    cell: 8, growDither: 0,
    // 2 層とも color 1 (淡色) を緑地 (0) から食う。ratio 合計 0.226 = 参照画像の実測面積比。
    //   1 層目 = 主シルエット / 2 層目 = seedNear で 1 層目の縁に連なる小葉
    //   compact 0.5 が分岐形の要: 同色近傍ボーナスを既存プリセット (1.3〜1.5) より大きく下げると
    //   成長前線が固まらず葉柄状に伸びる。0.35 まで下げると motif が繋がって画面を横断する紐になり、
    //   実物の「独立した sprig が散る」構図が壊れる (docs/01-tech-verification.md「手法の選び方」)
    //   stratify 4: growLayer の stratify はスロットをシャッフルして先頭から消費するので、
    //   スロット数 (n²) をクラスタ数 (約 13) に合わせないと「多数から少数を選ぶ」形になり逆に偏る
    layers: [
      {color: 1, ratio: 0.166, eat: [0], min: 0.006, max: 0.020, compact: 0.5, drift: 2.8, jitter: 1.1, wander: 0.65, stratify: 4},
      {color: 1, ratio: 0.060, eat: [0], seedNear: 1, min: 0.003, max: 0.007, compact: 0.7, drift: 2.2, jitter: 1.0, wander: 0.55},
    ],
    // 実測: node tools/extract-palette.mjs refs/private/berezka.jpg 2 --blur=2 --core=3
    // (--blur=2: 布地の織り目を落とさないと k-means が版の色ではなく織りの明暗で切る。
    //  --core=3: 輪郭の混色を除いた領域内部の中央値。--flatten を足しても ±2 で安定)
    colors: [
      {name:'グリーン',   hex:'#5b7457'},
      {name:'ペールグレー', hex:'#b0b4b6'},
    ],
  },
  desert_night: {
    // 米陸軍 デザートナイト迷彩 (Desert Night Camouflage、1980 年代)。暗視装置対策のオーバーガーメント用。実物の特徴:
    //   - 2 色のみ。暗いオリーブの地に明るいカーキの正方形が等間隔の格子状に並ぶ (明色は線ではなく正方形側)
    //   - 格子が丸ごと欠落する不規則な暗斑。1〜2 ピッチの小欠落から 10 ピッチ超まで、縁で正方形が部分的に欠ける
    // → kind: 'grid' (genGrid) を選ぶ理由: 正方形格子 + 欠落という構造は、ブロブ系 (クイルト / 斑点)・
    //   セル成長・平面分割のどれにも無い。均一セル格子なので genGrowth と同じ grid を返して SVG 出力に対応する
    // → ソース図案を作らない理由: 参照が CC BY-SA 4.0 の写真で、量子化マップの同梱は share-alike の派生物になる
    //   (docs/04-add-preset.md §1)。参照は目視比較・寸法実測・パレット実測にのみ使う
    // → Issue の「格子線の間隔・太さを揺らす」は採らない: 参照の格子は等間隔・等幅で、波打ちは布地の歪み
    // リファレンスは refs/private/desert_night.jpg (Wikimedia Commons「Desert Night Camouflage.jpg」6000×4000)
    name: 'デザートナイト迷彩風 (米国)', kind: 'grid', ref: 'desert_night',
    // 寸法は写真を 1500px に縮小し k=2 量子化した明マスクの自己相関で実測、render.mjs --compare と同じ
    // 「4000 → 512 に cover」の 0.128 倍で換算した値:
    //   格子ピッチ 25px (x) / 24px (y) @1500 → 100px @6000 → pitch 12.8
    //   明ラン中央 15px / 暗ラン 10px (÷ピッチ 0.61 / 0.41) → sub 5 / sq 3 (正方形 0.6、線 0.4)
    pitch: 12.8, sub: 5, sq: 3,
    // 暗斑: 全体の明比 0.257 と健在部の明比 0.42 から被覆 ≈ 0.35。うち硬い欠落 (局所密度 < 0.4×健在) 0.15、
    // 残りは正方形が薄く残るゴースト域 → 芯 cover 0.28 + soft 帯 0.1 の正方形単位脱落で明比 ≈ 0.26 に合わせる。
    // size 6 (ピッチ単位): 暗斑の連結成分の等価直径は上位 11.5 / 7.6 / 6.1 / 4.5 ピッチで上位 4 個が面積の半分。
    // oct 4 / gain 0.5 で 1〜2 ピッチの小欠落とギザギザの縁が出る (oct 3 では縁が滑らかすぎ、gain 0.6 超はレース状に崩れる)
    blotch: { size: 6, oct: 4, gain: 0.5, lac: 2, cover: 0.22, soft: 0.06 },
    // 実測: node tools/extract-palette.mjs refs/private/desert_night.jpg 2 --max-edge=1500 --core=2
    colors: [
      {name:'ダークオリーブ', hex:'#383726'},
      {name:'カーキ',         hex:'#887a4e'},
    ],
  },
  flecktarn: {
    // ドイツ連邦軍 フレックターン (1990〜現用)。実物の特徴:
    //   - 5 色。ライトグリーンの地布に、グリーン / レッドブラウン / ダークグリーン / ブラックの
    //     4 版を刷り重ねる。可視面積比の実測は 0.228 / 0.218 / 0.308 / 0.175 / 0.072
    //   - 斑が小さく、**同じ版の斑どうしが接触して融合する**。融合してできた塊の輪郭は円弧の連なりで、
    //     M81 のような枝分かれ・切り合いは無い → gap を負にして斑を重ねるのがフロッグスキン系との違い
    //   - **暗色 (ダークグリーン・ブラック) が低周波で偏在する**。参照スウォッチの左上は暗色でほぼ埋まり、
    //     右下は地色が広く残る。一様配置のままだと遠目に「均一なディザ」になり実物に見えない
    //     → L.clump で 2 つの暗色版に同じ密度場 (field: 0) を共有させ、同じ塊に集める
    //   - **ブラックが 5 版でもっとも強く偏在し、連結成分も最大**。tools/analyze-spots.mjs の
    //     塊り比 (窓 128px) は 地色 38.7 / グリーン 34.6 / レッドブラウン 33.0 / ダークグリーン 42.2 に対し
    //     ブラック 77.7 と突出する。等価半径 p50 も 24.6 で最大。黒を「小さい斑を散らす版」に
    //     すると実物に見えない (この取り違えで一度作り直した。docs/01-tech-verification.md「参照画像とパレット実測」)
    // → kind: 'spots' を選ぶ理由: 輪郭が丸い独立斑の重なりで、クイルト (ソース図案の継ぎ合わせ) の
    //   ように色領域が互いを切り合う構造ではない。genGrowth の直交階段も持たない
    // → ソース図案 (flecktarnsrc.js) を作らない理由: 参照画像が CC BY-SA で、量子化したインデックス
    //   マップを同梱すると share-alike の派生物になる (フロッグスキン / ベリョースカと同じ判断)。
    //   参照画像は目視比較とパレット実測にのみ使う
    name: 'フレックターン風', kind: 'spots', ref: 'flecktarn',
    // r は「512px・scale 1.0」基準の平均半径 px。塊は「大きな斑 1 個」ではなく gap 負の融合で作る
    // (1 個で作ると輪郭が単純な楕円になり、実物の「円弧が連なった凹凸」が出ない)。
    // 下限を 6〜8 まで落としているのは、実物が大きな塊と小さな独立斑を混ぜているため
    // frac は「その版が塗る面積比」(後の版に覆われる分を含む)。参照実測の可視面積比
    // 0.228 / 0.218 / 0.308 / 0.175 / 0.072 に対し、生成結果 (512px・scale 1.0・3 シード平均) は
    // 0.216 / 0.238 / 0.299 / 0.182 / 0.064
    layers: FLECKTARN_LAYERS,
    minFrag: 30,
    // 実測: node tools/extract-palette.mjs refs/private/flecktarn.jpg 5 --core=2
    // (平坦なデジタルスウォッチなので --blur / --flatten は不要。k=6/7 に上げても内部画素を持つ
    //  クラスタは 5 つのままで、版が 5 色であることの確認になる)
    colors: [
      {name:'ライトグリーン',  hex:'#716744'},
      {name:'グリーン',      hex:'#4e4832'},
      {name:'レッドブラウン',  hex:'#5a3f2e'},
      {name:'ダークグリーン',  hex:'#312c28'},
      {name:'ブラック',      hex:'#211d1c'},
    ],
  },
  wuestentarn: {
    // ドイツ連邦軍 ヴュステンターン / 3-Farben-Tarndruck (1993〜)。実物の特徴:
    //   - 3 色。タンの地布に、ダークグリーンとレッドブラウンの 2 版のみ。フレックターンと同じ
    //     「丸い斑の融合」の設計言語だが、版が 2 つに減り地色の残存が 0.50 と倍近い
    //   - **どちらの版も全面に散り、フレックターンの黒のような排他的な塊を作らない**。
    //     tools/analyze-spots.mjs の塊り比 (窓 128px) は タン 24.6 / グリーン 16.4 / ブラウン 23.4 で、
    //     グリーンがむしろ 3 版中もっとも一様。実物布地の写真 (refs/private/wuestentarn.jpg) には
    //     緑が固まって写る一場面があるが、それは大きなリピートの一部で、全体が見える平坦スウォッチで
    //     測ると逆だった。当初この写真だけを見て「緑は塊としてだけ現れる」と読み、緑が中央に 1 個の
    //     島として出る別物を作ってしまった (docs/01-tech-verification.md「計測と指標」)
    //   - 最大の塊を作るのはブラウン。緑ではない
    // → Wikipedia は「Wüstentarn はしばしば誤って Tropentarn と呼ばれる」と注記しており、
    //   参照に使った Commons のスウォッチも "Tropentarn" 名で 3 版しか持たない。本プリセットは
    //   実測した版数 (3) に従って 3-Farben-Tarndruck = ヴュステンターンとして扱う。
    //   5 色の本来のトロペンターンは信頼できる参照が得られていないため別プリセットにしない
    // → ソース図案を作らない理由は flecktarn と同じ (CC BY-SA の派生物を同梱しない)
    name: 'ヴュステンターン風 (3 色デザート)', kind: 'spots', ref: 'wuestentarn',
    // r / frac の根拠は flecktarn と同じ測り方。参照実測の可視面積比 0.529 / 0.209 / 0.262 に対し、
    // 生成結果 (512px・scale 1.0・3 シード平均) は 0.519 / 0.219 / 0.261
    layers: [
      // グリーンは clump なし。3 版でもっとも一様に散る版なので、密度場を掛けると実物から遠ざかる
      {color: 1, frac: 0.26, r: [6, 30], elong: [0.16, 0.46], lobe: [0.12, 0.30], wobble: 0.12, gap: -0.35, over: 0.8},
      // 最大の塊を作るのはブラウン。thr を低く soft を広く取り、間引きではなく緩い濃淡として効かせる
      // (排他ゲートにすると、緑でやったのと同じ「一色だけが島になる」失敗をブラウンで繰り返す)
      {color: 2, frac: 0.27, r: [6, 28], elong: [0.16, 0.46], lobe: [0.12, 0.30], wobble: 0.12, gap: -0.32, over: 0.8,
       clump: {cell: 170, thr: 0.26, soft: 0.40, field: 1}},
    ],
    minFrag: 30,
    // 実測: node tools/extract-palette.mjs refs/private/wuestentarn_swatch.png 5 --core=2
    // (平坦なベクタースウォッチ。k=3 だと中間の輪郭混色クラスタに 1 枠取られてグリーンが落ちるため
    //  k=5 まで上げ、内部画素を持つ 3 クラスタを採る。布地写真 refs/private/wuestentarn.jpg は
    //  照明が青寄りで彩度が失われており、パレット実測には使えない。形状の比較にのみ使う)
    colors: [
      {name:'タン',         hex:'#baaf9d'},
      {name:'ダークグリーン', hex:'#405a35'},
      {name:'レッドブラウン', hex:'#68391e'},
    ],
  },

  /* ---- フレックターン図案の配色替え (5 色のまま。FLECKTARN_LAYERS を共有) ----
     いずれも版の対応は明度順ではなく、ドイツ配色版 (Commons「Belgian Flecktarn.png」= 図案・配色とも
     ドイツ版のまま) との画素単位の交差集計で決めた (一致率 96〜100%)。
     参照スウォッチは同一ベクター図案の色替えなので**色の根拠にしかならない**が、
     形状は flecktarn から共有するのでそれで足りる (docs/01-tech-verification.md「手法の選び方」) */
  tibetarn: {
    // 中国 07 式以前の高原用「Type 03 Plateau」、通称 Tibetarn (2000 年代前半)。実物の特徴:
    //   - ドイツ フレックターンと同一図案の 5 色配色替え。淡いブルーグレーの地に
    //     グレー / ミッドブラウン / オレンジブラウン / ブラック。岩と乾いた土の高原向け
    //   - Wikipedia は「図案はドイツ版と同一だが、中国版は完全な図案の一部だけを使う」と注記する。
    //     手続き生成では「一部だけ」に相当する切り出しは持たない (シードで無限に生成するため)
    name: 'Tibetarn 風 (中国 高原)', kind: 'spots', ref: 'tibetarn',
    layers: FLECKTARN_LAYERS, minFrag: 30,
    // 実測: node tools/extract-palette.mjs refs/private/tibetarn.png 5 --core=2
    colors: [
      {name:'ペールブルーグレー', hex:'#dce4e8'},
      {name:'グレー',           hex:'#a7b3b8'},
      {name:'ミッドブラウン',     hex:'#5a3f2e'},
      {name:'オレンジブラウン',   hex:'#98450e'},
      {name:'ブラック',         hex:'#211d1a'},
    ],
  },
  arid_flecktarn: {
    // Arid Flecktarn (独 Mil-Tec、2013〜)。実物の特徴:
    //   - ドイツ フレックターンと同一図案の 5 色配色替えで、配色を MultiCam 寄りに振ったもの
    //   - **商用製品で、いずれの軍でも制式採用されていない**
    name: 'Arid フレックターン風 (商用)', kind: 'spots', ref: 'arid_flecktarn',
    layers: FLECKTARN_LAYERS, minFrag: 30,
    // 実測: node tools/extract-palette.mjs refs/private/arid_flecktarn.png 5 --core=2
    colors: [
      {name:'ペールサンド',   hex:'#d8d1c0'},
      {name:'カーキ',        hex:'#ae9c70'},
      {name:'ブラウン',      hex:'#6b4935'},
      {name:'ミッドグリーン',  hex:'#486838'},
      {name:'ダークブラウン',  hex:'#3a2112'},
    ],
  },

  /* ---- M/84 系 (フレックターンの 5 版を 3 群に統合した配色替え。M84_REMAP を共有) ----
     デンマークが 1984 年にフレックターン B の斑形状をそのまま採り、色数を 5 → 3 に減らしたもの。
     ロシア Flectar-D と各種の砂漠・雪・市街地版はさらにその配色替えで、いずれも群の切り方は同じ。
     色の対応は明度が反転する場合があるので、参照ごとに交差集計で確かめてある */
  m84: {
    // デンマーク M/84 (1984〜2018、MultiCam ベースの M/11 に置き換え)。実物の特徴:
    //   - 3 色。ミッドオリーブが最大面積 (0.52) で、ライトグリーン (0.27) とブラック (0.21)
    //   - フレックターンと同じ「丸い小斑の融合」だが、5 版が 3 群にまとまる分だけ
    //     ひとつの色の連結塊が大きく見える。斑そのものの寸法は変えていない
    //   - **ドイツ版の地色が黒に、暗色 2 版がライトグリーンになる**。明度の割り当てが反転する
    name: 'M/84 風 (デンマーク)', kind: 'spots', ref: 'm84',
    layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
    // 実測: node tools/extract-palette.mjs refs/private/m84.jpeg 3 --core=2
    // (参照 2 枚が独立に一致する: Skjoldbro のスウォッチ #99c24d/#4f7420/#24201b と、
    //  M/84 記事自身のスウォッチ #9ac34f/#4f7420/#171d1d)
    colors: [
      {name:'ブラック',      hex:'#231e1a'},
      {name:'ミッドオリーブ', hex:'#4e741f'},
      {name:'ライトグリーン', hex:'#9bc44f'},
    ],
  },
  m01dk: {
    // デンマーク M/01 デザート (2001〜)。M/84 の砂漠配色
    name: 'M/01 デザート風 (デンマーク)', kind: 'spots', ref: 'm01dk',
    layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
    // 実測: node tools/extract-palette.mjs refs/private/m01dk.jpeg 3 --core=2
    colors: [
      {name:'オリーブグリーン', hex:'#415a35'},
      {name:'タン',           hex:'#baaf9d'},
      {name:'レッドブラウン',   hex:'#8d452d'},
    ],
  },
  t99dk: {
    // デンマーク T/99 デザート試験型 (1999)。M/01 の前段で、より淡い
    name: 'T/99 デザート風 (デンマーク)', kind: 'spots', ref: 't99dk',
    layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
    // 実測: node tools/extract-palette.mjs refs/private/t99dk.jpg 3 --core=2
    colors: [
      {name:'セージグリーン', hex:'#627864'},
      {name:'オフホワイト',   hex:'#e5e4e0'},
      {name:'ピンクブラウン', hex:'#c48c72'},
    ],
  },
  flectar_d: {
    // ロシア Flectar-D / Sever (2006〜)。M/84 とほぼ同一図案でタン寄りの明色地
    name: 'Flectar-D 風 (ロシア)', kind: 'spots', ref: 'flectar_d',
    layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
    // 実測: node tools/extract-palette.mjs refs/private/flectar_d.png 3 --core=2
    colors: [
      {name:'ブラック',        hex:'#231e1b'},
      {name:'ミッドグリーン',   hex:'#5c843e'},
      {name:'ペールイエロー',   hex:'#e2e8ba'},
    ],
  },
  schneetarn: {
    // Schneetarn (独 TacGear の商用スノー迷彩。仏 13e RDP が雪中で使用)。M/84 派生の白地配色
    name: 'Schneetarn 風 (スノー)', kind: 'spots', ref: 'schneetarn',
    layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
    // 実測: node tools/extract-palette.mjs refs/private/schneetarn.jpg 3 --core=2
    colors: [
      {name:'ブラック',        hex:'#231e1b'},
      {name:'ホワイト',        hex:'#fefefe'},
      {name:'ダークオリーブ',   hex:'#405a35'},
    ],
  },
  m84urban: {
    // M/84 アーバン (商用配色)。無彩色 3 段で、寒色にも暖色にも寄せていない
    name: 'M/84 アーバン風', kind: 'spots', ref: 'm84urban',
    layers: FLECKTARN_LAYERS, remap: M84_REMAP, minFrag: 30,
    // 実測: node tools/extract-palette.mjs refs/private/m84urban.jpg 3 --core=2
    colors: [
      {name:'ペールグレー',   hex:'#cac1b2'},
      {name:'ミッドグレー',   hex:'#817873'},
      {name:'ブラック',      hex:'#211d1a'},
    ],
  },

  /* ---- フィンランド M05 (2005〜)。点描様式の斑点配置 ---- */
  m05: {
    // フィンランド国防軍 M05 森林型。実物の特徴:
    //   - 4 色。カーキの地布に、グリーン / ライトグリーン / チャコールグレーの 3 版。
    //     **面積比は Commons の登録図面スキャン (refs/private/m05.jpg) と量産布地で違う**: スキャンは
    //     カーキ 0.363 / ライトグリーン 0.098 / グリーン 0.255 / チャコール 0.284 だが、実物布地の写真
    //     (refs/private/m05_extra/ の joint-forces.com スタジオ接写・camopedia スウォッチ、--flatten で量子化) は
    //     グリーンが最大 (0.35〜0.45) でカーキ 0.18〜0.25、チャコールは 0.18〜0.19 と小さい。
    //     生成は量産布地側に合わせる (スキャンは形状・ドット格子の根拠にのみ使う)
    //   - **輪郭が六方格子上の円形ドットの集合で階段化する** (点描)。境界画素の自己相関で格子ベクトル
    //     (0,8)・(±7,±4)・2 次 (14,0) [画像原寸 px] を実測し、ピッチ ≈ 8px の正三角格子、ドット直径 ≈ 10〜11px。
    //     ピクセル系 (genGrowth の直交階段) ともブロブ系 (滑らかな輪郭) とも違う識別点で、これが無いと
    //     M05 に見えない → P.dots (applyDots) で層スタンプ後に格子ドットで描き直す
    //   - チャコールグレーは中サイズの斑としてグリーン域の中とカーキとの境目に散り、巨大な塊は作らない。
    //     グリーンと同じ密度場 (field 共有) で thr を高く取り、グリーンの濃い所に乗せる
    //   - ライトグリーンも一様に散らず固まる (参照の塊り比 窓 128px: ライトグリーン 59.3 / 地 47.9 /
    //     グリーン 53.1 / チャコールグレー 61.4)。独立した密度場 (field: 1) で偏在させる
    //   - 斑は融合して枝のある塊になり、孤立した 1〜3 ドットの小片も散る → gap 負 + r の下限を 1 ドット強に
    // → 参照はパブリックドメイン (Commons、Pekka Vilhunen) だが、実物図案の複製ではなく特徴の再現に
    //   とどめる方針 (docs/04-add-preset.md §1 商標・意匠) に従い、ソース図案は作らず手続き生成する
    name: 'M05 風 (フィンランド 森林型)', kind: 'spots', ref: 'm05',
    // r は「512px・scale 1.0」基準の平均半径 px。frac は「その版が塗る面積比」(後の版に覆われる分を含む)。
    // 可視面積比のターゲットは量産布地 カーキ 0.25 / ライトグリーン 0.12 / グリーン 0.45 / チャコール 0.18。
    // 生成結果 (512px・scale 1.0・3 シード平均) は 0.285 / 0.127 / 0.387 / 0.201。
    // tools/analyze-spots.mjs の塊り比 (窓 128px) はチャコールが 4 版中最大 (実物写真でも同じ順位)
    layers: [
      // グリーンは実物では最大面積の版で、地色 (カーキ) より広い。最初に刷り、チャコールグレーと同じ
      // 密度場で thr を低く取る → チャコールグレーの斑はグリーンの中とカーキとの境目に乗る
      {color: 2, frac: 0.60, r: [8, 34], elong: [0.22, 0.55], lobe: [0.12, 0.32], wobble: 0.12, gap: -0.40, over: 0.8,
       clump: {cell: 200, thr: 0.20, soft: 0.36, field: 0}},
      // ライトグリーンはグリーンの上に乗る小〜中の斑 (実物写真ではグリーン域の中に点々と現れる)
      {color: 1, frac: 0.13, r: [6, 22], elong: [0.22, 0.55], lobe: [0.12, 0.32], wobble: 0.12, gap: -0.30, over: 0.8,
       clump: {cell: 200, thr: 0.40, soft: 0.30, field: 1}},
      // チャコールグレーは中サイズの斑が散る版で、巨大な塊は作らない (実物写真の可視面積 0.18〜0.19)
      {color: 3, frac: 0.19, r: [6, 24], elong: [0.22, 0.55], lobe: [0.12, 0.32], wobble: 0.12, gap: -0.36, over: 0.8,
       clump: {cell: 200, thr: 0.40, soft: 0.28, field: 0}},
    ],
    // 格子ピッチ 6.6 = 参照 2 枚のピッチ (8〜8.5px) を render.mjs --compare の cover 縮小率 (0.766 / 0.813) で
    // 512px 基準に換算した値。r 0.65 はドット直径 10〜11px ÷ ピッチ 8px の半分
    dots: {pitch: 6.6, r: 0.65},
    // 円板化で削られた孤立ドット (10〜15px²) だけ併合し、1 ドット (≈ 55px²) は残す
    minFrag: 12,
    // 実測: node tools/extract-palette.mjs refs/private/m05.jpg 4 --core=2 --max-edge=918 --blur=1.5
    // (布地の写真。織り目を --blur で落とす。k=6 に上げても増えるのはカーキの明部 / 暗部で、版は 4 のまま)
    // 最暗版 (チャコールグレー) だけは Commons スキャンの値 #273126 (H 115、緑寄り) を採らない。
    // 同スキャンは意匠登録図面の Uncalibrated 画像で、実物布地の写真では最暗版はほぼ黒に見え、
    // 色相はわずかに寒色 (日光下 #43444e / #40444e、スタジオ #2d2527)。→ 明度は他 3 色と同じスキャン基準
    // (V 43)、彩度は 0.12 に抑えた近黒のグレーにする (青みを残しすぎるとネイビーに見える)
    colors: [
      {name:'カーキ',        hex:'#635a29'},
      {name:'ライトグリーン', hex:'#586916'},
      {name:'グリーン',      hex:'#313d11'},
      {name:'チャコールグレー', hex:'#26262b'},
    ],
  },
  m05_snow: {
    // M05 雪型。森林型と同じ点描様式・同じ格子ピッチで、白地にダークグレー 1 版だけを刷る。
    //   - 参照 (refs/private/m05_snow.jpg) は k=4 で量子化しても中間グレーの内部画素が 0 で、版は 1 つ。
    //     Issue #60 の「白 / ライトグレー / ダークグレー」は参照と食い違うため実測の 2 色にした
    //   - 森林型の layers を remap で 2 色に写す案は面積比が合わない ([0,0,0,1] → グレー 0.30、[0,0,1,1] → 0.56。
    //     参照 0.364) うえ、塊り比も森林型のチャコールグレー (61.9) を引き継いで参照 (47.4) より強く偏る
    //     → 別 layers にして frac と clump を参照に合わせた。dots・r の分布は森林型と共有する
    name: 'M05 風 (フィンランド 雪型)', kind: 'spots', ref: 'm05_snow',
    layers: [
      {color: 1, frac: 0.37, r: [7, 38], elong: [0.22, 0.55], lobe: [0.12, 0.32], wobble: 0.12, gap: -0.42, over: 0.8,
       clump: {cell: 200, thr: 0.30, soft: 0.34, field: 0}},
    ],
    dots: {pitch: 6.6, r: 0.65},
    minFrag: 12,
    // 実測: node tools/extract-palette.mjs refs/private/m05_snow.jpg 2 --core=2 --max-edge=913 --blur=1.5
    colors: [
      {name:'ホワイト',    hex:'#fcfeec'},
      {name:'ダークグレー', hex:'#585b53'},
    ],
  },
  // マルチカム風 (Crye Precision MultiCam)。図案の複製ではなく特徴の手続き再現 (ソースマップは作らない)。
  // 寸法は du (512px・scale 1.0 で 1024 du 四方)。参照の布 (幅およそ 45cm) の 1200px 換算と同じ縮尺
  multicam: {
    name:'マルチカム風', kind:'layered', ref:'multicam',
    // 参照 (ripstop の正面写真) は紫かぶりとフラッシュの黒浮きがあり、そのまま k-means すると全色が灰紫になる。
    // 版ごとの平坦部の中央値を取り、焦茶とクリームを基準にチャンネル別の一次補正
    // (R*1.408-67.2, G*1.25-39.5, B*1.115-46.4) を掛けた値。係数は焦茶 rgb(101,82,90) → #4b3f36、
    // クリーム rgb(199,198,212) → #d5d0be の 2 点で決まる。この 2 色は実測ではなく判断値で、白いシーツの写った別写真と
    // 米陸軍 MultiCam 旗の色を参考にした。緑は補正後も青緑に残るため、別写真の実測値 rgb(105,111,93) と平均した
    colors:[
      {name:'オリーブ', hex:'#93906d'}, {name:'ブラウン', hex:'#827259'}, {name:'ペールグリーン', hex:'#abb095'},
      {name:'タン', hex:'#c3b39d'}, {name:'ダークグリーン', hex:'#647a61'}, {name:'ダークブラウン', hex:'#4b3f36'},
      {name:'クリーム', hex:'#d5d0be'}],
    // 地 (index 0 のオリーブの上に、下から順に重ねる)。
    // zone: 共有の大きな場との相関 (茶は正、淡色・緑は負 → 茶の広い面と淡色の広い面に分かれる)
    // soft: [硬→軟の切替域, 溶け幅]。同じ輪郭が片側はくっきり、片側は溶ける実物の縁を作る
    // ramp: 面の中での color → to の移り変わり [開始, 終了, 最大比]
    patches:[
      {color:1, size:[420,200], cover:.46, zone:1.5,  rough:.55, soft:[-.05,.35,90],  to:3, tone:1, ramp:[.22,.6,.5]},
      {color:2, size:[420,190], cover:.20, zone:-1.3, soft:[-.25,.15,110], to:0, tone:0, ramp:[.1,.5,.5]},
      {color:0, size:[230,95],  cover:.07, zone:0,    rough:.6,  soft:[.15,.45,30],   to:2, tone:1, ramp:[.1,.5,.6]},
      {color:3, size:[300,120], cover:.14, zone:-1.1, rough:.55, soft:[.05,.4,60],    to:2, tone:0, ramp:[.05,.45,.7]},
      // 緑の斑は輪郭が硬いまま中身がオリーブへ抜ける。マルチカムで最も目立つ階調
      {color:4, size:[360,170], cover:.23, zone:-.5,  rough:.55, soft:[.2,.5,40],     to:0, tone:0, ramp:[-.12,.3,.85]},
    ],
    // 図形 (下から順)。n: 1024 du 四方あたりの個数、gap: 望ましい間隔、clump: 粗密への追従、ripple: 輪郭の揺れ
    marks:[
      {color:3, to:2, tone:0, ramp:[0,.4,.7], ripple:9, draw:[{ink:'brush', n:8, len:[45,110], r:[8,15], slope:[-.5,.5], gap:160}]},
      {color:1, ripple:9, draw:[{ink:'dot', n:4, r:[6,11], gap:160}, {ink:'leaf', n:5, len:[40,100], r:[7,12], gap:160}]},
      // オリーブの茎は茶の面を縦に割り、クリームの点が沿って並ぶ
      {color:0, to:2, tone:1, ramp:[0,.5,.4], ripple:2, draw:[{ink:'stalk', n:4.5, len:[150,270], r:[8,14], gap:300, onBrown:true, beaded:true}]},
      {color:0, to:2, tone:1, ramp:[0,.5,.4], ripple:5, draw:[{ink:'leaf', n:14, len:[50,140], r:[7,13], gap:160, onBrown:true}]},
      {color:4, to:0, tone:0, ramp:[0,.5,.5], ripple:1.5, draw:[{ink:'stalk', n:5, len:[130,240], r:[6,9], gap:300}]},
      {color:4, to:0, tone:0, ramp:[0,.5,.5], ripple:5, draw:[{ink:'leaf', n:13, len:[45,120], r:[7,13], gap:160}]},
      {color:5, ripple:8, draw:[
        {ink:'brush', n:7, len:[160,260], r:[15,21], branch:.45, steep:true, gap:290, clump:1.1},
        {ink:'brush', n:12, len:[65,130], r:[12,18], gap:180, clump:1.1},
        {ink:'row', n:3, r:[9,18], gap:150, clump:1.1},
        {ink:'dot', n:7, r:[8,16], gap:110, clump:1.1}]},
      {color:6, ripple:8, avoid:6, beads:{r:[9,16]}, draw:[
        {ink:'brush', n:2.3, len:[200,300], r:[21,30], branch:1.5, bow:.13, lobes:1.6, gap:480},
        {ink:'brush', n:5, len:[70,130], r:[15,22], branch:.3, slope:[-.2,.45], lobes:1.3, gap:240, clump:.9},
        {ink:'dot', n:9, r:[10,17], gap:120, clump:.9}]},
    ],
  },
  // OCP 風 (Scorpion W2、米陸軍 2015〜)。マルチカムの兄弟図案で、縦の茎を持たず、階調が布を貫く縞になる。
  // 緑の面は縦縞 (オリーブ↔緑)、茶の面は横縞 (茶↔セージ) に移り、2 方向の階調が硬い輪郭で切り替わるのが識別点。
  // 寸法は du で、縦リピート 25.25in ≒ 1710 du の実寸合わせ (1 du = 0.375mm)。縞の周期・版の面積比・斑の寸法は
  // Commons の全幅スウォッチの実測。このスウォッチは横に約 1.37 倍伸びた画像なので、布写真と重ねて縦横比を戻した
  ocp: {
    name:'OCP 風 (スコーピオン W2)', kind:'layered', ref:'ocp',
    // 布の写真 2 枚 (Commons「OCP Pattern (SECAF visit (cropped)).jpeg」「OCP SW2.jpg」) の、階調の途中を除いた
    // 平坦部の中央値の平均。後者は黒浮きがあるため、焦茶とクリームの 2 点で前者に合わせてから平均した。
    // 全幅スウォッチは配色が様式化されていてセージの版を欠くので、色には使わない
    colors:[
      {name:'オリーブ', hex:'#99946f'}, {name:'ブラウン', hex:'#775944'}, {name:'ライトセージ', hex:'#aca996'},
      {name:'タン', hex:'#c6b4a2'}, {name:'ダークグリーン', hex:'#5b644b'}, {name:'バークブラウン', hex:'#342b2c'},
      {name:'ダーククリーム', hex:'#c0baad'}],
    // 縞。len: 間隔、sway: [うねりの波長, 蛇行の強さ, 所々で弱める強さ]。tone 2 から順にこの縞を指す
    bands:[
      {axis:'x', len:900, sway:[1500,.45,1.8]},
      {axis:'x', len:620, sway:[1300,.45,1.8]},
      {axis:'y', len:860, sway:[1700,.35,1.5]},
      {axis:'y', len:480, sway:[1300,.35,1.5]},
    ],
    // 細かい輪郭 (oct / round) と横向きのほつれ (comb: [ずらし幅, 横, 縦の波長])。warp を小さくしマーブル状の巻きを避ける
    oct:6, round:3, warp:[34,26],
    comb:[70,110,24],
    base:{to:4, tone:2, ramp:[.45,.75,1]},
    // 下から: 緑 / 茶 (→セージ) / タン (→茶、淡い帯に寄せる) / 茶の欠片 / オリーブの欠片 / 緑の欠片。
    // 同じ系統を別の縞で 2 度重ね、階調どうしが硬い縁で隣り合う所を作る
    patches:[
      {color:4, size:[330,200], cover:.27, zone:0, rough:.64, to:0, tone:3, ramp:[.55,.9,1]},
      {color:1, size:[420,190], cover:.46, zone:.7, rough:.64, to:2, tone:4, ramp:[.5,.85,1]},
      {color:3, size:[230,95],  cover:.12, zone:.4, rough:.66, band:[2,.6], to:1, tone:5, ramp:[.3,.8,.9]},
      {color:1, size:[180,80],  cover:.05, zone:0, rough:.66, to:2, tone:5, ramp:[.5,.9,.8]},
      {color:0, size:[170,80],  cover:.09, zone:0, rough:.66, to:4, tone:2, ramp:[.6,.95,.8]},
      {color:4, size:[170,80],  cover:.09, zone:0, rough:.66, to:0, tone:3, ramp:[.5,.9,1]},
    ],
    rippleSize:[36,26],
    // 焦茶とクリームは短い太筆を段違いに積んだ塊 + 散る点。同じ粗密の場に寄せ、2 色が近くに集まる
    marks:[
      {color:5, ripple:10, draw:[
        {ink:'clod', n:5, k:[1,3], len:[70,135], r:[16,26], sat:[1,5], gap:290, clump:1.7},
        {ink:'clod', n:14, k:[1,2], len:[36,80], r:[11,19], sat:[0,3], gap:150, clump:1.7},
        {ink:'dot', n:9, r:[6,11], gap:80, clump:2}]},
      {color:6, ripple:10, avoid:0, draw:[
        {ink:'clod', n:3.8, k:[2,3], len:[85,150], r:[18,28], sat:[1,5], gap:380, clump:1.7},
        {ink:'clod', n:7, k:[1,2], len:[38,85], r:[13,20], sat:[1,3], gap:190, clump:1.7},
        {ink:'dot', n:8, r:[6,11], gap:80, clump:2}]},
    ],
  },
  // MTP 風 (英軍、2010 年〜)。配色と溶ける階調はマルチカム系だが、形は DPM の筆の運び。識別点:
  //   - 弓なりに払った筆 (sweep) が全版にわたって斜めに重なる。先は細い舌、根元から指が分かれる。マルチカムの縦の茎と横長の斑は無い
  //   - 焦茶とクリームは Y 字・枝状の筆に短い筆と丸い点が混じる
  //   - 輪郭の片側だけが細かい鋸歯と粒に崩れる (dry)。DPM の刷毛目と同じ縁
  //   - 階調はほぼカーキ↔グリーンの間だけに出る
  // 寸法は du。戦闘服の胸ポケットの幅を約 17cm と見た概算と、筆の長さの目視比較で 1024 du ≒ 38cm に置いた。
  // 実物の図案は同梱していない (すべて手続き生成)。PD の筆図案 (dpmsrc) を流用しないのは、階調を持てない 4 値のため
  mtp: {
    name:'MTP 風 (英国)', kind:'layered', ref:'mtp',
    // 測り方: 写真 3 枚の 5 か所で、版ごとに日の当たった平坦な布だけを矩形で選び、RGB の中央値を採る (矩形が 2 つなら平均)。
    // 写真はカラーライブラリの source の 3 枚で、A = Houghton (幅 1920px 版)、B = 布の接写 (原寸)、C = Dainton (幅 1920px 版)。
    // 露出は、焦茶とクリームが 5 か所の平均に一致するようチャンネル別の一次式で揃え、版ごとに平均した。
    // B のグリーンは青緑に寄るので使わない。A の 3 か所目と B にはタンの平坦部が無い。矩形は x,y,幅,高さ。
    //   焦茶: A 1480,1065,40,25+1330,1168,60,14 6d524b / A 1220,2330,40,22+1165,2488,60,18 684b44 / A 715,1720,60,20+730,1905,20,40 644b40 / B 600,1190,250,80+2150,1750,250,70 3c3532 / C 1150,1635,60,22 4f4135
    //   クリーム: A 1340,1048,90,30 eeeec8 / A 1385,2355,28,12+1190,2602,50,14 e1ddb4 / A 755,1628,30,14+785,1592,30,12 f0f0c8 / B 760,750,150,100 f2f3e5 / C 940,1852,180,22 e2e0c5
    //   ブラウン: A 1320,1110,60,20 ad9176 / A 1385,2560,40,35 ac9173 / A 718,1585,42,18+825,1800,30,25 9c8168 / B 2400,1150,400,100+3500,1800,300,120 967d66 / C 680,1795,60,28 7d6d4d
    //   カーキ: A 1195,1315,80,22+1275,1490,40,40 cbc288 / A 1450,2480,22,18+1475,2620,40,18 b0a46d / A 580,1430,45,45+745,1815,60,14 bab07a / B 1600,1180,350,90+3400,1450,250,150 c4bc92 / C 940,1770,120,30 aca879
    //   グリーン: A 1140,1580,60,35+1335,1630,45,20 96986a / A 1260,2365,60,28 848457 / A 705,1512,40,10+760,1790,40,12 8c8c60 / C 820,1620,100,45 6a754e
    //   タン: A 1165,1755,35,30 e5d4b2 / A 1235,2408,45,12+1240,2573,40,8 cdb896 / C 910,1550,70,18 c5b9a5
    // 色数は実測で 6。文献の「7 色」はマルチカムの色数で、MTP について挙げた一次資料は無い
    colors:[
      {name:'ブラウン', hex:'#9b8368'}, {name:'カーキ', hex:'#bab27e'}, {name:'グリーン', hex:'#7f865b'},
      {name:'タン', hex:'#d6c5ab'}, {name:'ダークブラウン', hex:'#5a463e'}, {name:'クリーム', hex:'#eae9c9'}],
    base:{to:3, tone:1, ramp:[.15,.6,.35]},
    // 茶の地に大きなカーキの面を敷き、その上へ緑・カーキ・茶の筆を重ねて、面の縁を舌と草の束に変える
    patches:[
      {color:1, size:[420,260], cover:.44, zone:-1, rough:.35, to:2, tone:0, ramp:[-.12,.35,1]},
    ],
    marks:[
      {color:3, ripple:5, dry:7, draw:[{ink:'sweep', n:8, len:[130,280], r:[24,42], angle:[-.8,.5], fork:1.2, gap:330}]},
      {color:2, ripple:4, to:1, tone:1, ramp:[-.1,.45,1], dry:7, draw:[
        {ink:'sweep', n:7, len:[240,460], r:[30,52], angle:[-.8,.4], fork:1.6, spread:1, gap:330},
        {ink:'sweep', n:15, len:[90,200], r:[9,16], angle:[-1.2,.5], fork:.4, gap:170}]},
      {color:1, ripple:4, to:2, tone:0, ramp:[0,.5,1], dry:7, draw:[
        {ink:'sweep', n:8, len:[220,420], r:[26,46], angle:[-.8,.4], fork:1.8, spread:1, gap:330},
        {ink:'sweep', n:18, len:[90,220], r:[9,17], angle:[-1.2,.5], fork:.5, gap:170}]},
      {color:0, ripple:4, to:3, tone:1, ramp:[0,.5,.6], dry:7, draw:[
        {ink:'sweep', n:4, len:[180,320], r:[16,30], angle:[-.8,.4], fork:1.2, gap:330},
        {ink:'sweep', n:9, len:[70,150], r:[7,12], angle:[-.9,.5], gap:170}]},
      {color:4, ripple:5, dry:7, draw:[
        {ink:'sweep', n:8, len:[170,290], r:[14,22], angle:[-.6,.35], fork:1.7, wave:.6, gap:290, clump:.8},
        {ink:'sweep', n:4, len:[100,180], r:[10,15], angle:[-1.7,-1], fork:1, wave:.4, gap:290},
        {ink:'sweep', n:17, len:[50,120], r:[10,16], angle:[-.6,.5], fork:.6, wave:.4, gap:160, clump:.8},
        {ink:'dot', n:9, r:[8,14], gap:110}]},
      {color:5, ripple:5, dry:6, avoid:4, draw:[
        {ink:'sweep', n:6.5, len:[170,280], r:[13,20], angle:[-.55,.3], fork:2, wave:.6, gap:320, clump:.8},
        {ink:'sweep', n:10, len:[50,120], r:[9,15], angle:[-.8,.5], fork:.6, wave:.4, gap:190, clump:.8},
        {ink:'dot', n:16, r:[7,13], gap:100}]},
    ],
  },
  // テロ・ミメティコ風 (イタリア M1929)。階調の無い 3 色で、輪郭が滑らかな大きい塊が右上がりに流れる。
  // 識別点: 枝先・舌先が丸く、M81 のような細かいギザギザが無い / 緑の大面積へ茶の細い腕が伸びる /
  // サンドは大きな島としてほぼ茶の側に乗る。寸法は du で、参照 1 辺 (1000px) = 約 700 du (画面に約 1.5 倍の範囲) に合わせた
  telo_mimetico: {
    name:'テロ・ミメティコ風 (イタリア)', kind:'layered', ref:'telo_mimetico',
    // 実測: node tools/extract-palette.mjs refs/private/telo_mimetico.jpg 3 --core --max-edge=1000
    // 参照は戦時型の布から描き起こした平塗りのスウォッチ。面積比は茶 0.37 / 緑 0.50 / サンド 0.13
    colors:[{name:'ブラウン', hex:'#7d5a46'}, {name:'グリーン', hex:'#8d8970'}, {name:'サンド', hex:'#9c8448'}],
    flat:true, minFrag:900,
    patches:[],
    // 茶の地に緑とサンドを置き、最後に茶の腕を刷る。緑とサンドを同じ茶の上で互いに避けさせると、
    // 「サンドの島を茶が囲む」配置になる。cover は後の版に覆われる分を含む
    marks:[
      {color:1, ripple:3, round:16, cover:.61, draw:[
        {ink:'brush', n:2.8, len:[560,860], r:[70,110], slope:[-.4,-.1], branch:1, lobes:.5, gap:480},
        {ink:'brush', n:1.4, len:[260,420], r:[34,56], slope:[-.5,-.1], lobes:.5, gap:330}]},
      {color:2, ripple:3, round:10, cover:.135, avoid:0, draw:[
        {ink:'brush', n:3.5, len:[240,360], r:[50,70], slope:[-.5,-.05], lobes:.45, gap:460}]},
      {color:0, ripple:3, round:10, cover:.13, avoid:1, draw:[
        {ink:'brush', n:3.6, len:[280,480], r:[19,40], slope:[-.6,-.1], branch:.9, lobes:.4, gap:480}]},
    ],
  },
  jasdf_digital: {
    // 航空自衛隊のデジタル迷彩。5 色のピクセル迷彩。
    // 実物の特徴 (refs/private/jasdf_digital.jpg = 布地の写真 600x600。皺の陰影を推定して除き、中央の透かしを外して実測):
    //   - 面積比 ライトグレー 51 / ブルーグレー 21 / グレー 18 / レッドブラウン 6 / ブラウンブラック 3%。
    //     明るい灰の地が画面全体で 1 つに繋がり、残り 4 版が載る → 地を index 0 に置く
    //   - ブルーグレーとグレーは 10〜100 セルの塊が密に並び、互いにも接する (境界の約 1/4)。画面を覆う塊は無い
    //     → グレー → ブルーグレーの順に大・中の 2 粒度で刷り、後のブルーグレーだけグレーも食う。stratify で偏りを抑える
    //   - この 2 版の輪郭は、段は 1 セルでも形は 2 セル以上の太さの角片でできていて、内側に針穴がほとんど無い
    //     → brush: 2。1 セルずつ育てると同じ凹凸の深さで 1 セルの穴と毛羽が並び、布より細かく見える
    //   - レッドブラウンとブラウンブラックは少数のまとまった塊 (大きいもので 40〜100 セル) で、下の 3 版のどれにも載るが、
    //     互いには一度も触れない → 最後の版として eat: [0,1,2] で刷り、rim で互いを 2〜3 セル離す
    //   - 地には 1〜5 セルの欠片と 1 セルの点が散る。輪郭は 1 セル単位で硬いので growDither は 0
    //   - 写真の幅 600px に 91 セル (1 セル = 6.6px) → cell 6 で 512px に 85 セル。min / max の 0.00014 が 1 セルに当たる
    name: '空自デジタル迷彩 (航空自衛隊)', kind: 'growth', ref: 'jasdf_digital',
    cell: 6, growDither: 0, sizeByWidth: true,
    layers: [
      {color: 2, ratio: 0.122, eat: [0], brush: 2, min: 0.007, max: 0.015, compact: 0.3, drift: 1.4, jitter: 1.2, wander: 0.7, stratify: 4},
      {color: 1, ratio: 0.102, eat: [0,2], brush: 2, min: 0.004, max: 0.0105, compact: 0.3, drift: 1.4, jitter: 1.2, wander: 0.7, stratify: 4},
      {color: 2, ratio: 0.106, eat: [0], brush: 2, min: 0.0012, max: 0.005, compact: 0, drift: 1.4, jitter: 1.2, wander: 0.7, stratify: 6},
      {color: 1, ratio: 0.112, eat: [0,2], brush: 2, min: 0.0008, max: 0.004, compact: 0, drift: 1.4, jitter: 1.2, wander: 0.7, stratify: 8},
      {color: 3, ratio: 0.050, eat: [0,1,2], rim: 3, min: 0.006, max: 0.012, compact: 0.8, drift: 1.2, jitter: 1.0, wander: 0.7, stratify: 3},
      {color: 4, ratio: 0.026, eat: [0,1,2], rim: 3, min: 0.005, max: 0.0077, compact: 0.7, drift: 1.2, jitter: 1.0, wander: 0.7, stratify: 3},
      {color: 3, ratio: 0.013, eat: [0,1,2], rim: 2, min: 0.0004, max: 0.0025, compact: 0.8, drift: 1.4, jitter: 1.0},
      {color: 4, ratio: 0.006, eat: [0,1,2], rim: 2, min: 0.0012, max: 0.003, compact: 1.0, drift: 1.2, jitter: 1.0},
      {color: 1, ratio: 0.010, eat: [0], min: 0.00025, max: 0.0007, compact: 1.0, drift: 1.0, jitter: 1.3},
      {color: 2, ratio: 0.010, eat: [0], min: 0.00025, max: 0.0007, compact: 1.0, drift: 1.0, jitter: 1.3},
      {color: 1, ratio: 0.0035, eat: [0], rim: 1, min: 0.0001, max: 0.0001},
      {color: 2, ratio: 0.0025, eat: [0], rim: 1, min: 0.0001, max: 0.0001},
    ],
    // 実測: 参照から透かしの帯 (y 280〜332) を切り落として上下をつなぎ、
    //   node tools/extract-palette.mjs <切り落とした画像> 5 --core --median=5 --chroma=5 --max-edge=600
    // 切り落とさないと透かしの黄色が 1 クラスタを占める。--chroma が 5 より弱いと皺の陰影で地が 2 つに割れ、
    // 3% のブラウンブラックが出ない
    colors: [
      {name:'ライトグレー',     hex:'#959294'},
      {name:'ブルーグレー',     hex:'#40505b'},
      {name:'グレー',         hex:'#636069'},
      {name:'レッドブラウン',   hex:'#654438'},
      {name:'ブラウンブラック', hex:'#362c31'},
    ],
  },
  erbsentarn57: {
    // オーストリア連邦軍 Kampfanzug 57 の初版 (1957〜)。実物の特徴:
    //   - 滑らかでやや横長の楕円斑。単独の楕円と、2〜3 個が浅いくびれで溶け合った塊が混ざる → lobes
    //   - 斑どうしの重なりに、どちらの版とも違う濃さが見える → overprint。色を独立させるので配色を変えても残る
    //   - 暗い楕円を緑が輪のように囲む箇所が点在する → 一部の斑だけの halo (p)
    // 参照は CC BY-SA と権利不明の画像なので、ソース図案は作らず目視比較とパレット実測にだけ使う
    name: 'エルプセンタルン M57 風 (オーストリア)', kind: 'spots', ref: 'erbsentarn57',
    // r は「512px・scale 1.0」基準。参照 (500px 幅) を 512px に揃えた塊の等価半径の中央値は 23〜33px。
    // frac は後の版に覆われる分を含む。参照の可視面積比 (重なりは近い版に算入) は
    // 地 0.26 / 緑 0.18 / グレーグリーン 0.19 / 藤色 0.13 / えび茶 0.24
    // clump は使わない: 参照 1 枚では地が偏って見えるが、広く写る布では一様で、掛けると大きな空白ができる
    layers: [
      {color: 2, frac: 0.265, r: [23, 40], elong: [0.08, 0.28], lobe: [0.02, 0.10], wobble: 0.04, gap: -0.1, over: 0.6, orient: 0, orientJitter: 0.7,
       lobes: {n: [0, 1], r: [0.5, 0.85]}},
      {color: 1, frac: 0.215, r: [24, 42], elong: [0.12, 0.34], lobe: [0.02, 0.10], wobble: 0.04, gap: 0, over: 0.6, orient: 0, orientJitter: 0.6,
       lobes: {n: [0, 1], r: [0.5, 0.8]}},
      {color: 3, frac: 0.16, r: [22, 36], elong: [0.08, 0.28], lobe: [0.02, 0.10], wobble: 0.04, gap: 0.1, over: 0.6, orient: 0, orientJitter: 0.7,
       lobes: {n: [-1, 2], r: [0.45, 0.8]}},
      {color: 4, frac: 0.24, r: [21, 34], elong: [0.08, 0.30], lobe: [0.02, 0.10], wobble: 0.04, gap: 0, over: 0.6, orient: 0, orientJitter: 0.7,
       lobes: {n: [-1, 2], r: [0.5, 0.9]}, halo: {color: 1, grow: 0.8, p: 0.07}},
    ],
    // [版, 版, 重なりの色]
    overprint: [[1, 2, 5], [3, 4, 6]],
    minFrag: 60,
    // 実測: node tools/extract-palette.mjs refs/private/erbsentarn57.jpg 6 --core=3 --max-edge=681 --median=9 --chroma=3
    // (緑の重なりも k=6 で独立したクラスタに分かれる)。重なりブラウンは面積が小さく藤色に吸収されるため、
    // 藤色とえび茶が重なる左上の 100×100px (原点 70,95) を切り出し、k=6 --core=2 --median=9 --chroma=2 で測った。
    // 文献の色数は斑 3 色だが、グレーグリーンは地の上に単独でも現れるので版として扱う
    colors: [
      {name:'ピンクグレー', hex:'#8b7066'},
      {name:'ピーグリーン', hex:'#646450'},
      {name:'グレーグリーン', hex:'#675f54'},
      {name:'モーブブラウン', hex:'#5e4f49'},
      {name:'ダークマルーン', hex:'#494039'},
      {name:'重なりグリーン', hex:'#535445'},
      {name:'重なりブラウン', hex:'#524741'},
    ],
  },
  m10rs: {
    // M-MDU-10 (セルビア、2010〜)。M-MDU-02 の柄を縮めて崩し、ピクセル化した図案。
    // 実物の特徴 (refs/private/m10rs.jpg = 布地のスウォッチ 600px を、中央の透かしを除いて実測):
    //   - 色は 5 版。緑が明暗 2 つある。面積比 カーキ 14 / ライトグリーン 23 / グリーン 20 / ブラウン 25 / ブラック 18%
    //   - 塊は大きく (ブラウンとブラックの最大の塊は画面の約 1 割)、内部は詰まっている。明るい版から順に重なり、
    //     ブラックはブラウンの上にも載る → 明るい順に大きい層を刷る
    //   - 縁だけが一辺 12px の角片に崩れる。縁に接した凹凸が主で、離れた角片は塊のすぐ外に少数。滑らかな区間は短い
    //     → fray の size 5 / walk 5 で角片を連ね、gap 5 で崩れの間隔を詰め、loose は少なめ
    //   - 塊の内側の縁寄りに、角片より一回り小さい (7〜9px) 明るい点が抜ける。グリーンの上にあるブラウンでも
    //     点はカーキかライトグリーンが多い → hole 3 / holeColors [0,1]
    //   - 輪郭の凹凸は角片の幅より細かくずれて重なる → 角片 = 5 セル、穴 = 3 セルになる cell 2。
    //     cell 3 でも形は出るが、512px 基準の倍率でセルが割り切れない幅 (画面のプレビュー 768px) だけ格子数が変わり、
    //     プレビューと 1024px の書き出しが別の絵になる
    //   - 塊の輪郭は円や楕円にならず、横に流れながら枝分かれと湾入を繰り返す → rough (横長のむら) で成長を偏らせる
    //   - 大きな塊のほかに、角片十数個分の小さい塊が混じる → 版ごとに小さい層を先に刷る。
    //     大きい層の fray は小さい塊の縁にも角片を足すが、切れ込みは入れない (塊が裂けないように)
    name: 'M-MDU-10 (セルビア)', kind: 'growth', ref: 'm10rs',
    cell: 2, growDither: 0, growClean: true, sizeByWidth: true,
    layers: [
      {color: 1, ratio: 0.750, eat: [0], brush: 5, min: 0.003, max: 0.080, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4, stratify: 4, rough: {amp: 9, w: 46, h: 26},
        fray: {smooth: 1, gap: 5, size: 5, walk: 5, notch: 0.45, loose: 0.2, in: 0.35, hole: 5, reach: 9}},
      {color: 2, ratio: 0.020, eat: [0,1], brush: 5, min: 0.001, max: 0.005, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4},
      {color: 2, ratio: 0.400, eat: [0,1], brush: 5, min: 0.003, max: 0.080, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4, stratify: 4, rough: {amp: 9, w: 46, h: 26},
        fray: {smooth: 1, gap: 5, size: 5, walk: 5, notch: 0.45, loose: 0.2, in: 0.35, hole: 3, reach: 9}},
      {color: 3, ratio: 0.018, eat: [0,1,2], brush: 5, min: 0.001, max: 0.005, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4},
      {color: 3, ratio: 0.295, eat: [0,1,2], brush: 5, min: 0.004, max: 0.100, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4, stratify: 3, rough: {amp: 9, w: 46, h: 26},
        fray: {smooth: 1, gap: 5, size: 5, walk: 5, notch: 0.45, loose: 0.2, in: 0.35, hole: 3, holeColors: [0,1], reach: 9}},
      {color: 4, ratio: 0.012, eat: [0,1,2,3], brush: 5, min: 0.001, max: 0.005, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4},
      {color: 4, ratio: 0.150, eat: [0,1,2,3], brush: 5, min: 0.004, max: 0.100, compact: 0.6, drift: 1.0, elongX: 0.6, jitter: 1.2, wander: 0.4, stratify: 3, rough: {amp: 9, w: 46, h: 26},
        fray: {smooth: 1, gap: 5, size: 5, walk: 5, notch: 0.45, loose: 0.2, in: 0.35, hole: 3, holeColors: [0,1], reach: 9}},
    ],
    // 色は布地写真の実測: node tools/extract-palette.mjs refs/private/m10rs.jpg 6 --max-edge=600 --blur=2 --chroma=2.5 --core=2
    // k=6 のうち 1 つは黄色い透かし文字のクラスタなので捨てる
    colors: [
      {name:'カーキ',         hex:'#7e7a61'},
      {name:'ライトグリーン', hex:'#6d7257'},
      {name:'グリーン',       hex:'#535b46'},
      {name:'ブラウン',       hex:'#4d3c35'},
      {name:'ブラック',       hex:'#313130'},
    ],
  },
  ttsmkk44: {
    // TTsMKK (ТЦМКК、三色迷彩服)、ソ連 1944。参照は布地スウォッチ (refs/private/ttsmkk44.jpg)。再現する特徴:
    //   - 輪郭が全て水平・垂直の階段。段は 600px 幅の参照で約 7px → cell 6 (512px 基準)、境界に点描は無い → growDither 0
    //   - 3 色とも大きな塊で、つながって見えるのはダークグリーン (最大の連結成分が 36%)。黄褐色は布の地だが、
    //     最大でも 4% の塊に分かれて散る → ダークグリーンを index 0 に置き、黄褐色を後から載せる。
    //     黄褐色を地にすると残った隙間が全面につながり、塊に見えない
    //   - 塊は斜めに流れる。右上がりの区画と右下がりの区画があり、全体を平均すると向きは残らない
    //     → flowField は水平を基準に ±57 度で振る
    //   - 中間緑は黄褐色の塊に食い込み、流れに沿って細長く切り分ける (黄褐色の輪郭の約半分が中間緑に接する)
    //     → seedNear と強い flow の層。残りの中間緑は大きな塊
    //   - 中間緑の中に黄褐色の細い斜めの枝が残る → 最後に flow の最も強い小片の層で刷る
    name: 'TTsMKK 風 (ソ連 1944)', kind: 'growth', ref: 'ttsmkk44',
    cell: 6, growDither: 0, growClean: true, sizeByWidth: true,
    flowField: {angle: 0, sway: 1.0, waves: 3},
    layers: [
      {color: 2, ratio: 0.42, eat: [0], min: 0.004, max: 0.035, compact: 0.8, drift: 1.6, jitter: 0.9, wander: 0.4, flow: 1.2, stratify: 5},
      {color: 1, ratio: 0.12, eat: [0,2], seedNear: 2, min: 0.0015, max: 0.006, compact: 0.8, drift: 0.8, jitter: 0.9, wander: 0.4, flow: 4},
      {color: 1, ratio: 0.18, eat: [0,2], min: 0.004, max: 0.025, compact: 0.8, drift: 1.2, jitter: 0.9, wander: 0.4, flow: 1.4, stratify: 4},
      {color: 0, ratio: 0.03, eat: [1,2], min: 0.0008, max: 0.003, compact: 0.8, drift: 0.8, jitter: 0.9, wander: 0.4, flow: 3},
      {color: 2, ratio: 0.04, eat: [0,1], seedNear: 1, min: 0.0006, max: 0.003, compact: 0.8, drift: 0.8, jitter: 0.9, wander: 0.4, flow: 6},
    ],
    // 実測: 参照から中央の透かしの帯 (y 283〜325) を除いた画像に
    // node tools/extract-palette.mjs <画像> 3 --max-edge=600 --core=3 --median=5 --flatten=200
    colors: [
      {name:'ダークグリーン',     hex:'#51592c'},
      {name:'フォリッジグリーン', hex:'#6e7743'},
      {name:'タン',               hex:'#edba8c'},
    ],
  },
  platanenmuster: {
    // ドイツの Platanenmuster (1937〜) の夏面。名称は戦後の収集家が付けたもの。実物の特徴:
    //   - 赤みのある地に、太い腕を伸ばした緑の塊。分岐も腕の先も丸い → 円を数珠つなぎにして溶かす (arm + fuse)
    //   - 茶色の縁は隣の塊とつながり、上側が太く下側が細い → 層全体の輪郭から広げ、上へずらす (halo.shift)
    //   - 最上層の暗色は長短比 1.3〜2.2 の楕円。向きはばらばらで、2〜3 個がくっついた物が混ざる
    //   - 暗色の一部は楕円が集まった大きな塊になり、中に明るい楕円が抜けている → mass
    // 参照は CC BY-SA なので、ソース図案は作らず目視比較とパレット実測にだけ使う
    name: 'プラタナス迷彩風 夏面 (ドイツ 1937)', kind: 'spots', ref: 'platanenmuster',
    // 寸法は参照 (500px 幅) を 512px とみなした値。frac は後の版に覆われる分を含む
    layers: [
      {color: 2, frac: 0.32, r: [32, 48], lobe: 0.08, fuse: 28, gap: 24,
       arm: {n: [1, 8], r: [0.42, 0.85], step: [0.65, 0.95], fork: 0.4}, halo: {color: 1, width: [12, 24], shift: [-2, -8]}},
      {color: 3, frac: 0.28, r: [18, 25], aspect: [1.3, 2.2], lobe: 0.03, fuse: 5, gap: 6,
       arm: {n: [-4, 2], r: [0.8, 1.1], step: [0.65, 0.95]}, mass: {n: 1, r: [44, 54], cores: 3, rim: 11, hole: [15, 19]}},
    ],
    minFrag: 60,
    // 実測: node tools/extract-palette.mjs refs/private/platanenmuster.jpg 4 --core=3 --max-edge=681 --median=7 --chroma=3
    colors: [
      {name:'レッドブラウン', hex:'#ad6252'},
      {name:'ブラウン',      hex:'#8a5a2c'},
      {name:'グリーン',      hex:'#87874c'},
      {name:'ダークパープル', hex:'#523742'},
    ],
  },
  erbsenmuster44: {
    // ドイツ 1944 年 3 月の Erbsenmuster (通称 pea dot / dot 44)。オーストリアの 1957 年版とは別図案。実物の特徴:
    //   - 茶の地に、暗緑・淡色・緑の大きな塊。塊の中は一様で、縁は細かくぎざつく → 重ねて融合させる patch 層 + fill + rough
    //   - その全面に、ほぼ同じ大きさの小斑が 1 つずつ離れて並ぶ → 間隔を正に取った 1 層
    //   - 斑は必ず下の塊と違う色で、塊が替わる所で色の組み合わせも替わる → on
    //   - 同じ色の斑が続く面がある (淡色ばかりの面、暗緑ばかりの面) → zone
    // 形は refs/private/erbsenmuster44.jpg (高さを 512px に揃えた値)、色は実物布地の写真 erbsenmuster44_2.png から採る。
    // 前者は描き起こし画像で色が濃く、後者は 4 倍ほど寄った写真で塊の全体が写らないため
    name: 'エルプセンムスター 44 風 (ドイツ)', kind: 'spots', ref: 'erbsenmuster44',
    // 塊の frac は重なりを含む塗り量で、可視面積ではない。斑の寸法・重みは参照の連結成分を数えた値
    // (等価半径 p10/50/90 = 6.5 / 8.3 / 10.5px、斑の面積比 0.30)。可視面積比は 地 0.41 / 暗緑 0.28 / 淡色 0.21 / 緑 0.10
    layers: [
      {color: 1, patch: true, frac: 0.60, r: [16, 34], elong: [0.10, 0.36], lobe: [0.08, 0.22], wobble: 0.10, rough: 0.05, gap: -0.68,
       clump: {cell: 256, thr: 0.53, soft: 0.10, field: 0}},
      {color: 2, patch: true, frac: 0.23, r: [15, 30], elong: [0.10, 0.36], lobe: [0.08, 0.22], wobble: 0.10, rough: 0.05, gap: -0.68,
       clump: {cell: 200, thr: 0.62, soft: 0.10, field: 1}},
      {color: 3, patch: true, frac: 0.14, r: [12, 26], elong: [0.10, 0.36], lobe: [0.08, 0.22], wobble: 0.10, rough: 0.05, gap: -0.6,
       clump: {cell: 200, thr: 0.62, soft: 0.08, field: 2}},
      {fill: 500, frac: 0.39, r: [6.3, 10.6], elong: [0.08, 0.28], lobe: [0.02, 0.08], wobble: 0.05, rough: 0.035, gap: 0.05, orient: Math.PI/2, orientJitter: 0.8,
       on: {0: {1: .36, 2: .50, 3: .14}, 1: {0: .31, 2: .35, 3: .34}, 2: {0: .48, 1: .43, 3: .09}, 3: {0: .55, 1: .41, 2: .05}},
       zone: {cell: 120, gain: 5}},
    ],
    minFrag: 30,
    // 実測: 布地の写真から透かしの帯 (y 275〜330) を除いてつなぎ、
    // node tools/extract-palette.mjs <結合画像> 4 --median=7 --chroma=3 --core --max-edge=600
    // 文献は 5 色 (緑が 2 段) とするが、参照 2 枚とも k を増やしても増えるのは布の明暗だけで、緑は 1 つしか分かれない
    colors: [
      {name:'ダークブラウン', hex:'#5c4d44'},
      {name:'ダークグリーン', hex:'#334243'},
      {name:'ライトブラウン', hex:'#a48a79'},
      {name:'グリーン', hex:'#7d8066'},
    ],
  },
  puma89: {
    // ポーランド軍 wz.89 Puma (通称 Żaba = 蛙)。実物の特徴 (布地写真で確認): 明るい網目が暗い鱗を区切る 2 色図案。
    // 鱗の大きさが連続的に変わり、大きい所は細い線で敷き詰まり、細かい所は地が広がって離れた粒に見える
    // → kind: 'cells' (genCells)。参照は CC BY-SA 3.0 と権利不明の写真なので、目視比較と実測だけに使い派生データは作らない
    // 形の目標は refs/private/puma89.jpg を照明補正して 2 値化した実測 (短辺 720px = 512 単位)。
    //   暗色の面積比 0.64 / 鱗の面積の中央値 740、下位 10% 370、上位 10% 4400 / 線の太さの中央値 8 / 512×512 に 108 枚
    // 別の布の写真 (puma89_2) でも暗色は 0.60 で、鱗の大小の比も同じ桁
    name:'wz.89 Puma 風 (ポーランド)', kind:'cells', ref:'puma89',
    // r: 点の最小間隔 [細かい所, 大きい所]。size: 大小の帯の幅 cell と、最小・最大に張り付く割合 lo / hi
    r:[27, 110], spread:0.18, size:{cell:190, lo:0.28, hi:1.02}, merge:0.22,
    // line: 線の半幅。並びは [大きい所, 細かい所] で、細かい所ほど太い (逆にすると細かい所が潰れて暗い塊になる)
    line:[2.6, 5.6], wobble:{cell:120, amp:0.4}, vary:0.25, round:[2.2, 3.5],
    // 大きい歪みが辺の曲がりとくびれ、小さい歪みが縁のがたつきを作る。細かい鱗に同じ歪みを掛けると千切れるので warpMin で弱める
    warp:[{cell:46, amp:14}, {cell:16, amp:3.5}], warpMin:0.35,
    // 実測: node tools/extract-palette.mjs refs/private/puma89.jpg 2 --core=2 --max-edge=960 --blur=3 --flatten=200
    // 織り目の明暗が 2 色の差より大きく、ぼかさないと織り目の明部と暗部に割れる
    colors:[{name:'ダークグリーン', hex:'#726c59'}, {name:'ライトカーキ', hex:'#928869'}],
  },
  // wz.68 Moro 風 (ポーランド陸軍、通称 worm)。細かい虫食い状の短線が全面を埋める 2 色図案。識別点:
  //   - 短線は縦 (布の経糸方向) にそろい、少し波打ち、所々で隣とつながったり二股に分かれたりする
  //   - 線と地の幅がほぼ等しく、濃淡の差も小さいので、遠目には無地に見える
  // 寸法の単位はピッチ (縞の間隔)。線幅・線の長さ・面積比は接写 (Commons の Nadruk MORA WP WLąd、1 ピッチ約 37px) と
  // 布の全体写真 (Camopedia の Poland19、1 ピッチ約 6px) の 2 値化で測った値に合わせた。暗色の面積比は 2 枚とも 0.40〜0.42。
  // どちらの写真にも物差しが無いため、512px あたりの本数 (pitch) は図案の読みやすさで決めている
  moro68: {
    name:'wz.68 Moro 風 (ポーランド)', kind:'worm', ref:'moro68',
    // 実測: refs/private/moro68_2.jpg の x140 y330 幅440 高250 (透かしと縫い目を避けた範囲) を切り出し、
    // node tools/extract-palette.mjs <切り出し> 2 --max-edge=600 --core=1
    // 陸軍版の色は「灰緑の地に暗灰 / 暗緑の斑」と説明され (Camopedia、Spider's Web)、この写真と合う。
    // 接写は全体が青く転び、同じ撮影者の空軍・海軍版でも黒が灰色に浮くので、色の根拠にしない
    colors:[{name:'グレーグリーン', hex:'#c3c2b7'}, {name:'ダークグレー', hex:'#626359'}],
    pitch:10, dark:.42, line:.43, wide:1.3, len:.95, lump:.3, rough:.64, minCells:5, sway:2.6, wave:5,
  },
  abu: {
    // ABU (米空軍 Airman Battle Uniform、USAF Digital Tiger Stripe)。実物の特徴:
    //   - ベトナム戦争期のタイガーストライプの構造を、縦横の階段だけで描く。斜めの線も丸みも無い
    //   - 横に流れる太い緑の帯の間を、タンとグレーの細いほつれが埋める。帯の端は 1〜2 セルの幅まで細る
    //   - スレートブルーは細い幹と楔だけで、緑との差はごく小さい。タンの細い縁取りを伴う
    // ソース図案: Wikimedia Commons「ABU camouflage.jpg」(TravisAF、パブリックドメイン) の原寸 2592x1944。
    //   傾き (約 11.7 度) を戻し、暗い隅と右端の皺を外して、1 値 = 1 セルにまとめる:
    //   node tools/gen-src.mjs refs/private/abu.jpg src/core/abusrc.js 4 ABU --turn=-11.7
    //     --crop=315,482,2080,1521 --median=9 --blur=2 --flatten=400 --chroma=5
    //     --palette=#ada799,#737d77,#525c56,#4b5858 --dark=24 --frag=500 --cell=13
    // cells 128: 512px で 1 セル 4px。参照の短辺に入るセル数 (約 140) に近く、実物比較で縮尺が揃う
    // patchR 25: 単位はセル。緑の帯の太さ (約 20 セル) より大きく、512px に 18 枚入る
    // slopeLock: ほつれは右上がり。反転で傾きが逆になると流れが折れる
    // spread: ソースは 160x117 セルで 1 リピートに満たない。同じ幹と扇の反復を減らす。
    //   0.5 より 0.7 のほうが、シードごとの緑の面積比の振れも小さい
    // frac はソース図案の実測面積比
    name: 'ABU デジタルタイガーストライプ風 (米空軍)', kind: 'quilt', src: 'abu', ref: 'abu',
    cells: 128, patchR: 25, slopeLock: true, spread: 0.7, fragCells: 2,
    frac: [0.225, 0.310, 0.402, 0.063], divw: [1, 1, 1, 1],
    // 実測: node tools/extract-palette.mjs refs/private/abu.jpg 4 --crop=1000,700,800,800 --max-edge=800 --core=3 --median=9 --blur=3 --chroma=5
    //   写真全体で測ると緑とスレートブルーが明るさのムラに埋もれるので、明るさの揃った中央だけで測る
    colors: [
      {name:'タン',               hex:'#b9b8a7'},
      {name:'グレー',             hex:'#868d87'},
      {name:'フォリッジグリーン', hex:'#646f69'},
      {name:'スレートブルー',     hex:'#5d6868'},
    ],
  },
  soldier2000: {
    name:'ソルジャー 2000 風 (南アフリカ)', kind:'layered', ref:'soldier2000',
    // 実測: node tools/extract-palette.mjs refs/private/soldier2000.jpg 5 --core=2 --max-edge=500 --flatten=250 --median=5 --chroma=3
    // 参照には塊が数個しか写らず、実物の 1 リピート (資料では約 101 × 150 cm) に遠く及ばないためソース図案にしない。
    // 面積比 (参照 2 枚の平均): 茶 0.59 / 緑 0.17 / チャコール 0.05 / 淡緑 0.14 / 暗緑 0.05 (小斑を含む)
    colors:[{name:'ブラウン', hex:'#776a64'}, {name:'グリーン', hex:'#4a7b72'}, {name:'チャコールグレー', hex:'#545b5a'},
            {name:'ペールグリーン', hex:'#9caaa1'}, {name:'ダークグリーン', hex:'#3e5d58'}],
    flat:true, iso:true, plan:8, minFrag:260,
    patches:[],
    // 刷り順は 緑 → チャコール → 淡緑 → 暗緑 → 小斑。後の版が前の版に掛かって並ぶ (beside) ことで、
    // 塊どうしが縁を接して群れ、その間に茶の広い面が残る
    marks:[
      // 最も大きい緑の塊。端が細い指に裂ける (comb) のはこの版だけで見られる
      {color:1, ripple:4, round:6, cover:.25, draw:[
        {ink:'limb', n:3.4, len:[320,500], r:[52,82], bend:.65, lobes:1.3, arms:1.2, comb:.85, teeth:1, gap:460, tries:24}]},
      // チャコールは曲がりの少ない帯で、縁の片側に短い歯が並ぶ
      {color:2, ripple:4, round:6, cover:.065, draw:[
        {ink:'limb', n:2, len:[220,360], r:[28,42], bend:.45, lobes:1.3, arms:.4, teeth:1.5, gap:560, beside:0, tries:40}]},
      // 淡緑は曲がりが強く先細り。緑に掛かる大きい塊と、離れた小さい島
      {color:3, ripple:4, round:5, cover:.165, draw:[
        {ink:'limb', n:3.2, len:[280,460], r:[32,52], bend:.85, end:.3, lobes:1.1, arms:1.3, teeth:1.4, gap:420, beside:0, tries:40},
        {ink:'limb', n:1.8, len:[70,170], r:[13,24], bend:.8, lobes:1, gap:260, tries:24}]},
      {color:4, ripple:4, round:6, cover:.04, draw:[
        {ink:'limb', n:1.3, len:[220,400], r:[24,38], bend:.4, lobes:1.3, arms:.6, teeth:1.5, gap:520, beside:0, tries:40}]},
      // 小斑: 淡緑の中の暗い楕円・鉤・輪、暗緑の中の淡い粒、茶の地に固まって散る暗い粒
      {color:4, on:2, ink:'fleck', r:[7,16], oval:.6, hook:.22, cell:60, p:.65, margin:5, ripple:1.5, round:2},
      {color:3, on:3, ink:'fleck', r:[6,13], oval:.9, hook:.08, cell:54, p:.7, margin:4, ripple:1.5, round:2},
      {color:4, on:-1, ink:'fleck', r:[9,16], oval:1, cell:62, jitter:.48, p:.3, zone:.2, margin:9, ripple:1.5, round:2},
    ],
  },
  // ズンプフムスター 43 風 (ドイツ 1943)。スプリンターの直線多角形を引き継ぎ、縁の片側だけを網点でぼかした図案。識別点:
  //   - 緑が最大面積で、赤褐色は小さい (スプリンターと色の比が逆)。黄褐色は地色で、無地の面としても残る
  //   - 緑との境目に沿って黄褐色の帯があり、そこへ打たれた点が内側へ向かって減る。緑の側の輪郭は硬い直線のまま
  //   - 赤褐色は帯の内側に一回り小さく収まり、緑とは直接触れない。黄褐色の面とは硬い辺で接する
  //   - 全面に細い縦線が重なる。緑の上でも一段暗く見えるので、緑とは別の色にする
  sumpfmuster43: {
    name: 'ズンプフムスター 43 風 (ドイツ)', kind: 'splinter', ref: 'sumpfmuster43',
    // cellR 56 / merge 0: 小さいセルを多数まとめると輪郭が波打つので、大きいセルを 1〜3 個だけつなげて長い直線を残す。
    // aniso / tilt: 斜めに伸ばして鋭い先端を増やす。参照 1 辺 (600px) を約 300px で描く寸法 (画面に約 1.7 倍の範囲)
    // minFrag: 細い楔は帯だけの筋になって紐に見えるので、面積の下限を大きく取る
    cellR: 56, jitter: 2, wtVar: 0.85, aniso: 1.45, tilt: 0.5, merge: 0, minFrag: 1500,
    // assignW: 768px のプレビューと 1024px の書き出しで同じ絵にする
    assignW: 512,
    // cells: 帯と雨線を重ねる前の多角形の比。赤褐色の約 4 割が帯になる分を見込む
    cells: [0.18, 0.49, 0.33],
    // 実測は黄褐色 0.24 / 緑 0.53 / 赤褐色 0.23 (雨線を含む)。雨線の実測は暗い側の画素で 0.06
    //   node tools/gen-src.mjs <透かしの帯を除いた参照> /dev/null 3 X --median=7 --chroma=3 --blur=1.5
    frac: [0.24, 0.51, 0.19, 0.06],
    // own: 赤褐色の多角形の帯は、参照でも緑だけでなく赤褐色の点が混じる
    stipple: {from: 1, ground: 0, width: 17, skew: [6, -5], pitch: 1.7, density: [0.85, 0.04], own: 0.4},
    rain: {color: 3, spacing: 11, len: 34, gap: 14, thick: 1.3, density: 0.85, jitter: 0.9, floor: 9},
    // 実測: 中央の透かし (y 284〜330) を除いた参照に対して
    //   node tools/extract-palette.mjs <除いた参照> 3 --core --max-edge=600 --median=7 --chroma=3 --blur=1.5
    // 雨線は細くて k-means では出ないので、左右 5px より 22% 以上暗い画素の中央値 (縦 7px 平均)
    colors: [
      {name:'タン',           hex:'#a98f64'},
      {name:'グリーン',       hex:'#8c805a'},
      {name:'レッドブラウン', hex:'#7b5c43'},
      {name:'ダークオリーブ', hex:'#64543a'},
    ],
  },
  // インドネシア Loreng Darah Mengalir (1964 年導入、1990 年代に復活した現行版が基準)。形状は genVine のコメントを参照。
  // 参照 (CC BY-SA 4.0) は目視比較と実測だけに使い、ソースマップにはしていない。
  // 寸法の単位は縞の間隔。参照の縞の間隔は 1 辺の約 0.66 倍だが、タイルが閉じるには 1 辺に整数本が要るため
  // ×1 では 2 本 (pitch 256) とし、縞の太さと間隔の比を参照に合わせた (全体に参照の約 0.8 倍の細かさ)
  darah64: {
    name:'ロレン・ダラー・ムンガリル風 (インドネシア)', kind:'vine', ref:'darah64',
    // 実測: node tools/extract-palette.mjs refs/private/darah64.jpg 4 --core --max-edge=500 (1964 年系の布は褪せて色が大きく違う)
    colors:[{name:'クリーム', hex:'#f3d597'}, {name:'グリーン', hex:'#003b01'}, {name:'レッド', hex:'#c40306'}, {name:'ダークブラウン', hex:'#460000'}],
    pitch:256, minTall:1.2, sway:[1.4,.24], open:1.6, warp:[2.6,.1], minFrag:150,
    // area は参照を最近傍色で 4 値化した面積比 (クリーム 0.27 / 緑 0.29 / 赤 0.14 / 焦げ茶 0.31)
    plates:[
      // 緑: 縞の片側に寄り添う大きな塊と、反対側の細い塊。edge の第 1 成分が大きなうねりを作る
      {color:1, area:.285, edge:[2.6,.17,.045], ink:[
        {at:.42, wob:[1.6,.14], w:[1.7,.1,.14]},
        {at:-.2, wob:[1.6,.12], w:[1.7,.04,.14]}],
       cut:[{at:.42, wob:[1.8,.2], w:[3.2,-.03,.05]}, {at:-.25, wob:[1.8,.2], w:[3.2,-.04,.05]}]},
      // 赤: 短い縦の筆跡。幅を速く変えて途切れさせ、cap で太さを揃える
      {color:2, area:.135, edge:[4.5,.07,.016], ink:[
        {at:.52, wob:[1.7,.16], w:[2.4,0,.24], cap:.06},
        {at:-.3, wob:[1.7,.12], w:[2.4,-.05,.24], cap:.05}]},
      // 焦げ茶: 3 本の筋が開閉して穴を作り、4 本目が隣の縞の側へ枝を出す。抜きは細かく蛇行する裂け目と、炎形の穴
      {color:3, area:.314, edge:[4,.035,.008], ink:[
        {at:0, slot:-.24, wob:[2,.05], w:[2,.065,.05]},
        {at:0, wob:[2,.09], w:[2,.05,.05]},
        {at:0, slot:.24, wob:[2,.05], w:[2,.065,.05]},
        {at:.1, slot:.1, wob:[1.5,.35], w:[2,.02,.07]}],
       cut:[{at:0, wob:[13,.045], w:[3,-.035,.045]}, {at:0, wob:[2,.12], w:[3.5,-.02,.05]}]},
    ],
  },
  m98no: {
    // ノルウェー軍の M/98 (1998 年頃〜)。実物の特徴:
    //   - 3 色だけの、太く丸い腕を 3〜4 方向へ伸ばした大きな塊が主役で、腕の間は深い湾になる。
    //     小片や細い枝は無く、豆形の小さな塊が少し混じる → fuse + arm (limbs / solo)
    //   - 隣り合う色は広い面で接し、間に細い筋を残さない → 緑はタンを避けて置く (under)
    // 版の順は写真から決まらない (Camopedia は M/75 の地を緑とする)。面積が最大で、画面全体につながって見える
    // 暗い緑を地にし、どの写真でも輪郭が切れないタンを最上層にする。
    // 参照は CC BY-SA と権利表記の無い写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name: 'M/98 風 (ノルウェー)', kind: 'spots', ref: 'm98no',
    // frac は見えている面積の目標。布の写真 3 枚の平均 (暗い緑 42.5 / 緑 27 / タン 30.5%。各写真に入る塊は数個で、
    // 1 枚ずつではタンだけでも 16〜39% と振れる)。3 枚は Commons の M98 camo.jpg (m98no) と、Camopedia の Norway の頁にある
    // Norway5.jpg (m98no_2) と Norway6.jpg。塊の寸法と腕の数は、参照の一辺を 512px とみなしたとき、塊の幅と輪郭の複雑さ
    // (凸包に対する充填率、周長²/面積) が写真に近づく値。これ以上大きくすると 1 枚に数個しか入らず、タイルの繰り返しが目立つ
    layers: [
      {color: 2, frac: 0.305, r: [36, 46], aspect: [1, 1.3], lobe: 0.12, fuse: 36, gap: 34, fit: 12,
       arm: {limbs: [3, 4], solo: 0.35, bend: 0.6, n: [1, 4], r: [0.7, 1.05], step: [0.75, 0.95]}},
      {color: 1, frac: 0.27, r: [37, 48], aspect: [1, 1.3], lobe: 0.12, fuse: 30, gap: 30, fit: 12, under: 30,
       arm: {limbs: [3, 4], solo: 0.1, bend: 0.8, n: [1, 4], r: [0.62, 1.0], step: [0.75, 0.95]}},
    ],
    minFrag: 300,   // 実物には小片が無い。1 辺 17px 相当より小さい欠けは隣の色にする
    // 実測: node tools/extract-palette.mjs refs/private/m98no.jpg 3 --core=3 --max-edge=500 --median=5 --chroma=2
    // もう 1 枚の布 (m98no_2) は全体に白く褪せているので使わない。着用写真の色は前者に近い
    colors: [
      {name:'ダークオリーブ', hex:'#504a2f'},
      {name:'グリーン',       hex:'#7d793c'},
      {name:'タン',           hex:'#a58054'},
    ],
  },
  // Leibermuster 風 (ドイツ 1945)。形状は genDrip のコメントを参照。寸法は参照布 (600×600px の布地スウォッチ) の px で、
  // ×1 のキャンバス幅が参照の幅と同じ範囲になる。参照は権利表記の無い画像と CC BY-SA 3.0 の写真なので、
  // 目視比較と実測だけに使い、ソースマップにはしていない
  leibermuster45: {
    name:'ライバームスター 45 風 (ドイツ 1945)', kind:'drip', ref:'leibermuster45',
    // 実測: node tools/extract-palette.mjs refs/private/leibermuster45_2.png <k> --core=2 --max-edge=600
    // オーカー・緑・赤・黒は k=6、重なりの焦げ茶は k=10。粒の本体と白い光は小さく内側の画素が少ないので --core=1 の k=12。
    // 粒の陰は k を増やしても独立しないため、青みの緑 (色相 125〜175°、彩度の幅 35 以上) の画素を拾い、暗い側 1/4 の中央値を採った
    colors:[{name:'オーカー', hex:'#b69c63'}, {name:'グリーン', hex:'#71814a'}, {name:'レッドブラウン', hex:'#ac5936'}, {name:'ダークブラウン', hex:'#574324'},
            {name:'ペールグリーン', hex:'#7dac7d'}, {name:'エメラルドグリーン', hex:'#44774d'}, {name:'ホワイト', hex:'#eef3e7'}, {name:'ブラック', hex:'#1c1e1b'}],
    view:600, least:230, minFrag:60,
    // 参照の見える面積比: オーカー 0.28 / 緑 0.22 / 赤 0.11 / 重なり 0.09 / 粒 (陰を含む) 0.03 / 白 0.01 / 黒 0.26。
    // plates の area は黒と粒に覆われる分と、もう一方の版との重なりを含む
    plates:[
      {area:.42, fill:.4, cell:24, bend:16, size:[125,165], tooth:[6.5,18,90]},
      {area:.27, fill:.25, cell:22, bend:16, size:[115,130], tooth:[6.5,18,90]},
    ],
    beads:{cell:19, herd:85, p:.15, r:[4.5,7], light:[1.2,3.8], shade:[1,4]},
    black:{area:.26, wob:7, room:12, tries:40, draw:[
      {shape:'arch', n:3.6, len:[120,240], leg:[20,115], r:[9,24], gap:[32,46], drip:[16,52], dr:[5,8.5], horn:.6, antler:[40,85]},
      {shape:'arch', n:4, len:[55,95], leg:[0,45], r:[7,16], gap:[22,34], drip:[10,30], dr:[4.5,7], horn:.35, antler:[18,40]},
      {shape:'stem', n:8, len:[45,110], r:[5,13]}]},
  },
  jgsdf1: {
    name:'陸自迷彩 1 型風', kind:'layered', ref:'jgsdf1',
    // 対象は後期の布 (Camopedia の 2nd)。初期の布は柄どうしの間に必ず地色の線が入り、形も違う。
    // 後期の布は柄がじかに接する所が多く、地色の細い線は途切れ途切れに残る (halo)。
    // 実測: refs/private/jgsdf1_3.jpg (Camopedia の Japan_comp3.jpg) の後期側から、透かしと文字を除いた 3 区画
    // (x 435〜799、y 0〜269 / 335〜479 / 515〜598) を縦につなぎ、
    // node tools/extract-palette.mjs <つないだ画像> 4 --core=2 --max-edge=700 --median=5 --chroma=3
    // jgsdf1.jpg (透かしを除く) の同じ測り方は 9b9f9d / 42605b / 6a5053 / 4f4c4a。全体に暗く、地の緑みも出ないので使わない。
    // 暗色は収集家の呼び名がマホガニーブラウンだが、どちらの写真でもほぼ無彩色なので、実測値に合う名前にする
    // 面積比 (jgsdf1.jpg と上の画像の平均): 地 0.38 / 緑 0.21 / 赤茶 0.145 / チャコール 0.27
    colors:[{name:'ペールグレーグリーン', hex:'#b2b6ad'}, {name:'グリーン', hex:'#546d66'}, {name:'レッドブラウン', hex:'#7b564f'}, {name:'チャコールグレー', hex:'#515150'}],
    flat:true, plan:8, minFrag:220, rippleSize:[62,50],
    patches:[],
    // 版ごとに「太い胴から腕が出る塊」と「曲がった帯」を混ぜる。塊だけでは同じ形の繰り返しに見え、帯だけでは広い面が出ない。
    // 後の版は先の版を避けて置く (avoid)。重ねると腕が他の色の塊を横切り、縁を接して並ぶ実物の配置にならない。
    // チャコールを最後に刷るのは、腕の間に緑や赤茶が挟まって見える実物に合わせるため
    marks:[
      {color:1, ripple:7, round:3, cover:.275, draw:[
        {ink:'fang', n:3.8, len:[320,520], r:[32,58], arms:[2,4], slope:[-.35,.35], steep:.3, fork:.35, body:.5, hook:1, gap:420},
        {ink:'fang', n:4.6, len:[280,480], r:[20,36], arms:[2,3], slope:[-.4,.4], steep:.2, fork:.3, body:.85, hook:1.5, gap:380}]},
      {color:2, ripple:7, round:3, cover:.185, halo:6, avoid:0, draw:[
        {ink:'fang', n:3.4, len:[280,460], r:[36,60], arms:[2,4], slope:[-.35,.35], steep:.2, fork:.25, body:.5, hook:1, gap:420, tries:40},
        {ink:'fang', n:3.4, len:[160,340], r:[18,32], arms:[1,3], slope:[-.4,.4], body:.8, hook:1.2, gap:380, tries:40}]},
      {color:3, ripple:7, round:3, cover:.265, halo:6, avoid:[0,1], draw:[
        {ink:'fang', n:3.6, len:[320,500], r:[46,76], arms:[3,4], slope:[-.3,.3], steep:.3, fork:.2, body:.45, hook:1, gap:420, tries:60},
        {ink:'fang', n:3.4, len:[260,440], r:[24,40], arms:[2,3], slope:[-.4,.4], steep:.2, fork:.2, body:.85, hook:1.5, gap:380, tries:60}]},
    ],
  },
  jigsaw56: {
    // ベルギーの初版 m/56。実物の特徴 (参照の一辺 600px を縦横に走査し、色の並びと縁の幅を数えた値):
    //   - 3 色の大きな塊が、丸い突起と湾で噛み合って面を分ける。塊は横に長く、重ね刷りの順は見えない → patches 2 枚で 3 分割
    //   - 黒は幅 13px (7〜24) の帯で、上下に並ぶ 2 色の境目の 42% に付く。左右の境目では 26%。カーキの上辺にも下辺にも
    //     同じくらい付くので光の向きは決まらない → 縦だけの shift を場所ごとに反転させる
    //   - 白は幅 3px (1〜7) の線で境目の 6 割強に付き、所々で途切れる。カーキの上辺では下辺の約 3 倍、左辺は右辺より太い
    //     → 左上へ寄せた skew。黒の両側にも付く
    // 参照は権利表記の無い写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'ジグソー m/56 風 (ベルギー)', kind:'layered', ref:'jigsaw56',
    // 実測: 中央の透かし (y 280〜324) を除いた参照に対して
    //   node tools/extract-palette.mjs <除いた参照> 6 --core=1 --max-edge=600 --median=3 --chroma=3
    // 赤褐色は明暗で 2 つに割れるので、面積の大きい方を採る
    colors:[{name:'グリーン', hex:'#47766a'}, {name:'レッドブラウン', hex:'#8d6361'}, {name:'カーキグリーン', hex:'#b5ad6d'},
            {name:'ブラック', hex:'#59575e'}, {name:'ホワイト', hex:'#faf8ea'}],
    // 面積比の実測: 緑 0.325 / 赤褐色 0.315 / カーキ 0.275 / 黒 0.065 / 白 0.02。赤褐色の cover はカーキに覆われる分を含む
    flat:true, minFrag:1500, warp:[90,60], round:17, oct:3,
    patches:[
      {color:1, cover:.47, size:[620,290], zone:0, rough:.68},
      {color:2, cover:.285, size:[640,290], zone:0, rough:.68},
    ],
    marks:[],
    shade:{color:3, shift:[0,30], size:[280,160], gate:[0,.14], round:8, min:600},
    glint:{color:4, width:[-10.5,9], hair:2, skew:[-1.2,-2], size:[130,100]},
  },
  flachentarn58: {
    // 東ドイツの Flächentarn (通称 Blumentarn / Kartoffelmuster)。実物の特徴:
    //   - 茶の大きな塊は腕を伸ばしてつながり、淡緑は太くまとまった塊、青緑は小さい塊。どれも向きは揃わない → limb
    //   - どの塊も縁が細かくちぎれる。外側は大小の丸い粒、粒の間は鋭い切れ込み。少しだけ離れた粒もある → frill
    //   - 淡緑は茶と縁を接して並び、境目に地の細い線が所々のぞく (版ずれ) → beside と bare
    //   - 青緑はほとんどが地の上に単独で載る → avoid
    // 参照は権利表記の無い布地写真と CC BY-SA の写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'フレッヒェンタルン風 (東ドイツ)', kind:'layered', ref:'flachentarn58',
    // 実測: node tools/extract-palette.mjs refs/private/flachentarn58.jpg 5 --max-edge=800 --core=3 --median=7 --chroma=3
    // (5 つ目は中央の透かしの黄色なので捨てる)。別の布の写真 (Commons) では地が灰色 #b1b0a9、青緑が #4b7774 に寄る
    colors:[{name:'グレーベージュ', hex:'#b4a29a'}, {name:'カーキブラウン', hex:'#9f8260'}, {name:'ペールグリーン', hex:'#88977c'}, {name:'ブルーグリーン', hex:'#336852'}],
    // 面積比の実測 (参照 / Commons の写真): 地 0.32 / 0.34、茶 0.39 / 0.37、淡緑 0.22 / 0.20、青緑 0.07 / 0.09。茶の cover は淡緑に覆われる分を含む
    // 参照 (600px 幅) を 512px とみなした寸法。frill は大きなうねり・丸い粒・細かい粒の 3 段
    flat:true, iso:true, plan:8, minFrag:24,
    patches:[],
    marks:[
      {color:1, ripple:0, round:1, cover:.46, draw:[
        {ink:'limb', n:6, len:[280,520], r:[40,68], bend:.9, end:.8, lobes:1.6, arms:2, gap:380, tries:24}],
       frill:[{r:[24,44], step:1.6, out:[-.7,.4]}, {r:[10,20], step:1.35, out:[-.4,.65], drop:.012}, {r:[5,9], step:1.4, out:[-.1,.75], drop:.03}]},
      {color:2, ripple:0, round:1, cover:.225, bare:{w:0, vary:14, shift:[3,-2]}, draw:[
        {ink:'limb', n:3, len:[170,330], r:[54,84], bend:.8, end:.9, lobes:1.6, arms:.7, gap:480, tries:24, beside:0}],
       frill:[{r:[24,40], step:1.6, out:[-.7,.3]}, {r:[10,18], step:1.35, out:[-.4,.65], drop:.012}, {r:[5,9], step:1.4, out:[-.1,.75], drop:.03}]},
      {color:3, ripple:0, round:1, cover:.08, avoid:[0,1], bare:{w:0, vary:14, shift:[-2,2]}, draw:[
        {ink:'limb', n:2.6, len:[130,250], r:[26,42], bend:.7, end:.9, lobes:1.6, arms:.8, gap:560, tries:60}],
       frill:[{r:[18,28], step:1.6, out:[-.6,.5]}, {r:[9,17], step:1.35, out:[-.3,.75], drop:.02}, {r:[5,8], step:1.4, out:[0,.8], drop:.05}]},
    ],
  },
  // VSR-93 風 (ロシア 1993)。明るいタンの地を、縦に伸びる緑の塊が覆い、その上に茶の枝分かれした塊が載る 3 色図案。
  // 参照は権利不明と CC BY-SA 4.0 の写真なので、目視比較と実測だけに使い、ソースマップにはしていない。識別点と再現:
  //   - どの版も縦に長く、上端が左へ傾くものが多い → 筆の運び (sweep) を縦向き (angle は 1.57 が真下) に使う
  //   - 緑は隣とつながって広い面になり、間にタンが縦の帯として残る → 太い筆を重ねて刷る (fork で縁に湾と腕を作る)
  //   - 緑の広い面の中に、先の尖った小さいタンの島が並ぶ → 緑の上から地色を細い筆で抜く
  //   - 茶は途中で二股に分かれ、先が細る。大きい塊の間を小さい片がつなぎ、上下に連なって見える
  vsr93: {
    name:'VSR-93 風 (ロシア)', kind:'layered', ref:'vsr93',
    // 実測: 中央の透かし (y 284〜330) を除いた参照に対して
    //   node tools/extract-palette.mjs <除いた参照> 3 --core --max-edge=600 --median=7 --chroma=3
    colors:[{name:'タン', hex:'#bab396'}, {name:'グリーン', hex:'#90a075'}, {name:'ブラウン', hex:'#947e72'}],
    // 面積比の実測 (緑と茶の境でタンに化けた縁を除く): タン 0.34 / 緑 0.54 / 茶 0.12
    flat:true, iso:true, minFrag:150,
    // rippleSize / ripple: 縁に細かいこぶが連なる。寸法は参照のこぶの間隔に合わせ、縦に少し伸ばす
    rippleSize:[40,52],
    patches:[],
    // 緑の cover は、後から抜くタンの島と茶に覆われる分を含む
    marks:[
      {color:1, ripple:14, round:4, cover:.655, draw:[
        {ink:'sweep', n:22, len:[230,470], r:[32,60], angle:[1.1,1.8], bend:.6, wave:.55, fork:1.2, spread:1, gap:230, tries:20}]},
      {color:0, ripple:11, round:3, draw:[
        {ink:'sweep', n:14, len:[90,190], r:[16,26], angle:[.95,1.5], bend:.4, wave:.4, fork:.4, gap:210, tries:20}]},
      {color:2, ripple:14, round:3, cover:.122, draw:[
        {ink:'sweep', n:8, len:[180,320], r:[19,32], angle:[1,1.75], bend:.6, wave:.65, fork:1.7, spread:1.4, gap:250, tries:20},
        {ink:'sweep', n:6, len:[70,140], r:[13,20], angle:[.9,1.9], bend:.6, wave:.7, fork:.5, gap:200}]},
    ],
  },
  // オランダ軍 NFP Green (2010 年代〜)。四角い画素を使わず、有機的な小斑の集まりだけで大・中・小の階層を作る 8 色図案。
  // genSpots (多層 + clump、on + zone) と genGrowth も試した。前者はどの色にもならない地がひび割れ状につながり、
  // 後者は直交する段が出る。参照は CC BY-SA 4.0 なので、目視比較と実測だけに使い、ソースマップにはしていない
  nfp_green: {
    name:'NFP グリーン風 (オランダ)', kind:'mottle', ref:'nfp_green', ...NFP_PATTERN,
    // 実測: グリーンとネイビーの同じ位置の画素を組にし、6 次元の最近傍で 8 色に分け、5×5 が同じ色の画素だけの中央値を採った。
    // グリーン単独の k-means (extract-palette.mjs 8 --core=1 --max-edge=960) は 7 色までしか分かれない
    colors:[{name:'ダークグリーン', hex:'#373a35'}, {name:'ボトルグリーン', hex:'#404c3e'}, {name:'オリーブグリーン', hex:'#4e553e'}, {name:'グレー', hex:'#585b50'},
            {name:'グレーブラウン', hex:'#565445'}, {name:'レッドブラウン', hex:'#715d45'}, {name:'ピーグリーン', hex:'#6b734b'}, {name:'ライトグレー', hex:'#76786a'}],
  },
  // NFP Navy。グリーンの色替え (NFP_PATTERN のコメント参照)。色の並びもグリーンに対応させる。
  // 明るさの順はグリーンと違う (グリーンのオリーブはネイビーでは 2 番目に暗い) が、参照どおり
  nfp_navy: {
    name:'NFP ネイビー風 (オランダ海軍)', kind:'mottle', ref:'nfp_navy', ...NFP_PATTERN,
    colors:[{name:'ダークネイビー', hex:'#161b2f'}, {name:'スレートブルー', hex:'#333c64'}, {name:'ネイビー', hex:'#202542'}, {name:'ネイビーブルー', hex:'#293155'},
            {name:'グレーベージュ', hex:'#787976'}, {name:'ブルー', hex:'#3d4972'}, {name:'ライトブルー', hex:'#4a5779'}, {name:'ペールブルーグレー', hex:'#636a81'}],
  },
  flora98: {
    // ロシアの Flora (非公式の呼び名は VSR-98、通称 Arbuz = スイカ)。実物の特徴 (参照の一辺 600px を縦横に走査した値を含む):
    //   - 黄緑の地に、暗緑が横へ長く流れる。先が細く、同じ側へ指のように分かれる → 筆の運び sweep と、こぶのある太筆 brush
    //   - 赤褐色は短い横棒が段違いに積み重なった塊で、左右へ指を出す → clod。斜めに走る帯が塊の間をつなぐ → sweep
    //   - 赤褐色の塊の中にも暗緑の島が見え、刷り順を一方に決められない → 赤褐色の後に小さい暗緑をもう一度置く
    //   - 赤褐色の境目は、暗緑と接する所と地に接する所がほぼ半々 → beside で暗緑に掛かる位置を選ぶ
    // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'フローラ風 (ロシア 1998)', kind:'layered', ref:'flora98',
    // 実測: 中央の透かしの帯 (y 284〜325) を除いた参照に対して
    //   node tools/extract-palette.mjs <除いた参照> 3 --core=3 --max-edge=600 --median=7 --chroma=3
    // (前処理なしでは織り目の明暗で割れ、緑と赤褐色が混ざる)
    colors:[{name:'イエローグリーン', hex:'#acb47a'}, {name:'ダークグリーン', hex:'#708073'}, {name:'レッドブラウン', hex:'#978171'}],
    // 面積比の実測: 地 0.43 / 暗緑 0.34 / 赤褐色 0.23。水平に近い境界は垂直に近い境界の 2.0 倍。
    // cover は後の版に覆われる分を含む。minFrag は筆どうしの隙間に残る地の小さい穴 (参照には無い) を消す大きさ
    flat:true, plan:8, minFrag:500, rippleSize:[56,38],
    patches:[],
    marks:[
      {color:1, ripple:11, round:7, cover:.385, draw:[
        {ink:'sweep', n:4.4, len:[420,700], r:[34,60], angle:[-.25,.3], bend:.5, wave:.35, fork:1.8, spread:.6, gap:330, tries:30},
        {ink:'brush', n:3.8, len:[300,540], r:[20,38], slope:[-.3,.3], lobes:1.2, branch:1.2, gap:330, tries:30}]},
      {color:2, ripple:11, round:7, cover:.245, draw:[
        {ink:'clod', n:3.4, len:[160,310], r:[22,40], k:[3,6], sat:[0,0], gap:420, tries:30, beside:0},
        {ink:'sweep', n:2.8, len:[230,400], r:[24,38], angle:[.1,.7], bend:.5, wave:.35, fork:1.8, spread:.6, gap:330, tries:30, beside:0}]},
      {color:1, ripple:11, round:7, cover:.07, draw:[
        {ink:'brush', n:4.5, len:[120,280], r:[16,32], slope:[-.3,.3], lobes:1.2, branch:1.2, gap:460, tries:30}]},
    ],
  },
  ttsko84: {
    // ソ連の TTsKO (1984 に量産開始)。1944 年の TTsMKK (ttsmkk44) とは別の図案で、輪郭に階段は無い。配色違いが多いので参照の布 1 種に合わせる。
    // 実物の特徴 (参照の一辺 600px を色分けして測った値):
    //   - 赤褐色は幅 34px (広い所で 55px) の曲がった帯。横へ太さの変わらない枝を出して画面を貫き、短く切れた帯も混ざる。
    //     先は丸く、縁にこぶが並ぶ → limb の長短 2 種 + armR (枝も幹に近い太さ)
    //   - 緑は最大の面で、広くつながる → 地の上に大きな塊 (patches) で敷く
    //   - カーキは布の地だが、丸い塊に分かれて残り、赤褐色の輪郭の 4 割弱が接する。緑の塗り残しだけに任せると
    //     赤褐色と離れるので、一部を地色の塊として緑の上に置き、赤褐色をそこへ掛かる位置に刷る (beside)
    // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'TTsKO 風 (ソ連 1984)', kind:'layered', ref:'ttsko84',
    // 実測: 参照から中央の透かしの帯 (y 300〜343) を除いて上下をつなぎ、
    // node tools/extract-palette.mjs <つないだ画像> 3 --core=3 --max-edge=600 --median=9 --chroma=5
    colors:[{name:'カーキ', hex:'#b0af8d'}, {name:'オリーブグリーン', hex:'#807f6a'}, {name:'レッドブラウン', hex:'#a28b75'}],
    // 面積比の実測 (透かしを除く): カーキ 0.18 / 緑 0.46 / 赤褐色 0.35。緑とカーキの cover は、上に載る色に覆われる分を含む
    flat:true, iso:true, plan:8, minFrag:500, warp:[60,60], round:16, oct:3, rippleSize:[50,46],
    patches:[{color:1, cover:.86, size:[220,220], zone:0, rough:.6}],
    marks:[
      {color:0, ripple:6, round:9, cover:.19, draw:[
        {ink:'limb', n:5, len:[140,300], r:[36,64], bend:.6, end:.7, lobes:1.6, arms:.9, armR:[.4,.8], gap:460, tries:20}]},
      {color:2, ripple:7, round:8, cover:.345, draw:[
        {ink:'limb', n:3.6, len:[560,900], r:[29,38], bend:.5, end:.95, lobes:1.5, arms:3, armR:[.75,1], gap:420, tries:40, beside:0},
        {ink:'limb', n:5, len:[120,240], r:[30,40], bend:.5, end:.95, lobes:1.5, arms:.7, armR:[.75,1], gap:340, tries:60, beside:0}]},
    ],
  },
  // BME 風 (フランス 2024、Bariolage multi-environnement)。参照は CC BY-SA 4.0 の図なので、目視比較と実測だけに使い、
  // ソースマップにはしていない。寸法は参照の 1 辺 (960px) を 1024 du とみなした値。識別点と再現:
  //   - 地だけがベージュの濃淡でゆるやかに移り、上に載る版はどれも平塗り → base と、向きの曲がる幅広の帯 1 本 (bands)
  //   - 青緑と茶の横長の塊が互いに重なり、右上がりの細い枝が群れる → 茶 → 青緑 → 細い茶の 3 回に分けて刷り、同じ粗密の場に寄せる
  //   - 白い短い筆と点が最上層に散る
  //   - 紫の細い茎だけが縦に近く、2〜3 本ずつ並ぶ → 横向きの塊の下に刷る
  //   - 直線の辺を持つ淡い三角片が、まばらに混じる → tri
  bme: {
    name:'BME 風 (フランス)', kind:'layered', ref:'bme',
    // 実測: 参照は図なので、版の色は画素の最頻値。地は階調の両端で、地の画素を明るさ順に並べた 5% と 95% の点。
    // 参照には平塗りの灰緑がもう 1 色 (#b0b4ad) ある。中間 index を使える 7 色に収めるため、グレーグリーンとホワイトを
    // 3:1 で混ぜて作る (計算上 #b0b4ab)。ramp:[-2,-1,.25] は場の値によらず常に 0.25 になる
    colors:[{name:'ライトベージュ', hex:'#d5cdca'}, {name:'ダークベージュ', hex:'#9c9492'}, {name:'グレーグリーン', hex:'#969b8f'},
      {name:'ブルーグリーン', hex:'#62817d'}, {name:'ブラウン', hex:'#6f4c48'}, {name:'ホワイト', hex:'#ffffff'}, {name:'パープル', hex:'#8e798a'}],
    base:{to:1, tone:2, ramp:[.08,.95,1]},
    bands:[{axis:'y', len:1000, sway:[900,1.1,.7]}],
    patches:[{color:2, to:5, tone:0, ramp:[-2,-1,.25], size:[560,240], cover:.25, zone:.8, rough:.42}],
    oct:4, round:6, rippleSize:[62,34],
    marks:[
      {color:2, ripple:6, round:5, cover:.045, draw:[
        {ink:'brush', n:3.5, len:[180,340], r:[15,25], slope:[-.35,.15], branch:.6, lobes:.6, gap:360}]},
      {color:6, ripple:3, draw:[{ink:'sweep', n:5.5, len:[160,300], r:[11,14], angle:[.7,1.3], bend:.5, wave:.15, gap:170, clump:1.6}]},
      {color:4, ripple:6, round:4, cover:.13, draw:[
        {ink:'brush', n:4, len:[380,640], r:[28,42], slope:[-.35,.12], branch:2, lobes:.7, gap:380, clump:1.3},
        {ink:'brush', n:4, len:[150,280], r:[12,20], slope:[-.4,.2], branch:1, lobes:.5, gap:260, clump:1.3}]},
      {color:3, ripple:6, round:5, cover:.19, draw:[
        {ink:'brush', n:3.2, len:[300,480], r:[36,54], slope:[-.3,.2], branch:2.4, lobes:1.3, gap:400, clump:1.3, beside:2},
        {ink:'brush', n:5, len:[130,280], r:[13,22], slope:[-.35,.15], branch:.6, lobes:.5, gap:250, clump:.8}]},
      {color:4, ripple:5, draw:[
        {ink:'brush', n:10, len:[110,300], r:[10,18], slope:[-.4,.15], branch:.9, lobes:.5, gap:180, clump:1.3},
        {ink:'dot', n:7, r:[10,16], gap:130, clump:1.3}]},
      {color:5, ripple:7, cover:.042, draw:[
        {ink:'brush', n:3.5, len:[130,250], r:[13,25], slope:[-.4,.3], branch:1, lobes:.7, gap:330},
        {ink:'dot', n:7, r:[9,16], gap:150}]},
      {color:0, ripple:0, round:0, avoid:[4,5], draw:[{ink:'tri', n:4, r:[32,42], gap:420}]},
    ],
  },
  // 2015M 風 (ハンガリー 2015、通称 HunCam)。マルチカムに影響を受けた 7 色図案。参照は Commons の HunCam-2015.jpg (CC BY-SA 4.0) と Camopedia の Hungary36.jpg (権利表記なし) なので、
  // 目視比較と実測だけに使い、ソースマップにはしていない。識別点と再現:
  //   - 明暗 2 つのタンとオリーブが広い面で重なり、その上に緑と銅茶の角張った塊が載る。境界はどれも硬い → 平塗り (flat)
  //   - 焦げ茶は鋭く曲がった枝。端が途切れて小さい片の列になる → 尖った腕 (fang) と途切れた枝 (trail)
  //   - クリームは曲がった細片と、小石を撒いたような群れ → trail の lanes
  //   - 緑と銅茶の内側に、タンの細い筋と小さい抜きがある → 地色の筆と、on で内側に収めた片
  m2015hu: {
    name:'2015M 風 (ハンガリー)', kind:'layered', ref:'m2015hu',
    // 実測: node tools/extract-palette.mjs refs/private/m2015hu.jpg 8 --core --max-edge=500
    // 7 色のうちタンの階調が 3 つに割れるので、明るい側と暗い側を採り、中間の #a8966b は捨てる (k=7 では焦げ茶が緑に吸収される)
    // 面積比の実測 (参照 2 枚の平均、最も近い色に分類): サンド 0.28 / ダークタン 0.15 / 銅茶 0.125 / オリーブ 0.10 / 緑 0.205 / 焦げ茶 0.085 / クリーム 0.05
    colors:[{name:'サンド', hex:'#b3a47d'}, {name:'ダークタン', hex:'#9f885c'}, {name:'カッパーブラウン', hex:'#8a6433'}, {name:'オリーブ', hex:'#877b4b'},
            {name:'グリーン', hex:'#586031'}, {name:'ダークブラウン', hex:'#5a3a2e'}, {name:'クリーム', hex:'#dbd2ab'}],
    flat:true, iso:true, plan:8, minFrag:50, round:3, oct:3,
    patches:[
      {color:1, size:[420,300], cover:.42, zone:0, rough:.5},
    ],
    // cover は後の版に覆われる分を含む
    marks:[
      {color:3, ripple:4, round:3, cover:.21, draw:[
        {ink:'fang', n:2.6, len:[240,400], r:[46,76], arms:[1,3], slope:[-.8,.8], steep:.4, body:.6, hook:1, gap:440, tries:24},
        {ink:'sweep', n:5, len:[120,260], r:[12,24], angle:[-1.2,1.2], bend:1, fork:.6, gap:280}]},
      {color:0, ripple:3, round:3, draw:[
        {ink:'sweep', n:11, len:[120,280], r:[13,30], angle:[-1.3,.5], bend:.9, wave:.3, fork:.6, gap:240}]},
      {color:2, ripple:5, round:2, cover:.155, draw:[
        {ink:'limb', n:1.4, len:[200,340], r:[46,72], bend:.8, end:.4, lobes:1, arms:2.4, gap:560, tries:30},
        {ink:'fang', n:1.6, len:[220,360], r:[34,56], arms:[2,4], slope:[-.8,.8], steep:.5, fork:.4, body:.7, hook:1, gap:460, tries:30},
        {ink:'trail', n:3, len:[160,300], r:[9,14], chip:[.8,5], cut:[10,18], gap:300}]},
      {color:4, ripple:5, round:2, cover:.25, avoid:2, draw:[
        {ink:'fang', n:4, len:[280,460], r:[46,78], arms:[2,4], slope:[-.6,.6], steep:.3, fork:.2, body:.6, hook:.8, gap:420, tries:30},
        {ink:'trail', n:3, len:[180,340], r:[10,20], head:.7, chip:[1,6], cut:[10,16], gap:300, tries:30}]},
      {color:0, ripple:3, round:2, draw:[
        {ink:'sweep', n:6, len:[160,320], r:[6,10], angle:[-1.2,1.2], bend:.8, wave:.3, fork:.4, gap:300},
        {ink:'sweep', n:4, len:[80,160], r:[16,28], angle:[-1.2,1.2], bend:.8, wave:.3, gap:300}]},
      {color:5, ripple:5, round:2, cover:.09, draw:[
        {ink:'fang', n:4, len:[160,320], r:[15,28], arms:[0,2], slope:[-.6,.6], body:.9, hook:1.6, gap:330, tries:30},
        {ink:'trail', n:5, len:[200,360], r:[11,17], bend:.7, head:.7, chip:[.8,5], cut:[10,20], gap:280, tries:30}]},
      {color:6, ripple:4, round:2, avoid:5, cover:.05, draw:[
        {ink:'fang', n:2.4, len:[90,200], r:[14,26], arms:[0,2], slope:[-.8,.8], body:.8, hook:1.4, gap:400},
        {ink:'trail', n:2.6, len:[110,220], r:[10,15], lanes:[1,3], head:.3, chip:[.3,2.6], cut:[12,26], gap:340},
        {ink:'trail', n:4, len:[16,60], r:[8,14], chip:[.4,2.4], cut:[12,24], gap:220}]},
      // on の番号は marks の並び (2: 銅茶、3: 緑)
      {color:0, on:2, ink:'trail', len:[24,90], r:[8,15], chip:[.5,3.5], cut:[10,14], cell:88, p:.6, margin:7, ripple:4, round:2},
      {color:0, on:3, ink:'trail', len:[24,90], r:[6,13], chip:[.5,3.5], cut:[10,14], cell:88, p:.45, margin:7, ripple:4, round:2},
    ],
  },
  mkk38: {
    // ソ連の迷彩服 MKK (1938)、通称アメーバ。カーキ地に赤褐色 1 色の版。実物の特徴:
    //   - 1 色の非常に大きな塊が、広い無地の上に離れて並ぶ → 縁どうしの間隔を見て置く (clear)
    //   - 塊は太い胴から、先の丸い突起が 7 本前後、全周へ伸びる。突起の間は奥の丸い深い湾 → amoeba と round
    //   - 縁は滑らかで、細かい揺れや小片は無い → ripple 0
    // 参照は権利表記の無い布地写真 (Camopedia) なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'MKK アメーバ風 (ソ連 1938)', kind:'layered', ref:'mkk38',
    // 実測: 中央の透かしの帯 (y 280〜325) を除いた参照に対して
    //   node tools/extract-palette.mjs <除いた参照> 2 --core=3 --median=7 --chroma=3 --max-edge=600
    colors:[{name:'カーキ', hex:'#bea164'}, {name:'レッドブラウン', hex:'#8f6f5d'}],
    // 赤褐色の面積比の実測は、参照 0.37 と別の布の写真 (Commons の Amyoba camo.jpg) 0.29。どちらも塊 1〜2 個しか写らないので間を採る。
    // 参照は塊 1 個の接写なので寸法は写真のまま使わず、着用写真で背や胸に並ぶ数 (横に 2 個ほど) から、1 辺に 2 個と決めた
    flat:true, iso:true, plan:8, minFrag:300,
    patches:[],
    marks:[
      {color:1, ripple:0, round:12, cover:.32, resize:[.4,1.25], draw:[
        {ink:'amoeba', n:3.8, len:[110,200], r:[66,86], bend:1.4, step:110, arm:[42,74], head:[38,53], bay:16, fork:.12, gap:480, tries:80, clear:12}]},
    ],
  },
  // ユーゴスラビア人民軍の M89 (オークリーフ)。1993 年型の被服 (M93) も同じ版。
  // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う (mmdu02 も同じ)
  m89yu: {
    name:'M89 オークリーフ風 (ユーゴスラビア)', kind:'layered', ref:'m89yu', ...M89_PATTERN,
    // 実測: 参照から中央の透かしの帯 (y 284〜327) を除いて上下をつなぎ、
    // node tools/extract-palette.mjs <つないだ画像> 5 --core=3 --max-edge=600 --median=7 --chroma=3
    // 資料は最も暗い版を黒と呼ぶが、参照の布では暗い灰茶に見える
    colors:[{name:'カーキグリーン', hex:'#919874'}, {name:'ペールグリーン', hex:'#b5c7a8'}, {name:'グリーン', hex:'#6a8159'},
            {name:'ブラウンブラック', hex:'#5e5950'}, {name:'レッドブラウン', hex:'#7f5d53'}],
  },
  // セルビアの M-MDU-02。M89 の色替え (M89_PATTERN のコメント参照)。色の並びも版の対応に合わせる。
  // 後継の M-MDU-10 (m10rs) は、この柄を縮めてピクセル化した別の図案
  mmdu02: {
    name:'M-MDU-02 風 (セルビア)', kind:'layered', ref:'mmdu02', ...M89_PATTERN,
    // 実測: m89yu と同じ手順
    colors:[{name:'タン', hex:'#c4ae8f'}, {name:'セージグリーン', hex:'#9e977a'}, {name:'グリーン', hex:'#768066'},
            {name:'ブラウン', hex:'#8a5f4c'}, {name:'ブラック', hex:'#323037'}],
  },
  vz95: {
    // チェコ軍の vz.95 森林版。米国の ERDL に影響を受けた 4 色図案だが、ERDL (erdl) が横へ流れるのに対し、こちらは縦に噛み合う別図案。
    // 実物の特徴 (参照 3 枚を同じ縮尺にそろえ、色分けして測った値):
    //   - オリーブと茶がほぼ半々の広い面を作り、上下へ尖って縦に噛み合う → 縦長のノイズの面 (patches) の上に、
    //     縦向きの細い筆 (sweep) を両方の色で足し引きして尖りを作る
    //   - 明緑は鹿の角のように枝分かれし、ほとんどがオリーブの面の上に載る → sweep の fork + onBrown (patches の面の上を選ぶ)
    //   - 黒は幅 60px 前後の幹から、少し細い枝を何本も出して長くつながる。明緑とはほぼ接しない → limb の armR + avoid
    //   - 明緑と黒の縁には 25〜30px おきの丸いこぶが並び、茶とオリーブの境はもっと滑らか → rippleSize と ripple の差
    // 刷り順は、ČOS 108001-2 / 108017 を参照した記事ではオリーブ、茶、明緑、黒。地を茶にしているのは onBrown が見る面を
    // オリーブにするためで、2 色は面を分け合うだけなので見た目は変わらない
    // 参照は権利表記の無い布地写真と CC BY-SA 4.0 の写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'vz.95 風 (チェコ)', kind:'layered', ref:'vz95',
    // 実測: vz95.jpg は露出が明るすぎて黒も灰色に写るので使わず、1995〜2007 年の配色と説明された Commons の写真の左側で測った
    //   node tools/extract-palette.mjs refs/private/vz95_2.jpg 4 --crop=0,152,1135,1429 --core=3 --median=7 --chroma=3 --max-edge=700
    colors:[{name:'ブラウン', hex:'#5a4e3a'}, {name:'オリーブグリーン', hex:'#787243'}, {name:'ライトグリーン', hex:'#9ea657'}, {name:'ブラック', hex:'#202725'}],
    // 面積比の実測 (布の写っている範囲が最も広い写真 / vz95.jpg): 茶 0.39 / 0.31、オリーブ 0.30 / 0.34、明緑 0.11 / 0.11、黒 0.20 / 0.25。
    // 寸法は vz95.jpg の一辺 (約 23cm) を 512px とみなす
    flat:true, iso:true, plan:8, minFrag:900, warp:[60,60], round:14, oct:2, rippleSize:[44,44],
    patches:[{color:1, cover:.485, size:[300,460], zone:0, rough:.4}],
    marks:[
      {color:1, ripple:6, round:8, cover:.15, draw:[
        {ink:'sweep', n:4, len:[260,460], r:[34,62], angle:[1.35,1.8], bend:.35, wave:.35, fork:.9, spread:.7, gap:420, tries:24}]},
      {color:0, ripple:6, round:8, cover:.1, draw:[
        {ink:'sweep', n:3.4, len:[220,440], r:[34,62], angle:[1.35,1.8], bend:.35, wave:.35, fork:.9, spread:.7, gap:460, tries:24}]},
      {color:2, ripple:10, round:5, cover:.115, draw:[
        {ink:'sweep', n:2.2, len:[360,560], r:[23,35], angle:[0,3.14], bend:.6, wave:.5, fork:3.4, spread:1.1, gap:560, tries:80, onBrown:true}]},
      {color:3, ripple:10, round:5, cover:.21, avoid:2, draw:[
        {ink:'limb', n:1.6, len:[640,980], r:[36,50], bend:.26, end:.7, lobes:1.2, arms:5, armR:[.55,.85], gap:640, tries:100}]},
    ],
  },
  vz60: {
    // チェコスロバキアの vz.60 のうち、通称 mlok (サラマンダー) の柄。同じ vz.60 の「針」(jehličí) とは別の図案。
    // 布見本と上着の写真を見ると、地・黒・緑・茶の 4 色ではなく、黄が 2 色 (明るい黄と砂色) ある 5 色。実物の特徴:
    //   - 黒が半分弱を占め、つながって他の色を囲む。緑の塊には、先の尖った黒が食い込む → 黒を地とし、緑の上から黒で抜く
    //   - 砂色は右上がりのうねる帯で、多くは緑に接する → sweep を緑へ寄せて置く (beside)
    //   - 明るい黄は帯よりまとまった塊で、輪郭の半分弱が砂色に接する → 砂色と向きを変えた太い sweep を寄せる
    //   - 茶は砂色の内側にだけ、縁から離れた細長い島として載る → on: 1 の小斑。島の無い帯もある
    // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'vz.60 Mlok 風 (チェコスロバキア)', kind:'layered', ref:'vz60',
    // 実測: 参照から中央の透かしの帯 (y 284〜327) を除いて上下をつなぎ、
    // node tools/extract-palette.mjs <つないだ画像> 5 --core=3 --max-edge=600 --median=9 --chroma=10
    // chroma が 7 以下だと黒が照明のムラで 2 つに割れ、黄の 2 色が 1 つにまとまる
    colors:[{name:'ブラック', hex:'#3d2f32'}, {name:'オリーブグリーン', hex:'#747d46'}, {name:'サンドイエロー', hex:'#e0bd70'}, {name:'ペールイエロー', hex:'#d7d179'}, {name:'タン', hex:'#cb976c'}],
    // 面積比の実測 (布見本 / 上着の写真): 黒 0.47 / 0.49、緑 0.23 / 0.20、砂色 0.17 / 0.16、明るい黄 0.09 / 0.12、茶 0.04 / 0.03。
    // cover は、上に載る色に覆われる分を含む。茶の least は、×0.7 や細長い画像で砂色の帯が細くなり、島が収まらず消えるのを防ぐ。rim は島の周りに必ず残す砂色の幅
    flat:true, iso:true, plan:8, minFrag:900, rippleSize:[180,150],
    patches:[],
    marks:[
      {color:1, ripple:20, round:9, cover:.355, draw:[
        {ink:'limb', n:3.4, len:[420,680], r:[74,112], bend:.7, end:.35, lobes:.8, arms:2.6, armR:[.4,.75], gap:560, tries:24}]},
      {color:2, ripple:18, round:7, cover:.24, draw:[
        {ink:'sweep', n:3.2, len:[420,680], r:[48,68], angle:[-1.05,-.2], bend:1.1, wave:.8, fork:.7, gap:480, tries:30, beside:0},
        {ink:'sweep', n:1.2, len:[110,200], r:[46,62], angle:[-1.1,-.25], bend:.6, wave:.5, fork:.3, gap:460, tries:24}]},
      {color:3, ripple:20, round:7, cover:.11, draw:[
        {ink:'sweep', n:1.6, len:[280,460], r:[62,90], angle:[-.3,.6], bend:.9, wave:.7, fork:1, gap:560, tries:60, beside:1}]},
      {color:0, ripple:14, round:5, avoid:[1,2], draw:[
        {ink:'limb', n:3, len:[200,340], r:[36,56], bend:.8, end:.08, lobes:.6, arms:2, armR:[.4,.7], gap:440, tries:40, beside:0}]},
      {color:4, on:1, ink:'brush', cell:78, jitter:.45, p:1, margin:3, least:.024, rim:11, len:[60,130], r:[22,38], slope:[-1.8,-.3], bow:.05, lobes:.4, ripple:3, round:3},
    ],
  },
  m59es: {
    // スペイン陸軍の M59 rocoso。実物の特徴 (参照の一辺 600px を 9 色に色分けして測った値):
    //   - Camopedia は白を「重ね刷り」と書くが、参照の布では一番上の飛沫ではなく、地色を刷っていない布の抜きに見える。白に緑が載ると黄緑、赤が載ると橙に、下から明るく透ける
    //     → 白の版を先に置き、緑・赤・黒を半透明の版として重ねる (overprint)
    //   - 白の抜きは 2 種類。向きの揃った横長の短い線が群れて並び、少数の大きい抜きは赤に掛かる (赤の 2 割弱が橙)
    //     → brush と limb の 2 版。赤は大きい抜きに掛かる位置へ寄せる (beside)
    //   - 赤は太い塊が縦横につながる。緑は赤とほとんど重ならない (緑の版の 6%) → 緑を赤の後に置いて避けさせる (avoid)
    //   - 黒は太い胴から丸い指を何本も出し、面積の 3 割が赤に掛かって紫がかる → limb + beside
    //   - 緑は小さめの三角に近い塊で、先が尖る → 太く短い fang
    // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'M59 ロコソ風 (スペイン)', kind:'layered', ref:'m59es',
    // 実測: node tools/extract-palette.mjs refs/private/m59es.jpg 10 --core=2 --max-edge=600 --median=5 --chroma=3
    // (残る 2 つはタンの明部と境目の混色なので捨てる)。緑と赤の重なりは狭くて独立しないため、内側の 14×10px だけを
    // k=1 --median=3 --crop=132,440,14,10 で測った
    colors:[{name:'タン', hex:'#daaf8e'}, {name:'オフホワイト', hex:'#fdfbea'}, {name:'オリーブグリーン', hex:'#ada469'}, {name:'ライム', hex:'#cadd6d'},
            {name:'レッドブラウン', hex:'#b07463'}, {name:'オレンジ', hex:'#d67f62'}, {name:'ブラウン', hex:'#a98972'},
            {name:'チャコールグリーン', hex:'#767b6e'}, {name:'チャコールブラウン', hex:'#756965'}],
    // 面積比の実測 (透かしと折り目を除く): タン 0.45 / 白 0.04 / 緑 0.11 / 黄緑 0.005 / 赤 0.16 / 橙 0.04 / 緑+赤 0.01 / 黒 0.13 / 黒+赤 0.055。
    // cover は後の版に覆われる分を含む
    overprint:[[1, 2, 3], [1, 4, 5], [2, 5, 5], [2, 4, 6], [4, 7, 8], [5, 7, 8], [6, 7, 8]],
    flat:true, iso:true, plan:8, minFrag:45, rippleSize:[90,80],
    patches:[],
    marks:[
      {color:1, ripple:1.5, round:1, cover:.046, draw:[
        {ink:'brush', n:44, len:[40,120], r:[8,13], slope:[-.22,.06], lobes:0, bow:.06, gap:90, clump:1.8, tries:14}]},
      {color:1, ripple:4, round:3, cover:.05, draw:[
        {ink:'limb', n:4, len:[90,200], r:[22,40], bend:.6, end:.6, lobes:1, arms:.6, gap:480, tries:20}]},
      {color:4, ripple:7, round:9, cover:.27, draw:[
        {ink:'limb', n:3.2, len:[420,720], r:[44,66], bend:.6, end:.9, lobes:1.4, arms:1.8, armR:[.55,.9], gap:520, tries:40, beside:1}]},
      {color:2, ripple:6, round:5, cover:.145, avoid:2, draw:[
        {ink:'fang', n:6.5, len:[120,230], r:[44,66], arms:[1,2], slope:[-.6,.6], steep:.5, body:.6, gap:380, tries:40}]},
      {color:7, ripple:6, round:10, cover:.19, draw:[
        {ink:'limb', n:2.2, len:[340,520], r:[46,70], bend:.45, end:.7, lobes:1, arms:5, armR:[.34,.5], gap:600, tries:40, beside:2}]},
    ],
  },
  xingkong21: {
    // 中国人民解放軍の 21 式星空迷彩、叢林 (ジャングル) 配色。実物の特徴 (布見本 refs/private/xingkong21_2.png を版に分けて測った値。xingkong21.png は 21 式 (左) と 19 式 (右) の上着):
    //   - 図案の全体が縦横に揃った細かい正方形でできている。600px に約 174 個 (1 個 3.45px) → pixel, grain
    //   - 緑・ライトグリーン・茶・紫は、輪郭が締まった大きな塊になる → speck をほぼ 0 にし、低周波の場だけで競わせる
    //   - ベージュは 1〜数個の正方形の飛沫。何も無い所から、ほぼ塗りつぶす所まで、濃さが場所ごとに連続して変わり、
    //     塊の輪郭を溶かす → ベージュだけ speck を大きくする。拮抗する所が飛沫に、低周波で勝つ所が面になる。
    //     塊の内側に残るまばらな点も、同じ乱数の裾から出る
    //   - ベージュは紫と茶に少なく、緑とライトグリーンに多い → tone で、暗い塊とベージュを反対側へ寄せる
    //   - 塊は横長 (布見本と上着の色の相関の長さは、横が縦の 1.2〜2 倍) → stretch
    // 参照は権利表記の無い布の写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'21 式 星空迷彩風 (中国)', kind:'mottle', ref:'xingkong21',
    view:600, least:200, grain:3.45, pixel:true, stretch:1.6, jitter:0, speck:0.3,
    fields:[[140, 1], [66, .62], [31, .27], [15, .08]],
    tone:[[170, .7], [70, .4]],
    // area は 2 つの実測の中間。布見本は 0.30 / 0.21 / 0.17 / 0.05 / 0.27 だが、大柄な図案の一部しか写っていない。
    // 上着の写真の前身頃 6 か所では 0.49 / 0.13 / 0.05 / 0.14 / 0.19 で、緑が半分近くを占める
    mix:[{area:.40, speck:.12, tone:-.2}, {area:.17, speck:.12, tone:.3}, {area:.11, speck:0, tone:-.5}, {area:.09, speck:0, tone:-.9}, {area:.23, speck:1.6, mass:.8, tone:.6}],
    // 実測: 布見本から中央の透かしの帯 (y 284〜333) を除いて上下をつなぎ、
    // node tools/extract-palette.mjs <つないだ画像> 5 --core=3 --max-edge=600 --median=3 --chroma=2
    colors:[{name:'グリーン', hex:'#4c5c4d'}, {name:'ライトグリーン', hex:'#8f9688'}, {name:'レッドブラウン', hex:'#8c6b63'}, {name:'ダークパープル', hex:'#5c5466'}, {name:'ベージュ', hex:'#cecac7'}],
  },
  mitchell53: {
    // 米海兵隊の Mitchell (クラウド面)。1953 年型シェルターハーフと 1959 年型ヘルメットカバーの片面。裏の葉の面は wineleaf53。
    // 実物の特徴 (参照の一辺 600px を色分けして測った値):
    //   - どの色も、大小の円弧が連なる入道雲の形。外へは丸く、弧と弧の間は鋭く切れ込む → limb の胴に大きな粒の frill を植える
    //   - 地の淡緑はほとんど隠れ、雲の隙間に内側へ反った小片で残る。焦茶も多くが下に敷かれて同じ形で残る → 焦茶を先に広く敷く
    //   - 赤茶とオーカーで面積の 6 割。どちらが上に載る所もある → 小さめの赤茶・オーカーを最後にもう一度刷る
    //   - 色の境に、地の明るい細線が所々のぞく → halo。後刷りの 2 版は同じ色の上にも載るので付けない (塊の中に線だけが浮く)
    // 実物は雲の重なりがわずかに濃く透けるが、織り目の明暗と同程度なので独立した色にはしない
    // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'ミッチェル風 (米海兵隊 1953 クラウド面)', kind:'layered', ref:'mitchell53',
    // 実測: 照明のむらで k-means が赤茶を明暗 2 つに割るので、参照を 9px のメディアンでならし、色ごとに選んだ
    // 7〜16 点の Lab 値 (色度 2.5 倍) に最も近い版へ全画素を分け、輪郭から 5px 以上内側の中央値を採った (中央の透かしの帯 y 278〜325 を除く)
    colors:[{name:'ペールグリーン', hex:'#aba587'}, {name:'ダークブラウン', hex:'#705a4b'}, {name:'ペールタン', hex:'#bba87a'}, {name:'レッドブラウン', hex:'#94704b'}, {name:'オーカー', hex:'#ac9260'}, {name:'ライトブラウン', hex:'#a28768'}],
    // 面積比の実測: 淡緑 0.05 / 焦茶 0.07 / タン 0.10 / 赤茶 0.30 / オーカー 0.32 / 薄茶 0.17。cover は後の版に覆われる分を含む
    flat:true, iso:true, plan:8, minFrag:500,
    patches:[],
    marks:[
      {color:1, ripple:0, round:3, cover:.6, frill:MITCHELL_ARCS, draw:[
        {ink:'limb', n:9, len:[200,420], r:[56,90], bend:.8, end:.9, lobes:1.5, arms:.8, gap:300, tries:24}]},
      {color:2, ripple:0, round:3, cover:.46, halo:3, frill:MITCHELL_ARCS, draw:[
        {ink:'limb', n:5, len:[160,340], r:[56,90], bend:.8, end:.9, lobes:1.5, arms:.8, gap:380, tries:24}]},
      {color:3, ripple:0, round:3, cover:.47, halo:3, frill:MITCHELL_ARCS, draw:[
        {ink:'limb', n:6, len:[200,440], r:[50,84], bend:.8, end:.9, lobes:1.5, arms:.8, gap:360, tries:24}]},
      {color:4, ripple:0, round:3, cover:.33, halo:3, frill:MITCHELL_ARCS, draw:[
        {ink:'limb', n:5, len:[200,420], r:[50,84], bend:.8, end:.9, lobes:1.5, arms:.8, gap:400, tries:24}]},
      // 薄茶は赤茶に掛かることが多い
      {color:5, ripple:0, round:3, cover:.21, halo:3, frill:MITCHELL_ARCS, draw:[
        {ink:'limb', n:4, len:[160,340], r:[42,68], bend:.8, end:.9, lobes:1.5, arms:.8, gap:440, tries:24, beside:2}]},
      {color:3, ripple:0, round:3, cover:.08, avoid:2, frill:MITCHELL_ARCS, draw:[
        {ink:'limb', n:2, len:[120,260], r:[42,64], bend:.8, end:.9, lobes:1.5, arms:.8, gap:560, tries:24, beside:4}]},
      {color:4, ripple:0, round:3, cover:.08, avoid:[3,5], frill:MITCHELL_ARCS, draw:[
        {ink:'limb', n:2, len:[140,280], r:[42,64], bend:.8, end:.9, lobes:1.5, arms:.8, gap:560, tries:24, beside:4}]},
    ],
  },
  m2008tr: {
    // トルコ軍の M2008 (通称 nano) の乾燥地配色。実物の特徴 (布地写真 2 枚 = Camopedia の Turkey9 と Turkey22。どちらも一辺 600px。
    // 中央の透かしを除いて実測):
    //   - 面積比は緑 / カーキ / 赤褐色 = 40 / 41 / 19% と 51 / 30 / 19%。写る範囲で緑とカーキが 10pt 入れ替わるので、中間に合わせる
    //   - 地色はカーキと説明されるが、つながって見えるのは緑で、カーキは大きくても画面の 6% の島に分かれる → 緑を index 0 に置く
    //   - カーキの縁も細かく崩れる。fray は同じ色の全体に掛かるので、1 色のまま重ねると太って島がつながり、画面の 4 割弱の塊になる
    //     → 3 つの版に分けて育て、fray を版ごとに 1 回ずつ掛けてから、remap で 1 色へ戻す
    //   - 赤褐色の輪郭は 86〜89% が緑に接し、カーキにはほとんど触れない → 赤褐色を先に刷り、カーキは rim でよける
    //   - 塊は横長の帯で、わずかに右上がり → flow は水平に近い角度で、場所による振れは小さく
    //   - 塊の内部は平らで、縁だけが幅 2〜4px の細かい粒と切れ込みに崩れる。粒は布では角が丸い → cell 2 の 2 セル角片を連ねる fray
    //   - カーキの島の内側にも、横に細長い緑の切れ目が入る → 緑を細い筋で刷り戻してから縁を崩す
    name: 'M2008 Nano 風 (トルコ)', kind: 'growth', ref: 'm2008tr',
    cell: 2, growDither: 0, growClean: true, sizeByWidth: true,
    flowField: {angle: 0.08, sway: 0.2, waves: 3},
    remap: [0, 1, 2, 1, 1],
    layers: [
      {color: 2, ratio: 0.176, eat: [0], brush: 3, min: 0.003, max: 0.022, compact: 0.8, drift: 0.8, jitter: 1.2, wander: 0.4, stratify: 4, flow: 3.6, rough: {amp: 9, w: 40, h: 14},
        fray: {smooth: 1, gap: 4, size: 2, walk: 8, notch: 0.5, loose: 0.15, in: 0.06, hole: 2, reach: 8}},
      {color: 2, ratio: 0.015, eat: [0], brush: 2, min: 0.0001, max: 0.0010, compact: 0.6, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 4},
      {color: 1, ratio: 0.115, eat: [0], brush: 3, min: 0.012, max: 0.034, compact: 0.8, drift: 0.8, jitter: 1.2, wander: 0.4, stratify: 3, flow: 3.6, rim: 3, rough: {amp: 9, w: 40, h: 14}},
      {color: 3, ratio: 0.115, eat: [0], brush: 3, min: 0.012, max: 0.034, compact: 0.8, drift: 0.8, jitter: 1.2, wander: 0.4, stratify: 3, flow: 3.6, rim: 3, rough: {amp: 9, w: 40, h: 14}},
      {color: 4, ratio: 0.095, eat: [0], brush: 3, min: 0.006, max: 0.026, compact: 0.8, drift: 0.8, jitter: 1.2, wander: 0.4, stratify: 4, flow: 3.6, rim: 3, rough: {amp: 9, w: 40, h: 14}},
      {color: 0, ratio: 0.025, eat: [1,3,4], brush: 3, min: 0.0015, max: 0.006, compact: 0.5, drift: 1.0, jitter: 1.4, wander: 0.4, stratify: 3, flow: 7},
      {color: 1, ratio: 0.012, eat: [0], brush: 2, min: 0.0002, max: 0.002, compact: 0.6, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 3, rim: 2,
        fray: {smooth: 1, gap: 3, size: 2, walk: 9, notch: 0.5, loose: 0.15, in: 0.2, hole: 2, reach: 12}},
      {color: 3, ratio: 0.012, eat: [0], brush: 2, min: 0.0002, max: 0.002, compact: 0.6, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 3, rim: 2,
        fray: {smooth: 1, gap: 3, size: 2, walk: 9, notch: 0.5, loose: 0.15, in: 0.2, hole: 2, reach: 12}},
      {color: 4, ratio: 0.012, eat: [0], brush: 2, min: 0.0002, max: 0.002, compact: 0.6, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 3, rim: 2,
        fray: {smooth: 1, gap: 3, size: 2, walk: 9, notch: 0.5, loose: 0.15, in: 0.2, hole: 2, reach: 12}},
      {color: 1, ratio: 0.020, eat: [0], brush: 2, min: 0.00006, max: 0.0009, compact: 0.5, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 3, rim: 1},
      {color: 0, ratio: 0.017, eat: [1,3,4], brush: 2, min: 0.00006, max: 0.0008, compact: 0.5, drift: 1.0, jitter: 1.4, wander: 0.4, flow: 4},
    ],
    // 実測: node tools/extract-palette.mjs refs/private/m2008tr.jpg 3 --max-edge=600 --core=2 --median=3 --chroma=4
    // 透かしの上下だけを切り出して測っても、どの色も差は各成分 6 以内
    colors: [
      {name:'オリーブグリーン', hex:'#96907c'},
      {name:'カーキ',           hex:'#c4b093'},
      {name:'レッドブラウン',   hex:'#9f8178'},
    ],
  },
  // WAVEPAT 風 (韓国海兵隊 2010、물결무늬)。参照は布地の写真 (refs/private/wavepat.jpg、600px 角) で、目視比較と実測だけに使う。
  // 再現する特徴 (参照を照明むらを除いて 4 色に分け、102 セル角の格子に直して測った値):
  //   - 1 セルは約 5.8px → 512px に 102 セル。輪郭はセル単位で硬い → cell 5、growDither 0。
  //     偶数の 4 / 6 では 128 / 85 セルになり実物から離れる。奇数なので、アプリの既定 (基準寸法 768px) では 96 セルになる
  //   - 面積比は黒 0.36 / 緑 0.18 / サンド 0.20 / ライトタン 0.26。黒が最も大きくつながる → 黒を index 0 の地にする
  //   - 塊も筋も斜めに流れ、向きは場所で緩やかに変わる。17 セル角の窓で測ると約 7 割が右上がり (最大約 50 度) で、
  //     残りはほぼ水平、右下がりは少ない → 全層が 1 つの flowField を共有し、右上がりを中心に振る
  //   - ライトタンの大きな面に、サンドの細い筋が 1〜3 セルおきに並んで波紋になる → 大きな面を先に置き、
  //     その上だけに強い flow の筋を刷る。apart で隣の筋と離さないと、筋が接して太い塊に戻る
  //   - 波紋の外は、短く流れる塊と 1〜2 セルの粒が 4 色とも細かく入り組む → 小さい塊と粒の層を後から重ねる
  // 実物の柄に混じる海兵隊の紋章は再現しない
  wavepat: {
    name:'WAVEPAT 風 (韓国海兵隊 2010)', kind:'growth', ref:'wavepat',
    cell:5, growDither:0, sizeByWidth:true,
    flowField:{angle:.55, sway:.75, waves:3},
    layers:[
      {color:1, ratio:.27, eat:[0], min:.002, max:.012, compact:.3, drift:.6, jitter:1.2, wander:.3, flow:1.6, stratify:6},
      {color:3, ratio:.24, eat:[0,1], min:.025, max:.05, compact:.6, drift:.6, jitter:.8, wander:.3, flow:1.4, stratify:2},
      // 波紋の筋。濃い筋は少しだけ混ぜる
      {color:2, ratio:.09, eat:[3], min:.0006, max:.0022, compact:0, drift:.6, jitter:.8, wander:.3, flow:9, apart:1},
      {color:1, ratio:.012, eat:[3], min:.0004, max:.001, compact:0, drift:.6, jitter:.8, wander:.3, flow:9, apart:1},
      // 波紋の外の小さい塊
      {color:3, ratio:.12, eat:[0,1], min:.0008, max:.006, compact:.3, drift:.6, jitter:1.2, wander:.3, flow:2},
      {color:1, ratio:.045, eat:[0], min:.0003, max:.0016, compact:.3, drift:.6, jitter:1.2, wander:.3, flow:2},
      {color:2, ratio:.085, eat:[0,1], min:.0003, max:.0016, compact:.1, drift:.6, jitter:1.2, wander:.3, flow:3, apart:1},
      {color:0, ratio:.02, eat:[1,3], min:.0004, max:.002, compact:.2, drift:.6, jitter:.8, wander:.3, flow:4},
      // 粒
      {color:2, ratio:.02, eat:[0,1,3], min:.0001, max:.0002},
      {color:3, ratio:.012, eat:[0,1,2], min:.0001, max:.0002},
    ],
    // 実測: node tools/extract-palette.mjs refs/private/wavepat.jpg 5 --max-edge=600 --core=1 --median=3 --chroma=2 --crop=0,326,600,274
    // 透かしより下だけで測る (上半分は布のしわで明暗が大きく振れる)。5 つのうち #a6a5a6 は、しわの影に入ったライトタンなので使わない
    colors:[{name:'ブラック', hex:'#5d6165'}, {name:'オリーブグリーン', hex:'#6e736b'}, {name:'サンド', hex:'#7f8480'}, {name:'ライトタン', hex:'#c0c1c2'}],
  },
  m64pt: {
    // ポルトガル軍の縦リザード (M1964、通称 M1963)。実物の特徴 (参照の一辺 600px を 4 色に色分けして測った値):
    //   - 赤褐色と緑の筆跡が縦に走り、赤褐色を中心に右下がりの太い帯も横切る。どちらも毛の筋はほぼ真下を向き、
    //     帯の掠れも縦に垂れる → 平筆を下へ引いた跡 (broom)。縦の縞と斜めの帯は、筆の幅と上端の傾きだけで描き分ける
    //   - 縁は、引き始めが滑らかで、引き終わりと片側の横縁だけが細い指と短い線に割れる → broom の fray / dash / fringe
    //   - 2 色が重なった所は暗い茶になり、下の縞の形が透けて見える → 半透明の版 (overprint)
    // 太さ: 地の幅 52px、赤褐色 102px、緑 71px (横方向の長さの加重中央値)。TAP47 (lizard) を 90 度回すと、この 1/2〜1/3 で細かすぎる。
    // 半分のスケールにすると太さは近づくが、ソースの拡大で輪郭が階段になり、毛の向きも縞と一緒に曲がる。
    // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'M1964 縦リザード風 (ポルトガル)', kind:'layered', ref:'m64pt',
    // 実測: node tools/extract-palette.mjs refs/private/m64pt.jpg 4 --core=2 --max-edge=600 --median=7 --chroma=3
    // (中央の透かしの帯 y 281〜320 を除いた版ごとの中央値とは、どの色も RGB 各 3 以内で一致する)。
    // 文献では地は「ペールグリーン」だが、参照の布は黄みの砂色なので実測に従う
    colors:[{name:'サンド', hex:'#dbc38f'}, {name:'レッドブラウン', hex:'#935f58'}, {name:'グリーン', hex:'#7d7662'}, {name:'ダークブラウン', hex:'#71544c'}],
    flat:true, iso:true, minFrag:16, rippleSize:[60,60],
    // 面積比の実測 (透かしの帯を除く): 地 0.31 / 赤褐色 0.19 / 緑 0.24 / 重なり 0.26。cover はそれぞれ重なりを含む
    overprint:[[1, 2, 3]],
    patches:[],
    marks:[
      {color:2, ripple:2, round:2, cover:.5, draw:[
        {ink:'broom', n:4, wide:[110,230], len:[520,900], slant:[-1.1,1.3], r:[6,7.5], fray:[.15,.4], taper:.35, dash:.68, slit:3, fringe:.55, gap:380, tries:30},
        {ink:'broom', n:2.1, wide:[380,560], len:[170,290], slant:[.35,.75], r:[6,7.5], fray:[.3,.65], taper:.7, dash:.68, slit:3, fringe:.3, gap:420, tries:30}]},
      {color:1, ripple:2, round:2, cover:.453, draw:[
        {ink:'broom', n:2.6, wide:[420,640], len:[220,380], slant:[.4,.9], r:[6,7.5], fray:[.3,.65], taper:.7, dash:.68, slit:4, fringe:.55, gap:420, tries:30},
        {ink:'broom', n:2.8, wide:[120,240], len:[450,800], slant:[-1.1,1.3], r:[6,7.5], fray:[.15,.4], taper:.35, dash:.68, slit:3, fringe:.55, gap:380, tries:30}]},
    ],
  },
  // スイス軍 TAZ 90 (1993 年〜)。形状は TAZ90_PATTERN のコメントを参照。
  taz90: {
    name:'TAZ 90 風 (スイス)', kind:'layered', ref:'taz90', ...TAZ90_PATTERN,
    // 実測: node tools/extract-palette.mjs refs/private/taz90.jpg 4 --core --max-edge=960 --median=5 --chroma=3
    // 二次資料が黒と呼ぶ版は、この布の写真では紫がかった濃紺に写る
    colors:[{name:'タン', hex:'#c1a880'}, {name:'レッドブラウン', hex:'#875855'}, {name:'ネイビー', hex:'#4b4656'}, {name:'グリーン', hex:'#808853'}],
  },
  // 乾燥地の派遣用の配色違い。色の対応は kamouflage.net の説明 (黒 → 赤茶、茶 → タン、緑 → 淡緑、カーキ → 砂色) に従う
  taz07: {
    name:'TAZ 07 風 (スイス)', kind:'layered', ref:'taz07', ...TAZ90_PATTERN,
    // 実測: node tools/extract-palette.mjs refs/private/taz07.jpg 5 --core --max-edge=600 --median=7 --chroma=2 --flatten=200
    // (5 番目は透かし)。上下で明るさが違う写真なので平坦化する。砂色は灰色に写るが、色被りは補正しない
    colors:[{name:'ペールサンド', hex:'#a4a1a0'}, {name:'モーブブラウン', hex:'#927f80'}, {name:'レッドブラウン', hex:'#73514f'}, {name:'ペールグレーグリーン', hex:'#7d938a'}],
  },
  // TAZ 90 の後継の配色違い (Multiumfeld-Tarnmuster 16)。黒をなくし、茶とベージュに寄せた。
  // Camopedia は地をタンかカーキとする。緑の塊の隙間に残る小片がタンなので、タンを地とした
  mut16: {
    name:'MUT 16 風 (スイス)', kind:'layered', ref:'mut16', ...TAZ90_PATTERN,
    // 実測: node tools/extract-palette.mjs refs/private/mut16.jpg 4 --core --max-edge=960 --median=5 --chroma=3
    colors:[{name:'タン', hex:'#877053'}, {name:'カーキブラウン', hex:'#67523a'}, {name:'ダークブラウン', hex:'#372520'}, {name:'グリーン', hex:'#4d522e'}],
  },
  // DPDU 風 (オーストラリア、DPCU の砂漠向け配色)。2003 年に承認された 5 色の版。図案は auscam と同じで、色だけを替える。
  //   - 根拠: DPCU と DPDU の布の写真を版に分け、回転・拡大・移動を総当たりして重ねると、1.4 倍・2 度の位置で版が対応する
  //     (版の相互情報量 0.43。鏡像で総当たりした最良値は 0.14)。別の DPDU の写真でも、同じ色の組が対応する
  //   - 重ねた位置での一致: 地 82%、緑→淡い灰緑、橙→淡い灰 (85%)、中間の茶→藤色 72%、暗緑→赤茶 85%
  //   - 淡い 2 色は明るさが近く、色分けだけでは緑の版が二分される。DPCU の版ごとに DPDU 側の色を測ると、
  //     緑の版のほうが黄緑に、橙の版のほうが赤みに寄るので、それで決めた
  //   - 明度順では対応しない。DPCU で 2 番目に暗い茶が藤色になり、最も暗い緑が赤茶になる
  dpdu: {
    name: 'DPDU 風 (オーストラリア)', kind: 'quilt', ref: 'dpdu', ...AUSCAM_PATTERN,
    // 実測: node tools/extract-palette.mjs refs/private/dpdu.jpg 6 --core=3 --max-edge=600 --median=5 --chroma=3 (残る 1 クラスタは透かしの黄)
    // 室内の布地写真で、全体が暗く黄色に寄る。着用写真では淡い 2 色が青みの灰に見えるが、基準にできる無彩色が無いので補正しない
    colors: [
      {name:'サンドイエロー',     hex:'#c4b28b'},
      {name:'ペールグレーグリーン', hex:'#ab9e88'},
      {name:'ペールグレー',       hex:'#ac9b90'},
      {name:'モーヴグレー',       hex:'#9a8188'},
      {name:'レッドブラウン',     hex:'#72422f'},
    ],
  },
  cadpat_ar: {
    // CADPAT の乾燥地型。cadpat (温帯林型) とは別の図案で、配色替えでは作れない。
    // 実物の特徴 (布の写真 600px。1 セル約 8.35px で 71×71 セルに落として数えた値):
    //   - 3 色。サンドとモーブが広い面で入り組み、ダークブラウンは離れた小片。面積比 0.49 / 0.40 / 0.11
    //     → 温帯林型の 4 色を重ねる層構成ではなく、地 + 大きな塊 1 層 + 小片 1 層にする
    //   - モーブの最大の塊は 1700 セルを超え、布の端まで続く。着用写真では縦に長く連なる
    //     → min / max を温帯林型の 15〜23 倍にし、elongY を付ける。円く育つのを rough で崩す
    //   - 2 色の境目は 1 セルずつほつれ、離れた 1〜2 セルの粒が両側に散る。粒は面の内側にもある
    //     → fray (size 1) と、サンド・モーブそれぞれの細かい層
    //   - ダークブラウンの小片は 50〜130 セルが中心で、縁が角張って枝を出す。サンドにもモーブにも同じくらい接する
    //     → compact を下げ、どちらの色も食う。1〜8 セルの点を別の層で足す
    //   - 境目の点描 (growDither) は、ほつれが細かいノイズに変わるので使わない
    // 参照は権利表記の無い布の写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name: 'CADPAT AR 風 (カナダ)', kind: 'growth', ref: 'cadpat_ar',
    cell: 4, growDither: 0, sizeByWidth: true,
    layers: [
      {color: 1, ratio: 0.44, eat: [0], min: 0.035, max: 0.095, compact: 0.9, drift: 0.8, elongY: 0.8, jitter: 1.2, wander: 0.4, stratify: 3, rough: {amp: 7, w: 22, h: 30},
        fray: {gap: 2, size: 1, walk: 4, notch: 0.5, loose: 0.5, in: 0.5, hole: 1, reach: 7}},
      {color: 0, ratio: 0.022, eat: [1], min: 0.00012, max: 0.0008, compact: 0.4, jitter: 1.5, elongX: 0.5},
      {color: 1, ratio: 0.034, eat: [0], min: 0.00006, max: 0.0008, compact: 0.4, jitter: 1.5, elongX: 0.5},
      {color: 2, ratio: 0.108, eat: [0,1], min: 0.0018, max: 0.0080, compact: 0.45, drift: 1.6, elongY: 0.5, jitter: 1.2, wander: 0.5, stratify: 5, rough: {amp: 7, w: 7, h: 9},
        fray: {gap: 4, size: 1, walk: 3, notch: 0.4, loose: 0.3, in: 0.15, hole: 1, reach: 4, holeColors: [0,1]}},
      {color: 2, ratio: 0.009, eat: [0,1], min: 0.00006, max: 0.0005, compact: 0.4, jitter: 1.5},
    ],
    // 実測: node tools/extract-palette.mjs refs/private/cadpat_ar.jpg 3 --max-edge=600 --median=5 --chroma=3 --core=2
    // 室内の写真で赤みに寄っているが、基準にできる無彩色が無いので補正しない
    colors: [
      {name:'サンド',       hex:'#b09474'},
      {name:'モーブブラウン', hex:'#947160'},
      {name:'ダークブラウン', hex:'#683f2e'},
    ],
  },
  daguet: {
    // フランスの砂漠迷彩 (通称ダゲ)。CCE の砂漠版とされるが、CCE の枝状の黒にあたる版が無く、形も大きいので、CCE の図案 (cce) は使わない。
    // 実物の特徴 (数値は Commons の図 daguet3.png の実測。布の写真 daguet.jpg と同じ形が写っていて、それより広い範囲が見える):
    //   - 3 色。明るいベージュが半分以上を占め、何も無い広い帯が残る。面積比 0.56 / 0.18 / 0.26
    //   - 暗いベージュと茶は、画面の幅を超える横長の帯。水平に近い境目が垂直に近い境目の 1.9 倍ある
    //     → 長い brush と、先の細る sweep を、傾きを抑えて重ねる
    //   - 茶の縁の 4 割強は暗いベージュに接し、2 色の帯が上下に寄り添う → beside。ただし帯の端で重なることが多く、接する割合は 3 割前後にとどまる
    //   - 帯の縁に、くちばし形の明るい抜きが食い込む → 帯の後に、地色の短い sweep を縁へ寄せて刷る
    //   - 縁は細かく波打つが、枝も掠れも無い → 小さい rippleSize と弱い丸め
    // 横長のノイズの面 (patches) では作れない。タイルの幅に 2 周期を下回る横の波長を入れられず、帯が縦へ太って塊になる。
    // 寸法は、布の写真 (daguet.jpg) の一辺を ×1 の約 300px とみなす。写真どおりの倍率では帯が 2〜3 本しか入らない
    name:'ダゲ風 (フランス)', kind:'layered', ref:'daguet',
    // 実測: node tools/extract-palette.mjs refs/private/daguet3.png 3 --core=2
    // 布の写真は橙か灰に色が被るので、「公式の色」と説明された Commons の図 (CC0) で測った。茶は着用写真 (#5d3f37) とも近い
    colors:[{name:'ライトベージュ', hex:'#d3b18e'}, {name:'ダークベージュ', hex:'#a29275'}, {name:'ブラウン', hex:'#5b3d3a'}],
    flat:true, iso:true, plan:8, minFrag:900, rippleSize:[44,32],
    patches:[],
    marks:[
      {color:1, ripple:10, round:3, cover:.275, draw:[
        {ink:'brush', n:1.4, len:[840,1140], r:[62,92], slope:[-.06,.06], bow:.06, lobes:.7, gap:560, tries:60},
        {ink:'sweep', n:.8, len:[520,820], r:[74,104], angle:[-.1,.1], bend:.35, wave:.2, fork:.6, spread:.6, gap:560, tries:60}]},
      {color:0, ripple:10, round:3, cover:.035, draw:[
        {ink:'sweep', n:1.8, len:[150,260], r:[32,50], angle:[-.25,.25], bend:.5, wave:.4, fork:.8, spread:.9, gap:400, tries:80, beside:0}]},
      {color:2, ripple:10, round:3, cover:.285, draw:[
        {ink:'sweep', n:1.6, len:[620,920], r:[66,98], angle:[-.12,.12], bend:.4, wave:.2, fork:1, spread:.6, gap:560, tries:60, beside:0},
        {ink:'brush', n:1.5, len:[760,1080], r:[46,76], slope:[-.1,.1], bow:.12, lobes:.5, gap:560, tries:60, beside:0}]},
      {color:0, ripple:10, round:3, cover:.035, draw:[
        {ink:'sweep', n:2, len:[150,260], r:[34,52], angle:[-.25,.25], bend:.5, wave:.4, fork:.8, spread:.9, gap:400, tries:80, beside:2}]},
    ],
  },
  wineleaf53: {
    // 米海兵隊の 1953 年型シェルターハーフと 1959 年型ヘルメットカバーの、葉の面。裏の雲の面は mitchell53。
    // 実物の特徴 (参照の一辺 600px を色分けして測った値) と、それを担う仕組み:
    //   - 切れ込みのある大きな葉が、縦から斜め 45 度ほどの向きで散る。全形の見える葉は長さ約 290px、幅約 200px。
    //     縁には大小の丸い歯が並ぶ → 筆致 blade の裂片と teeth
    //   - どの葉も、葉脈は中央の 1 本だけ。側脈は無い。太さは 4px 前後で、色は葉の色ごとに決まる
    //     (オリーブの葉に青緑、青緑の葉に赤茶、茶の葉に黄緑) → 版の vein。黄緑は独立した色とせず、オリーブで刷る
    //   - 小さいオレンジの葉が、茶の葉に少し重なって載る。葉脈は見えない → beside
    //   - 赤茶の小枝が地に走り、葉の下へ潜る。根元が太く、先は細い → 筆致 twig を最初に刷る
    // オリーブと青緑の上下は場所で入れ替わるので、オリーブを青緑の前後 2 回に分けて刷る
    // 参照は権利表記の無い布地写真なので、ソース図案は作らず目視比較と実測にだけ使う
    name:'ワインリーフ風 (米海兵隊 1953 リーフ面)', kind:'layered', ref:'wineleaf53',
    // 実測: 2 つの緑は色が近く、照明のむらで k-means が明暗に割るので、参照を 9px のメディアンでならし、色ごとに選んだ点の Lab 値
    // (色度 2.5 倍) に最も近い版へ画素を分け、緑は葉 1 枚ごとに葉脈の色でどちらかに決めた。輪郭から 5px 以上内側
    // (細い赤茶だけ 2px) の中央値を採った (中央の透かしの帯 y 278〜325 を除く)
    colors:[{name:'ペールグリーン', hex:'#93966b'}, {name:'オリーブグリーン', hex:'#717e53'}, {name:'ブルーグリーン', hex:'#677b5b'}, {name:'ダークブラウン', hex:'#6d6f53'}, {name:'オレンジ', hex:'#a97e44'}, {name:'レッドブラウン', hex:'#926a5a'}],
    // 面積比の実測: 地 0.28 / オリーブ 0.27 / 青緑 0.25 / 茶 0.14 / オレンジ 0.04 / 赤茶 0.02。cover は後の版に覆われる分を含む
    flat:true, iso:true, plan:8, minFrag:120,
    patches:[],
    marks:[
      {color:5, ripple:0, round:0, cover:.045, resize:[.8,1.25], hair:true, draw:[
        {ink:'twig', n:2.6, len:[330,460], r:[9,13], fork:.4, gap:600, tries:30}]},
      {color:1, ripple:0, round:2, cover:.18, resize:[.85,1.2], avoid:0, vein:{color:2, r:3.4}, draw:[WINE_LEAF(2.2)]},
      {color:3, ripple:0, round:2, cover:.31, resize:[.85,1.2], avoid:[0,1], vein:{color:1, r:3.4}, draw:[WINE_LEAF(3.6, [270,380])]},
      {color:4, ripple:0, round:2, cover:.055, resize:[.85,1.2], avoid:0, draw:[
        {ink:'blade', n:2.2, len:[180,225], wide:[.75,.95], side:[2,3], vary:.45, tilt:[0,.8], teeth:[{r:[4,9], step:2.3, out:[-.45,.3]}], gap:700, tries:40, beside:2}]},
      {color:2, ripple:0, round:2, cover:.26, resize:[.85,1.2], avoid:[0,3,4], vein:{color:5, r:2.4}, draw:[WINE_LEAF(3.4)]},
      {color:1, ripple:0, round:2, cover:.17, resize:[.85,1.2], avoid:[0,1,3,4], vein:{color:2, r:3.4}, draw:[WINE_LEAF(2)]},
    ],
  },
  // 海自デジタル迷彩風 (海上自衛隊の青紫系の作業服)。識別点 (参照の実測面積比 54 / 36 / 5 / 5%) と再現:
  //   - 暗い青紫が地で、青灰の塊が横へ長く連なる → index 0 を地にし、大きい塊と小片の 2 段で elongX を強めて成長させる
  //   - 明るい色は青灰の塊に沿って細く走る → 青灰を種にした筋 (seedNear) と、青灰の内側の小片
  //   - 最暗色は地の側に、短い横長の片で点在する → 地だけを食わせる
  //   - ピクセルが細かく、輪郭に 1〜2 マスの刻みが並ぶ → cell 2 と、最後の微小な 3 層
  jmsdf_digital: {
    name: '海自デジタル迷彩 (海上自衛隊)', kind: 'growth', ref: 'jmsdf_digital',
    cell: 2, growDither: 0, sizeByWidth: true,
    layers: [
      {color: 1, ratio: 0.310, eat: [0], brush: 2, min: 0.004, max: 0.022, compact: 0.2, drift: 1.2, elongX: 2.6, jitter: 1.4, wander: 0.6, rough: {amp: 5, w: 14, h: 4}, stratify: 5},
      {color: 1, ratio: 0.100, eat: [0], brush: 2, min: 0.0003, max: 0.003, compact: 0.2, drift: 1.2, elongX: 2.6, jitter: 1.4, wander: 0.6, rough: {amp: 5, w: 14, h: 4}, stratify: 8},
      {color: 3, ratio: 0.043, eat: [0], brush: 2, min: 0.0009, max: 0.0022, compact: 0, drift: 1.4, elongX: 3.4, jitter: 1.4, wander: 0.5, rough: {amp: 4, w: 8, h: 4}, stratify: 5},
      {color: 2, ratio: 0.034, eat: [0,1], seedNear: 1, brush: 2, min: 0.0008, max: 0.0024, compact: -0.3, drift: 1.2, elongX: 2.4, jitter: 1.6, wander: 0.6, rough: {amp: 5, w: 8, h: 4}, stratify: 4},
      {color: 2, ratio: 0.014, eat: [1], brush: 2, min: 0.0001, max: 0.0006, compact: -0.2, drift: 1.2, elongX: 2.0, jitter: 1.6, wander: 0.6, stratify: 7},
      {color: 0, ratio: 0.016, eat: [1,2], brush: 2, min: 0.00005, max: 0.0002, compact: 1.0, drift: 1.0, elongX: 1.0, jitter: 1.2},
      {color: 1, ratio: 0.010, eat: [0,3], brush: 2, min: 0.00005, max: 0.0002, compact: 1.0, drift: 1.0, elongX: 1.0, jitter: 1.2},
      {color: 3, ratio: 0.006, eat: [0], brush: 2, min: 0.00005, max: 0.0003, compact: 1.0, drift: 1.0, elongX: 1.0, jitter: 1.2},
    ],
    // 実測: node tools/extract-palette.mjs refs/private/jmsdf_digital.jpg 4 --core=1 --max-edge=600 --median=3 --chroma=2 --flatten=80 --crop=0,0,600,290
    // (透かしより上だけを使う)。資料は「青」と書くが、参照の布地写真では紫に寄る。別の写真で色かぶりを確かめられていないので、補正せず実測値のまま使う
    colors: [
      {name:'パープルブルー',   hex:'#5c5375'},
      {name:'ブルーグレー',     hex:'#757a99'},
      {name:'ペールブルー',     hex:'#abb0cc'},
      {name:'ダークグレー',     hex:'#3f3c4c'},
    ],
  },
  // マレーシア海軍デジタル迷彩風。識別点 (参照の実測面積比 41 / 33 / 24 / 3%) と再現:
  //   - 砂漠用に見える灰茶とオフホワイトがほぼ同量で入り組み、どちらが地とも言えない → 灰茶を初期値にし、
  //     オフホワイトを食い込む形 (compact 負) で成長させてから、灰茶で少し食い戻す
  //   - 青は数マスの塊から細片まで連続した大きさで全面に散る → 大・中・小の 3 段に分ける
  //   - 濃い青は最小面積で、丸くまとまった小さな塊 → compact を高くして最後に刷る
  //   - 横長の偏りが弱い → elongX はほぼ 1
  rmn_digital: {
    name: 'マレーシア海軍デジタル迷彩', kind: 'growth', ref: 'rmn_digital',
    cell: 4, growDither: 0, growClean: true, sizeByWidth: true,
    layers: [
      {color: 2, ratio: 0.130, eat: [0], brush: 2, min: 0.008, max: 0.020, compact: 0.4, drift: 1.2, elongX: 1.2, jitter: 1.4, wander: 0.6, rough: {amp: 4, w: 8, h: 6}, stratify: 3},
      {color: 1, ratio: 0.270, eat: [0,2], brush: 2, min: 0.002, max: 0.012, compact: -0.3, drift: 1.2, elongX: 1.0, jitter: 1.6, wander: 0.8, rough: {amp: 5, w: 6, h: 5}, stratify: 6},
      {color: 2, ratio: 0.170, eat: [0,1], brush: 2, min: 0.0010, max: 0.006, compact: -0.3, drift: 1.2, elongX: 1.0, jitter: 1.6, wander: 0.8, rough: {amp: 5, w: 6, h: 5}, stratify: 8},
      {color: 0, ratio: 0.050, eat: [1,2], brush: 2, min: 0.0005, max: 0.003, compact: -0.3, drift: 1.2, elongX: 1.0, jitter: 1.6, wander: 0.8, stratify: 7},
      {color: 1, ratio: 0.100, eat: [0,2], brush: 2, min: 0.0004, max: 0.0024, compact: 0, drift: 1.2, elongX: 1.0, jitter: 1.4, wander: 0.7, stratify: 8},
      {color: 1, ratio: 0.075, eat: [0,2], min: 0.0002, max: 0.0012, compact: -0.2, drift: 1.4, elongX: 1.0, jitter: 1.6, wander: 0.7, stratify: 10},
      {color: 2, ratio: 0.080, eat: [0,1], brush: 2, min: 0.0003, max: 0.0020, compact: 0, drift: 1.2, elongX: 1.0, jitter: 1.4, wander: 0.7, stratify: 9},
      {color: 3, ratio: 0.027, eat: [0,1,2], brush: 2, min: 0.0004, max: 0.0013, compact: 1.4, drift: 0.8, jitter: 1.0, stratify: 6},
    ],
    // 実測: node tools/extract-palette.mjs refs/private/rmn_digital.jpg 4 --core=2 --max-edge=600 --median=5 --chroma=2 --crop=0,0,600,270
    // ネイビーブルーは小さく混色に埋もれるので、その塊がある範囲だけで測る: 4 --core=1 --max-edge=600 --chroma=1.5 --crop=400,370,200,130
    colors: [
      {name:'グレーブラウン', hex:'#a5988c'},
      {name:'オフホワイト',   hex:'#d3d2ca'},
      {name:'ブルー',         hex:'#73849e'},
      {name:'ネイビーブルー', hex:'#565f7c'},
    ],
  },
  // フィリピン沿岸警備隊デジタル迷彩風。識別点 (参照 2 区画の実測面積比 43〜45 / 28〜41 / 6〜14 / 10〜13%) と再現:
  //   - 灰緑と紺が大きく組み合い、面積が近い → 灰緑を初期値にして紺の大きな塊を重ね、小片で境を崩す
  //   - 明灰と黒はどちらも横へ流れる中くらいの塊 → elongX を 2 以上にする。黒のほうがまとまりが強いので compact を上げる
  //   - 黒は明灰を避け、灰緑と紺の上に載る → eat: [0,1]
  //   - 明灰の周りに細かい片が散る → 最後の小片の層
  pcg_blue: {
    name: 'フィリピン沿岸警備隊デジタル迷彩', kind: 'growth', ref: 'pcg_blue',
    cell: 4, growDither: 0, growClean: true, sizeByWidth: true,
    layers: [
      {color: 1, ratio: 0.360, eat: [0], brush: 2, min: 0.006, max: 0.030, compact: 0.1, drift: 1.4, elongX: 1.6, jitter: 1.4, wander: 0.6, rough: {amp: 4, w: 9, h: 5}, stratify: 4},
      {color: 1, ratio: 0.130, eat: [0], min: 0.0002, max: 0.003, compact: 0, drift: 1.4, elongX: 1.4, jitter: 1.4, wander: 0.7, stratify: 8},
      {color: 0, ratio: 0.040, eat: [1], min: 0.0002, max: 0.002, compact: 0, drift: 1.2, elongX: 1.4, jitter: 1.4, wander: 0.7},
      {color: 2, ratio: 0.078, eat: [0,1], min: 0.0010, max: 0.006, compact: -0.2, drift: 1.6, elongX: 2.2, jitter: 1.4, wander: 0.6, rough: {amp: 4, w: 9, h: 4}, stratify: 5},
      {color: 3, ratio: 0.110, eat: [0,1], brush: 2, min: 0.0010, max: 0.007, compact: 0.4, drift: 1.6, elongX: 2.4, jitter: 1.2, wander: 0.5, stratify: 5},
      {color: 0, ratio: 0.012, eat: [1,3], min: 0.0001, max: 0.0005, compact: 0.6, drift: 1.0, elongX: 1.2, jitter: 1.2},
      {color: 2, ratio: 0.025, eat: [0,1], min: 0.0001, max: 0.0010, compact: 0.2, drift: 1.0, elongX: 1.6, jitter: 1.2, stratify: 6},
    ],
    // 実測: node tools/extract-palette.mjs refs/private/pcg_blue.jpg 4 --core=2 --max-edge=600 --median=5 --chroma=2 --crop=0,0,600,255 (透かしより上だけを使う)
    colors: [
      {name:'グレーグリーン', hex:'#647174'},
      {name:'ネイビーブルー', hex:'#304156'},
      {name:'ライトグレー',   hex:'#b3b2b2'},
      {name:'ブラック',       hex:'#262624'},
    ],
  },
  // DPNU 風 (オーストラリア海軍)。陸軍の DPCU (auscam) の図案をそのまま灰色系に替えたものなので、図案とパラメータは auscam と共有し、
  // 色だけを替える。DPCU と DPNU の布地写真 (Camopedia の Australia3.jpg と Australia9.jpg) を重ねると約 0.78 倍で図案が一致する。
  //   - 版と色の対応はその重なりで決めた。オリーブグリーン → ミッドブラウン (94%)、グレー → ミッドグリーン (81%)、
  //     ペールグレー → サンド (75%)。ライトグレーは 44% がオレンジに重なり、オレンジに当たる色はほかに無い。
  //     写真に写る面積や色味で決めると、グレーとオリーブグリーンが入れ替わる
  //   - 参照ではオリーブグリーンが 2 割ほどあるが、形状を共有するため生成では 1 割に満たない
  dpnu: {
    name: 'DPNU (オーストラリア海軍)', kind: 'quilt', ref: 'dpnu', ...AUSCAM_PATTERN,
    // 実測: node tools/extract-palette.mjs refs/private/dpnu.jpg 6 --core=3 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
    colors: [
      {name:'ペールグレー',   hex:'#a7a9a9'},
      {name:'グレー',         hex:'#6d7072'},
      {name:'ライトグレー',   hex:'#888b8b'},
      {name:'オリーブグリーン', hex:'#666e63'},
      {name:'ダークグレー',   hex:'#434b55'},
    ],
  },
  // 99 式 海洋迷彩風 (中国海軍)。M81 ウッドランドの図案を青系に替えたものとされるため、図案とパラメータは woodland と共有し、色だけを替える。
  // 図案が同一だとは参照画像の位置合わせでは確かめられなかった。
  //   - 版と色の対応は面積比で決めた (参照 19 / 27 / 37 / 16% に対し、サンド 24 / グリーン 27 / ブラウン 33 / ブラック 16%)
  //   - 淡いラベンダーが最も明るく、黒い枝が最上層に載る → サンドとブラックの版に当てる
  pla99_navy: {
    name: '99 式 海洋迷彩 (中国海軍)', kind: 'quilt', src: 'm81', ref: 'pla99_navy',
    kBase: 0.95, patchR: 185, organic: true, topLayer: 3,
    frac: [0.24, 0.27, 0.333, 0.157], divw: [1, 1, 1, 2.4],
    // 実測: node tools/extract-palette.mjs refs/private/pla99_navy.jpg 5 --core=3 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
    colors: [
      {name:'ペールラベンダー', hex:'#d3dbec'},
      {name:'スレートブルー',   hex:'#59586d'},
      {name:'ブルーグレー',     hex:'#939cb5'},
      {name:'ブラック',         hex:'#494640'},
    ],
  },
  k17_navy: {
    name:'K17 海軍型 (ベトナム)', kind:'layered', ref:'k17_navy', ...K17_PATTERN,
    // 実測: node tools/extract-palette.mjs refs/private/k17_navy.jpg 5 --core=2 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
    // 青は写真で紫に寄る。中立な別の布の写真が無いので補正しない
    colors:[{name:'オレンジブラウン', hex:'#ae6937'}, {name:'ネイビーブルー', hex:'#353969'}, {name:'ブラウンブラック', hex:'#322326'}, {name:'ペールブルー', hex:'#b9ccd6'}],
  },
  k17_coast: {
    name:'K17 沿岸警備隊型 (ベトナム)', kind:'layered', ref:'k17_coast', ...K17_PATTERN,
    // 実測: node tools/extract-palette.mjs refs/private/k17_coast.jpg 5 --core=2 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
    // 参照の面積比は灰 39 / 青 26 / 黒 17 / 淡い水色 18%。最も広い灰を海軍型のタンの版に当てる
    colors:[{name:'ブルーグレー', hex:'#5d8194'}, {name:'ブルー', hex:'#053d70'}, {name:'ブラック', hex:'#192130'}, {name:'ペールブルー', hex:'#95b4b9'}],
  },
  // K07 沿岸警備隊型 (ベトナム)。M81 系の 4 色の図形を横へ伸ばした布で、枝のある濃紺が最上層に載る。CCE と同じく M81 の図案を srcAspect で伸ばして作る。
  //   - 参照の塊は CCE より平たい → srcAspect 1.8
  //   - 水色は細長い少数の塊で 1 割しか無い → サンドの版に当て、frac を参照の面積比 (11 / 29 / 33 / 26%) に寄せる。
  //     M81 のサンドはもともと 24% あるので、生成では 1 割台の半ばまでしか下がらない
  k07_coast: {
    name:'K07 沿岸警備隊型 (ベトナム)', kind:'quilt', src:'m81', ref:'k07_coast',
    // M81 と同じ kBase .95 / patchR 185 では、低スケールでパッチの枚数が足りず、青やカーキが 1 割を切るシードがある。図案をやや細かくし、パッチも小さくする
    kBase:1.1, patchR:150, organic:true, srcAspect:1.8, topLayer:3,
    frac:[.10,.30,.33,.27], divw:[1,1,1,2.4],
    // 実測: node tools/extract-palette.mjs refs/private/k07_coast.jpg 5 --core=2 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
    colors:[{name:'ライトブルー', hex:'#a8f2ff'}, {name:'ブルー', hex:'#3e5ec6'}, {name:'カーキブラウン', hex:'#a39677'}, {name:'ネイビーブルー', hex:'#3d4471'}],
  },
  // ブルーリップル (中国海軍、1990 年代初め)。実物の特徴 (参照の面積比: 淡い灰 5 割台 / 青灰 3 割弱 / 暗緑 1 割台):
  //   - 青灰は横に流れる不揃いな波で、先が細く尖り、同じ向きの細い筋へ分かれる → 枝の多い sweep と、胴を短くして横の腕だけにした fang
  //     (胴が長いと縦の塊になり、鳥が飛んでいるように見える)
  //   - 暗緑は少数の長い筆跡で、片端が太く反対の端が細い → 長い sweep と fang。最後に刷る
  //   - 縞が途切れて地が広く残る。黒い縞は無い
  pla_ripple: {
    name:'ブルーリップル (中国海軍)', kind:'layered', ref:'pla_ripple',
    // 実測: node tools/extract-palette.mjs refs/private/pla_ripple.jpg 4 --core=2 --max-edge=600 --median=5 --chroma=2
    // (青灰は 2 つに割れるので、内部画素の多いほうを採る)
    colors:[{name:'ライトグレー', hex:'#b4ada0'}, {name:'ブルーグレー', hex:'#636b7b'}, {name:'ダークグリーン', hex:'#4a5147'}],
    flat:true, iso:true, plan:8, minFrag:60, rippleSize:[120,40], patches:[],
    marks:[
      {color:1, ripple:4, round:2, cover:.36, draw:[
        {ink:'sweep', n:13, len:[220,420], r:[16,28], angle:[-.12,.12], bend:.5, wave:.35, fork:2.2, spread:.55, gap:220, tries:30},
        {ink:'fang', n:15, len:[230,400], r:[16,27], arms:[2,3], slope:[-.14,.14], steep:0, body:.05, fork:.35, gap:170, tries:30}]},
      {color:2, ripple:4, round:2, cover:.15, draw:[
        {ink:'sweep', n:4, len:[380,620], r:[22,31], angle:[-.1,.1], bend:.5, wave:.3, fork:.5, spread:.4, gap:280, tries:40},
        {ink:'fang', n:3, len:[420,640], r:[20,28], arms:[1,2], slope:[-.12,.12], steep:0, body:.05, gap:280, tries:40}]},
    ],
  },
  // 海洋ウッドランド (中国海軍陸戦隊、1990 年代半ば)。実物の特徴 (参照の面積比: 淡色 24 / オリーブ 38 / 青 21 / 黒褐色 17%):
  //   - M81 の細かい枝や切れ込みが無く、輪郭が滑らかで先の丸い舌が横へ伸びる → M81 の図案は使わず、弱い ripple と強い round の筆で作る
  //   - 青は少数の大きな塊で、横の舌を持つ。オリーブに覆われる → 最初に置く
  //   - 黒褐色は長くうねる帯と、離れた丸い斑の 2 種類で、最上層に載る
  //   - 淡色の細長い抜きがオリーブと青の中に残る → 地色の短い sweep を後から刷る
  pla_oceanic90: {
    name:'海洋ウッドランド (中国海軍陸戦隊)', kind:'layered', ref:'pla_oceanic90',
    // 実測: node tools/extract-palette.mjs refs/private/pla_oceanic90.jpg 5 --core=2 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
    colors:[{name:'オフホワイト', hex:'#e1d8d9'}, {name:'オリーブグリーン', hex:'#4b5339'}, {name:'ブルー', hex:'#466374'}, {name:'ブラウンブラック', hex:'#3f3537'}],
    flat:true, iso:true, plan:8, minFrag:300, rippleSize:[120,100], patches:[],
    marks:[
      {color:2, ripple:5, round:10, cover:.43, draw:[
        {ink:'limb', n:2.6, len:[230,380], r:[80,120], bend:.7, end:.8, lobes:.9, arms:1.6, armR:[.3,.5], gap:520, tries:40},
        {ink:'sweep', n:1.5, len:[300,430], r:[30,46], angle:[-.2,.2], bend:.4, wave:.2, gap:460, tries:40}]},
      {color:1, ripple:5, round:10, cover:.46, draw:[
        {ink:'sweep', n:6.5, len:[380,660], r:[42,68], angle:[-.22,.22], bend:.7, wave:.4, fork:1.8, spread:.8, gap:330, tries:40},
        {ink:'limb', n:2.5, len:[90,180], r:[36,52], bend:.7, end:.9, lobes:1, gap:380, tries:30}]},
      {color:0, ripple:4, round:7, cover:.05, draw:[
        {ink:'sweep', n:3.5, len:[150,280], r:[18,30], angle:[-.25,.25], bend:.6, wave:.3, fork:.6, gap:420, tries:30}]},
      {color:3, ripple:4, round:9, cover:.17, draw:[
        {ink:'sweep', n:2.6, len:[520,820], r:[32,46], angle:[-.2,.4], bend:.8, wave:.3, fork:.9, spread:.8, gap:480, tries:40},
        {ink:'limb', n:2, len:[30,80], r:[40,54], bend:.4, end:1, lobes:.4, gap:430, tries:30}]},
    ],
  },
  // ドレン・ラヤル (インドネシア海軍、2011〜) の暗い配色。実物の特徴 (参照の面積比: 灰 35 / 濃紺 28 / 黒 23 / 灰白 15%):
  //   - 極端に横長の帯が水平に重なり、縁が細かい縦のぎざぎざに崩れる → 細かいセルの成長で elongX を大きくし、rough で縁を崩す
  //   - 灰白は短めの帯で、どの色の上にも載る → 最後に成長させる。実物では軍艦の側面の形をしているが、その形は再現しない
  // 明るい配色もあるが、2 枚の布を重ねても図案が一致しなかったので、色替えとしては足していない
  doreng_layar: {
    name:'ドレン・ラヤル (インドネシア海軍)', kind:'growth', ref:'doreng_layar',
    cell:2, growDither:0, sizeByWidth:true,
    layers:[
      {color:1, ratio:.46, eat:[0], brush:2, min:.012, max:.045, compact:1.2, drift:1, elongX:16, jitter:1, wander:.2, rough:{amp:3, w:6, h:3}, stratify:5},
      {color:2, ratio:.26, eat:[0,1], brush:2, min:.006, max:.018, compact:1.2, drift:1, elongX:16, jitter:1, wander:.2, rough:{amp:3, w:6, h:3}, stratify:5},
      {color:0, ratio:.05, eat:[1,2], brush:2, min:.002, max:.006, compact:1.2, drift:1, elongX:16, jitter:1, wander:.2, rough:{amp:3, w:6, h:3}, stratify:5},
      {color:3, ratio:.14, eat:[0,1,2], brush:2, min:.002, max:.008, compact:1.4, drift:1, elongX:14, jitter:1, wander:.2, rough:{amp:3, w:5, h:3}, stratify:5},
    ],
    // 実測: node tools/extract-palette.mjs refs/private/doreng_layar.jpg 5 --core=2 --max-edge=600 --median=5 --chroma=2 (残る 1 クラスタは透かしの黄)
    colors:[{name:'グレー', hex:'#434247'}, {name:'ネイビーブルー', hex:'#2b3446'}, {name:'ブラック', hex:'#28282d'}, {name:'ライトグレー', hex:'#c1bfbd'}],
  },
  // MMPU (オーストラリア海軍、2021〜)。マルチカム系の海軍専用図案。実物の特徴:
  //   - 灰の地が、紫がかった淡い灰と暗い灰へ滑らかに移る → 地の patches 2 枚に階調を付ける
  //   - 横長の小斑が全面に密に載り、暗い灰とオリーブと炭色が群れになる。マルチカムのような大きい焦茶の枝やクリームの塊は無い
  //     → 短い brush と dot を、個数を増やして 3 色で重ねる
  //   - 斜めに立つオリーブの小枝が、まばらに入る → 細い sweep
  mmpu: {
    name:'MMPU (オーストラリア海軍)', kind:'layered', ref:'mmpu',
    // 実測: node tools/extract-palette.mjs refs/private/mmpu.jpg 8 --core=2 --max-edge=600 --median=5 --chroma=2
    // (透かしの黄と、オリーブと灰の混色は捨てる)。布の写真はわずかに黄色へ寄り、着用写真では全体が青みの灰に見えるが、基準になる色が写っていないので補正しない
    colors:[{name:'グレー', hex:'#707072'}, {name:'ダークグレー', hex:'#515152'}, {name:'ライトグレー', hex:'#9a9392'}, {name:'ペールグレー', hex:'#aea39d'},
      {name:'オリーブ', hex:'#5f5d4a'}, {name:'チャコールグレー', hex:'#444341'}],
    patches:[
      {color:2, size:[420,170], cover:.52, zone:1.1, rough:.55, soft:[.05,.4,60], to:3, tone:1, ramp:[.1,.6,1]},
      {color:1, size:[360,150], cover:.22, zone:-1.2, rough:.5, soft:[-.1,.25,80], to:0, tone:0, ramp:[.1,.6,.8]},
    ],
    marks:[
      {color:0, to:1, tone:0, ramp:[0,.5,.5], ripple:8, draw:[{ink:'brush', n:34, len:[80,210], r:[11,20], slope:[-.18,.18], branch:.6, gap:140}]},
      {color:3, to:2, tone:0, ramp:[0,.5,.6], ripple:8, draw:[{ink:'brush', n:16, len:[80,200], r:[11,20], slope:[-.18,.18], branch:.4, gap:180}]},
      {color:4, ripple:7, draw:[
        {ink:'brush', n:34, len:[45,120], r:[12,20], slope:[-.15,.15], branch:.2, gap:130, clump:1.4},
        {ink:'dot', n:22, r:[9,17], gap:90, clump:1.4}]},
      {color:1, ripple:7, draw:[
        {ink:'brush', n:46, len:[55,160], r:[11,19], slope:[-.15,.15], branch:.4, gap:110, clump:.8},
        {ink:'dot', n:18, r:[9,16], gap:90, clump:.8}]},
      {color:5, ripple:7, draw:[
        {ink:'brush', n:26, len:[45,120], r:[11,18], slope:[-.15,.15], branch:.3, gap:140, clump:1.1},
        {ink:'dot', n:14, r:[9,16], gap:90, clump:1.1}]},
      {color:4, to:1, tone:0, ramp:[0,.5,.6], ripple:2, draw:[{ink:'sweep', n:2, len:[180,300], r:[7,11], angle:[-1.5,-.7], bend:.2, wave:.1, gap:480}]},
    ],
  },
  // MM-14 海軍型 (ウクライナ、2017 年に確認。Wikimedia Commons の分類名は MM-16F)。資料は陸軍の MM-14 の配色違いとするが、形状は共有しない:
  // 着用写真では黒に近い版が 15% ほどあり、横長の塊にもなる。MM-14 (mm14) の最暗色は 3% の鎖だけなので、色替えではこの塊が出ない。
  // 2 枚の布を重ねても、図案が一致する位置は見つからなかった。
  //   - 紺が地で、淡い青と灰青緑の横長の塊が載る → 層の並びと刷る順は mm14 を土台にし、比率・塊の大きさ・横への伸びを参照に寄せる
  //   - 最暗色は塊と、対角に伸びる鎖の 2 種類 → 成長の層と chain の層
  mm14_navy: {
    name:'MM-14 海軍型 (ウクライナ)', kind:'growth', ref:'mm14_navy',
    cell:4, growDither:0, growClean:true, sizeByWidth:true,
    layers:[
      {color:1, ratio:.32, eat:[0], brush:2, min:.005, max:.026, compact:.45, drift:.8, elongX:1.2, jitter:1.2, wander:.5, stratify:4},
      {color:2, ratio:.21, eat:[0,1], brush:2, min:.002, max:.016, compact:.45, drift:.8, elongX:1.2, jitter:1.2, wander:.5, stratify:5},
      {color:3, ratio:.12, eat:[0,1,2], brush:2, min:.002, max:.012, compact:.45, drift:.8, elongX:1.2, jitter:1.2, wander:.5, stratify:5},
      {color:1, ratio:.04, eat:[0,2,3], brush:2, min:.0003, max:.003, compact:.45, drift:.8, elongX:2.5, jitter:1.2, wander:.5},
      {color:2, ratio:.025, eat:[0,1], brush:2, min:.0004, max:.002, compact:.45, drift:.8, elongX:1.2, jitter:1.2, wander:.5},
      {color:0, ratio:.03, eat:[1,2,3], brush:2, min:.0004, max:.002, compact:.45, drift:.8, elongX:1.2, jitter:1.2, wander:.5},
      {color:3, ratio:.022, eat:[0,1,2], chain:true, min:.003, max:.006},
      {color:3, ratio:.006, eat:[0,1,2], brush:2, min:.0004, max:.0007},
    ],
    // 実測: node tools/extract-palette.mjs refs/private/mm16f_a.jpg 4 --core=2 --max-edge=3240 --median=5 --chroma=2.5 --flatten=150 --crop=200,650,470,500
    // 日なたの上着を、しわの陰影をならして測った。Camopedia の写真 (mm14_navy.jpg) は日陰で青が強く出るので使わない
    colors:[{name:'ネイビーブルー', hex:'#253752'}, {name:'ペールブルーグレー', hex:'#8ea4bf'}, {name:'ブルーグレー', hex:'#56708d'}, {name:'ブラック', hex:'#18202b'}],
  },
};

/* ================= 生成入口 ================= */
// opt.tileable (既定 true): 出力を上下左右に並べても境界が連続するトーラス生成
// opt.progress(fraction 0..1): 進捗コールバック (UI 表示用)。opt.baseMax: 多段解像度の基準長辺 (既定 1024)
export function generate(key, w, h, seed, scale, opt={}){
  const P = PRESETS[key];
  switch(P.kind){
    case 'quilt':  return genQuilt(w, h, seed, scale, P, opt);
    case 'growth': return genGrowth(w, h, seed, scale, P, opt);
    case 'spots':  return genSpots(w, h, seed, scale, P, opt);
    case 'splinter': return genSplinter(w, h, seed, scale, P, opt);
    case 'shards': return genShards(w, h, seed, scale, P, opt);
    case 'cells':  return genCells(w, h, seed, scale, P, opt);
    case 'rain':   return genRain(w, h, seed, scale, P, opt);
    case 'grid':   return genGrid(w, h, seed, scale, P, opt);
    case 'worm':   return genWorm(w, h, seed, scale, P, opt);
    case 'layered': return genLayered(w, h, seed, scale, P, opt);
    case 'vine':   return genVine(w, h, seed, scale, P, opt);
    case 'drip':   return genDrip(w, h, seed, scale, P, opt);
    case 'mottle': return genMottle(w, h, seed, scale, P, opt);
    default: throw new Error('unknown kind: ' + P.kind);
  }
}
export function toRGBA(res, palette){
  const rgb = palette.map(hexToRgb), n = rgb.length;
  // n 以上は 2 色の中間 (blendIndex)。その上限を超える index (クイルトの未塗布 255 など) は下の参照で例外になる
  if(n <= 7) for(let lo=0;lo<n;lo++) for(let hi=lo+1;hi<n;hi++) for(let st=1;st<=BLEND_STEPS;st++){
    const t = st/(BLEND_STEPS+1);
    rgb.push(rgb[lo].map((c, k) => Math.round(c + (rgb[hi][k]-c)*t)));
  }
  const img = new Uint8ClampedArray(res.w*res.h*4);
  for(let i=0;i<res.index.length;i++){
    const c = rgb[res.index[i]];
    img[i*4]=c[0]; img[i*4+1]=c[1]; img[i*4+2]=c[2]; img[i*4+3]=255;
  }
  return img;
}

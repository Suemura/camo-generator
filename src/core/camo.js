// 迷彩生成コア (browser / node 共用, 依存なし)
// すべて座標ハッシュベースの決定的生成。同一シード → 同一結果。
'use strict';
import { BLEND_STEPS, blendIndex, hash2, hexToRgb, toRGBA } from './paint.js';
import { M81_SRC_W, M81_SRC_H, M81_SRC_RLE } from './m81src.js';
import { DCU_SRC_W, DCU_SRC_H, DCU_SRC_RLE } from './dcusrc.js';
import { AUSCAM_SRC_W, AUSCAM_SRC_H, AUSCAM_SRC_BITS, AUSCAM_SRC_RLE } from './auscamsrc.js';
import { ABU_SRC_W, ABU_SRC_H, ABU_SRC_RLE } from './abusrc.js';
import { LIZARD_SRC_W, LIZARD_SRC_H, LIZARD_SRC_RLE } from './lizardsrc.js';
import { ERDL_SRC_W, ERDL_SRC_H, ERDL_SRC_RLE } from './erdlsrc.js';
import { VEGETATO_SRC_W, VEGETATO_SRC_H, VEGETATO_SRC_RLE } from './vegetatosrc.js';
import { WZ93_SRC_W, WZ93_SRC_H, WZ93_SRC_RLE } from './wz93src.js';
// プリセットは 1 件 1 ディレクトリ (src/presets/<key>/)。一覧は tools/gen-presets.mjs が作る
import { PRESETS } from '../presets/generated/presets.js';
// 静的 import の目安: m81src (24KB) / dcusrc (18KB) /
// auscamsrc (20KB) / lizardsrc (47KB) / erdlsrc (52KB) /
// vegetatosrc (45KB) / wz93src (21KB) は
// 数十 KB オーダーなので静的 import する (このファイルごと生成 Worker 側に入り、画面の初期バンドルには入らない)。
// AOR1/AOR2 の実物マップ (digsrc.js, 約 280KB) は 1 桁大きく、使うプリセットも限られるため、
// 利用側が動的 import して registerSources() で渡す (ブラウザ: src/lib/generate.ts、Node: tools/render.mjs)。

/* ================= 決定的乱数・ノイズ ================= */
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
   実物のストローク系図案 (リザードなど) の識別点は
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
  // 主要部分) が保護から外れて 再現度が 86 → 74 に落ちる (旧ブラッシュストローク図案での計測)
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
  // keepGap: brush が足す角片にも apart を守らせる (トーロスの葉の間の切れ目)。apart だけだと、成長するセルは離れていても
  // 角片のはみ出しが隙間を埋め、隣の塊とつながる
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
      if(o.keepGap && apart && !apartOk(qx,qy)) continue;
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
  // seedReach: seedNear の色から離れていても、マンハッタン距離 seedReach 以内なら種を置く (トーロスの枝に付く葉)。
  // apart と組にすると、先の塊の隣に 1 セルの隙間を空けて次の塊が並ぶ。seedNear だけでは種が必ず接するので、apart が種を全て捨てる。
  // 種は食える空きセルに限る (塊の内側に落ちて試行を使い切らないように)。タイル時だけ端を越えて探す
  // 距離は、この層で先に添えた塊からも測る (同じ色なので)。そのため、前の層の塊からは seedReach より離れることがある。
  // 60 回探して見つからなければ、seedNear だけのときと同じく任意の位置に置く (トーロスでは起きていない)
  const withinReach = (x, y)=>{
    if(!o.canEat.has(grid[y*gw+x])) return false;
    const R = o.seedReach;
    for(let dy=-R; dy<=R; dy++) for(let dx=-(R-Math.abs(dy)); dx<=R-Math.abs(dy); dx++){
      const nx = x+dx, ny = y+dy;
      if(!o.wrap && (nx<0 || nx>=gw || ny<0 || ny>=gh)) continue;
      if(grid[wrapI(ny,gh)*gw + wrapI(nx,gw)] === o.seedNear) return true;
    }
    return false;
  };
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
        ok = o.seedReach ? withinReach(sx, sy) : grid[sy*gw+sx] === o.seedNear ||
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
      flow: o.flow, flowAt: o.flowAt, apart: o.apart, keepGap: o.keepGap,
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
// 縁の片側だけに付く 1 セル幅の影 (P.growShade)。海兵隊の雪上型は、灰の塊を少しずらして濃い版で刷ったように、
// 濃い縁が左と下だけに、淡い縁が反対側だけに付く。rim / fray は向きを持たず、縁の色を片側に限れない。
//   of    = 影を落とす塊の色、on = 影が乗る色、color = 影の色
//   dx,dy = 影のずれ (セル)。塊をこの向きへずらした形のうち、塊の外に出た分が影になる
//   keep  = 大きいほど多く残るしきい値 (1 で全部)。残る割合とは一致しない (海兵隊の 0.65 は約 0.6、0.9 は約 0.8)
//   run = 途切れの長さ (セル)。1 なら縁の全部に付く。1 セルごとの乱数では点線になるので、
//           低周波の場で区切って数セルずつ続けて残す
// 成長の後で全体に掛ける: 層ごとに掛けると、同じ色の次の層が影を食い、塊の間にも影が挟まる。
// 影から影が伸びないよう、判定は掛ける前の複製で行う。rng は消費しない
function shadeGrow(grid, gw, gh, seed, {of, on, color, dx, dy, keep=1, run=5}, wrap){
  const src = new Uint8Array(grid);
  const nx = Math.max(1, Math.round(gw/run)), ny = Math.max(1, Math.round(gh/run));
  const ns = seed ^ (0x3d1b + color*977);
  for(let y=0;y<gh;y++) for(let x=0;x<gw;x++){
    if(!on.includes(src[y*gw+x])) continue;
    const px = x-dx, py = y-dy;
    if(!wrap && (px<0 || px>=gw || py<0 || py>=gh)) continue;
    if(src[wrapI(py,gh)*gw + wrapI(px,gw)] !== of) continue;
    // 値ノイズは中央に寄るので、2 倍に広げてから割合と比べる
    if(keep < 1 && 2*pvnoise(x/gw*nx, y/gh*ny, nx, ny, ns) - 0.5 > keep) continue;
    grid[y*gw+x] = color;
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
// 稜線 (genGrowth の ridge、台湾の海軍陸戦隊のデジタル虎斑): 育て終えた塊の境目に沿って、横へ流れる細い線を階段状に引く。
// 塊として育てる (compact を負にする、chain) と、向きがそろわずに枝や染みになり、虎の縞に見えない。
//   color 線の色、row 線の行の間隔、len [最小, 最大] 1 本の長さ、thick [最小, 最大] 太さ、slope 平均の傾き (右下がりが正)、sway 傾きの揺れ、
//   snap 上下で色の違う境目へ寄る強さ、gap 線が途切れる確率、speck 線のまわりに散る粒の数 (1 セルあたり)。
// 長さの単位は、scale 1 のときのセル数。太さと粒はセルそのもの (高いスケールでも 1 セルを割らない)
function growRidges(grid, gw, gh, rng, R, scale){
  const src = new Uint8Array(grid), z = 1/scale;
  // タイルにしないときも折り返す。行の始まりが布の途中なので、はみ出した線を捨てると布の左側に線がほとんど出ない
  const put = (x, y) => { grid[wrapI(y, gh)*gw + wrapI(x, gw)] = R.color; };
  const at = (x, y) => src[wrapI(y, gh)*gw + wrapI(x, gw)];
  // 線の太さはセルで決まり、縮尺に合わせて変わらない。行の間隔と線の長さを縮尺どおりにすると、高いスケールでは線の色が画面を埋め、
  // 低いスケールではほとんど消える。行の間隔は縮尺の変化を弱めて (z の 0.35 乗) 詰め、線の色の面積の開きを抑える
  const rows = Math.max(1, Math.round(gh/(R.row*Math.pow(Math.max(.4, z), .35)))), stretch = Math.max(.12, z), mean = (R.len[0]+R.len[1])/2*stretch;
  for(let r=0;r<rows;r++){
    // 1 行に、幅を埋めるだけの本数を置く。間は R.space (長さ比) だけ空ける
    const per = Math.max(1, Math.round(gw/(mean*(1+R.space)))), off = rng()*gw;
    for(let q=0;q<per;q++){
      const len = Math.max(3, Math.min(gw*.8, randRange(rng, R.len[0], R.len[1])*stretch));
      let x = Math.round(off + (q + randRange(rng, -.2, .2))*gw/per), y = (r + randRange(rng, .1, .9))*gh/rows, lean = R.slope + randRange(rng, -1, 1)*R.sway;
      let th = randRange(rng, R.thick[0], R.thick[1]), skip = 0, last = Math.round(y);
      for(let i=0;i<len;i++, x++){
        // 傾きは、しばらく水平に走ってから急に下がる動きにする
        if(rng() < .16) lean = rng() < .45 ? randRange(rng, -.08, .08) : R.slope + randRange(rng, -1, 1)*R.sway;
        y += lean;
        // 上下 3 セル以内の、いちばん近い境目へ寄せる。edge(k) は、y0+k-1 と y0+k の間が境目かどうか
        const ey = Math.round(y), edge = k => at(x, ey+k) !== at(x, ey+k-1), dirs = rng() < .5 ? [1, -1] : [-1, 1];
        let pull = 0;
        if(!edge(0) && !edge(1)) for(let d=1;d<=2 && !pull;d++) for(const s of dirs) if(edge(s > 0 ? 1+d : -d)){ pull = s; break; }
        y += pull*R.snap;
        if(rng() < .22) th = randRange(rng, R.thick[0], R.thick[1]);
        if(skip > 0){ skip--; last = Math.round(y); continue; }
        if(rng() < R.gap) skip = 1 + Math.floor(rng()*4);
        // 両端へ向かって細くする。急に下がる所も、縦に途切れないようにつなぐ
        const taper = Math.min(1, (i+1)/3, (len-i)/4), w = Math.max(1, Math.round(th*taper)), y0 = Math.round(y), lo = Math.min(y0, last), hi = Math.max(y0, last);
        for(let v=lo;v<hi+w;v++) put(x, v);
        last = y0;
        if(rng() < R.speck*Math.min(1, z*1.5)){
          const d = (rng() < .5 ? -1 : 1)*(2 + Math.floor(rng()*6)), px = x + Math.floor(randRange(rng, -5, 6)), n = rng() < .3 ? 2 : 1;
          for(let k=0;k<n;k++) put(px+k, y0+d);
        }
      }
    }
  }
}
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
      seedNear: L.seedNear, seedReach: L.seedReach, stratify: L.stratify,
      minSize: cells(L.min), maxSize: cells(L.max), maxTries,
      compact: L.compact, drift: L.drift, jitter: L.jitter,
      wander: L.wander, elongX: L.elongX, elongY: L.elongY, wrap, brush: L.brush, chain: L.chain, rim: L.rim, rough,
      flow: L.flow, flowAt, apart: L.apart, keepGap: L.keepGap,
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
  for(const S of (P.growShade ?? [])) shadeGrow(grid, gw, gh, seed, S, wrap);
  if(P.ridge) growRidges(grid, gw, gh, rng, P.ridge, scale);
  // 値の統合 (P.remap): 少ない色数で刷った派生 (EMR デザート) を元図案の版構成で成長させてから写す。
  // grid 側で写すので PNG と SVG が一致し、rng を消費しないため remap 無しの出力は変わらない
  if(P.remap) for(let i=0;i<grid.length;i++) grid[i] = P.remap[grid[i]];
  // screen [[色], [色 a, 色 b, b の割合], ...] (PenCott 系): 成長させた値を「面の種類」とみなし、無地か、2 色を混ぜた網点に置き換える。
  // 遠目には中間色、近くでは粒に見える。乱数で混ぜると塊とまばらな所ができて砂目になるので、ブルーノイズのしきい値で粒の間隔をそろえる
  if(P.screen){
    const bn = evenNoise();
    const ox = Math.floor(rng()*64), oy = Math.floor(rng()*64);
    for(let y=0;y<gh;y++) for(let x=0;x<gw;x++){
      const i = y*gw+x, [a, b, k] = P.screen[grid[i]];
      grid[i] = b != null && bn[((y+oy)&63)*64 + ((x+ox)&63)] < k ? b : a;
    }
  }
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
  // Auscam は 5 値なので 3bit RLE (bits を渡す)。20KB なので静的 import で足りる
  auscam: () => decodeSrc('auscam', AUSCAM_SRC_RLE, AUSCAM_SRC_W, AUSCAM_SRC_H, AUSCAM_SRC_BITS),
  lizard: () => decodeSrc('lizard', LIZARD_SRC_RLE, LIZARD_SRC_W, LIZARD_SRC_H), // 47KB
  erdl: () => decodeSrc('erdl', ERDL_SRC_RLE, ERDL_SRC_W, ERDL_SRC_H), // 52KB
  vegetato: () => decodeSrc('vegetato', VEGETATO_SRC_RLE, VEGETATO_SRC_W, VEGETATO_SRC_H), // 45KB
  wz93: () => decodeSrc('wz93', WZ93_SRC_RLE, WZ93_SRC_W, WZ93_SRC_H), // 21KB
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
  // 意図: リザードのような縞図案では、実物の縞は全体が同じ向きに傾いている。
  // 反転を独立に振ると mx·my = -1 のパッチだけ縞の傾きが逆転し、隣り合うパッチで縞が
  // 「く」の字に折れて長距離の流れが壊れる (ブロブ図案では傾きに意味がないので問題にならない)。
  // mx·my = +1 に固定すれば傾きの符号が保たれ、反転の多様性 (4 通り中 2 通り) は残る。
  const slopeLock = P.slopeLock === true;
  const pick = (rng2, spanX, spanY) => {
    const fx = Math.min(spanX, (SWm-2)/2), fy = Math.min(spanY, (SHm-2)/2);
    // rng2 の消費順 (sx → sy → mx → my) は変えない。順序を入れ替えると既存プリセットの出力が変わる
    const sx = randRange(rng2, fx, SWm-1-fx), sy = randRange(rng2, fy, SHm-1-fy);
    const mx = rng2()<0.5 ? -1 : 1;
    const my = slopeLock ? mx : (rng2()<0.35 ? -1 : 1);
    return { sx, sy, mx, my, cx: 0, cy: 0 };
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
      // clump {cell, min}: 小石を群れにする。cell px の周期ノイズが min 未満の所には置かない
      if(C.clump){
        const mx = Math.max(2, Math.round(w/(C.clump.cell*upx))), my = Math.max(2, Math.round(h/(C.clump.cell*upx)));
        if(pvnoise((gx+0.5)/nx*mx, (gy+0.5)/ny*my, mx, my, s+71) < C.clump.min) continue;
      }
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

/* ================= 点で移り変わる色面 (genDots、プンクトムスター) ================= */
// 西ドイツの 1976 年試験の Punktmuster。参照画像で見える特徴と、それを担う仕組み:
//   - 先に大きな色面があり、点はその境目にしか無い。面の内部は無地 → 色面を低周波の場で決め、
//     別の色の面までの距離が band より近い所にだけ点を置く
//   - 点は両側へ散る。暗い面には明るい粒、明るい面には暗い粒 → 点の色は、いちばん近い別の色の面の色にする
//   - 境目に近いほど大きく密で、離れると小さくまばらになって消える → 半径と点どうしの隙間を距離で変える
//   - 点どうしは重ならない。隙間は細い網目に見える → 置いた点すべてとの間隔を確かめてから置く。
//     大きい点から詰め、残った隙間へ小さい点を足すので、格子の並びも砂目の塊も出ない
//   - 境目の線そのものは見えず、面の縁は点が融けた凹凸になる → 面の縁に掛かる点は、はっきり融かすか、はっきり離す
// 寸法はすべて参照画像の px (scale 1 のキャンバス幅 = P.view)。色面と点の配置は基準寸法 (refSize) の縦横比から決め、
// 画素を塗る所だけが出力の画素数を見る。周期的にしか作らないので opt.tileable は参照しない (false でも周期的な図案になる)。
// 計算量が画素数に線形なので opt.baseMax も参照しない。
// P.fields: [[升の大きさ, 振幅], ...]。P.area: 色ごとの面積比 (点は両側へほぼ同じだけ散るので、点を打った後もあまり変わらない)
// P.dot: [最小, 最大] 半径。P.band: [最小, 最大] 点が届く距離 (bandCell の粗さでゆっくり変わる)。P.gap: [境目, 端] 点どうしの隙間
//   点は最大の半径から隣に触れない所まで縮めて置くので、境目では大小が混ざって詰まる
// P.shrink: 端での縮み。P.vary: 大きさのばらつき。P.fade: 端で点を抜く確率。P.minPx: 最大の点の半径の下限 (プレビューの px)
// P.apart: [[a, b, 強さ], ...] 隣り合わせにしない色の組。P.wobble: 粒の歪み (2・3・5 回対称の成分)

// 色面と点の配置。長さの単位は参照画像の px。塗る前の形をテストからも調べられるように分けてある
export function dotLayout(rw, rh, seed, scale, P, progress=null){
  // 短辺が least より短くならないようにする。周期的に作るので、短辺が色面 1 つより短いと、同じ面が上下 (左右) につながって
  // 帯になり、点も両隣から届いて無地の面が残らない。ここに掛かると scale を下げても絵が変わらないので、下限はできるだけ小さく取る
  const W = Math.max(P.view*scale, P.least*Math.max(1, rw/rh)), H = W*rh/rw, K = P.colors.length;

  // 色面。距離を測る格子は、出力の画素数によらず長辺 GRID 升にする
  const GRID = 512, gw = Math.max(8, Math.round(GRID*Math.min(1, W/H))), gh = Math.max(8, Math.round(GRID*Math.min(1, H/W)));
  const n = gw*gh, val = new Float32Array(n*K), sx = W/gw, sy = H/gh;
  for(let c=0;c<K;c++) P.fields.forEach(([cell, amp], o) => {
    // 升は 1 つでもよい。2 つを下限にすると、短辺が短い横長・縦長で升がつぶれ、面が細長くなる
    const nx = Math.max(1, Math.round(W/cell)), ny = Math.max(1, Math.round(H/cell));
    const f = pgnoiseOf(nx, ny, seed ^ (c*16 + o + 1)*0x2b67);
    // 色ごとに格子をずらす。揃えると勾配の節が全色で重なり、面の縁が格子に寄る
    const ox = hash2(c, o, seed ^ 0x51c3), oy = hash2(c, o, seed ^ 0x6d09);
    for(let y=0;y<gh;y++) for(let x=0;x<gw;x++) val[(y*gw+x)*K+c] += amp*f((x + .5)/gw*nx + ox, (y + .5)/gh*ny + oy);
  });
  // 並べない色の組。片方の場をもう片方から引くと、両方が勝つ場所が離れる
  for(const [a, b, k] of P.apart ?? []) for(let i=0;i<n;i++) val[i*K+a] -= k*val[i*K+b];
  if(progress) progress(0.3);
  const bias = new Float64Array(K), lab = new Uint8Array(n);
  const label = (step) => {
    const got = new Float64Array(K);
    for(let i=0;i<n;i+=step){
      let m = 0;
      for(let c=1;c<K;c++) if(val[i*K+c] + bias[c] > val[i*K+m] + bias[m]) m = c;
      lab[i] = m; got[m]++;
    }
    return got;
  };
  // 面積合わせ。標本は 7 升おき
  for(let it=0;it<60;it++){
    const got = label(7);
    for(let c=0;c<K;c++) bias[c] += (it < 30 ? 0.06 : 0.02)*Math.log(P.area[c]/Math.max(1e-3, got[c]*7/n));
  }
  label(1);
  // いちばん近い別の色の面と、そこまでの距離。distanceTo は画素の中心どうしの距離なので、縁までは半升短い
  const near = new Uint8Array(n), dist = new Float32Array(n).fill(Infinity);
  for(let c=0;c<K;c++){
    const D = distanceTo(lab, gw, gh, c, true);
    for(let i=0;i<n;i++) if(lab[i] !== c && D[i] < dist[i]){ dist[i] = D[i]; near[i] = c; }
  }
  if(progress) progress(0.5);

  // 点。scale が大きいときは、プレビューで粒に見える大きさを下限にして全体を太らせる。
  // 小さいままだと画素ごとの砂目になる。太らせた分だけ数が減り、境目 1 本に 1〜2 列は残る
  const px = previewPx(rw, rh)*W/rw, [r0, r1] = P.dot, fat = Math.max(1, P.minPx*px/r1);
  const reach = r1*fat, gapNear = Math.max(P.gap[0], 1.1*px), gapFar = P.gap[1]*fat;
  const cell = 2*reach + gapFar, cx = Math.max(1, Math.floor(W/cell)), cy = Math.max(1, Math.floor(H/cell));
  const bins = Array.from({length: cx*cy}, () => []), dots = [], rng = mulberry32(seed ^ 0x70b7);
  const bnx = Math.max(2, Math.round(W/P.bandCell)), bny = Math.max(2, Math.round(H/P.bandCell));
  const sway = pgnoiseOf(bnx, bny, seed ^ 0x3a5d);
  const tries = Math.round(P.tries*W*H/(4*reach*reach));
  // 1 巡目は面の縁に掛かる点だけを置く。両側の点が互い違いに縁を出入りし、境目の線が消える
  for(let pass=0;pass<=P.passes;pass++){
    const edge = pass === 0;
    for(let k=0;k<tries;k++){
      const X = rng()*W, Y = rng()*H, vary = rng(), keep = rng();
      const i = Math.min(gh-1, Math.floor(Y/sy))*gw + Math.min(gw-1, Math.floor(X/sx));
      const d = Math.max(0, (dist[i] - .5)*sx);
      if(edge && d > .5*reach) continue;
      const band = Math.max(1.5*reach, P.band[0] + (P.band[1] - P.band[0])*Math.min(1, Math.max(0, .5 + 1.1*sway(X/W*bnx, Y/H*bny))));
      const t = d/band;
      if(!(t < 1) || keep < P.fade*t*Math.sqrt(t)) continue;
      // その距離での最大の半径から、隣の点に触れない所まで縮める。最小より小さくなるなら置かない
      const least = r0*fat, gap = gapNear + (gapFar - gapNear)*t*t;
      const want = Math.max(least, r1*fat*(1 - P.shrink*t)*(1 - P.vary*vary*vary));
      let r = want;
      const bx = Math.min(cx-1, Math.floor(X/W*cx)), by = Math.min(cy-1, Math.floor(Y/H*cy));
      for(let q=0;q<9 && r >= least;q++){
        for(const o of bins[wrapI(by + ((q/3)|0) - 1, cy)*cx + wrapI(bx + q%3 - 1, cx)]){
          const dx = wrapD(o.x - X, W), dy = wrapD(o.y - Y, H);
          r = Math.min(r, Math.sqrt(dx*dx + dy*dy) - o.r - gap);
        }
      }
      // 面の縁すれすれの点は、髪の毛ほどの隙間か角になる。はっきり離れるまで縮めるか、やめる
      if(d > .5*r) r = Math.min(r, d - gapNear);
      // 2 巡目までは大きい点だけを詰める。初めから小さい点を許すと、隙間がすぐ埋まって点がどれも小さくなる
      if(r < (pass < 2 ? Math.max(least, .7*want) : least)) continue;
      const o = {x: X, y: Y, r, d, t, c: near[i], a: rng()*Math.PI*2, b: rng()*Math.PI*2, e: rng()*Math.PI*2, m: rng()};
      dots.push(o); bins[by*cx + bx].push(o);
    }
  }
  return {W, H, gw, gh, val, bias, lab, dots};
}
export function genDots(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh } = refSize(w, h, opt), K = P.colors.length;
  const { W, H, gw, gh, val, bias, lab, dots } = dotLayout(rw, rh, seed, scale, P, progress);
  if(progress) progress(0.7);

  // 色面を塗る。格子の値を補間してから色を決めるので、大きい出力でも縁が階段にならない
  const out = new Uint8Array(w*h);
  for(let y=0;y<h;y++){
    const gy = (y + .5)*gh/h - .5, y0 = Math.floor(gy), v = gy - y0, j0 = wrapI(y0, gh)*gw, j1 = wrapI(y0+1, gh)*gw;
    for(let x=0;x<w;x++){
      const gx = (x + .5)*gw/w - .5, x0 = Math.floor(gx), u = gx - x0, i0 = wrapI(x0, gw), i1 = wrapI(x0+1, gw);
      const a = j0+i0, b = j0+i1, c = j1+i0, d = j1+i1, l = lab[a];
      if(l === lab[b] && l === lab[c] && l === lab[d]){ out[y*w+x] = l; continue; }
      let m = 0, top = -Infinity;
      for(let q=0;q<K;q++){
        const s = (val[a*K+q]*(1-u) + val[b*K+q]*u)*(1-v) + (val[c*K+q]*(1-u) + val[d*K+q]*u)*v + bias[q];
        if(s > top){ top = s; m = q; }
      }
      out[y*w+x] = m;
    }
  }
  // 点は真円ではなく、少し歪んだ粒にする。いちばん張り出した所が r なので、歪めても重ならない
  const ux = w/W, uy = h/H, [w2, w3, w5] = P.wobble, full = 1 + w2 + w3 + w5;
  for(const {x: X, y: Y, r, c, a, b, e, m} of dots){
    const mx = Math.floor(X*ux), my = Math.floor(Y*uy);
    for(let y=Math.floor((Y - r)*uy);y<=(Y + r)*uy;y++) for(let x=Math.floor((X - r)*ux);x<=(X + r)*ux;x++){
      const dx = (x + .5)/ux - X, dy = (y + .5)/uy - Y, d = Math.hypot(dx, dy);
      if(d > r) continue;
      if(x !== mx || y !== my){
        const q = Math.atan2(dy, dx);
        if(d*full > r*(1 + w2*(2*m - 1)*Math.cos(2*q + a) + w3*Math.cos(3*q + b) + w5*Math.cos(5*q + e))) continue;
      }
      out[wrapI(y, h)*w + wrapI(x, w)] = c;
    }
  }
  if(progress) progress(1);
  return {type:'dots', w, h, index: out};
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
  if(P.islands) return genIslands(w, h, seed, scale, P, opt, progress);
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
  // fade [{color, to, share, reach: [最小, 最大], grain}] (ラトビアの WoodLatPat 系): color の図形のうち share の割合だけ、片側の縁から別の色 to の
  // 細かい粒が入り、奥へ向かって薄くなる。reach は粒が届く長さ (図形の差し渡しに対する比。1 を超えると奥まで届く)、grain は粒の大きさ (512px・scale 1.0 基準 px)。
  // 図形ごとに 1 つの向きを持ち、向かう側の端で粒の割合が最も高い。図形の外へは出ない
  const fades = P.fade ? shardFades(P.fade, { nt, own, col, tdx, tdy, X, Y, T, dx, dy }, seed) : null;
  if(fades){
    const px = rw/512/scale, size = Math.max(P.fade.grain*px, 1.4*previewPx(rw, rh)), nx = Math.max(2, Math.round(rw/size)), ny = Math.max(2, Math.round(rh/size));
    const at = (i, j) => hash2(i%nx, j%ny, seed ^ 0x2f1);
    rasterShards(drawn, w, h, (i, t) => {
      const F = fades[t];
      if(!F){ out[i] = col[t]; return; }
      const x = (i%w + .5)/w, y = ((i/w|0) + .5)/h, d = (wrapD(x*rw - F.x, rw)*F.cs + wrapD(y*rh - F.y, rh)*F.sn - F.lo)/(F.hi-F.lo);   // 0 = 奥、1 = 縁
      const X = x*nx, Y = y*ny, gx = Math.floor(X), gy = Math.floor(Y), a = X-gx, b = Y-gy;
      const n = (at(gx, gy)*(1-a) + at(gx+1, gy)*a)*(1-b) + (at(gx, gy+1)*(1-a) + at(gx+1, gy+1)*a)*b;   // 平均 .5、ほぼ .1〜.9
      out[i] = (d - (1-F.reach))/F.reach > .16 + n*1.02 ? P.fade.to : col[t];
    });
  } else rasterShards(drawn, w, h, (i, t) => { out[i] = col[t]; });
  if(progress) progress(1);
  return {type:'shards', w, h, index: out};
}

// 離れた塊 (P.islands、ブルガリアのスプリンター 1979 系): 地色の上に、折れた多角形の塊が互いに触れずに並ぶ図案。
// 画面を分割する M90 と違い、塊の間に必ず地色が残り、その幅は場所ごとに変わる (先端どうしがかすめる所もある)。
//   - 塊は同じ三角形メッシュの合併。1 本の軸に沿って伸ばすので、長い辺と切り欠きのある折れた形になる
//   - 隣の塊と共有する頂点だけを、塊ごとに自分の内側へ引っ込める。頂点を動かすので辺は直線のまま、
//     隙間は一定幅の溝ではなく楔形になる (境目から一定距離を削ると、平行な溝が目立ち凹んだ角が丸まる)
// P.islands: [{color, frac, size, long}] — frac は引っ込める前の面積比、size は三角形の平均面積の倍数、long は軸方向の伸び
//   size は skew 乗の偏りで選ぶ (1 より大きいと小さい塊が多く、大きい塊が少し混じる)
// P.lean: 軸の傾きの上限 (ラジアン、0 で真横)。P.compact: 塊のまとまりの強さ
// P.gap: [min, max] 引っ込める量 (512px・scale 1.0 基準 px)
function genIslands(w, h, seed, scale, P, opt, progress){
  const rng = mulberry32(seed ^ 0x3c6e);
  const { rw, rh, kx, ky } = refSize(w, h, opt), u = (rw/512) / scale;
  const mesh = shardMesh(rw, rh, seed, scale, P, rng);
  const { nt, s, a0, X, Y, T, N, dx, dy, triArea, fans } = mesh;
  const nbr = (t, e) => (N[3*t+e] / 3) | 0;
  const cx = new Float64Array(nt), cy = new Float64Array(nt), area = new Float64Array(nt);
  for(let t=0; t<nt; t++){
    const a = 3*t;
    cx[t] = X[T[a]] + (dx(a, a+1) + dx(a, a+2))/3;
    cy[t] = Y[T[a]] + (dy(a, a+1) + dy(a, a+2))/3;
    area[t] = triArea(a, a+1, a+2);
  }
  if(progress) progress(0.2);

  const own = new Int32Array(nt).fill(-1), col = new Uint8Array(nt);
  const got = new Map(P.islands.map(I => [I, 0]));
  // t の辺・頂点が、塊 id 以外の塊にいくつ触れるか。同色と辺で接すると 1 つの塊に見えるので禁じる (-1)
  const contact = (t, id, c) => {
    let n = 0;
    for(let e=0; e<3; e++){
      const o = nbr(t, e);
      if(own[o] >= 0 && own[o] !== id){ if(col[o] === c) return -1; n += 2; }
      if(fans[T[3*t+e]].some(r => own[r] >= 0 && own[r] !== id)) n++;
    }
    return n;
  };
  // 自分の塊と頂点 1 つだけで触れると、砂時計形のくびれや穴になる
  const pinched = (t, id) => {
    for(let e=0; e<3; e++){
      const fan = fans[T[3*t+e]], seen = [t];
      for(let i=0; i<seen.length; i++) for(let f=0; f<3; f++){
        const r = nbr(seen[i], f);
        if(own[r] === id && fan.includes(r) && !seen.includes(r)) seen.push(r);
      }
      if(fan.some(r => own[r] === id && !seen.includes(r))) return true;
    }
    return false;
  };
  let id = 0;
  for(let miss=0; miss<nt*2; ){
    let I = null, need = 0;
    for(const [J, g] of got){ const d = 1 - g/(J.frac*rw*rh); if(d > need){ need = d; I = J; } }
    if(!I) break;
    // 空いた所から始める。最初は他の塊に触れない候補だけを採り、見つからなければ少しずつ接触を許す
    let q0 = -1;
    for(let k=0; k<24 && q0<0; k++){
      const t = Math.floor(rng()*nt);
      const n = own[t] < 0 ? contact(t, id, I.color) : -1;
      if(n >= 0 && n <= k/6) q0 = t;
    }
    if(q0 < 0){ miss++; continue; }
    const goal = (I.size[0] + (I.size[1] - I.size[0])*rng()**P.skew)*a0, th = (rng()*2 - 1)*P.lean, cs = Math.cos(th), sn = Math.sin(th);
    const mem = [q0];
    let ar = area[q0];
    own[q0] = id; col[q0] = I.color;
    while(ar < goal){
      let best = -1, bs = Infinity;
      for(const m of mem) for(let e=0; e<3; e++){
        const r = nbr(m, e);
        if(own[r] >= 0) continue;
        const n = contact(r, id, I.color);
        if(n < 0 || pinched(r, id)) continue;
        let shared = 0;   // 自分の塊と 2 辺で接する三角形を優先し、切り込みを埋めて長い辺を残す
        for(let f=0; f<3; f++) if(own[nbr(r, f)] === id) shared++;
        const ex = wrapD(cx[r]-cx[q0], rw), ey = wrapD(cy[r]-cy[q0], rh);
        const sc = Math.hypot((ex*cs + ey*sn)/I.long, -ex*sn + ey*cs)/s + rng()*0.6 + n*0.6 - shared*P.compact;
        if(sc < bs){ bs = sc; best = r; }
      }
      if(best < 0) break;
      own[best] = id; col[best] = I.color; mem.push(best); ar += area[best];
    }
    got.set(I, got.get(I) + ar);
    // 伸びる先が無く小さく終わった塊は、版の欠片に見えるので戻す
    if(ar < I.size[0]*a0*0.7){ for(const t of mem){ own[t] = -1; col[t] = 0; } got.set(I, got.get(I) - ar); miss++; continue; }
    id++;
  }
  if(progress) progress(0.6);

  // 三角形の角ごとの移動量。同じ塊の三角形は同じ頂点を同じだけ動かすので、塊の内側に隙間はできない
  const mx = new Float64Array(nt*3), my = new Float64Array(nt*3);
  fans.forEach((fan, v) => {
    const ids = new Set(fan.map(t => own[t]).filter(i => i >= 0));
    if(ids.size < 2) return;
    for(const i of ids){
      const mine = fan.filter(t => own[t] === i);
      // 向きは、塊がこの頂点で占める角の二等分線。角が 180 度を超えても必ず塊の内側へ向かう
      // (三角形の向きの平均では、凹んだ角で共有辺を越えて隣の塊に重なることがある)
      let turn = 0, from = 0, room = Infinity;
      const corner = mine.map(t => 3*t + [0, 1, 2].find(e => T[3*t+e] === v));
      mine.forEach((t, k) => {
        const a = 3*t, e = corner[k]-a, c = corner[k], b = a + (e+1)%3, d = a + (e+2)%3;
        const p = Math.atan2(dy(c, b), dx(c, b)), q = Math.atan2(dy(c, d), dx(c, d));
        turn += (q - p + 4*Math.PI) % (2*Math.PI);
        if(own[nbr(t, (e+2)%3)] !== i) from = p;   // 辺 c-b は角 d の向かい
        room = Math.min(room, 2*area[t]/Math.hypot(dx(b, d), dy(b, d)));
      });
      const th = from + turn/2, m = Math.min(Math.max(randRange(rng, P.gap[0], P.gap[1])*u, 1.5*previewPx(rw, rh)), room*0.45);
      for(const c of corner){ mx[c] = Math.cos(th)*m; my[c] = Math.sin(th)*m; }
    }
  });
  const out = new Uint8Array(w*h);
  const drawn = {...mesh, X: X.map(v => v*kx), Y: Y.map(v => v*ky),
    dx: (a, b) => (dx(a, b) + mx[b] - mx[a])*kx, dy: (a, b) => (dy(a, b) + my[b] - my[a])*ky, ox: k => mx[k]*kx, oy: k => my[k]*ky};
  rasterShards(drawn, w, h, (i, t) => { if(own[t] >= 0) out[i] = col[t]; });
  if(progress) progress(0.9);
  if(P.waves) applyWaves(out, w, h, seed, u, P.waves, { rw, rh, kx, ky });
  if(progress) progress(1);
  return {type:'shards', w, h, index: out};
}

// 波形の雨線 (P.waves)。applyRain の直線の雨と違い、列の中で長短の線が狭い一定の隙間で続き、地色の上にだけ出る。
// {color, spacing, len, gap, thick, amp, period, jitter, floor} — 長さは 512px・scale 1.0 基準 px。
//   floor: 列の間隔の下限 (previewPx の倍数)。scale が大きいときは線の寸法を全部まとめて止め、塗り潰しを防ぐ
// 列数・線の数は基準寸法で決め、上下左右の周期に割り切らせるのでタイルの継ぎ目で線が切れない
function applyWaves(index, w, h, seed, u, R, { rw, rh, kx, ky }){
  const z = Math.max(u, R.floor*previewPx(rw, rh)/R.spacing);
  const nx = Math.max(1, Math.round(rw / (R.spacing*z))), cw = rw/nx;
  const ny = Math.max(1, Math.round(rh / ((R.len + R.gap)*z)));
  const half = Math.max(R.thick*z, previewPx(rw, rh))/2;
  const src = index.slice();
  for(let gx=0; gx<nx; gx++){
    // 線の長さを 0.5〜1.5 倍に散らし、合計が列の高さになるよう縮尺を合わせる
    const len = Array.from({length: ny}, (_, k) => R.len*(0.5 + hash2(gx, k, seed ^ 0x2c4d)) + R.gap);
    const fit = rh / len.reduce((a, b) => a + b, 0);
    let top = hash2(gx, 1, seed ^ 0x91b3)*rh;
    for(let k=0; k<ny; k++){
      const x0 = (gx + 0.5 + R.jitter*(hash2(gx, k, seed ^ 0x6e11) - 0.5))*cw;
      const end = top + (len[k] - R.gap)*fit, ph = hash2(gx, k, seed ^ 0x18c1)*Math.PI*2;
      const om = 2*Math.PI / (R.period*z*(0.8 + 0.4*hash2(gx, k, seed ^ 0x63b5))), amp = R.amp*z;
      for(let y=Math.ceil(top*ky - 0.5); y + 0.5 < end*ky; y++){
        const a = ((y + 0.5)/ky - top)*om + ph, x = x0 + amp*Math.sin(a);
        const r = half*Math.hypot(1, amp*om*Math.cos(a)), row = wrapI(y, h)*w;   // 傾いた所でも線の太さを保つ
        const lo = Math.ceil((x - r)*kx - 0.5), hi = Math.max(lo + 1, Math.ceil((x + r)*kx - 0.5));
        for(let q=lo; q<hi; q++){ const i = row + wrapI(q, w); if(src[i] === 0) index[i] = R.color; }
      }
      top = end + R.gap*fit;
    }
  }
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
// genShards の fade: 三角形ごとに、粒の入る向きと範囲を返す (粒の入らない三角形は null)。塗ったときの図形の番号 own でまとめる。smooth で隣の色へ倒した三角形は番号を持たないので、粒は入らない
function shardFades(F, { nt, col, tdx, tdy, X, Y, T, dx, dy, own }, seed){
  const out = new Array(nt).fill(null), groups = new Map();
  for(let t=0;t<nt;t++) if(col[t] === F.color && own[t] >= 0){ if(groups.has(own[t])) groups.get(own[t]).push(t); else groups.set(own[t], [t]); }
  for(const [id, mem] of groups){
    if(hash2(id, 1, seed ^ 0x2e1) >= F.share) continue;
    const a = hash2(id, 2, seed ^ 0x2e1)*Math.PI*2, cs = Math.cos(a), sn = Math.sin(a), k0 = 3*mem[0], x = X[T[k0]], y = Y[T[k0]];
    const cx = x + (dx(k0, k0+1) + dx(k0, k0+2))/3, cy = y + (dy(k0, k0+1) + dy(k0, k0+2))/3;
    let lo = Infinity, hi = -Infinity;
    for(const t of mem){
      const k = 3*t, ox = tdx(mem[0], t) - (dx(k, k+1) + dx(k, k+2))/3, oy = tdy(mem[0], t) - (dy(k, k+1) + dy(k, k+2))/3;   // 重心からの差で、頂点の位置を図形の中心に揃える
      for(let e=0;e<3;e++){ const d = (ox + (e ? dx(k, k+e) : 0))*cs + (oy + (e ? dy(k, k+e) : 0))*sn; if(d < lo) lo = d; if(d > hi) hi = d; }
    }
    const f = { x: cx, y: cy, cs, sn, lo, hi, reach: F.reach[0] + (F.reach[1]-F.reach[0])*hash2(id, 3, seed ^ 0x2e1) };
    for(const t of mem) out[t] = f;
  }
  return out;
}
export function rasterShards(mesh, w, h, fill){
  const { nt, X, Y, T, dx, dy, ox, oy } = mesh, EX = 1e-6, EY = 1e-8;
  for(let t=0; t<nt; t++){
    const a = 3*t, x0 = X[T[a]] + (ox ? ox(a) : 0), y0 = Y[T[a]] + (oy ? oy(a) : 0);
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
  // ribs: まっすぐな境目を先に作る。軸の両側に 2 点ずつ向かい合わせに置くと、その間の境目が 2 枚ぶん直線に続く
  // (ばらばらの点だけでは、境目は角ごとに 60 度近く折れる)。片側か両側の 2 点は 1 枚にまとめ、面を細長くする
  if(P.ribs){
    const R = P.ribs, want = Math.max(1, Math.round(W*H/R.area));
    for(let k=0, n=0; k<want*40 && n<want; k++){
      const cx = rng()*W, cy = rng()*H, th = (rng() < 0.5 ? 1 : -1)*(45 + R.lean*(2*rng() - 1))*Math.PI/180;
      const cs = Math.cos(th), sn = Math.sin(th), a = randRange(rng, R.along[0], R.along[1])/2, d = randRange(rng, R.across[0], R.across[1])/2;
      const slip = R.slip*(2*rng() - 1), both = rng() < R.both, lone = rng() < 0.5 ? 0 : 1;
      const four = [[-a-slip, -d], [a-slip, -d], [-a+slip, d], [a+slip, d]].map(([p, q]) => {
        const x = cx + p*cs - q*sn, y = cy + p*sn + q*cs, mx = Math.floor(x/W), my = Math.floor(y/H);
        return {x: x - mx*W, y: y - my*H, mx, my};
      });
      if(!four.every(p => around(p.x, p.y, 1, (s, X, Y) => (X-p.x)**2 + (Y-p.y)**2 >= R.r*R.r))) continue;
      const base = sites.length;
      four.forEach((p, i) => {
        const side = i >> 1, joint = i & 1 && (both || side !== lone), q = four[i-1];
        const s = {x: p.x, y: p.y, r: R.r, g: base + i - (joint ? 1 : 0), kx: joint ? p.mx-q.mx : 0, ky: joint ? p.my-q.my : 0, rib: n, side};
        sites.push(s); bins[binAt(s.x, s.y)].push(s);
      });
      n++;
    }
  }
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
    if(paired[s.g] || s.rib !== undefined || hash2(s.g, 1, seed ^ 0x5b3d) >= (P.merge ?? 0)) continue;
    let best = null, bd = Infinity, bmx = 0, bmy = 0;
    around(s.x, s.y, 1, (o, X, Y, mx, my) => {
      const d = (X-s.x)**2 + (Y-s.y)**2;
      if(o !== s && !paired[o.g] && o.rib === undefined && d < bd){ bd = d; best = o; bmx = mx; bmy = my; }
    });
    if(!best) continue;
    paired[s.g] = paired[best.g] = 1;
    best.g = s.g; best.kx = bmx; best.ky = bmy;
  }
  return {W, H, sites, around, binAt, size, noise};
}
export function genCells(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  if(P.bands) return genPlates(w, h, seed, scale, P, opt, progress);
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

// 亀甲の大きな面と黒い帯 (P.bands、韓国海兵隊のタートルシェル系)。鱗を網目で区切る Puma と違い、面そのものに色が付く:
//   - 茶・灰緑・カーキの大きな面が、角を共有して画面を埋める → 点群の最寄り分割を多角形として求め、隣と色が
//     重ならないように塗り分ける (frac で面積比も合わせる)。帯の両脇には点を向かい合わせに置く (cellSites の ribs)
//   - 黒は面の境目の一部だけを太らせた帯。境目を長さ (len) の上限まで続けてたどり、必ず面の角で終わる。片端は尖って角へ消え、
//     反対の端は太いまま向かいの面の縁で断ち切られることがある → 境目の折れ線からの距離を、位置で変わる幅と比べる。
//     幅は左右で別々に揺らす。帯が通るのは ribs の境目、同じ色の面が隣り合った境目、斜めの境目の順に選ぶ
//   - 境目には地色の細い線が一定の太さで残る → 縁までの距離を、輪郭を歪ませたときの伸び縮みで割って測る。
//     地色の面の縁では線が面に溶けて見えなくなる (実物と同じ)
// 境目を黒い線で一様に太らせると、割れたガラスや等幅の網に見える。帯の本数を面積比 frac で抑え、帯どうしは
// 尖った端でだけ角を共有させる。多角形と帯は cellSites の単位 (512px・scale 1.0 基準) で組み、画素はラスタ化にだけ使う。
// P.frac: 面の色ごとの面積比 (添字 = 色)。P.ground / P.line / P.floor: 境目の線の色、太さ、太さの下限 (プレビューの px)
// P.bands: {color, frac, half, len, taper, blunt, turn, vary, wave, smooth} — half は帯の半幅 [min, max]、len は長さ
//   [min, max]、taper は尖る区間が長さに占める割合 [min, max]、blunt は太いまま終わる端の割合、turn は帯の向きから
//   外れてよい角度 (度)、vary / wave は幅の揺れの割合と周期、smooth は折れをならす回数
function genPlates(w, h, seed, scale, P, opt, progress){
  const { rw, rh } = refSize(w, h, opt), B = P.bands;
  const { W, H, sites, around, binAt, noise } = cellSites(rw, rh, seed, scale, P);
  const rng = mulberry32(seed ^ 0x2f6b);

  /* --- 1. 面の多角形。頂点は点からの相対座標、辺 k は頂点 k → k+1 で、向こう側は点 g (周期像 mx, my) --- */
  const id = new Map(sites.map((s, c) => [s, c]));
  const big = 8*P.r[1], he = [], cells = sites.map((s, c) => {
    let poly = [[-big, -big], [big, -big], [big, big], [-big, big]].map(([x, y]) => ({x, y, n: null}));
    const near = [];
    around(s.x, s.y, 3, (o, X, Y, mx, my) => {
      if(o !== s || mx || my) near.push({g: id.get(o), mx, my, x: X-s.x, y: Y-s.y, l: Math.hypot(X-s.x, Y-s.y)});
    });
    near.sort((a, b) => a.l - b.l || a.g - b.g);
    for(const n of near){
      const q = (n.x*n.x + n.y*n.y)/2, side = poly.map(p => p.x*n.x + p.y*n.y - q), next = [];
      if(side.every(v => v <= 0)) continue;
      poly.forEach((p, k) => {
        const e = (k+1) % poly.length, r = poly[e], t = side[k]/(side[k] - side[e]);
        const cut = lab => ({x: p.x + (r.x-p.x)*t, y: p.y + (r.y-p.y)*t, n: lab});
        if(side[k] <= 0){ next.push(p); if(side[e] > 0) next.push(cut(n)); }
        else if(side[e] <= 0) next.push(cut(p.n));
      });
      poly = next;
    }
    const m = poly.length, first = he.length;
    let area = 0;
    poly.forEach((p, k) => {
      const r = poly[(k+1) % m];
      area += (p.x*r.y - p.y*r.x)/2;
      he.push({id: first+k, c, next: first + (k+1)%m, prev: first + (k+m-1)%m, n: p.n, ax: p.x, ay: p.y, bx: r.x, by: r.y,
        len: Math.hypot(r.x-p.x, r.y-p.y), twin: -1, used: false});
    });
    return {c, first, m, area, color: -1, bands: [], mate: null};
  });
  const edgesOf = c => he.slice(c.first, c.first + c.m);
  for(const e of he) if(e.n){
    const t = edgesOf(cells[e.n.g]).find(o => o.n && o.n.g === e.c && o.n.mx === -e.n.mx && o.n.my === -e.n.my);
    if(t) e.twin = t.id;
    // merge で 1 枚にまとめた相手。間の辺には線も帯も置かない
    const s = sites[e.c], o = sites[e.n.g];
    if(s.g === o.g && s !== o && e.n.mx + s.kx === o.kx && e.n.my + s.ky === o.ky){ e.joint = true; cells[e.c].mate = e.n; }
  }

  /* --- 2. 塗り分け。同じ色の隣り合いを避けながら、面積比を目標へ寄せる --- */
  const nc = P.frac.length, got = new Array(nc).fill(0), sum = P.frac.reduce((a, b) => a + b, 0), mean = W*H/cells.length;
  const order = cells.filter(c => !c.mate || c.c < c.mate.g).map(c => c.c);
  for(let i=order.length-1; i>0; i--){ const j = Math.floor(rng()*(i+1)); [order[i], order[j]] = [order[j], order[i]]; }
  for(let pass=0; pass<12; pass++) for(const i of order){
    const c = cells[i], touch = new Array(nc).fill(0), all = c.mate ? [c, cells[c.mate.g]] : [c];
    const area = all.reduce((a, q) => a + q.area, 0);
    if(c.color >= 0) got[c.color] -= area;
    for(const q of all) for(const e of edgesOf(q)) if(e.n && !e.joint && cells[e.n.g].color >= 0) touch[cells[e.n.g].color] += e.len;
    let best = 0, bs = Infinity;
    for(let k=0; k<nc; k++){
      const sc = touch[k]/P.r[1]*6 + 2*(got[k] + area/2 - P.frac[k]/sum*W*H)/mean;
      if(sc < bs){ bs = sc; best = k; }
    }
    for(const q of all) q.color = best;
    got[best] += area;
  }

  // 線はプレビューの 1px を下回らせないが、細長い用紙の大きい scale では面を埋めてしまうので、太さに上限を置く
  const dot = Math.max(W/rw, H/rh), line = Math.max(P.line, P.floor*Math.min(dot*previewPx(rw, rh), Math.max(dot, 10)))/2;
  const wmax = B.half[1]*(1 + B.vary), far = line*4, pad = wmax + far;

  /* --- 3. 帯の道筋。角 (3 つの辺が集まる点) に番号を振り、帯の途中の角は他の帯に使わせない --- */
  const node = new Int32Array(he.length).fill(-1), into = e => { const t = he[e.next].twin; return t < 0 ? null : he[t]; };
  let nn = 0;
  for(const e of he) if(node[e.id] < 0){
    for(let q=e, k=0; q && node[q.id] < 0 && k < 8; k++, q=into(q)) node[q.id] = nn;
    nn++;
  }
  const state = new Uint8Array(nn);   // 0 = 空き、1 = 帯の端、2 = 帯の途中
  const close = Array.from({length: nn}, () => []);   // 短い辺でつながる隣の角
  for(const e of he) if(e.twin >= 0 && e.len < P.r[0]*0.6) close[node[e.twin]].push(node[e.id]);
  const start = e => node[e.prev];
  const cand = he.filter(e => e.twin > e.id && !e.joint).map(e => {
    const same = cells[e.c].color === cells[he[e.twin].c].color;
    const p = sites[e.c], q = sites[e.n.g], rib = p.rib !== undefined && p.rib === q.rib && p.side !== q.side;
    const slope = Math.abs((e.bx-e.ax)*(e.by-e.ay))/(e.len*e.len)*2;   // 0 = 縦横、1 = 斜め 45 度
    return {e, rib, sc: (rib ? 4 : 0) + (same ? 2 : 0) + 0.6*slope + 0.7*rng() + Math.min(1, e.len/P.r[1])*0.5};
  }).sort((a, b) => b.sc - a.sc || a.e.id - b.e.id);
  const tiny = P.r[0]*0.2, turn = Math.cos(B.turn*Math.PI/180), goal = B.frac*W*H;
  let black = 0;
  for(const { e, rib } of cand){
    if(black >= goal) break;
    if(e.used || e.len < tiny*2 || state[node[e.id]] > 1 || state[start(e)] > 1) continue;
    const want = randRange(rng, B.len[0], B.len[1]);
    // 帯は斜め 45 度に近い向き (axis) を保って進む。角ごとに同じ側へ曲がると、面を囲む輪になる
    const lean = (e.bx-e.ax)*(e.by-e.ay) < 0 ? -Math.PI/4 : Math.PI/4, dir = Math.atan2(e.by-e.ay, e.bx-e.ax);
    const axis = dir + (rib ? 0 : (Math.round((dir-lean)/Math.PI)*Math.PI + lean - dir)*0.6), vx = Math.cos(axis), vy = Math.sin(axis);
    let path = [e], len = e.len;
    e.used = he[e.twin].used = true;
    const flip = () => { path = path.reverse().map(q => he[q.twin]); };
    if(rng() < 0.5) flip();
    for(let end=0; end<2; end++, flip()) while(len < want){
      const a = path[path.length-1], q = into(a), v = node[a.id];
      if(!q || state[v]) break;
      let best = null, bs = turn;
      for(const o of [he[a.next], he[q.next]]){
        if(o.used || o.joint || o.twin < 0 || state[node[o.id]] > 1 || len + o.len > B.len[1]*1.15 || node[o.id] === start(path[0])) continue;
        const cs = Math.abs((o.bx-o.ax)*vx + (o.by-o.ay)*vy)/o.len;
        if(cs > bs){ bs = cs; best = o; }
      }
      // 4 枚が集まる角は短い辺 1 本でつながる。向きによらず、その先へまっすぐ続くときだけ渡る
      if(!best) for(const o of [he[a.next], he[q.next]]){
        if(o.len > tiny || o.used || o.joint || o.twin < 0 || state[node[o.id]] || node[o.id] === start(path[0])) continue;
        const z = into(o);
        if(z && [he[o.next], he[z.next]].some(t => t.id !== a.id && !t.used && !t.joint && t.twin >= 0 && t.len > tiny
          && Math.abs((t.bx-t.ax)*vx + (t.by-t.ay)*vy)/t.len > turn && state[node[t.id]] < 2 && len + t.len <= B.len[1]*1.15)) best = o;
      }
      if(!best) break;
      state[v] = 2; best.used = he[best.twin].used = true;
      path.push(best); len += best.len;
    }
    if(len < B.len[0]*0.8){
      path.forEach((q, k) => { q.used = he[q.twin].used = false; if(k) state[start(q)] = 0; });
      continue;
    }
    const tail = node[path[path.length-1].id], head = start(path[0]);
    // 端の向かいの面が帯の脇の面とまとめられていると、太い端を断ち切る縁が無い
    const shut = q => { const o = he[q.next]; return !o.joint && o.twin >= 0 && !he[he[o.twin].next].joint; };
    const cut = [shut(he[path[0].twin]), shut(path[path.length-1])];
    // 太い端は、他の帯と角を共有しない所にだけ作り、すぐ隣の角 (短い辺の先) も含めて後の帯に使わせない。
    // 他の帯と近づく端は両方とも尖らせる。太い端に別の帯の端が重なると、角に線が絡まる
    const own = new Set([head, ...path.map(q => node[q.id])]);
    const wide = [head, tail].map((v, k) => {
      const free = !state[v] && cut[k] && close[v].every(q => !state[q] || own.has(q));
      state[v] = 1;
      return free && rng() < B.blunt ? randRange(rng, 0.5, 0.95) : 0;
    });
    if(wide[0] && wide[1]) wide[rng() < 0.5 ? 0 : 1] = 0;
    [head, tail].forEach((v, k) => { if(wide[k]) for(const q of [v, ...close[v]]) state[q] = 2; });
    const band = {path, len, wide, half: randRange(rng, B.half[0], B.half[1])*Math.min(1, 0.55 + 0.45*len/B.len[0]),
      ramp: [0, 1].map(() => randRange(rng, B.taper[0], B.taper[1])), side: [noise1d(rng), noise1d(rng)]};
    black += 2*band.half*len*(1 - 0.5*(1-wide[0])*band.ramp[0] - 0.5*(1-wide[1])*band.ramp[1])*0.95;
    placeBand(band);
  }
  // 帯の折れ線を、両側の面それぞれの相対座標で登録する
  function placeBand(band){
    // 連続した辺の周期像をそろえる。a の終点で q を選んだとき、面は a と同じか、a の隣の面になる
    let ox = 0, oy = 0, pts = [], sides = [];
    const put = (c, mx, my) => { if(!sides.some(s => s.c === c && s.mx === mx && s.my === my)) sides.push({c, mx, my}); };
    band.path.forEach((e, k) => {
      if(k){
        const a = band.path[k-1];
        if(e.id !== a.next){ const n = he[a.next].n; ox += n.mx; oy += n.my; }
      }
      const s = sites[e.c], x = s.x + ox*W, y = s.y + oy*H;
      put(e.c, ox, oy); put(e.n.g, ox + e.n.mx, oy + e.n.my);
      if(!k) pts.push([x + e.ax, y + e.ay]);
      pts.push([x + e.bx, y + e.by]);
    });
    for(const s of sides.slice()) if(cells[s.c].mate){ const m = cells[s.c].mate; put(m.g, s.mx + m.mx, s.my + m.my); }
    // 折れ線を 8 刻みに分け、両端を留めたままならして緩い曲がりにする。曲がりの半径が帯の半幅より小さいと、
    // 内側の縁に段が付く
    pts = pts.flatMap((a, i) => {
      const b = pts[i+1], n = b ? Math.max(1, Math.round(Math.hypot(b[0]-a[0], b[1]-a[1])/8)) : 1;
      return Array.from({length: n}, (_, k) => b ? [a[0] + (b[0]-a[0])*k/n, a[1] + (b[1]-a[1])*k/n] : a);
    });
    for(let p=0; p<B.smooth; p++) pts = pts.map((a, i) => {
      const l = pts[i-1], r = pts[i+1];
      return l && r ? [(l[0] + 2*a[0] + r[0])/4, (l[1] + 2*a[1] + r[1])/4] : a;
    });
    const at = [0];
    for(let i=1; i<pts.length; i++) at.push(at[i-1] + Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]));
    band.total = at[at.length-1];
    const tan = pts.map((_, i) => {
      const a = pts[Math.max(0, i-1)], b = pts[Math.min(pts.length-1, i+1)], l = Math.hypot(b[0]-a[0], b[1]-a[1]);
      return [(b[0]-a[0])/l, (b[1]-a[1])/l];
    });
    for(const s of sides){
      const x = sites[s.c].x + s.mx*W, y = sites[s.c].y + s.my*H;
      const xs = pts.map(p => p[0]-x), ys = pts.map(p => p[1]-y);
      cells[s.c].bands.push({band, at, tan, pts: xs.map((v, i) => [v, ys[i]]),
        x0: Math.min(...xs) - pad, x1: Math.max(...xs) + pad, y0: Math.min(...ys) - pad, y1: Math.max(...ys) + pad,
        inner: edgesOf(cells[s.c]).map(e => !!e.n && sides.some(o => o.c === e.n.g && o.mx === s.mx + e.n.mx && o.my === s.my + e.n.my))});
    }
  }
  // 帯の半幅。lr は中心線のどちら側か
  const width = (b, s, lr) => {
    const { total: L, wide, ramp, side, half } = b;
    const end = (d, k) => { const t = Math.min(1, d/(ramp[k]*L)); return wide[k] + (1 - wide[k])*Math.sin(t*Math.PI/2); };
    return half*end(s, 0)*end(L-s, 1)*(1 + B.vary*Math.min(1, s/30, (L-s)/30)*(side[lr](s/B.wave)*2 - 1));
  };
  if(progress) progress(0.2);

  /* --- 4. ラスタ化 --- */
  const warps = P.warp.map(({cell, amp}, i) => ({amp, u: noise(cell, 0x1a35 + i*17, true), v: noise(cell, 0x6c71 + i*17, true)}));
  const ux = W/w, uy = H/h, out = new Uint8Array(w*h);
  // 歪めた後の座標を 1 行先まで持ち、隣の画素との差から伸び縮みを求める
  let qx = new Float64Array(w+1), qy = new Float64Array(w+1), nx = new Float64Array(w+1), ny = new Float64Array(w+1);
  const row = (y, X, Y) => {
    for(let x=0; x<=w; x++){
      const px = (x+0.5)*ux, py = (y+0.5)*uy;
      let a = px, b = py;
      for(const q of warps){ a += q.amp*q.u(px, py); b += q.amp*q.v(px, py); }
      X[x] = a; Y[x] = b;
    }
  };
  // 画素を区画に分け、区画のどこかで最寄りになりうる点だけに絞る
  const bw = Math.max(4, Math.round(12/ux)), reach = P.warp.reduce((a, q) => a + q.amp, 0)*Math.SQRT2;
  const nearBlock = (x0, y0) => {
    const mx = (x0 + bw/2)*ux, my = (y0 + bw/2)*uy, all = [];
    let d = Infinity;
    around(mx, my, 2, (s, x, y) => { const v = Math.hypot(x-mx, y-my); all.push({x, y, c: id.get(s), d: v}); if(v < d) d = v; });
    const lim = d + 2*(reach + Math.hypot(bw*ux, bw*uy)/2);
    return all.filter(s => s.d <= lim);
  };
  let blocks = [], near = null;
  row(0, nx, ny);
  for(let y=0; y<h; y++){
    [qx, nx] = [nx, qx]; [qy, ny] = [ny, qy];
    row(y+1, nx, ny);
    if(y % bw === 0) blocks = [];
    for(let x=0; x<w; x++){
      if(x % bw === 0) near = blocks[x/bw] ??= nearBlock(x, y - y%bw);
      const X = qx[x], Y = qy[x];
      let a = near[0], d = Infinity;
      for(const s of near){ const ex = s.x-X, ey = s.y-Y, v = ex*ex + ey*ey; if(v < d){ d = v; a = s; } }
      const c = cells[a.c], px = X - a.x, py = Y - a.y;
      const jxx = (qx[x+1]-X)/ux, jxy = (nx[x]-X)/uy, jyx = (qy[x+1]-Y)/ux, jyy = (ny[x]-Y)/uy;
      // 歪めた座標での距離 f (向き n) を、元の座標での距離に直す
      const real = (f, ax, ay) => f / Math.max(0.2, Math.sqrt((ax*jxx + ay*jyx)**2 + (ax*jxy + ay*jyy)**2));
      let hit = null, deep = -Infinity, second = -Infinity, rim = Infinity, own = Infinity;
      for(const b of c.bands){
        if(px < b.x0 || px > b.x1 || py < b.y0 || py > b.y1) continue;
        // 線分への垂線ではなく、折れ線の各点の法線 (tan に垂直な線) で画素を線分へ割り振る。垂線では、曲がりの外側で
        // 線分の間のくさび形が 1 点に対応し、幅が変わる所の縁に段が並ぶ
        const n = b.pts.length - 1, over = b.band.half*1.2;
        let v = -Infinity, l = 1, wx = 0, wy = 0;
        let e0 = (px - b.pts[0][0])*b.tan[0][0] + (py - b.pts[0][1])*b.tan[0][1];
        for(let i=0; i<n; i++){
          const p = b.pts[i], q = b.pts[i+1], g = b.tan[i+1], f0 = e0, f1 = (px-q[0])*g[0] + (py-q[1])*g[1];
          e0 = f1;
          let t;
          if(f0 >= 0 && f1 < 0) t = f0/(f0 - f1);
          // 太い端は先へ延ばして、向かいの面の縁でまっすぐ断ち切らせる
          else if(!i && f0 < 0 && f0 > -over && b.band.wide[0]) t = f0/(b.at[1] - b.at[0]);
          else if(i === n-1 && f1 >= 0 && f1 < over && b.band.wide[1]) t = 1 + f1/(b.at[n] - b.at[n-1]);
          else continue;
          const ex = q[0]-p[0], ey = q[1]-p[1], dx = px - p[0] - ex*t, dy = py - p[1] - ey*t, d = Math.sqrt(dx*dx + dy*dy);
          if(d > pad) continue;
          const s = Math.min(b.band.total, Math.max(0, b.at[i] + t*(b.at[i+1] - b.at[i])));
          const r = width(b.band, s, ex*dy - ey*dx > 0 ? 1 : 0) - d;
          if(r > v){ v = r; l = d || 1; wx = dx; wy = dy; }
        }
        if(v === -Infinity) continue;
        if(v > deep){ second = deep; deep = v; hit = b; } else if(v > second) second = v;
        rim = Math.min(rim, real(Math.abs(v), wx/l, wy/l)); if(hit === b) own = real(Math.abs(v), wx/l, wy/l);
      }
      // 帯が 2 本重なる所は深いほうに入れ、境目に線を残す
      const inside = deep > 0;
      let gap = inside ? Math.min(own, second > 0 ? (deep - second)/2 : Infinity) : rim;
      for(let k=0; k<c.m && gap >= line; k++){
        const e = he[c.first + k], n = e.n;
        if(!n || e.joint || (inside && hit.inner[k])) continue;
        const f = n.l/2 - (px*n.x + py*n.y)/n.l;
        if(f < far) gap = Math.min(gap, real(f, n.x/n.l, n.y/n.l));
      }
      out[y*w + x] = gap < line ? P.ground : inside ? B.color : c.color;
    }
    if(progress && (y & 63) === 63) progress(0.2 + 0.8*y/h);
  }
  // 線が 1 画素まで細る所では、斜めに触れた色どうしが隣り合うことがある。片方を地色にして必ず離す
  for(let y=0; y<h; y++) for(let x=0; x<w; x++){
    const i = y*w + x, c = out[i], e = out[y*w + (x+1 < w ? x+1 : 0)], f = out[(y+1 < h ? y+1 : 0)*w + x];
    if((c !== P.ground) && ((e !== P.ground && e !== c) || (f !== P.ground && f !== c))) out[i] = P.ground;
  }
  // 面の角や帯の先に、線で切り離された小片が残るので地色にする (上で離したので、周りは全て地色)。地色の線は対象にしない
  const least = Math.max(P.minFrag, 8*(line*2/P.floor)**2)/(ux*uy);
  cleanupFragments(out, w, h, least, true, P.colors.length, out.map(v => v === P.ground ? 1 : 0));
  if(progress) progress(1);
  return {type:'cells', w, h, index: out};
}

/* ================= 豹の斑 (genRosettes、ザイール レオパード) =================
   実物構造: 途切れた輪・C 字・小さな塊が、間隔の揃った密な並びで画面を埋める。大きさも向きも形も一つずつ違うのに、
   隣との隙間だけはほぼ揃う。輪を先に描いて並べると、隙間が揃わないか、同じ円が並んで見えるかのどちらかになる。
   → 先に画面を斑の持ち場 (大きさと向きの違う区画) に分け、持ち場の形に合わせて輪を描く。
     最小間隔つきの点群を区画の重心へ寄せて (relax 回) 並びを均し、区画の 2 次モーメントから斑の長短と向きを決める。
   地の茶とカーキは 1 つの場の正負で決める。大きな面の偏り (zone)、輪の中の塊 (brown.fill。斑の版から少しずれる)、
   隙間のちぎれ (brown.amp) を足した値なので、面の境目では茶が隙間の途中まで食い込み、カーキの面では輪の中だけが茶に残る。
   図案は genCells と同じく「512px・scale 1.0 基準の単位」の W×H トーラス上で組み、画素数はラスタ化にだけ使う。
   色は 0 = 茶 / 1 = カーキ / 2 = 斑。opt.tileable と opt.baseMax は参照しない (常にトーラス・実寸)。 */
// 斑の配置。戻り値の斑は中心 (x, y)・輪の骨組みの半径表 R (向き ang からの角度)・骨組みをなぞる線分 segs を持つ
export function rosetteSites(w, h, seed, scale, P){
  const ar = 2 ** (Math.round(Math.log2(h/w)*24)/24);
  const W = 512*scale*Math.max(1, 150/(512*scale*Math.min(1, ar))), H = W*ar;
  const rng = mulberry32(seed ^ 0x2c9d), r = P.r;
  const flow = periodicNoise(W, H, P.flow.cell, seed ^ 0x7a11);
  // 最小間隔つきの点群。small は小さな塊の割合
  const B = r*1.35, bx = Math.max(1, Math.floor(W/B)), by = Math.max(1, Math.floor(H/B));
  const bins = Array.from({length: bx*by}, () => []), sites = [];
  for(let k = Math.ceil(12*W*H/(r*r)); k>0; k--){
    const x = rng()*W, y = rng()*H, little = rng() < P.small;
    const m = little ? randRange(rng, 0.65, 0.9) : randRange(rng, 0.9, 1.35);
    const ix = Math.min(bx-1, (x/W*bx) | 0), iy = Math.min(by-1, (y/H*by) | 0);
    let ok = true;
    for(let j=-1; j<=1 && ok; j++) for(let i=-1; i<=1 && ok; i++)
      for(const s of bins[wrapI(iy+j, by)*bx + wrapI(ix+i, bx)])
        if(Math.hypot(wrapD(s.x-x, W), wrapD(s.y-y, H)) < r*(m + s.m)/2){ ok = false; break; }
    if(!ok) continue;
    const s = {x, y, m, little, n: sites.length, asp: Math.sqrt(randRange(rng, P.aspect[0], P.aspect[1])*(little ? 2 : 1)), turn: rng() - 0.5};
    sites.push(s); bins[iy*bx + ix].push(s);
  }
  // 区画分け: 斑ごとの向きと大きさで測った距離が最も近い斑の持ち場にする。粗い格子で足りる
  const gw = Math.max(24, Math.round(W/5)), gh = Math.max(24, Math.round(H/5)), sx = W/gw, sy = H/gh;
  const best = new Float32Array(gw*gh), own = new Int32Array(gw*gh);
  for(let it=0; it<=P.relax; it++){
    best.fill(Infinity); own.fill(-1);
    for(const s of sites){
      s.ang = Math.PI*(P.flow.angle/180 + P.flow.sway*(2*flow(s.x, s.y) - 1) + P.flow.jitter*s.turn);
      const c = Math.cos(s.ang), t = Math.sin(s.ang), ia = 1/(s.m*s.asp), ib = s.asp/s.m, R = r*1.6*s.m;
      const nx = Math.min(gw>>1, Math.ceil(R/sx)), ny = Math.min(gh>>1, Math.ceil(R/sy));
      const cx = Math.floor(s.x/sx), cy = Math.floor(s.y/sy);
      // 斑の数 × 升の数だけ回るので、折り返しは行と列の先頭で 1 回だけ計算する
      const i0 = wrapI(cx-nx, gw);
      for(let j=cy-ny; j<=cy+ny; j++){
        const row = wrapI(j, gh)*gw, dy = (j+0.5)*sy - s.y, dyt = dy*t, dyc = dy*c;
        for(let i=cx-nx, k=i0; i<=cx+nx; i++){
          const dx = (i+0.5)*sx - s.x, u = (dx*c + dyt)*ia, v = (dyc - dx*t)*ib, d = u*u + v*v;
          if(d < best[row+k]){ best[row+k] = d; own[row+k] = s.n; }
          if(++k === gw) k = 0;
        }
      }
      s.a = s.mx = s.my = s.xx = s.yy = s.xy = 0;
    }
    for(let j=0, g=0; j<gh; j++) for(let i=0; i<gw; i++, g++){
      if(own[g] < 0) continue;
      const s = sites[own[g]], dx = wrapD((i+0.5)*sx - s.x, W), dy = wrapD((j+0.5)*sy - s.y, H);
      s.a++; s.mx += dx; s.my += dy; s.xx += dx*dx; s.yy += dy*dy; s.xy += dx*dy;
    }
    for(const s of sites){
      if(!s.a) continue;
      s.mx /= s.a; s.my /= s.a;
      s.x = wrapI(s.x + s.mx, W); s.y = wrapI(s.y + s.my, H);
    }
  }
  for(const s of sites) shapeRosette(s, rng, P, sx*sy);
  return {W, H, sites: sites.filter(s => s.segs.length)};
}
// 値ノイズ (0..1)。格子数を軸ごとに整数へ丸めてトーラスで閉じる。cell は [横, 縦] か 1 つの数
function periodicNoise(W, H, cell, seed, grad=false){
  const [cx, cy] = Array.isArray(cell) ? cell : [cell, cell];
  const nx = Math.max(2, Math.round(W/cx)), ny = Math.max(2, Math.round(H/cy)), ax = nx/W, ay = ny/H;
  if(grad){ const f = pgnoiseOf(nx, ny, seed); return (x, y) => f(x*ax, y*ay); }
  return (x, y) => pvnoise(x*ax, y*ay, nx, ny, seed);
}
const ROSETTE_N = 48;   // 骨組みの半径表の角度分割
// 斑 1 つの形。持ち場と同じ 2 次モーメントの楕円を、隙間の半分と線の半幅だけ縮めて輪の骨組みにする
function shapeRosette(s, rng, P, unit){
  s.segs = []; s.R = new Float64Array(ROSETTE_N); s.reach = 0;
  // 乱数の消費を形によらず一定にする
  const q = Array.from({length: 16}, rng);
  if(!s.a) return;
  const xx = s.xx/s.a - s.mx*s.mx, yy = s.yy/s.a - s.my*s.my, xy = s.xy/s.a - s.mx*s.my;
  const mid = (xx+yy)/2, dif = Math.hypot((xx-yy)/2, xy);
  s.ang = 0.5*Math.atan2(2*xy, xx-yy);
  // 楕円の半径。面積が持ち場と一致するように直す
  let a = 2*Math.sqrt(mid+dif), b = 2*Math.sqrt(Math.max(1, mid-dif));
  const fix = Math.sqrt(s.a*unit/(Math.PI*a*b));
  a *= fix; b *= fix;
  let t = (P.stroke[0] + (P.stroke[1]-P.stroke[0])*q[0])/2;
  // 細い持ち場では線を細くして、輪の中の筋を残す。小さな塊はそのまま塗りつぶす
  if(!s.little) t = Math.min(t, Math.max(P.stroke[0]*0.4, (b - P.gap/2 - P.slit/2)/2));
  const A = Math.max(2, a - P.gap/2 - t), B = Math.max(1, b - P.gap/2 - t);
  // 低次の揺れで楕円を崩す。円の輪が並んで見えないように、三葉の成分を大きめに取る
  const p2 = q[1]*Math.PI*2, p3 = q[2]*Math.PI*2, p5 = q[3]*Math.PI*2;
  for(let k=0; k<ROSETTE_N; k++){
    const f = k/ROSETTE_N*Math.PI*2, c = Math.cos(f)/A, d = Math.sin(f)/B;
    s.R[k] = (1 + P.wild*(0.5*Math.cos(2*f+p2) + Math.cos(3*f+p3) + 0.35*Math.cos(5*f+p5)))/Math.sqrt(c*c + d*d);
  }
  const at = f => {
    const v = f/(Math.PI*2)*ROSETTE_N, i = Math.floor(v), R0 = s.R[wrapI(i, ROSETTE_N)], R1 = s.R[wrapI(i+1, ROSETTE_N)];
    const R = R0 + (R1-R0)*(v-i), c = Math.cos(f + s.ang), d = Math.sin(f + s.ang);
    return [s.x + R*c, s.y + R*d];
  };
  // なぞる範囲 [始まり, 長さ] (度)
  const D = Math.PI/180, st = q[4]*360, [pr, pc, ph] = P.forms;
  const arcs = s.little ? [[st, 100 + 100*q[6]]]
    : q[5] < pr ? [[st, 360]]
    : q[5] < pr+pc ? [[st, 235 + 85*q[6]]]
    : q[5] < pr+pc+ph ? [[st, 165 + 60*q[6]]]
    : [[st, 110 + 70*q[6]], [st + 175 + 20*q[7], 80 + 65*q[8]]];
  arcs.forEach(([f0, len], k) => {
    const n = Math.max(2, Math.ceil(len/15)), v1 = q[9+k]*Math.PI*2, v2 = q[11+k]*Math.PI*2;
    let px, py, pt;
    for(let i=0; i<=n; i++){
      const e = i/n, [x, y] = at((f0 + len*e)*D);
      // 太さは 1 本の中でも変わる。端は少し細る
      const end = len < 360 ? 1 - 0.28*(2*Math.abs(e-0.5))**4 : 1;
      const w = t*end*(1 + P.vary*(Math.sin(e*len*D + v1) + 0.6*Math.sin(2*e*len*D + v2)));
      if(i) s.segs.push({x0: px, y0: py, x1: x, y1: y, r0: pt, r1: w});
      px = x; py = y; pt = w;
    }
  });
  // 茶の版は斑の版と少しずれて刷られ、輪の片側にだけはみ出す
  s.ox = Math.cos(q[13]*Math.PI*2)*P.brown.shift*q[14]; s.oy = Math.sin(q[13]*Math.PI*2)*P.brown.shift*q[14];
  s.bare = q[15] < P.brown.bare;
  s.reach = Math.max(...s.R) + t*1.6;
}
// opt.owner (Int32Array、w×h) を渡すと、斑の画素に斑の番号、地に -1 を書く。斑どうしの接続をテストで調べるため
export function genRosettes(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh } = refSize(w, h, opt);
  const { W, H, sites } = rosetteSites(rw, rh, seed, scale, P), owner = opt.owner?.fill(-1);
  if(progress) progress(0.2);
  const ux = W/w, uy = H/h, out = new Uint8Array(w*h), lane = new Uint8Array(w*h), Z = P.zone, K = P.brown;
  const z1 = periodicNoise(W, H, Z.cell, seed ^ 0x11d3, true), z2 = periodicNoise(W, H, Z.cell.map(c => c*0.45), seed ^ 0x52f7, true);
  const raw = (x, y) => z1(x, y) + 0.4*z2(x, y);
  // 場の値を順位で決めた位置から測る。シードによらず茶の面とカーキの面が同じ割合で出る
  const Q = 64, smp = new Float64Array(Q*Q);
  for(let j=0; j<Q; j++) for(let i=0; i<Q; i++) smp[j*Q+i] = raw((i+0.5)/Q*W, (j+0.5)/Q*H);
  smp.sort();
  const cut = smp[Math.round((1-Z.share)*(Q*Q-1))], span = smp[Math.round(0.9*Q*Q)] - smp[Math.round(0.1*Q*Q)] || 1;
  const mott = periodicNoise(W, H, K.cell, seed ^ 0x3e29, true), mot2 = periodicNoise(W, H, K.cell*0.45, seed ^ 0x6b05, true);
  const rag = periodicNoise(W, H, P.rag.cell, seed ^ 0x0f4b, true), rag2 = periodicNoise(W, H, P.rag.cell*2, seed ^ 0x28c1, true);
  // 斑の間の隙間は 1.5 画素を下回らせない (細いと途切れて斑がつながる)。模様が細かすぎるときは斑を残す方を採る
  const gmin = Math.min(P.minGap*1.6, Math.max(P.minGap*0.6, 1.5*Math.max(W/Math.min(w, rw), H/Math.min(h, rh))));
  const bend = periodicNoise(W, H, 15, seed ^ 0x19e7, true);
  // 画素を区画に分け、届く斑と線分だけへ候補を絞ってから塗る
  const bw = Math.max(4, Math.round(8/ux)), cs = 64;
  const cxn = Math.max(1, Math.floor(W/cs)), cyn = Math.max(1, Math.floor(H/cs));
  const far = sites.reduce((m, s) => Math.max(m, s.reach + Math.hypot(s.ox, s.oy)), 0) + 12;
  const bins = Array.from({length: cxn*cyn}, () => []);
  for(const s of sites) bins[Math.min(cyn-1, (s.y/H*cyn) | 0)*cxn + Math.min(cxn-1, (s.x/W*cxn) | 0)].push(s);
  for(let y0=0; y0<h; y0+=bw){
    const y1 = Math.min(h, y0+bw);
    for(let x0=0; x0<w; x0+=bw){
      const x1 = Math.min(w, x0+bw), mx = (x0+x1)/2*ux, my = (y0+y1)/2*uy, half = Math.hypot((x1-x0)*ux, (y1-y0)*uy)/2;
      const cand = [], lim = far + half;
      const i0 = Math.floor((mx-lim)/W*cxn), i1 = Math.floor((mx+lim)/W*cxn), j0 = Math.floor((my-lim)/H*cyn), j1 = Math.floor((my+lim)/H*cyn);
      for(let j=j0; j<=j1; j++) for(let i=i0; i<=i1; i++){
        const kx = Math.floor(i/cxn)*W, ky = Math.floor(j/cyn)*H;
        for(const s of bins[wrapI(j, cyn)*cxn + wrapI(i, cxn)]){
          if(Math.hypot(s.x+kx-mx, s.y+ky-my) > s.reach + 24 + half) continue;
          const segs = s.segs.filter(g => segDist(g, mx-kx, my-ky) < half + 14);
          cand.push({s, kx, ky, segs});
        }
      }
      for(let y=y0; y<y1; y++) for(let x=x0; x<x1; x++){
        const px = (x+0.5)*ux, py = (y+0.5)*uy;
        const rg = P.rag.amp*(rag(px, py) + 0.7*rag2(px, py))*2;
        let d1 = 14, d2 = 14, who = -1;
        for(const c of cand){
          if(!c.segs.length) continue;
          const qx = px-c.kx, qy = py-c.ky;
          let d = 14;
          for(const g of c.segs){ const e = segDist(g, qx, qy); if(e < d) d = e; }
          if(d < d1){ d2 = d1; d1 = d; who = c.s.n; } else if(d < d2) d2 = d;
        }
        // 隣の斑との間は必ず空ける。重なる所は両方から等しい位置で分かれる
        if(d1 + rg + P.edge*bend(px, py) < 0 && d2 - d1 > Math.max(gmin, P.minGap*(1 + 1.2*bend(px, py)))){
          out[y*w + x] = 2;
          if(owner) owner[y*w + x] = who;
          continue;
        }
        const zone = (raw(px, py) - cut)/span, bare = sstep(0, 0.15, zone);
        let fill = 0, hole = 0;
        for(const c of cand){
          // 茶の塊: ずらした骨組みの内側 (負) と外側 (正)
          const ex = px-c.kx-c.s.x-c.s.ox, ey = py-c.ky-c.s.y-c.s.oy, rr = Math.sqrt(ex*ex + ey*ey);
          if(c.s.little || rr > c.s.reach + 12) continue;
          const v = wrapI((Math.atan2(ey, ex) - c.s.ang)/(Math.PI*2)*ROSETTE_N, ROSETTE_N), i = Math.floor(v);
          const R0 = c.s.R[i], R1 = c.s.R[i+1 < ROSETTE_N ? i+1 : 0], e = rr - (R0 + (R1-R0)*(v-i));
          const inside = Math.max(0, Math.min(1, (K.grow - e)/K.soft));
          if(c.s.bare) hole += inside*bare;
          fill = Math.max(fill, inside*(c.s.bare ? 1-bare : 1));
        }
        const m = mott(px, py) + 0.5*mot2(px, py);
        const g = Z.gain*Math.max(-Z.floor, Math.min(Z.ceil, zone)) + K.amp*m + K.fill*fill - K.dig*Math.min(1, hole);
        const ground = g + K.rag*rg > 0 ? 0 : 1;
        out[y*w + x] = ground;
        if(d2 < P.minGap*1.5) lane[y*w + x] = ground + 1;
      }
    }
    if(progress) progress(0.2 + 0.75*y1/h);
  }
  cleanupFragments(out, w, h, P.minFrag/(ux*uy), true, 3);
  // 隙間に残った地の細片が斑の色に併合されると、そこで隣の斑とつながる。隙間の画素だけは地に戻す
  for(let i=0; i<out.length; i++) if(out[i] === 2 && lane[i]) out[i] = lane[i] - 1;
  if(progress) progress(1);
  return {type:'rosettes', w, h, index: out};
}
// 点から太さの変わる線分までの符号付き距離 (線の内側が負)
function segDist(g, x, y){
  const dx = g.x1-g.x0, dy = g.y1-g.y0, l = dx*dx + dy*dy;
  const t = l > 0 ? Math.max(0, Math.min(1, ((x-g.x0)*dx + (y-g.y0)*dy)/l)) : 0;
  const ex = x - g.x0 - dx*t, ey = y - g.y0 - dy*t;
  return Math.sqrt(ex*ex + ey*ey) - (g.r0 + (g.r1-g.r0)*t);
}

/* ================= 雨線図案 (genRain、シュトリヒタルン系) ================= */
// 雨線の下の濃淡 (P.under = {color, cell, cover, oct})。cell は 512px・scale 1.0 基準の斑の差し渡し px
function rainUnder(out, w, h, seed, u, U, rw, rh){
  const nx = Math.max(2, Math.round(rw/(U.cell*u))), ny = Math.max(2, Math.round(rh/(U.cell*u))), oct = U.oct ?? 3;
  // 面積比の分位点は基準寸法に対する固定の標本格子で取る (出力寸法で変わらない)
  const at = [];
  for(let o=0; o<oct; o++) at.push([2**o, 0.5**o, pgnoiseOf(nx*2**o, ny*2**o, seed + o*101)]);
  const f = (a, b) => { let s = 0; for(const [k, g, n] of at) s += g*n(a*nx*k, b*ny*k); return s; };
  const S = 192, smp = new Float32Array(S*S);
  for(let j=0; j<S; j++) for(let i=0; i<S; i++) smp[j*S+i] = f((i+0.5)/S, (j+0.5)/S);
  const thr = quantile(smp, 1 - U.cover);
  for(let y=0; y<h; y++) for(let x=0; x<w; x++) if(f((x+0.5)/w, (y+0.5)/h) > thr) out[y*w+x] = U.color;
}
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
  // under: 雨線の下に敷く、にじんだ水染みのような濃淡 (チェコスロバキアの Jehličí / Oblaky)。基準寸法の格子で
  // 周期ノイズを作り、面積比 cover を分位点で合わせる。雨線は後から上に刷る
  if(P.under) rainUnder(out, w, h, seed ^ 0x3a6f, u, P.under, rw, rh);
  // taper: 端の太さの比。1 未満なら中央が太く両端が尖る「針」になる (省略時は同じ太さの丸端)
  const taper = P.taper ?? 1;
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
          let lim = r2;
          if(taper < 1){
            // 中央 6 割は一定の太さ、残りで端へ向けて細くする
            const e = Math.max(0, Math.abs(2*t/len - 1) - 0.4) / 0.6, q = r * (1 - (1 - taper)*e*e);
            lim = q * q;
          }
          if(ex*ex + ey*ey <= lim) out[yy*w + xx] = color;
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

/* ================= 直線で区切った塗り分け (genPaint、車両・艦船・航空機の塗装系) ================= */
// 布の捺染ではなく、機体や船体に塗り分けた (または塗り分けを布に刷った) 図案。面は隙間なく並ぶ。
//   layout 'lozenge' (第一次大戦のドイツ機): 不揃いな四〜六角形の敷き詰め。布に刷った柄なので、同じ並びが一定の幅で繰り返す
//     → 少しずらした蜂の巣格子の点を、1 リピート分だけ作って並べる。面は最寄りの点で決まるので、辺は必ず直線になる。隣どうしは違う色で塗る
//   layout 'dazzle' (第一次大戦の船): 大きな面ごとに、縞の向きと太さが急に変わる。縞は平行のほか、先細りに集まるものと弧を描くものがある
//     → 面を点の最寄りで分け、面の中心を原点にした座標で縞を引く。面は布の端をまたいでも途切れないので、縞の周期を布に合わせなくてよい
// genSplinter / genShards は破片の合併で大小を作るので、面の縦横比と繰り返しを決められない。
// 配置は 512px・scale 1.0 基準の単位で W×H のトーラス上に組み、画素数はラスタ化にだけ使う
// 隣と色が重ならず、面積比が frac に近づくように色を選ぶ。adj[i] は隣の面の番号、area[i] は面積
// 使える色の残りが少ない面から塗り (DSATUR)、それでも残った同色の隣は、隣と色を交換して解く
function paintColors(adj, area, frac, rng){
  const n = adj.length, col = new Int16Array(n).fill(-1), got = frac.map(() => 0), tie = adj.map(() => rng());
  let sum = 0;
  for(const a of area) sum += a;
  const clash = (i, c) => { let k = 0; for(const j of adj[i]) if(col[j] === c) k++; return k; };
  const choose = i => {
    let best = 0, bs = Infinity;
    for(let c=0; c<frac.length; c++){
      const s = clash(i, c)*100 + (got[c] + area[i])/(sum*frac[c]) + rng()*0.12;
      if(s < bs){ bs = s; best = c; }
    }
    col[i] = best; got[best] += area[i];
  };
  for(let t=0; t<n; t++){
    let next = -1, ns = -1;
    for(let i=0; i<n; i++){
      if(col[i] >= 0) continue;
      const seen = new Set();
      for(const j of adj[i]) if(col[j] >= 0) seen.add(col[j]);
      const s = seen.size*100 + adj[i].size + tie[i];
      if(s > ns){ ns = s; next = i; }
    }
    choose(next);
  }
  for(let t=0; t<400; t++){
    const bad = [];
    for(let i=0; i<n; i++) if(clash(i, col[i])) bad.push(i);
    if(!bad.length) break;
    const i = bad[Math.floor(rng()*bad.length)];
    got[col[i]] -= area[i];
    const c = Math.floor(rng()*frac.length);
    for(const j of adj[i]) if(rng() < 0.3 && col[j] !== c){ got[col[j]] -= area[j]; col[j] = -1; choose(j); }
    col[i] = -1; choose(i);
  }
  return col;
}
// 粗い格子に落とした面の番号から、隣り合う面と面積を求める (トーラス)
function paintNeighbours(id, gw, gh, n){
  const adj = Array.from({length: n}, () => new Set()), area = new Float64Array(n);
  for(let y=0; y<gh; y++) for(let x=0; x<gw; x++){
    const a = id[y*gw+x], b = id[y*gw + (x+1)%gw], c = id[((y+1)%gh)*gw + x];
    area[a]++;
    if(a !== b){ adj[a].add(b); adj[b].add(a); }
    if(a !== c){ adj[a].add(c); adj[c].add(a); }
  }
  return {adj, area};
}
// 点の最寄り分割。sites は [0,1)² に対する nx×ny の升に 1 点ずつ。戻り値は (x, y: 升の単位) → 点の番号。off に点からのずれが入る
function paintNearest(sites, nx, ny, ax, ay, off){
  return (x, y) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    let best = 0, bd = Infinity;
    for(let j=iy-2; j<=iy+2; j++) for(let i=ix-2; i<=ix+2; i++){
      const k = wrapI(j, ny)*nx + wrapI(i, nx), s = sites[k];
      const dx = (x - i - s[0])*ax, dy = (y - j - s[1])*ay, d = dx*dx + dy*dy - s[2];
      if(d < bd){ bd = d; best = k; if(off){ off[0] = dx; off[1] = dy; } }
    }
    return best;
  };
}
export function genPaint(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh } = refSize(w, h, opt);
  // 縦横比は cellSites と同じ刻みに丸める (縮小プレビューの丸めで配置が変わらないように)
  const ar = 2 ** (Math.round(Math.log2(rh/rw)*24)/24), W = 512*scale, H = W*ar;
  const rng = mulberry32(seed ^ 0x7a31), out = new Uint8Array(w*h), G = 256;
  const tick = y => { if(progress && (y & 63) === 63) progress(0.1 + 0.9*y/h); };
  if(P.layout === 'lozenge'){
    // 1 リピートの幅・高さ (repeat) で布を割り切る。リピートより狭い布では、面の大きさを保って並びを短くする。
    // 1 列おきに半分ずらした点を、縦横の比を戻した座標で比べると、左右が尖った横長の六角形になる
    const [cx, cy] = P.cell, kx = Math.max(1, Math.round(W/P.repeat[0])), ky = Math.max(1, Math.round(H/P.repeat[1]));
    const nx = Math.max(2, 2*Math.round(W/kx/(cx*0.75)/2)), ny = Math.max(1, Math.round(H/ky/cy));
    const sites = [];
    for(let j=0; j<ny; j++) for(let i=0; i<nx; i++)
      sites.push([0.5 + P.jitter[0]*(rng() - 0.5), 0.25 + (i&1)*0.5 + P.jitter[1]*(rng() - 0.5), P.vary*(rng() - 0.5)]);
    const AX = 0.866, near = paintNearest(sites, nx, ny, AX, 1), id = new Int16Array(G*G);
    for(let y=0; y<G; y++) for(let x=0; x<G; x++) id[y*G+x] = near((x+0.5)/G*nx, (y+0.5)/G*ny);
    const {adj, area} = paintNeighbours(id, G, G, sites.length), col = paintColors(adj, area, P.frac, rng);
    // line: 版の重なりでできる、面の境目の細い暗線。二等分線までの距離を、縦横の比を戻す前の長さで測る
    // 下限は基準寸法の 1px。出力寸法で決めると粗いプレビューだけ線が太り、上限が無いと大きなスケールで線が面を埋める
    const dx = new Float64Array(15), dy = new Float64Array(15), dd = new Float64Array(15);
    const ux = W/kx/nx, uy = H/ky/ny, half = P.line ? Math.max(P.line.half, Math.min(0.5*W/rw, cy*0.03)) : 0;
    for(let y=0; y<h; y++){
      const v = ((y+0.5)/h*ky % 1)*ny, iy = Math.floor(v);
      for(let x=0; x<w; x++){
        const t = ((x+0.5)/w*kx % 1)*nx, ix = Math.floor(t);
        let n = 0, m = 0;
        for(let j=iy-1; j<=iy+1; j++) for(let i=ix-2; i<=ix+2; i++, n++){
          const s = sites[wrapI(j, ny)*nx + wrapI(i, nx)], ex = t - i - s[0], ey = v - j - s[1];
          dx[n] = ex; dy[n] = ey; dd[n] = ex*ex*AX*AX + ey*ey - s[2];
          if(dd[n] < dd[m]) m = n;
        }
        out[y*w+x] = col[wrapI(iy - 1 + Math.floor(m/5), ny)*nx + wrapI(ix - 2 + m%5, nx)];
        if(half) for(let q=0; q<n; q++){
          if(q === m) continue;
          const gx = (dx[m] - dx[q])*AX*AX/ux, gy = (dy[m] - dy[q])/uy, f = (dd[q] - dd[m])/2;
          if(f*f < half*half*(gx*gx + gy*gy)){ out[y*w+x] = P.line.color; break; }
        }
      }
      tick(y);
    }
  } else {
    let nx = Math.max(1, Math.round(W/P.cell)), ny = Math.max(1, Math.round(H/P.cell));
    // 帯のように細長い布では 1 段でよいが、面が 1〜2 枚しか無いと塗りつぶしだけの絵になり得る
    if(nx*ny < 3) nx = ny = 2;
    const sites = [], cut = [];
    // 種類と配色は、面の数で割り当ててから混ぜる。面ごとに独立に選ぶと、面の少ないシードで塗りつぶしや暗い色ばかりになる
    const deal = () => {
      const d = Array.from({length: nx*ny}, (_, i) => (i + rng())/(nx*ny));
      for(let i=d.length-1; i>0; i--){ const j = Math.floor(rng()*(i+1)); [d[i], d[j]] = [d[j], d[i]]; }
      return d;
    };
    const kinds = deal(), pairs = deal(), lights = deal();
    for(let j=0; j<ny; j++) for(let i=0; i<nx; i++){
      sites.push([0.5 + P.jitter*(rng() - 0.5), 0.5 + P.jitter*(rng() - 0.5), P.vary*P.cell*P.cell*(rng() - 0.5)]);
      const k = j*nx + i, a = rng()*Math.PI*2, t = kinds[k], band = randRange(rng, P.band[0], P.band[1]);
      cut.push({
        co: Math.cos(a), si: Math.sin(a), band, at: rng()*2,
        kind: t < P.solid ? 0 : t < P.solid + P.fan ? 2 : t < P.solid + P.fan + P.arc ? 3 : 1,
        far: P.cell*randRange(rng, 0.7, 1.2), rad: P.cell*randRange(rng, 0.9, 1.6), duty: randRange(rng, 0.38, 0.62),
        pair: P.pairs[Math.floor(pairs[k]*P.pairs.length)], solid: lights[k] < 0.5 ? 1 : 0,
      });
    }
    // 隣り合う面が同じ向きの縞にならないよう、向きを隣から離す
    for(let k=0; k<cut.length; k++){
      let best = null, bs = -1;
      for(let t=0; t<8; t++){
        const a = rng()*Math.PI*2, co = Math.cos(a), si = Math.sin(a);
        let m = 1;
        for(const [i, j] of [[-1, 0], [0, -1], [-1, -1], [1, -1]]){
          const o = cut[wrapI(Math.floor(k/nx) + j, ny)*nx + wrapI(k%nx + i, nx)];
          m = Math.min(m, Math.abs(co*o.si - si*o.co));
        }
        if(m > bs){ bs = m; best = [co, si]; }
      }
      cut[k].co = best[0]; cut[k].si = best[1];
    }
    const off = [0, 0], near = paintNearest(sites, nx, ny, W/nx, H/ny, off);
    for(let y=0; y<h; y++){
      const v = (y+0.5)/h*ny;
      for(let x=0; x<w; x++){
        const c = cut[near((x+0.5)/w*nx, v)], p = off[0]*c.co + off[1]*c.si, q = off[1]*c.co - off[0]*c.si;
        let t = 0;
        if(c.kind === 1) t = p/c.band;
        else if(c.kind === 2) t = Math.atan2(p, q + c.far)*c.far/c.band;     // 1 点へ集まる先細りの縞
        else if(c.kind === 3) t = Math.hypot(p, q + c.rad)/c.band;             // 弧を描く縞
        t = (t + c.at)/2;
        out[y*w+x] = c.pair[c.kind === 0 ? c.solid : t - Math.floor(t) < c.duty ? 0 : 1];
      }
      tick(y);
    }
  }
  if(progress) progress(1);
  return {type:'paint', w, h, index: out};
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
// index の n 以上を「2 色の中間」に割り当てて階調を表す: 組 (lo < hi) を辞書順に並べ、各組 BLEND_STEPS 段 (blendIndex は paint.js)。
// 復号に要るのは色数 n だけなので、形状と着色の分離は保たれる (Uint8 に収まるのは n <= 7)。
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
// 値の分布が均等なブルーノイズ (64×64)。k 未満の升の割合が、どの k でもちょうど k になり、粒の間隔もそろう (genGrowth の screen 用)。
// blueNoise() は同じ升を二度選ぶことがあり、4 分の 1 ほどの升が 0 のまま残る。そちらを直すと、階調に使っている既存の図案の絵が変わる
let EVEN = null;
export function evenNoise(){
  if(EVEN) return EVEN;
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
    e[m] = Infinity;   // 選んだ升は二度と選ばない
  }
  return EVEN = o;
}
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
// 筆の抜け: 図形の軸に沿う、両端の細い短い線を散らす。at(t, o) は軸の上の位置 t (0..1) から横へ o だけ離れた点、wide は散らす幅
// size {len: [最小, 最大], r: [最小, 最大]}: 抜けの長さと太さ (du)。省略すると細長い筋
function inkGash(r, count, len, wide, at, size){
  const out = [];
  for(let g=Math.round(count*randRange(r, .6, 1.4));g>0;g--){
    const t0 = randRange(r, .05, .8), l = randRange(r, size?.len[0] ?? 25, size?.len[1] ?? 85)/len, o = randRange(r, -.5, .5)*wide, n = Math.ceil(l*len/3), W = randRange(r, size?.r[0] ?? 1.3, size?.r[1] ?? 2.4);
    for(let j=0;j<=n;j++){ const [x, y] = at(t0 + l*j/n, o); out.push([x, y, W*(.35 + .65*Math.sin(Math.PI*(j+.5)/(n+1))), 1]); }
  }
  return out;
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
  // 太い筆の一払い (英国の DPM)。頭が丸く膨らんだ幅広の胴が弓なりに曲がり、尾は 2〜4 本の太い指に分かれる。
  // 指は同じ向きへ曲がりながら少しずつ開き、間に細長い切れ込みが残る。rake の毛先と違い、指 1 本が胴の幅の数分の 1 ある。
  // len / r: 胴の長さと半径、bend: 胴の曲がり (rad)、fingers: 指の本数、reach: 指の長さ (胴の長さ比)、fan: 指の開き (rad)、split: 頭側にも細い指が出る確率
  paw(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), out = [], path = [], n = Math.ceil(len/9);
    const a0 = randRange(r, L.angle[0], L.angle[1]) + (r()<.5 ? Math.PI : 0), s = r()<.5 ? -1 : 1, bend = s*randRange(r, L.bend[0], L.bend[1]);
    let x = 0, y = 0, a = a0 - bend/2;
    for(let i=0;i<=n;i++){ path.push([x, y, a]); a += bend/n; x += Math.cos(a)*len/n; y += Math.sin(a)*len/n; }
    const [cx, cy] = path[n>>1], p1 = r()*6.28, p2 = r()*6.28, peak = randRange(r, .3, .6), tail = randRange(r, .62, .9);
    // 曲がりの外側だけを膨らませ、内側は平らに残す。両側をそろえると豆の形になる
    const half = (t, e) => th*Math.sqrt(Math.min(1, .16 + t/peak*1.1))*(t > peak ? 1 - (1-tail)*(t-peak)/(1-peak) : 1)*(e ? 1 + .16*Math.sin(p1 + t*6) : .72 + .2*Math.sin(p2 + t*7));
    const at = (t, o) => { const [px, py, d] = path[Math.max(0, Math.min(n, Math.round(t*n)))]; return [px-cx - Math.sin(d)*o, py-cy + Math.cos(d)*o, d]; };
    for(let i=0;i<=n;i++){ const t = i/n, u = half(t, 0), v = half(t, 1), [px, py] = at(t, s*(u-v)/2); out.push([px, py, (u+v)/2, 1]); }
    const finger = (x, y, a, l, w, k) => {   // 根元から先へ少しだけ細り、丸い先で終わる 1 本
      const m = Math.max(5, Math.ceil(l/8)), q = r()*6.28, tip = randRange(r, .35, .7);
      for(let j=0;j<=m;j++){
        const t = j/m;
        out.push([x, y, w*(1 + (tip-1)*Math.pow(t, 1.7))*(1 + .13*Math.sin(q + t*9)), 1]);
        a += k/m; x += Math.cos(a)*l/m; y += Math.sin(a)*l/m;
      }
    };
    const c = L.fingers[0] + Math.floor(r()*(L.fingers[1]-L.fingers[0]+1)), W = (half(1, 0) + half(1, 1))/2, off = s*(half(1, 0)-half(1, 1))/2, l0 = len*randRange(r, L.reach[0], L.reach[1]), up = r() < .5 ? -1 : 1, curl = bend*randRange(r, .3, .9);   // 指の長さは片側から順に変え、曲がりはそろえる。ばらばらに開くと人の手に見える
    for(let i=0;i<c;i++){
      const v = c > 1 ? 2*i/(c-1)-1 : 0, w = Math.max(9, W/c*randRange(r, .8, 1.2)), [fx, fy, d] = at(1 - randRange(r, .02, .14), off + v*(W-w));
      finger(fx, fy, d + v*L.fan*randRange(r, .5, 1.5), l0*(1 + .55*v*up)*randRange(r, .7, 1.05), w, curl + randRange(r, -.12, .12));
    }
    if(r() < L.split){ const [fx, fy, d] = at(randRange(r, .1, .4), s*-half(.3, 1)*.6); finger(fx, fy, d + Math.PI - s*randRange(r, .3, .8), len*randRange(r, .35, .6), th*randRange(r, .24, .4), s*randRange(r, -.6, .3)); }
    return inkThin(out);
  },
  // 節くれだった枝 (DPM の黒): 1 点から 2〜4 本の腕が Y 字に出て、先へ細りながら途中で太ったり痩せたりする。
  // 先の続きに、丸い粒が 1〜2 個だけ離れて残る。len: 腕の長さ、r: 付け根の半径、arms: 腕の本数
  branch(r, L){
    const out = [], n = L.arms[0] + Math.floor(r()*(L.arms[1]-L.arms[0]+1)), th = randRange(r, L.r[0], L.r[1]), a0 = randRange(r, L.angle[0], L.angle[1]) + (r()<.5 ? Math.PI : 0);
    const gapA = [0, randRange(r, 2.5, 3.6), randRange(r, 1, 1.9), randRange(r, -1.5, -.8)];
    for(let i=0;i<n;i++){
      const l = randRange(r, L.len[0], L.len[1])*(i > 1 ? .7 : 1), m = Math.max(3, Math.round(l/36)), pts = [[0, 0]], rad = [th*randRange(r, .8, 1.1)];
      let a = a0 + gapA[i], x = 0, y = 0, k = randRange(r, -.5, .5);
      for(let j=1;j<=m;j++){
        const t = j/m;
        a += k/m + randRange(r, -.38, .38); x += Math.cos(a)*l/m; y += Math.sin(a)*l/m;
        pts.push([x, y]); rad.push(Math.max(3, th*(1 - .72*Math.pow(t, .9))*randRange(r, .55, 1.3)*(j === m ? .7 : 1)));
      }
      inkLine(pts, rad, out);
      for(let c=Math.floor(r()*2.4), d=rad[m]*2.4;c>0;c--, d+=th*.7) out.push([x + Math.cos(a)*d, y + Math.sin(a)*d, Math.max(3, th*randRange(r, .2, .34)), 1.3]);
    }
    return out;
  },
  // 丸い粒が寄り集まった塊 (陸自 2 型の黒)。粒どうしは半ば重なって 1 つになり、まわりに離れた粒が残る。
  // 隙間を詰めきらないので、塊の中に丸い穴が開くことがある。k: 粒の数、r: 粒の半径、sat: 離れた粒の数、slant: 並びの傾き
  grape(r, L){
    const out = [], k = L.k[0] + Math.floor(r()*(L.k[1]-L.k[0]+1)), balls = [[0, 0, randRange(r, L.r[0], L.r[1])]], a0 = randRange(r, L.slant[0], L.slant[1]);
    const free = (x, y, R, gap) => balls.every(b => Math.hypot(x-b[0], y-b[1]) > (R+b[2])*gap);
    const grow = (gap, step) => {
      for(let t=0;t<12;t++){
        const b = balls[Math.floor(r()*balls.length)], R = randRange(r, L.r[0], L.r[1]), q = r()*6.28, d = (b[2]+R)*step*randRange(r, .92, 1.08);
        const px = Math.cos(q)*d*1.25, py = Math.sin(q)*d*.85, x = b[0] + px*Math.cos(a0) - py*Math.sin(a0), y = b[1] + px*Math.sin(a0) + py*Math.cos(a0);
        if(free(x, y, R, gap)) return [x, y, R];
      }
      return null;
    };
    for(let i=1;i<k;i++){ const b = grow(.72, .8); if(b) balls.push(b); }
    const loose = [];
    for(let i=Math.floor(randRange(r, L.sat[0], L.sat[1]+1));i>0;i--){ const b = grow(1.12, 1.24); if(b) loose.push(b); }
    const [mx, my] = [0, 1].map(c => balls.reduce((q, b) => q + b[c], 0)/balls.length);
    for(const [x, y, R] of balls.concat(loose)){
      const a = r()*6.28, e = R*randRange(r, .1, .45);
      for(const v of [-1, 0, 1]) out.push([x - mx + Math.cos(a)*e*v, y - my + Math.sin(a)*e*v, R*(v ? .9 : 1), 1]);
    }
    return out;
  },
  // 石畳 (陸自 2 型のカーキ): 小さな面の中に、地色の丸い粒が細い目地を残して並ぶ。面は粒の間だけに見える。粒は shape.twin に入れ、版の twin が地色で刷る
  // k: 粒の数、r: 粒の半径、seam: 目地の幅 (du)
  cobble(r, L){
    const out = [], twin = [], k = L.k[0] + Math.floor(r()*(L.k[1]-L.k[0]+1)), balls = [[0, 0, randRange(r, L.r[0], L.r[1])]];
    for(let i=1;i<k;i++) for(let t=0;t<20;t++){
      const b = balls[Math.floor(r()*balls.length)], R = randRange(r, L.r[0], L.r[1]), q = r()*6.28, d = b[2]+R+L.seam, x = b[0]+Math.cos(q)*d*1.15, y = b[1]+Math.sin(q)*d;
      if(balls.every(c => Math.hypot(x-c[0], y-c[1]) >= c[2]+R+L.seam*.8)){ balls.push([x, y, R]); break; }
    }
    for(const [x, y, R] of balls){
      const a = randRange(r, -1.1, .2), e = R*randRange(r, .2, .6), q = randRange(r, -.3, .3)*R;
      out.push([x, y, R + L.seam*randRange(r, .2, 2.6), 1]);
      // 粒は右上がりに少し伸び、中ほどが片側へふくらむ。真円だと泡に見える
      for(const v of [-1, 0, 1]) twin.push([x + Math.cos(a)*e*v - Math.sin(a)*q*(v ? 0 : 1), y + Math.sin(a)*e*v + Math.cos(a)*q*(v ? 0 : 1), R*(v ? randRange(r, .6, .9) : .85), 1]);
    }
    out.twin = twin;
    return out;
  },
  // 垂れ下がる塊 (スイスの TAZ 83 の黒): うねりながら横へ渡る太い背骨の下側から、先の丸い指が真下へ垂れる。上側は低いこぶだけで滑らか。
  // len / r: 背骨の長さと半径、drop: 指の長さ、dr: 指の半径、pitch: 指の間隔、leg: 片端または両端が下へ曲がって脚になる長さ
  drape(r, L){
    const out = [], len = randRange(r, L.len[0], L.len[1]), n = Math.max(2, Math.round(len/38)), pts = [], rad = [], legs = [0, 1].map(() => r() < .35 ? randRange(r, L.leg[0], L.leg[1]) : 0);
    const sl = randRange(r, -.7, .7), bow = randRange(r, -.12, .24)*len, p = r()*6.28;
    const leg = (x, y, s, l) => { const m = Math.max(2, Math.round(l/34)), o = []; for(let i=1;i<=m;i++) o.push([[x + s*randRange(r, 0, 9)*i, y + l*i/m], randRange(r, L.r[0], L.r[1])*(1 - .5*i/m)]); return o; };
    for(let i=0;i<=n;i++){ const t = i/n-.5; pts.push([t*len + randRange(r, -7, 7), t*len*sl - bow*(1-4*t*t) + 20*Math.sin(p + i*1.5)]); rad.push(randRange(r, L.r[0], L.r[1])*(i === 0 || i === n ? .8 : 1)); }
    const ends = [pts[0], pts[n]], mid = pts.map((q, i) => [q[0], q[1], rad[i]]);
    if(legs[0]) for(const [q, w] of leg(...ends[0], -1, legs[0])){ pts.unshift(q); rad.unshift(w); }
    if(legs[1]) for(const [q, w] of leg(...ends[1], 1, legs[1])){ pts.push(q); rad.push(w); }
    inkLine(pts, rad, out);
    for(let i=0;i<=n;i++) if(r() < .5){ const [x, y, R] = mid[i], a = randRange(r, -2.7, -.4), w = R*randRange(r, .45, .7); out.push([x + Math.cos(a)*R*.75, y + Math.sin(a)*R*.75, w, 1]); }
    for(let x=mid[0][0] + randRange(r, 0, L.pitch[0]);x<mid[n][0];x+=randRange(r, L.pitch[0], L.pitch[1])){
      if(r() < .25) continue;
      const i = Math.max(0, Math.min(n-1, mid.findIndex(q => q[0] > x)-1)), t = Math.max(0, Math.min(1, (x-mid[i][0])/(mid[i+1][0]-mid[i][0]))), y = mid[i][1] + (mid[i+1][1]-mid[i][1])*t, R = mid[i][2] + (mid[i+1][2]-mid[i][2])*t;
      const l = randRange(r, L.drop[0], L.drop[1]), w = randRange(r, L.dr[0], L.dr[1]), j = randRange(r, -.35, .35)*l;
      inkLine([[x, y + R*.3], [x + j*.3, y + R*.8 + l*.5], [x + j, y + R*.8 + l]], [w*2, w*randRange(r, .9, 1.25), w*randRange(r, .45, .9)], out);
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
  // 豆・瓢箪形の芋虫 (AMCU 系): 大きさの違う丸いこぶを、半分ほど重ねながら曲がった線に沿って並べる。端も丸いまま残る。
  // brush は両端が細り、row は点が離れて等間隔の点線に見える。
  // k: こぶの数、angle: 並ぶ向きの範囲、bend: こぶごとに曲がる角度の最大、tail: 片端から細い尾が立ち上がる確率
  bean(r, L){
    const n = L.k[0] + Math.floor(r()*(L.k[1]-L.k[0]+1)), th = randRange(r, L.r[0], L.r[1]), pts = [], rad = [], out = [];
    let a = randRange(r, L.angle[0], L.angle[1]), x = 0, y = 0;
    for(let i=0;i<n;i++){
      const R = th*randRange(r, .72, 1.2);
      if(i){ const d = (rad[i-1]+R)*randRange(r, .5, .82); a += randRange(r, -L.bend, L.bend); x += Math.cos(a)*d; y += Math.sin(a)*d; }
      pts.push([x, y]); rad.push(R);
    }
    const cx = x/2, cy = y/2;
    for(const q of pts){ q[0] -= cx; q[1] -= cy; }
    pts.forEach((q, i) => out.push([q[0], q[1], rad[i], 1.15]));
    if(n > 1) inkLine(pts, rad.map(R => R*.72), out);   // こぶの間のくびれを浅くする
    if(r() < (L.tail ?? 0)){
      const q = r() < .5 ? pts[0] : pts[n-1], s = q === pts[0] ? -1 : 1, l = th*randRange(r, 2.2, 4.2), up = randRange(r, -1.5, -.9);
      const m = [q[0] + s*th*.7, q[1] + Math.sin(up)*l*.45];
      inkLine([q, m, [m[0] + s*Math.cos(up)*l*.4, m[1] + Math.sin(up)*l*.6]], [th*.6, th*.42, th*.34], out);
    }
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
  // 面の版 (フィリピンの 7 色の筆跡系): 曲がった軸に沿う、縁の滑らかな大きい花弁形。
  // angle: 軸の向き (負が右上がり)、bow: 軸の反り (len 比)、end: 端の太さ (中央比) の範囲、point: 端が細く尖る確率 (左右それぞれ)。
  // crumb {n, r, reach}: 片方の端を、不ぞろいな粒 (半径 r) へ崩す。粒は根元ほど密で、塊の幅の reach 倍まで散る。n は端の半径が 100 du のときの粒の数 (半径の 2 乗に比例する)。
  // pill {p, len, r}: 確率 p で、塊の中に軸と平行な小判形を持たせる。shape.vein に入れ、版の vein が別の色で刷る
  // lobe [最小, 最大]: 胴の途中から、同じくらい太い腕をもう 1 本、この角度 (rad) だけ開いて出す。左右対称の葉の形が崩れ、折れ曲がった不定形の面になる
  petal(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), a0 = randRange(r, L.angle[0], L.angle[1]) + (r()<.5 ? Math.PI : 0);
    const bow = randRange(r, -1, 1)*len*(L.bow ?? .12), c = Math.cos(a0), s = Math.sin(a0);
    const at = (t, o) => { const x = (t-.5)*len, y = bow*(1 - 4*(t-.5)*(t-.5)) + o; return [x*c - y*s, x*s + y*c]; };
    const ends = [0, 1].map(k => k || !L.crumb ? (r() < (L.point ?? 0) ? .06 : randRange(r, L.end[0], L.end[1])) : .8), peak = randRange(r, .35, .65);
    // 尖った端は半径を円錐状に縮める。縮め方が軸の長さより急だと、円の列が端で途切れて乳首形の突起が残る
    const wide = t => {
      const k = t < peak ? 0 : 1, q = k ? (1-t)/(1-peak) : t/peak, w = th*(ends[k] + (1-ends[k])*Math.sin(Math.min(1, q)*Math.PI/2));
      return ends[k] < .1 ? Math.min(w, th*ends[k] + .62*(k ? 1-t : t)*len) : w;
    };
    const n = Math.ceil(len/6), out = inkThin(Array.from({length: n+1}, (_, i) => [...at(i/n, 0), wide(i/n), 1]));
    if(L.lobe){
      const m = randRange(r, .3, .7), l = len*randRange(r, .3, .5), b = a0 + (r()<.5 ? -1 : 1)*randRange(r, L.lobe[0], L.lobe[1]) + (r()<.5 ? Math.PI : 0);
      const [x, y] = at(m, 0), w = wide(m), R = w*randRange(r, .45, .8), k = Math.ceil(l/8);
      for(let i=1;i<=k;i++) out.push([x + Math.cos(b)*l*i/k, y + Math.sin(b)*l*i/k, w + (R-w)*fade(i/k), 1]);
    }
    if(L.pill && r() < L.pill.p){
      const l = randRange(r, L.pill.len[0], L.pill.len[1])/len/2, R = randRange(r, L.pill.r[0], L.pill.r[1]), m = randRange(r, .45, .55), o = randRange(r, -.3, .3)*th;
      out.vein = inkThin(inkLine([at(m-l, o), at(m, o), at(m+l, o)], [R*.85, R, R*.9], []));
    }
    if(L.gash && !out.vein) out.vein = inkGash(r, L.gash, len, th*1.5, at);
    if(L.crumb){
      const w = wide(0), [x0, y0] = at(0, 0), [x1, y1] = at(.02, 0), out0 = Math.atan2(y0-y1, x0-x1);
      for(let k=Math.round(L.crumb.n*w*w/1e4);k>0;k--){
        const a = out0 + randRange(r, -2.1, 2.1), v = Math.pow(r(), 1.7), d = w*(.85 + L.crumb.reach*v), R = randRange(r, L.crumb.r[0], L.crumb.r[1])*(1.35 - .6*v);
        const x = x0 + Math.cos(a)*d, y = y0 + Math.sin(a)*d, b = r()*Math.PI, e = R*randRange(r, .4, 1.3);
        out.push([x, y, R, 1], [x + Math.cos(b)*e, y + Math.sin(b)*e, R*randRange(r, .5, .9), 1]);
      }
    }
    return out;
  },
  // 太い刷毛を置いたまま、左右へ折り返しながら引いた長い一筆 (デニソン・スモック)。swipe は 1 つの円弧しか描けないので、蛇行する図案にはこちらを使う。
  // 進む向きを、頭をつぶした正弦波で振る。まっすぐ引く所が長く、折り返しは短い。正弦波のままだと、どこも同じ強さで曲がり蛇に見える。wave: 1 往復の長さの目安 (du。折り返しの間隔と深さは一筆の中でも変える。そろえると、高スケールで等間隔に波打つ縦縞に見える)、swing: 向きの振れ幅 (rad。1.57 で真横まで振れ、それを超えると後戻りする)。全体の向きは angle、無ければ全方位。
  // 毛 1 束を、筆の幅の中を平行に走る線 1 本とする。dry: 掠れる区間の数、dryLen: その長さ、depth: 掠れが縁から入る深さ (幅の割合)。
  // 掠れは片側の縁から入り、1 束おきに線が抜けて、地が細長い筋で残る。続けて抜けると、筋ではなく丸い穴に見える。wide / r / pitch は swipe と同じ
  meander(r, L){
    const len = randRange(r, L.len[0], L.len[1]), wide = randRange(r, L.wide[0], L.wide[1]), R = randRange(r, L.r[0], L.r[1]), out = [];
    const a0 = L.angle ? randRange(r, L.angle[0], L.angle[1]) + (r()<.5 ? Math.PI : 0) : r()*6.28, swing = randRange(r, L.swing[0], L.swing[1]), k = 6.28/randRange(r, L.wave[0], L.wave[1]), p0 = r()*6.28, q0 = r()*6.28;
    const N = Math.ceil(len/8), path = [];
    let x = 0, y = 0, mx = 0, my = 0;
    for(let i=0;i<=N;i++){
      const f = k*len*i/N, a = a0 + swing*(.75 + .35*Math.sin(q0*2 + f*.31))*Math.tanh(2*Math.sin(p0 + f + 1.3*Math.sin(q0 + f*.43)));
      path.push([x, y, a]); mx += x/(N+1); my += y/(N+1); x += Math.cos(a)*len/N; y += Math.sin(a)*len/N;
    }
    const at = (s, o) => { const f = Math.max(0, Math.min(N-1e-6, s/len*N)), i = f|0, u = f-i, p = path[i], q = path[i+1], a = p[2] + (q[2]-p[2])*u; return [p[0] + (q[0]-p[0])*u - Math.sin(a)*o - mx, p[1] + (q[1]-p[1])*u + Math.cos(a)*o - my]; };
    // 掠れる区間は一筆の中にばらして置き、縁の側は区間ごとに変える
    const zones = Array.from({length: L.dry ?? 0}, (_, i) => ({ s: len*(i + randRange(r, .15, .85))/L.dry, half: randRange(r, L.dryLen[0], L.dryLen[1])/2, side: r()<.5 ? -1 : 1, depth: randRange(r, L.depth[0], L.depth[1]) }));
    const m = Math.max(3, Math.round(wide/(R*(L.pitch ?? 1.35)))), p1 = r()*6.28, p2 = r()*6.28;
    let left = 0, on = null, e0 = 0, e1 = 0, odd = false;
    for(let i=0;i<=m;i++){
      const v = 2*i/m - 1, cap = wide*.5*(1 - Math.sqrt(Math.max(0, 1 - v*v)));
      if(left-- <= 0){   // 1〜数本ずつ、太さをばらつかせてまとめ、掠れるかどうかと端の長さを決める
        left = Math.floor(r()*r()*5); e0 = r(); e1 = r(); odd = !odd;
        on = zones.map(z => { const d = (1 - z.side*v)/2, hit = d < z.depth && r() < (odd ? .85 : .2)*(1 - .55*d/z.depth); return hit ? [z.s - z.half*randRange(r, .55, 1), z.s + z.half*randRange(r, .55, 1)] : null; });
      }
      const s0 = cap + (L.fray?.[0] ?? 0)*(e0 + .2*r()), s1 = len - cap - (L.fray?.[1] ?? 0)*(e1 + .2*r()), n = Math.max(3, Math.ceil((s1-s0)/(R*.7)));
      for(let j=0;j<=n;j++){
        const s = s0 + (s1-s0)*j/n;
        let e = Math.min(1, (s-s0)/(3*R) + .3, (s1-s)/(3*R) + .3);
        for(const g of on) if(g) e = Math.min(e, Math.max(g[0]-s, s-g[1])/40);   // 抜けの両端で線を細らせる
        if(e <= 0) continue;
        const w = wide*(.5 + .09*Math.sin(p1 + s*.007) + .04*Math.sin(p2 + s*.021)), [px, py] = at(s, v*w);
        out.push([px, py, R*w/(wide*.5)*(.3 + .7*Math.sqrt(Math.min(1, e))), 1]);   // 幅が広がる所では毛も太らせる。間隔だけが開くと、面が網目に割れる
      }
    }
    return out;
  },
  // 乾いた平筆で弧に払った跡 (フィリピンの 7 色の筆跡系)。毛 1 束を弧に沿う細い線 1 本とし、横に並べて面にする。broom と違い、毛は弧に沿って曲がる。
  // wide: 筆の幅、bend: 弧の曲がり (rad)、r: 束の半径、pitch: 束の間隔 (半径比。2 を超えると 1 本ずつ離れる)、fray: [始端, 終端] の掠れる長さ (len 比)、
  // loose: 片側の束を外へ開いて離す割合 (0..1)、tip: 終端を尖らせる量 (0 で平ら、1 で V 字)、gash: 抜けの数、slit: 抜けの長さと太さ (inkGash の size)。抜けは shape.vein に入れ、版の vein が地の色で刷る
  // oneway: 始端から終端への向きを angle のとおりに固定する (無指定では半数を反対向きにする)
  swipe(r, L){
    const len = randRange(r, L.len[0], L.len[1]), wide = randRange(r, L.wide[0], L.wide[1]), R = randRange(r, L.r[0], L.r[1]), out = [];
    const a0 = randRange(r, L.angle[0], L.angle[1]) + (r()<.5 && !L.oneway ? Math.PI : 0), bend = (r()<.5 ? -1 : 1)*randRange(r, L.bend[0], L.bend[1]), k = len/bend;
    const at = (s, o) => { const a = a0 + bend*(s-.5); return [k*(Math.sin(a) - Math.sin(a0)) - Math.sin(a)*o, k*(Math.cos(a0) - Math.cos(a)) + Math.cos(a)*o]; };
    const m = Math.max(3, Math.round(wide/(R*(L.pitch ?? 1.35)))), side = r()<.5 ? -1 : 1, p1 = r()*6.28, p2 = r()*6.28, loose = L.loose ?? 0;
    let left = 0, r0 = 0, r1 = 0;
    for(let i=0;i<=m;i++){
      const t = i/m, u = 1 - t, v = loose && u < loose ? 1 - u/loose : 0;      // v: 開いた側での 0..1
      if(v && r() < v*.45) continue;
      // 束は 1〜3 本ずつまとまって同じ長さに伸び、掠れの先が不ぞろいな指になる
      if(left-- <= 0){ left = Math.floor(r()*3); r0 = r(); r1 = r(); }
      const o = side*(t - .5 + v*v*loose*.5)*wide, V = Math.abs(2*t-1), mid = .06*Math.sin(p1 + t*3) + .03*Math.sin(p2 + t*8);
      const s0 = L.fray[0]*(r0 + .25*r()) + mid*Math.min(1, L.fray[0]*4), s1 = 1 - L.fray[1]*(r1 + .25*r()) - (L.tip ?? 0)*Math.pow(V, 1.4)*.9 + mid*Math.min(1, L.fray[1]*4);
      if(s1 - s0 < .08) continue;
      const n = Math.max(3, Math.ceil((s1-s0)*len/(R*1.1))), w = R*(v ? randRange(r, .55, .95) : 1), wob = randRange(r, -.6, .6)*R;
      const f0 = L.fray[0]*.55 + .02, f1 = L.fray[1]*.55 + .02;
      for(let j=0;j<=n;j++){
        const s = s0 + (s1-s0)*j/n, e = Math.min(1, (s-s0)/f0, (s1-s)/f1), [x, y] = at(s, o + wob*Math.sin(p2 + i + s*5));
        out.push([x, y, w*(.25 + .75*Math.sqrt(Math.max(0, e))), 1]);
      }
    }
    if(L.gash) out.vein = inkGash(r, L.gash, len, wide*.9, at, L.slit);
    return out;
  },
  // 飛沫の群れ: いびつな小粒が楕円形に集まる。中心ほど密で、縁へまばらになる
  spray(r, L){
    const n = Math.round(randRange(r, L.n0[0], L.n0[1])), len = randRange(r, L.len[0], L.len[1])/2, wide = randRange(r, L.wide[0], L.wide[1])/2, a = randRange(r, 0, Math.PI), c = Math.cos(a), s = Math.sin(a), out = [];
    for(let k=0;k<n;k++){
      const b = r()*Math.PI*2, d = Math.pow(r(), .7), x = Math.cos(b)*d*len, y = Math.sin(b)*d*wide, R = randRange(r, L.r[0], L.r[1]), g = r()*Math.PI, e = R*randRange(r, .3, 1.4);
      const px = x*c - y*s, py = x*s + y*c;
      out.push([px, py, R, 1], [px + Math.cos(g)*e, py + Math.sin(g)*e, R*randRange(r, .5, .9), 1]);
    }
    return out;
  },
  // タイガーストライプの黒縞 1 本: 緩くうねる背骨に、太さが 2〜3 回ふくらむ胴を付け、両端を長く細らせる。
  // 縁には、流れの向きへ寝た爪が 3〜7 本ずつまとまって生える。1 群の爪は同じ向きにそろい、長さだけがばらつく。
  // 爪を縁の全周へ均等に植えるとムカデに見えるので、群と群の間は滑らかなまま残す。
  // slope: 背骨の傾き、wave: うねりの深さ (du)、tufts: 爪の群れの数 (長さ 1000 du あたり)、claw: 爪の長さ (du)、
  // fork: 胴から斜めに分かれる太い枝の数 (同)。枝の先は隣の縞に届き、縞どうしが噛み合う
  tiger(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), sl = randRange(r, L.slope[0], L.slope[1]), out = [];
    const p1 = r()*6.28, p2 = r()*6.28, p3 = r()*6.28, f = randRange(r, 5, 8)*len/1000, amp = randRange(r, L.wave[0], L.wave[1]);
    const mid = t => [(t-.5)*len, (t-.5)*len*sl + amp*Math.sin(p1 + t*f) + amp*.35*Math.sin(p2 + t*f*2.3)];
    const dir = t => { const a = mid(t-.004), b = mid(t+.004); return Math.atan2(b[1]-a[1], b[0]-a[0]); };
    const b0 = randRange(r, .14, .3), b1 = randRange(r, .14, .3);
    const wide = t => Math.max(2, th*Math.min(1, Math.pow(Math.max(0, t)/b0, .8), Math.pow(Math.max(0, 1-t)/b1, .8))*(.82 + .3*Math.sin(p2 + t*f*1.7) + .14*Math.sin(p3 + t*f*4.1)));
    const m = Math.ceil(len/7);
    for(let i=0;i<=m;i++) out.push([...mid(i/m), wide(i/m), 1]);
    // 根元の太い、曲がりながら細る線
    const horn = (x, y, a, l, w, bend) => {
      const n = Math.max(3, Math.ceil(l/Math.max(3, w*.35)));
      for(let i=0;i<=n;i++){ const v = i/n; out.push([x, y, Math.max(1.6, w*Math.pow(1-v, .75)), 1]); a += bend/n; x += Math.cos(a)*l/n; y += Math.sin(a)*l/n; }
    };
    const count = n => Math.floor(n) + (r() < n%1 ? 1 : 0);
    for(let k=count(L.fork*len/1000);k>0;k--){
      const t = randRange(r, .2, .8), s = r()<.5 ? -1 : 1, back = r()<.5 ? Math.PI : 0, a = dir(t) + back + (back ? -s : s)*randRange(r, .3, .6), [x, y] = mid(t);
      horn(x, y, a, randRange(r, 3, 6)*th, wide(t)*randRange(r, .6, .9), (back ? s : -s)*randRange(r, .1, .7));
    }
    // 両端は 2〜4 本の爪に割れる
    for(const e of [0, 1]) for(let k=2+Math.floor(r()*3);k>0;k--){
      const t = e ? randRange(r, .72, .92) : randRange(r, .08, .28), s = r()<.5 ? -1 : 1, d = dir(t) + (e ? 0 : Math.PI), [x, y] = mid(t), o = s*wide(t)*.55;
      horn(x - Math.sin(d)*o, y + Math.cos(d)*o, d + s*randRange(r, .05, .4), randRange(r, L.claw[0], L.claw[1])*1.4, randRange(r, L.claw[2], L.claw[3])*1.3, -s*randRange(r, 0, .6));
    }
    for(let k=count(L.tufts*len/1000);k>0;k--){
      const s = r()<.5 ? -1 : 1, back = r()<.5 ? -1 : 1, lean = randRange(r, .3, .75), n = 3 + Math.floor(r()*5), gust = randRange(r, .5, 1);
      let t = randRange(r, .04, .9);
      for(let c=0;c<n && t<.98;c++){
        const [x, y] = mid(t), d = dir(t), e = wide(t), w = randRange(r, L.claw[2], L.claw[3]), l = randRange(r, L.claw[0], L.claw[1])*gust*(1 - .5*Math.abs(2*c/n-1));
        const a = back > 0 ? d + s*lean : d + Math.PI - s*lean;
        horn(x - Math.sin(d)*s*(e-w), y + Math.cos(d)*s*(e-w), a + randRange(r, -.12, .12), l + w, w, -s*back*randRange(r, .1, .6));
        t += w*randRange(r, 2.2, 4.2)/len;
      }
    }
    return inkThin(out);
  },
  // 縞の間の緑に載る筆の束: 細長い筆跡が 1 つの向きへそろい、束の端から端へ少しずつ扇のように開く。
  // 太い筆跡 (版の色) と細い筆跡 (shape.twin。版の twin が別の色で刷る) を混ぜて置く。2 つの版を別々に散らすと向きがそろわず、藁くずに見える。
  // span: 束の長さ、thick: 束の幅、len / r: 筆跡の長さと太さ、n0: 筆跡の数、slant: 束の軸に対する筆跡の傾き、fan: 端から端までの開き、
  // fine: 細い筆跡の割合と太さ [割合, 最小, 最大]
  plume(r, L){
    const span = randRange(r, L.span[0], L.span[1]), thick = randRange(r, L.thick[0], L.thick[1]), s = r()<.5 ? -1 : 1, out = [], twin = [];
    const a0 = randRange(r, L.angle[0], L.angle[1]), slant = s*randRange(r, L.slant[0], L.slant[1]), fan = randRange(r, -1, 1)*L.fan, bow = randRange(r, -.12, .12)*span;
    const n = Math.round(randRange(r, L.n0[0], L.n0[1])), c = Math.cos(a0), q = Math.sin(a0), bend = randRange(r, -L.curl, L.curl);
    for(let i=0;i<n;i++){
      const t = (i + randRange(r, .1, .9))/n, env = Math.sqrt(Math.max(.05, 1 - (2*t-1)**2)), o = randRange(r, -.5, .5)*thick*env, x0 = (t-.5)*span, y0 = bow*(1-(2*t-1)**2) + o;
      const thin = r() < L.fine[0], l = randRange(r, L.len[0], L.len[1])*(.55 + .45*env)*(thin ? .85 : 1), w = thin ? randRange(r, L.fine[1], L.fine[2]) : L.r[0] + (L.r[1]-L.r[0])*Math.pow(r(), 1.8);
      let a = a0 + slant + fan*(t-.5) + randRange(r, -.08, .08), x = x0*c - y0*q, y = x0*q + y0*c;
      x -= Math.cos(a)*l/2; y -= Math.sin(a)*l/2;
      const m = Math.max(5, Math.ceil(l/Math.max(3, w*.5))), k = bend + randRange(r, -.2, .2), pk = randRange(r, .25, .6), to = thin ? twin : out, wob = r()*6.28;
      for(let j=0;j<=m;j++){
        const v = j/m, e = v < pk ? v/pk : (1-v)/(1-pk);
        to.push([x, y, Math.max(1.6, w*Math.pow(Math.sin(e*1.571), .8)*(1 + .22*Math.sin(wob + v*7))), 1]);
        a += (k + .5*Math.cos(wob + v*6))/m; x += Math.cos(a)*l/m; y += Math.sin(a)*l/m;
      }
    }
    out.twin = twin;
    return out;
  },
  // 太い刷毛の一筆の端が、長い毛先に割れる塊 (ローデシア)。塊は縁の滑らかな大きい不定形で、毛先は 1 本ずつ離れた、両端の細い長い線。
  // broom / swipe は毛の束を隙間なく並べて面を作るので、間に地が広く見える櫛にならない。ここでは面と毛先を別の部品にする。
  // len / r: 塊の軸の長さと太さ、bend: 軸の曲がり (rad)、comb: [最小, 最大] 毛先の長さ、hairs: 毛の半径、pitch: 毛の間隔 (du)、
  // both: 反対の端も割れる確率、stray: 塊から離れて平行に走る毛の束の数
  rake(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), a0 = randRange(r, L.angle[0], L.angle[1]) + (r()<.5 ? Math.PI : 0);
    const bend = randRange(r, -L.bend, L.bend), sway = randRange(r, -.9, .9), out = [], n = Math.ceil(len/10), path = [];
    let x = 0, y = 0, a = a0 - bend/2;
    for(let i=0;i<=n;i++){ path.push([x, y, a]); a += (bend + sway*Math.PI*Math.cos(Math.PI*2*i/n))/n; x += Math.cos(a)*len/n; y += Math.sin(a)*len/n; }
    const [cx, cy] = path[n>>1], both = r() < L.both, waves = [0, 1].map(() => [r()*6.28, r()*6.28]);
    // 左右の縁を別々に太らせる。両側をそろえると、豆や卵の形になる。割れない端は細らせ、割れる端は幅を残す
    const cap = t => Math.sqrt(Math.min(1, (both ? .55 : .12) + t*2.2, .55 + (1-t)*2.2));
    const side = (t, s) => th*(1 + .34*Math.sin(waves[s][0] + t*5) + .16*Math.sin(waves[s][1] + t*11))*cap(t);
    const at = (t, o) => { const [px, py, d] = path[Math.max(0, Math.min(n, Math.round(t*n)))]; return [px-cx - Math.sin(d)*o, py-cy + Math.cos(d)*o, d]; };
    for(let i=0;i<=n;i++){ const t = i/n, u = side(t, 0), v = side(t, 1), [px, py] = at(t, (v-u)/2); out.push([px, py, Math.max(6, (u+v)/2), 1]); }
    // 毛 1 本: (x, y) から a の向きへ l だけ伸びる。root なら塊から生えて先へ細り、そうでなければ両端が細い
    const hair = (x, y, a, l, w, k, root) => {
      const m = Math.max(6, Math.ceil(l/Math.max(4, w*.6)));
      for(let j=0;j<=m;j++){
        const v = j/m, e = root ? Math.pow(1-v, .55) : Math.pow(Math.sin(Math.PI*Math.pow(v, .75)), .8);
        out.push([x, y, Math.max(1.6, w*e), 1]);
        a += k*l/m; x += Math.cos(a)*l/m; y += Math.sin(a)*l/m;
      }
    };
    // 毛の列: 端の幅いっぱいに、同じ曲がりで並べる。長さは隣どうしで近く、列の端ほど短い。
    // 一部は塊から離れて始まり、一部は先に隙間を空けて線が続く
    const comb = (t, back, off, width, root) => {
      const [bx, by, b0] = at(t, off), d = b0 + (back ? Math.PI : 0), k = (r()<.5 ? -1 : 1)*randRange(r, .0006, .0022), l0 = randRange(r, L.comb[0], L.comb[1]), m = Math.max(3, Math.round(width/L.pitch)), q = r()*6.28, tilt = randRange(r, -.3, .3), open = randRange(r, .02, .16);
      for(let i=0;i<m;i++){
        const v = 2*i/(m-1)-1, o = (v*width + randRange(r, -.35, .35)*L.pitch)/2, R = width/2/.92;
        const l = l0*(.74 + .26*Math.sin(q + v*2.8))*(1 - .3*v*v)*randRange(r, .72, 1.08), w = Math.min(l/24, randRange(r, L.hairs[0], L.hairs[1]));
        const edge = root ? R*Math.sqrt(Math.max(0, 1 - (o/R)**2)) : 0, loose = root && r() < .3, s = root ? (loose ? edge + randRange(r, 8, 40) : edge - w*3) : randRange(r, -.18, .18)*l0;
        const da = d + tilt + v*open + randRange(r, -.025, .025), X = bx + Math.cos(d)*s - Math.sin(d)*o, Y = by + Math.sin(d)*s + Math.cos(d)*o;
        hair(X, Y, da, l, w*(root && !loose ? 1.5 : 1), k, root && !loose);
        if(r() < .35){ const g = l*1.08; hair(X + Math.cos(da + k*g/2)*g, Y + Math.sin(da + k*g/2)*g, da + k*g, l*randRange(r, .5, .9), w*.7, k, false); }
      }
    };
    comb(1, false, (side(1, 1)-side(1, 0))/2, (side(1, 0)+side(1, 1))*.92, true);
    if(both) comb(0, true, (side(0, 1)-side(0, 0))/2, (side(0, 0)+side(0, 1))*.92, true);
    // 塊の横を、軸と平行に走る毛の束
    for(let c=Math.floor(L.stray + r());c>0;c--){ const w = randRange(r, 2, 5)*L.pitch, s = r()<.5 ? -1 : 1, t = randRange(r, .15, .7); comb(t, false, s*(side(t, s > 0 ? 1 : 0) + w*.5 + 12), w, false); }
    return inkThin(out);
  },
  // 弧を描く刷毛縞 1 本 (シリアの赤いリザード)。背骨に沿って太さの変わる胴に、背骨と平行な短い棒の列を足す。
  // broom は毛がすべて真下を向くので、横へ流れながら曲がる縞の掠れを作れない。胴の上側と下側の縁は別々に波打つ。
  //   tail: 胴を途中で止めて棒の束に置き換える端の長さ (全長比) と、端ごとにそうする割合
  //   side: 縁の外に棒の列が並ぶ割合 (上下別々) と、その列数。1 列外へ行くごとに棒がまばらになる
  //   rod: 棒の半径・長さ・間の隙間 (du)。pitch: 列の間隔 (半径の倍数)。fan: 束が背骨から開く角度
  swath(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), sl = randRange(r, L.slope[0], L.slope[1]);
    const bow = len*randRange(r, L.bow[0], L.bow[1]), snake = th*randRange(r, -.35, .35), out = [];
    const wave = () => { const a = r()*6.28, b = r()*6.28, f = randRange(r, 2.5, 5), g = randRange(r, 9, 15); return t => 1 + .3*Math.sin(a + t*f) + .16*Math.sin(b + t*g); };
    const half = [wave(), wave()], blunt = [randRange(r, .35, .8), randRange(r, .35, .8)];
    const env = t => { const v = Math.max(0, Math.min(1, t)); return Math.min(1, Math.pow(v*3.2, blunt[0]), Math.pow((1-v)*3.2, blunt[1])); };   // 紡錘形
    const mid = t => [(t-.5)*len, (t-.5)*len*sl - bow*(1-4*(t-.5)*(t-.5)) + snake*Math.sin(t*9.4)];
    const dir = t => { const a = mid(t-.01), b = mid(t+.01), d = Math.hypot(b[0]-a[0], b[1]-a[1]); return [(b[0]-a[0])/d, (b[1]-a[1])/d]; };
    const at = (t, v) => { const [x, y] = mid(t), [c, s] = dir(t); return [x - s*v, y + c*v]; };   // v: 背骨からの距離 (正が下側)
    const width = (t, s) => th*env(t)*half[s](t);
    const tail = [0, 1].map(() => r() < L.tail[2] ? randRange(r, L.tail[0], L.tail[1]) : 0);
    // 胴: 上下の縁の中間を通る円の列
    const t0 = tail[0], t1 = 1-tail[1], m = Math.max(4, Math.round((t1-t0)*len/24)), pts = [], rad = [];
    for(let i=0;i<=m;i++){
      const t = t0 + (t1-t0)*i/m, a = width(t, 0), b = width(t, 1);
      pts.push(at(t, (b-a)/2)); rad.push(Math.max(3, (a+b)/2));
    }
    // 円の間隔は半径の 0.3 倍まで広げる (輪郭の誤差は 1 du 以下)。高スケールでは円の数がそのまま描画時間になる
    let last = null;
    for(const c of inkLine(pts, rad, [])) if(!last || Math.hypot(c[0]-last[0], c[1]-last[1]) >= c[2]*.3){ out.push(c); last = c; }
    const rod = (t, v, l, R, tilt) => {   // 背骨と平行な棒 1 本。tilt だけ外へ開く
      const n = Math.max(1, Math.ceil(l/(R*1.3)));
      for(let i=0;i<=n;i++){ const q = l*(i/n-.5); out.push([...at(t + q/len, v + q*tilt), R*(i===0 || i===n ? .8 : 1), 1]); }
    };
    // ta から tb へ棒を並べる。keep(進み 0..1) は棒を残す割合
    const row = (ta, tb, v, tilt, keep) => {
      let t = ta + r()*L.rod.gap[1]/len;
      while(t < tb){
        const l = randRange(r, L.rod.len[0], L.rod.len[1]), R = randRange(r, L.rod.r[0], L.rod.r[1]), k = (t-ta)/(tb-ta);
        if(r() < keep(k)) rod(t + l/2/len, v(t) + randRange(r, -.25, .25)*R, l*(1 - .35*r()), R, tilt);
        t += (l + randRange(r, L.rod.gap[0], L.rod.gap[1]))/len;
      }
    };
    const pitch = (L.rod.r[0] + L.rod.r[1])/2*L.pitch;
    for(const e of [0, 1]) if(tail[e]){
      const edge = e ? t1 : t0, sgn = e ? 1 : -1, w = [width(edge, 0), width(edge, 1)], fan = randRange(r, 0, L.fan), n = Math.max(2, Math.round((w[0]+w[1])/pitch));
      for(let i=0;i<=n;i++){
        // 束は元の縞の幅のまま続き、列ごとに違う長さで終わる
        const v0 = -w[0] + (w[0]+w[1])*i/n, reach = (tail[e] + .05)*randRange(r, .45, 1.1), tilt = fan*(2*i/n-1)*sgn;
        const v = t => v0 + (t-edge)*len*tilt;
        if(e) row(edge - 12/len, edge + reach, v, tilt, k => 1 - .55*k*k); else row(edge - reach, edge + 12/len, v, tilt, k => 1 - .55*(1-k)*(1-k));
      }
    }
    for(const s of [0, 1]) if(r() < L.side[2]){
      const n = Math.round(randRange(r, L.side[0], L.side[1])), a = randRange(r, t0, t0 + (t1-t0)*.45), b = Math.min(t1, a + randRange(r, .3, .65)), sg = s ? 1 : -1;
      for(let i=0;i<n;i++){
        const in0 = i*randRange(r, .01, .04), k0 = 1 - .5*i/n;   // 外の列ほど短く、まばら
        row(a+in0, b-in0, t => sg*(width(t, s) + (i+.35)*pitch), 0, () => k0);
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
    const a0 = randRange(r, L.angle?.[0] ?? 0, L.angle?.[1] ?? Math.PI*2);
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
  // 階段状の胴に短い指が付く塊 (スペインの砂漠アメーバ系): 胴は小刻みに左右へ折れながら angle の向きへ続き、太さも節ごとに変わる。
  // 指は先が丸く短い。胴の両側へ互い違いに出て、どれも 1 本の軸 (胴を斜めに横切る向き) に沿うので、片側では斜め上、反対側では斜め下を向く。
  // 指ごとに向きを決めると手足の生えた動物に、長く真っすぐにすると机の脚や文字に見える。
  // angle: 胴の向きの範囲、zig: 折れる角度、finger: 胴の縁から先の指の長さ (指の太さ = 直径に対する比)、fr: 指の半径、
  // bay: 同じ側に並ぶ指の隙間、twin: 同じ側にもう 1 本並ぶ確率
  glove(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), out = [];
    const a0 = randRange(r, L.angle[0], L.angle[1]), bow = randRange(r, -1, 1)*(L.bend ?? .5), step = th*1.6, n = Math.max(2, Math.round(len/step));
    const pts = [[0, 0]], rad = [th*randRange(r, .5, .75)];
    let x = 0, y = 0, z = r()<.5 ? -1 : 1;
    for(let i=1;i<=n;i++){
      const a = a0 + bow*(i/n - .5) + z*randRange(r, L.zig[0], L.zig[1]);
      x += Math.cos(a)*step; y += Math.sin(a)*step;
      pts.push([x, y]); rad.push(th*(i===n ? randRange(r, .5, .75) : randRange(r, .65, 1.35)));
      if(r() < .8) z = -z;
    }
    for(const p of pts){ p[0] -= x/2; p[1] -= y/2; }
    inkLine(pts, rad, out);
    // 指 1 本。付け根を胴の中に置いて太くし、付け根どうしの間を丸い湾にする
    const finger = (px, py, R, a, w) => {
      const l = w*2*randRange(r, L.finger[0], L.finger[1]), c = randRange(r, -.45, .45), at = (d, b) => [px + Math.cos(b)*d, py + Math.sin(b)*d];
      inkLine([at(R*.2, a), at(R + l*.1, a), at(R + l - w*.6, a + c*.5)], [w*1.3, w, w*randRange(r, .9, 1.15)], out);
    };
    const lean = randRange(r, .6, 1), axis = a0 + (r()<.5 ? -lean : lean), deep = 1/Math.sin(lean);   // deep: 斜めに出る指が胴の縁に届くまでの距離の比
    let side = r()<.5 ? 0 : Math.PI;
    for(let i=0;i<=n;i++){
      const a = axis + side + randRange(r, -.22, .22), w = randRange(r, L.fr[0], L.fr[1]), R = rad[i]*deep;
      if(r() < .82) finger(pts[i][0], pts[i][1], R, a, w);
      if(r() < (L.twin ?? 0)){   // 胴に沿って隣へずらした 1 本。間に狭い湾が残る
        const d = (w*2 + randRange(r, L.bay[0], L.bay[1]))*deep, s = i < n/2 ? 1 : -1;
        finger(pts[i][0] + Math.cos(a0)*d*s, pts[i][1] + Math.sin(a0)*d*s, R*.95, a + randRange(r, -.12, .12), w*randRange(r, .8, 1.05));
      }
      if(r() < .85) side = side ? 0 : Math.PI;
    }
    return inkThin(out);
  },
  // えぐれた破片 (スペインの砂漠アメーバ系の緑): 弧に沿って幅の広い胴が曲がり、両端が尖る三日月形。
  // spur の確率で、胴の途中から 3 つ目の尖りが出て三つ又になる。arc: 弧の開き (rad)。r: 胴のいちばん太い所の半径
  barb(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), out = [], arc = randRange(r, L.arc[0], L.arc[1])*(r()<.5 ? -1 : 1);
    const a0 = r()*Math.PI*2, peak = randRange(r, .32, .68), n = 12, pts = [], rad = [], p1 = r()*6.28;
    let x = 0, y = 0;
    for(let i=0;i<=n;i++){
      const t = i/n, a = a0 + arc*(t-.5), v = t < peak ? t/peak : (1-t)/(1-peak);
      if(i){ x += Math.cos(a)*len/n; y += Math.sin(a)*len/n; }
      pts.push([x, y]); rad.push(1.5 + (th-1.5)*Math.pow(v, .72)*(1 + .1*Math.sin(p1 + i)));
    }
    for(const p of pts){ p[0] -= x/2; p[1] -= y/2; }
    inkLine(pts, rad, out);
    if(r() < (L.spur ?? 0)){
      const i = Math.round(n*randRange(r, .3, .7)), a = a0 + arc*(i/n-.5) + (r()<.7 ? -1 : 1)*Math.sign(arc)*randRange(r, 1, 1.6), l = rad[i] + th*randRange(r, .9, 1.7);
      const at = d => [pts[i][0] + Math.cos(a)*d, pts[i][1] + Math.sin(a)*d];
      inkLine([at(0), at(l*.5), at(l)], [rad[i]*.95, rad[i]*.5, 1.5], out);
    }
    return inkThin(out);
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
  // 虎縞 (マレーシアの M94 系): 両端が細く尖る横長の縞。背骨はゆるい S 字で、太さが途中で 1〜2 回ふくらむ。縁は滑らかで毛羽は無い。
  // slope: 全体の傾きの範囲 (右下がりが正)、sway: うねりの深さ (太さ比)、fork: 端が二股に分かれる確率
  stripe(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), sl = randRange(r, L.slope[0], L.slope[1]), out = [];
    const p1 = r()*6.28, p2 = r()*6.28, f = randRange(r, .7, 1.2), sway = th*(L.sway ?? 1.1), peak = randRange(r, .3, .7), n = Math.max(6, Math.ceil(len/34));
    const at = t => [(t-.5)*len, (t-.5)*len*sl + sway*Math.sin(p1 + t*6.28*f)];
    const wide = t => th*Math.pow(Math.min(1, t < peak ? t/peak : (1-t)/(1-peak)), .62)*(.82 + .3*Math.sin(p2 + t*11));
    const pts = [], rad = [];
    for(let i=0;i<=n;i++){ const t = i/n; pts.push(at(t)); rad.push(Math.max(2, wide(t))); }
    inkLine(pts, rad, out);
    if(r() < (L.fork ?? .35)){   // 途中から短い枝が縞と同じ向きへ分かれ、先が尖る
      const t = randRange(r, .55, .75), [x, y] = at(t), s = r()<.5 ? -1 : 1, d = r()<.5 ? -1 : 1, l = len*randRange(r, .14, .24);
      inkLine([[x, y], [x + d*l*.5, y + s*th*1.1 + d*l*.5*sl], [x + d*l, y + s*th*1.7 + d*l*sl]], [wide(t)*.7, th*.4, 2], out);
    }
    return out;
  },
  // 低い土手 (椰子の葉迷彩系の黄緑): 横に並ぶ円の列で、上下どちらか片側だけが丸いこぶに波打ち、反対側はほぼ平ら
  bank(r, L){
    const len = randRange(r, L.len[0], L.len[1]), th = randRange(r, L.r[0], L.r[1]), out = [], sl = randRange(r, -.12, .12), up = r()<.5 ? -1 : 1;
    for(let x=0;x<len;){
      const env = Math.sin(Math.PI*(.12 + .76*x/len)), R = th*env*randRange(r, .6, 1.25);
      out.push([x-len/2, x*sl - up*R*.45, R, 1.1], [x-len/2, x*sl + up*th*.1, th*env*.6, 1.6]);
      x += R*randRange(r, .9, 1.4);
    }
    return out;
  },
  // 葉の束 (椰子の葉迷彩系): 縁が丸く波打つ雲形の塊を 1〜数個つなぎ、その中の何点かから笹の葉を放射状に出す。
  // hubs: 塊の数、R: 塊 1 つの半径、cores: 1 つの塊で葉の出る点の数、leaves: 1 点から出る葉の数、long: 葉の長さ (R 比)、blade: 葉の半幅、tilt: 塊の並ぶ向きの範囲。
  // 葉は shape.vein に入れ、版の vein が別の色で刷る
  frond(r, L){
    const n = L.hubs[0] + Math.floor(r()*(L.hubs[1]-L.hubs[0]+1)), out = [], vein = [], tilt = randRange(r, L.tilt[0], L.tilt[1]);
    let x = 0, y = 0;
    const hub = Array.from({length: n}, (_, i) => {
      const R = randRange(r, L.R[0], L.R[1]);
      if(i){ const a = tilt + randRange(r, -.35, .35); x += Math.cos(a)*R*1.3; y += Math.sin(a)*R*1.3; }
      return [x, y, R];
    });
    for(const q of hub){ q[0] -= x/2; q[1] -= y/2; }
    for(const [cx, cy, R] of hub){
      out.push([cx, cy, R*.8, 1.1]);
      const m = 9 + Math.floor(r()*4), p = r()*6.28;
      for(let k=0;k<m;k++){ const a = p + (k + randRange(r, -.2, .2))/m*2*Math.PI, s = R*randRange(r, .24, .34); out.push([cx + Math.cos(a)*(R-s)*1.1, cy + Math.sin(a)*(R-s), s, 1]); }
      // 葉の出る点は 1 つの塊に複数置き、中心から外す。中心の 1 点から出すと花か車輪に見える
      const c = L.cores[0] + Math.floor(r()*(L.cores[1]-L.cores[0]+1)), p1 = r()*6.28;
      for(let q=0;q<c;q++){
        const o = p1 + (q + randRange(r, -.15, .15))/c*2*Math.PI, ox = cx + Math.cos(o)*R*.44, oy = cy + Math.sin(o)*R*.44, p2 = r()*6.28;
        const k1 = L.leaves[0] + Math.floor(r()*(L.leaves[1]-L.leaves[0]+1));
        for(let k=0;k<k1;k++){
          const a = p2 + (k + randRange(r, -.42, .42))/k1*2*Math.PI, from = R*randRange(r, .03, .12), to = from + R*randRange(r, L.long[0], L.long[1])*(1 - .3*Math.cos(a-o));
          const w = randRange(r, L.blade[0], L.blade[1]), bend = randRange(r, -.25, .25), pts = [], rad = [];
          for(let i=0;i<=6;i++){ const v = i/6, d = from + (to-from)*v, b = a + bend*v; pts.push([ox + Math.cos(b)*d*1.05, oy + Math.sin(b)*d]); rad.push(Math.max(.8, w*Math.pow(Math.sin(Math.PI*(.06 + .9*v)), .8))); }
          inkLine(pts, rad, vein);
        }
      }
    }
    out.vein = vein;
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
    const wave = L.len && lobeWave(r, L), teeth = [];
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
      if(wave){ teeth.push(...inkLobe(r, L, wave, px, py, cx, cy, R)); continue; }
      const off = r() < (L.drop ?? 0), d = R*(off ? randRange(r, 1.2, 1.9) : randRange(r, L.out[0], L.out[1]));
      const s = [px + cx*d, py + cy*d, off ? R*.7 : R, 1];
      if(off){ loose.push(s); continue; }
      body.push(s);
      into(cover, s[0], s[1], R, s);
    }
    // 次の段が、歯に覆われて輪郭でなくなった所に植えないよう、歯も判定に加える。歯の途中に次の歯が接ぎ木されないよう、段の途中では加えない
    if(L !== F[F.length-1]) for(const q of teeth) into(cover, q[0], q[1], q[2], q);
    body.push(...teeth);
  }
  return body.concat(loose);
}
// 葉のような切れ込みの縁 (frill の段に len を書く、ハンガリー リーフ II 系)。輪郭から、先の丸い短い歯を外へ伸ばす。
// 歯をノイズや等間隔の波で作ると海岸線か歯車に見える。実物は、深く裂けた所と歯の浅い所が縁に沿って入れ替わり、
// 隣り合う歯はだいたい同じ方へ傾く。長さと傾きの大勢を滑らかな波 (lobeWave) で決め、1 本ごとの差をその上に足す。
// {r: 付け根の半幅, step: 歯の間隔 (r 比), len: 長さ (du), tip: 先の半径 (r 比), lean: 傾きの最大 (rad), calm: 浅い所で残る長さの比, wave: 波の周期 (du)}
function lobeWave(r, L){
  const k = 2*Math.PI/(L.wave ?? 260), w = [0, 1, 2, 3].map(() => {
    const a = r()*Math.PI*2, f = k*randRange(r, .75, 1.35);
    return [Math.cos(a)*f, Math.sin(a)*f, r()*Math.PI*2];
  });
  const at = (i, x, y) => Math.sin(x*w[i][0] + y*w[i][1] + w[i][2]);
  return (x, y) => [.5 + .25*(at(0, x, y) + at(1, x, y)), .5*(at(2, x, y) + at(3, x, y))];   // [深さ 0..1, 傾き -1..1]
}
function inkLobe(r, L, wave, px, py, cx, cy, R){
  const [deep, lean] = wave(px, py), calm = L.calm ?? .3;
  const l = randRange(r, L.len[0], L.len[1])*(calm + (1-calm)*sstep(.15, .8, deep)), a = Math.atan2(cy, cx) + (lean + randRange(r, -.45, .45))*L.lean;
  const tip = Math.min(R, R*randRange(r, L.tip[0], L.tip[1])), bow = randRange(r, -.35, .35), m = Math.max(2, Math.ceil((l + R*.6)/Math.max(4, R*.6))), out = [];
  // 付け根を輪郭の内側へ引っ込めて置き、胴とのつなぎ目を細らせない
  let x = px - cx*R*.6, y = py - cy*R*.6;
  for(let i=0;i<=m;i++){
    const t = i/m, b = a + bow*t, d = (l + R*.6 - tip)/m;
    out.push([x, y, R + (tip-R)*Math.pow(t, .8), 1]);
    x += Math.cos(b)*d; y += Math.sin(b)*d;
  }
  return out;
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
// 距離場 f (格子 gw×gh、間隔 sx, sy) の 0 の等値線を順にたどり、折れ線の列にする。どの線も外側 (f <= 0) が (dy, -dx) の向きに来る。
// wrap なら端を越えて続け、座標は折り返さずに伸ばす。閉じた線は最後に始点へ戻る (loop)
function traceEdge(f, gw, gh, sx, sy, wrap){
  const N = gw*gh, next = new Int32Array(2*N).fill(-1), entered = new Uint8Array(2*N), pos = new Float32Array(2*N);
  // 辺の番号: 節点 k の右の辺が 2k、下の辺が 2k+1
  for(let j=0;j<(wrap ? gh : gh-1);j++) for(let i=0;i<(wrap ? gw : gw-1);i++){
    const i1 = i+1 === gw ? 0 : i+1, j1 = j+1 === gh ? 0 : j+1;
    const a = j*gw+i, b = j*gw+i1, c = j1*gw+i1, d = j1*gw+i;
    const on = [f[a] > 0, f[b] > 0, f[c] > 0, f[d] > 0], sum = on[0]+on[1]+on[2]+on[3];
    if(sum === 0 || sum === 4) continue;
    const side = [2*a, 2*b+1, 2*d, 2*a+1];
    for(let q=0;q<4;q++) if(on[q] && !on[(q+1)&3]){   // 内 → 外の交点から、次の外 → 内の交点へ
      let t = (q+1)&3;
      while(on[t] || !on[(t+1)&3]) t = (t+1)&3;
      next[side[q]] = side[t]; entered[side[t]] = 1;
    }
    pos[2*a] = f[a]/(f[a]-f[b]); pos[2*a+1] = f[a]/(f[a]-f[d]);
  }
  if(!wrap){   // 右端と下端の辺は、上の繰り返しでは始点側にならない
    for(let j=0;j<gh-1;j++){ const a = j*gw+gw-1; pos[2*a+1] = f[a]/(f[a]-f[a+gw]); }
    for(let i=0;i<gw-1;i++){ const a = (gh-1)*gw+i; pos[2*a] = f[a]/(f[a]-f[a+1]); }
  }
  const at = e => { const k = e>>1, i = k%gw, j = (k/gw)|0; return e&1 ? [i*sx, (j+pos[e])*sy] : [(i+pos[e])*sx, j*sy]; };
  const lines = [], W = gw*sx, H = gh*sy;
  for(const open of [true, false]) for(let e0=0;e0<2*N;e0++){
    if(next[e0] < 0 || (open && entered[e0])) continue;
    const line = [at(e0)];
    for(let e=e0;next[e]>=0;){
      const to = next[e], p = line[line.length-1], q = at(to);
      next[e] = -1; e = to;
      line.push(wrap ? [p[0] + wrapD(wrapI(q[0]-p[0], W), W), p[1] + wrapD(wrapI(q[1]-p[1], H), H)] : q);
    }
    line.loop = !open;
    lines.push(line);
  }
  return lines;
}
// genLayered の flame (炎の縁、ゼーゲツァーン系) の歯。輪郭 line に沿って、外へ伸びる歯と内へ食い込む切れ込みを交互に置く。
// 1 本は、根元が広く先へ細る曲がった爪で、[符号 (1: 外へ足す / -1: 内へ削る), 円の列 [x, y, 半径, 向き]] で返す。
//   pitch: 歯の間隔、len: 長さの範囲、width: 根元の幅 (いずれも du)、notch: 切れ込みの長さの比、curl: 曲がりの強さ、fork: 途中で 2 股になる割合
// 等間隔に同じ歯が並ぶと歯車に見える。間隔は 1 本ごとに、長さは 1 本ごとと数本の群れごとの両方で変え、
// 傾きと曲がりは隣の数本でそろえてから所々で向きを変える (実物は草むらが風で倒れたように並ぶ)。
// room(x, y, 符号) は、その点に歯先を置けるなら true。狭い入り江を向かい側まで塞がないよう、置けない歯は縮める
export function flameTeeth(line, F, r, room){
  // 2 du おきに打ち直し、向きは前後 sm 点でならす (格子の階段と細かい凹凸で歯の向きが暴れるのを防ぐ)
  const pts = [], STEP = 2;
  let rest = 0;
  for(let i=1;i<line.length;i++){
    const [x0, y0] = line[i-1], [x1, y1] = line[i], l = Math.hypot(x1-x0, y1-y0);
    let t = rest;
    for(;t<l;t+=STEP) pts.push([x0 + (x1-x0)*t/l, y0 + (y1-y0)*t/l]);
    rest = t-l;
  }
  const n = pts.length, total = n*STEP, out = [], sm = 7;
  if(total < F.pitch[1]*3) return out;
  const dx = line[line.length-1][0]-line[0][0], dy = line[line.length-1][1]-line[0][1];   // 布を 1 周する線では 0 にならない
  const P = i => {
    if(!line.loop) return pts[Math.max(0, Math.min(n-1, i))];
    const c = Math.floor(i/n), q = pts[i-c*n];
    return [q[0]+c*dx, q[1]+c*dy];
  };
  let lean = randRange(r, -1, 1), gust = randRange(r, .3, 1), left = 0;
  const fits = (c, sign) => { const [x, y, , a] = c[c.length-1]; return room(x + Math.cos(a)*6, y + Math.sin(a)*6, sign); };   // 先端の 6 du 先まで見る
  const claw = (s, sign, len, w) => {
    const i = Math.round(s/STEP), [x, y] = P(i), a = P(i-sm), b = P(i+sm);
    const face = Math.atan2(-(b[0]-a[0]), b[1]-a[1]) + (sign < 0 ? Math.PI : 0);
    const slant = lean*.45 + randRange(r, -.4, .4);
    const curl = Math.max(-1.4-slant, Math.min(1.4-slant, Math.sign(lean)*randRange(r, -.35, 1)*F.curl));   // 縁に沿って寝るほどは傾けない。寝た歯は縁に重なって消え、滑らかな縁に見える
    const lay = (x, y, a, bend, len, w) => {
      const m = Math.max(3, Math.ceil(len/3)), c = [];
      for(let k=0;k<=m;k++){
        const t = k/m;
        c.push([x, y, w*.5*(Math.pow(1-t, .62) + .6*Math.max(0, 1-t*3.5)**2) + .8, a]);
        a += bend*(.4 + 1.2*t)/m; x += Math.cos(a)*len/m; y += Math.sin(a)*len/m;
      }
      return c;
    };
    const root = w*.35 + (sign > 0 ? 8 : 0);   // 根元を縁の内側に置き、付け根で首が細ったり切れ込みで切り離されたりしないようにする
    for(let k=0;k<4;k++, len*=.68){
      if(len < 7) return;
      const c = lay(x - Math.cos(face)*root, y - Math.sin(face)*root, face + slant, curl, len+root, w);
      if(!fits(c, sign)) continue;
      out.push([sign, c]);
      if(len > 26 && r() < F.fork){
        const q = c[Math.floor(c.length*randRange(r, .35, .55))], turn = -Math.sign(curl)*randRange(r, .5, .95);
        const twig = lay(q[0], q[1], q[3]+turn, -turn*.5, len*randRange(r, .35, .55), q[2]*1.7);
        if(fits(twig, sign)) out.push([sign, twig]);   // 枝も同じ判定を通す。向かい側の縁に届く枝は捨てる
      }
      return;
    }
  };
  for(let s=randRange(r, 0, F.pitch[1]);s<total-F.pitch[0]*.5;){
    if(left-- <= 0){ left = 2 + Math.floor(r()*5); lean = randRange(r, -1, 1); gust = randRange(r, .4, 1); }
    const p = randRange(r, F.pitch[0], F.pitch[1]), v = Math.pow(r(), 1.4), len = F.len[0] + (F.len[1]-F.len[0])*(.45*v + .55*gust*r());
    const w = F.width[0] + (F.width[1]-F.width[0])*Math.min(1, len/F.len[1]*.9 + .3*r());   // 長い歯は太くする。細いままだと針や毛に見える
    claw(s, 1, len, w);
    if(r() < .85) claw(s + p*randRange(r, .4, .6), -1, len*F.notch*randRange(r, .4, 1.2), w*randRange(r, .7, 1.05));
    s += p;
  }
  return out.sort((a, b) => a[0]-b[0]);   // 切れ込みを先に削る。後に削ると、隣の歯の根元まで切り離す
}
export function genLayered(w, h, seed, scale, P, opt={}){
  const wrap = opt.tileable !== false;
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  // 図形の配置・被覆率の調整は格子点の値で決まるので、格子は基準寸法 rw×rh から作る。出力寸法は最後の補間だけに効く
  const { rw, rh } = refSize(w, h, opt);
  // finest: 基準寸法の 1 画素に入れる du の上限。細長い画像の高スケールでは幅の画素が足りず、塊の太さがプレビューの 1 画素を割る。
  // 細い所が画素に乗るかどうかで、プレビューと書き出しの塊がちぎれたり消えたりするので、それより細かくはしない
  if(P.finest) scale = Math.min(scale, P.finest*rw/1024);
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
  // spray の粒は、縁の外 34 du まで届く。後で cover の太らせ (最大 12 du) と ripple が足されるので、その分も見込んで外側まで距離を書き、
  // 書かれない所は届かない値にしておく。足りないと、塊から遠く離れた地にも粒が出る (既定は縁の外 18 du まで、初期値 -40)
  P.marks.forEach((M, mi) => { if(M.spray){ inks[mi].pad = 34 + 12 + 2*M.ripple; inks[mi].fill(-1e4); } });
  // vein {color, r}: 図形ごとの葉脈 (shape.vein)。葉と同じ色の下地が見えている所にだけ刷るので、後に刷る版の葉には隠れる (同じ版の葉どうしでは隠れない)。
  // hair (版の指定): 小枝の細い先。fine (du) は、その下限を頭打ちにする。細い線や粒が密に並ぶ図形では、高スケールで下限が効くと隙間が埋まり、面積が増えるため。
  // どちらも resize のある版だけで使い、描く格子と縮小プレビューの 1 画素を割って途切れないよう、半径に下限 thin (du) を置く
  const thin = .7*Math.max(sx, sy, previewPx(rw, rh)/ru), veins = P.marks.map(M => M.vein ? new Float32Array(N).fill(-40) : null),
    twins = P.marks.map(M => M.twin ? new Float32Array(N).fill(-40) : null);   // twin {color}: 図形ごとの対の筆跡 (shape.twin)。同じ版の図形の上に、別の色で刷る。resize のある版だけで使い、on を持つ版 (小斑) とは併用できない (層を 1 つ余分に積むので、on の版番号がずれる)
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
      const x = s[0]+ox, y = s[1]+oy, r = s[2], ax = s[3], R = r+(F.pad ?? 18), bx = R*ax;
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
        list.around(x, y, p => {
          let dx = Math.abs(p[0]-x), dy = Math.abs(p[1]-y);
          if(wrap){ dx = Math.min(dx, W-dx); dy = Math.min(dy, H-dy); }
          near = Math.min(near, dx*dx + dy*dy*(P.iso ? 1 : 2.89));
        });
        // 重なりは増える一方なので、その時点で最良の候補に届かなくなったら残りの円は見ない (結果は変わらない)
        const open = Math.min(1, Math.sqrt(near)/D.gap), extra = (D.clump ?? 0)*dens[cellIn(G, x, y)], most = extra + (beside ? 1.5 + 1e-6 : 0);
        for(let q=0;q<shape.length && open - hit/shape.length*27 + most > top;q+=3){
          const px = shape[q][0]+x, py = shape[q][1]+y, k = cellIn(PG, px, py);
          if(D.clear == null){ if(F[k] > -18) hit++; }
          else for(let a=0;a<8;a++){   // clear: 円の中心ではなく縁で見て、先に置いた図形との間が 18 + clear du 以上空く位置を優先する (空きが無ければ近づく)
            if(F[cellIn(PG, px + Math.cos(a*Math.PI/4)*(shape[q][2]+D.clear), py + Math.sin(a*Math.PI/4)*(shape[q][2]+D.clear))] > -18){ hit++; break; }
          }
          if(avoid) for(const A of avoid){
            if(D.apart == null){ if(A[k] > -4) hit += .6; }
            else for(let a=0;a<8;a++){   // apart: 避ける版との間も、円の縁で見て apart du 以上空く位置を優先する。どちらも歯や粒 (frill) を植える前の胴なので、縁どうしの隙間はこれより狭い
              if(A[cellIn(PG, px + Math.cos(a*Math.PI/4)*(shape[q][2]+D.apart), py + Math.sin(a*Math.PI/4)*(shape[q][2]+D.apart))] > 0){ hit += .6; break; }
            }
          }
          if(D.onBrown && onBrown[cellIn(G, px, py)] < 0) hit += .4;
          if(beside && beside[k] > 0) touch++;
        }
        let score = open - hit/shape.length*27 + extra;
        // beside: 指定した版に 3 割ほど掛かる位置を好む (2 つの塊が縁を接して並ぶ図案)。lap は掛かる割合の目標 (1 で、その版の中に収まる位置)
        if(beside) score += 1.5*(1 - Math.min(1, Math.abs(touch/Math.ceil(shape.length/3) - (D.lap ?? .3))/.3));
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
  // rims [{color, w, vary}] (flat かつ frill のある版専用。外側から順に書く): 塊のまわりに、別の色の帯を重ねて付ける (樫の葉迷彩の二重の縁取り)。
  // w: 塊の縁から帯の外側までの幅 (du)、vary: 幅のむら。bare は丸めた後の場から作るので 14 du までしか広がらない。
  // こちらは図形を w だけ太らせて描き直すので、いくら広くてもよい。歯の間が埋まり、外側の輪郭は塊より緩い波になる
  // draw が距離を書くのは図形の縁から 18 du 先までで、その外は初期値のまま。むら (最大で vary の 2 倍) と cover の太らせ (最大 12 du) を足した
  // 幅で描き、帯の縁が必ずその内側に来るようにする。足りないと帯が縦横の直線で切れ、塊の無い所にも斑が出る
  const aura = P.marks.map(M => M.rims ? new Float32Array(N).fill(-1e4) : null), wide = M => 12 + Math.max(...M.rims.map(R => R.w + 2*R.vary));
  const beads = [];
  // order: 図形を置く版の順。省略すると刷り順 (marks の並び) と同じ。先に刷る版を、上に載る版の位置に合わせて置きたいときに使う (刷り順は変わらない)。
  // beside / avoid が見られるのは、この順で先に置いた版だけ
  (P.order ?? P.marks.keys()).forEach(mi => {
    const M = P.marks[mi];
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
      const T = plans[mi], puff = M.frill.reduce((a, L) => a + (L.len ? (L.len[0]+L.len[1])*(1+(L.calm ?? .3))*.1 : (L.r[0]+L.r[1])*(L.out[0]+L.out[1]+1.45)*.25), 0);   // 粒が輪郭を押し出す量の目安。先に引いておく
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
        const full = inkFrill(rng, shape, M.frill);
        draw(F, full, x, y);
        if(M.rims){ const w = wide(M); draw(aura[mi], full.map(q => [q[0], q[1], q[2]+w, q[3]]), x, y); }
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
        if(M.fine && Math.abs(z/prev-1) < .02){ z = prev; break; }   // 細い線や粒は円の数が多く描き直しが遅いので、面積の差が 4% を切ったら止める
        if(M.resize[2] && Math.abs(z/prev - 1) < M.resize[2]) break;   // 3 番目の値: 変化がこの割合より小さくなったら止める (円の多い図形では描き直しが時間の大半を占める)。
        // このとき T は 1 つ前の大きさのままで、最大でこの割合だけずれる。後の版の avoid / beside から参照させるなら、割合を小さくする
        T.fill(-40);
        for(const [shape, x, y] of held) draw(T, sized(shape, z), x, y, PG);
      }
      for(const [shape, x, y] of held){
        const S = sized(shape, z), floor = Math.min(thin, M.fine ?? Infinity);
        if(M.hair) for(const q of S) q[2] = Math.max(q[2], floor);
        draw(F, S, x, y);
        if(M.twin && shape.twin) draw(twins[mi], shape.twin.map(q => [q[0]*z, q[1]*z, Math.max(q[2]*z, floor), 1]), x, y);
        if(M.vein && shape.vein) draw(veins[mi], shape.vein.map(q => [q[0]*z, q[1]*z, Math.max(M.vein.r ?? q[2]*z, floor), 1]), x, y);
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
  // 炎の縁 (flame): 輪郭の全周に、曲がって尖った歯と切れ込みを並べる (ゼーゲツァーン系)。saw は歯が縦にしか伸びず、縁の向きに沿わない。
  // 輪郭は配置用の格子 (plan) でたどる。描く格子でたどると、縮小プレビューと書き出しで歯の並びが変わる。
  // 丸めた後に足す (先に足すと歯先が丸まる)。高スケールで歯が描画格子より細かくなるときは、間隔と太さを格子に合わせて広げ、
  // 本数を減らして縁の荒れを残す。塊の太さが格子の数目盛りになる粗い格子 (sx 14 以上) では、歯が塊を埋めないように縮めていき、34 で無くす
  const flameK = Math.min(1, Math.max(0, (34-sx)/20));
  const flameEdge = (E, raw, T, salt) => {
    const o = E.slice(), {gw: pw, gh: ph, sx: px, sy: py} = PG, L = new Float32Array(pw*ph), r = mulberry32((seed ^ salt) >>> 0);
    const look = (f, x, y) => {
      const gx = x/sx, gy = y/sy, i = Math.floor(gx), j = Math.floor(gy), a = gx-i, b = gy-j;
      return (f[at(i, j)]*(1-a) + f[at(i+1, j)]*a)*(1-b) + (f[at(i, j+1)]*(1-a) + f[at(i+1, j+1)]*a)*b;
    };
    for(let j=0;j<ph;j++) for(let i=0;i<pw;i++) L[j*pw+i] = look(E, i*px, j*py);
    const pad = Math.max(5, 2.5*Math.max(sx, sy)), room = (x, y, sign) => look(raw, x, y)*sign < (sign > 0 ? -9 : -4);
    const z = Math.max(1, sx/5.5), S = {...T, len: T.len.map(v => v*flameK*Math.sqrt(z)), pitch: T.pitch.map(v => v*z), width: T.width.map(v => v*z)};
    // 円は 3 du おき。格子が粗いときは、輪郭が変わらない間隔まで間引く (先端は必ず残す)
    const sparse = claw => {
      let [lx, ly] = claw[0];
      return claw.filter(([x, y], k) => {
        if(k && k < claw.length-1 && Math.abs(x-lx) + Math.abs(y-ly) < sx*.45) return false;
        lx = x; ly = y;
        return true;
      });
    };
    for(const line of traceEdge(L, pw, ph, px, py, wrap)) for(const [sign, claw] of flameTeeth(line, S, r, room)) for(const [x, y, rad] of sparse(claw)){
      const R = rad+pad;
      for(let j=Math.ceil((y-R)/sy);j<=(y+R)/sy;j++){
        if(!wrap && (j < 0 || j >= gh)) continue;
        const row = wrapI(j, gh)*gw;
        for(let i=Math.ceil((x-R)/sx);i<=(x+R)/sx;i++){
          if(!wrap && (i < 0 || i >= gw)) continue;
          const k = row + wrapI(i, gw), d = (rad - Math.sqrt((i*sx-x)**2 + (j*sy-y)**2))*sign;
          if(sign > 0 ? d > o[k] : d < o[k]) o[k] = d;
        }
      }
    }
    return o;
  };
  // 小斑 (on: 載せる版の番号、-1 は地)。仕上がった輪郭の内側に余白 margin (du) を残して収まる所だけに置く。
  // on を持つ版は marks の末尾にまとめる。載せる先と、上に重なる塊の輪郭がすべて仕上がっている必要があるため
  // 1 升に候補 1 つの升目から置き、候補の採否が互いに影響しないようにする。順に置くと、格子の粗さの違いで
  // 1 つの採否が変わっただけで後続がすべて動き、プレビューと書き出しの絵が変わる
  if(P.marks.some(M => M.twin && (!M.resize || P.marks.some(Q => Q.on != null)))) throw new Error('marks: twin は resize が必要で、on とは併用できない');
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
      if(M.rims) for(let k=0;k<N;k++) aura[mi][k] += d;
    }
    let iRims = null;
    if(M.rims){
      const w = wide(M), vary = noise(150, 130, 0x1b1 + mi*0x10);
      iRims = M.rims.map(R => ({ color: R.color, i: keep(aura[mi].map((a, k) => a - (w-R.w) + vary[k]*R.vary*2), 32) }));
      aura[mi] = null;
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
    layers.push({ ...M, iSpray: M.spray ? keep(rounded(F, 40, M.round ?? 3), 40) : null, iBare, iRims, iVein: M.vein ? keep(veins[mi], 40) : null, iEdge: keep(M.dry && side ? dryEdge(E, M.dry) : M.saw && dryK > 0 ? sawEdge(E, M.saw, 0x100 + mi*0x10) : M.flame && flameK > 0 ? flameEdge(E, F, M.flame, 0x500 + mi*0x10) : E, 16) });
    if(M.twin) layers.push({color: M.twin.color, iEdge: keep(twins[mi], 16)});
    inks[mi] = veins[mi] = twins[mi] = null;
  });

  /* --- 重ね合わせ: 画素ごとに各色の重みを積み、2 色の中間 index に落とす --- */
  const n = P.colors.length, out = new Uint8Array(w*h), wt = new Float64Array(n), bn = blueNoise(), base = P.base;
  const nf = fields.length, rows = fields.map(() => new Float32Array(gw+3)), v = new Float32Array(nf);
  // overprint (flat 専用): 半透明の版。書式と意味は genSpots と同じ (overprintTable)。刷り順が marks の並びで決まっているので、
  // 1 つの色を複数の組に使ってよい。重なりの色を次の版の下の色にもできる (白 → 白+赤 → その上の黒)。
  // どの画素も 1 色だけを持つことが前提なので、base や to (2 色の混色) とは併用できない
  if(P.flat && P.overprint) for(const L of layers) L.mix = overprintTable(P, L.color);
  // spray [最小, 最大] (版の指定、flat 専用): スプレーを吹いたように、縁を細かい粒へ散らす (サン・マルコ海兵連隊)。値は縁から粒が届く距離 (du) で、
  // 場 iSoft で変える。最大は 34 (それより広げるときは inks の pad も広げる)。粒は塊の側にも同じだけ食い込む。欠片除去 (minFrag) とは併用しない。
  // 粒の大きさは P.mist (du)。プレビューの 1.5 画素を下回らせない (それより細かいと、書き出しと別の粒になる)
  const mists = !P.marks.some(M => M.spray) ? null : [[1, .62, 0x1c1], [2.7, .38, 0x1c2]].map(([k, amp, salt]) => {
    const size = Math.max(P.mist ?? 2.6, 1.5*previewPx(rw, rh)/ru)*k, nx = Math.max(2, Math.round(W/size)), ny = Math.max(2, Math.round(H/size)), g = new Float32Array(nx*ny);
    for(let q=0;q<nx*ny;q++) g[q] = hash2(q%nx, (q/nx)|0, seed ^ salt);
    return { amp, nx, ny, g };
  });
  const mist = (x, y) => {   // 0..1、平均 .5
    let s = 0;
    for(const { amp, nx, ny, g } of mists){
      const X = x/w*nx, Y = y/h*ny, i = Math.floor(X), j = Math.floor(Y), a = X-i, b = Y-j, i0 = i%nx, i1 = (i+1)%nx, r0 = (j%ny)*nx, r1 = ((j+1)%ny)*nx;
      s += amp*((g[r0+i0]*(1-a) + g[r0+i1]*a)*(1-b) + (g[r1+i0]*(1-a) + g[r1+i1]*a)*b);
    }
    return s;
  };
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
        if(L.iRims) for(const R of L.iRims) if(v[R.i] >= 0){ wt.fill(0); wt[R.color] = 1; }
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
        if(L.iSpray != null){
          const reach = L.spray[0] + (L.spray[1]-L.spray[0])*sstep(-.3, .3, v[iSoft]), d = v[L.iSpray];
          al = d > reach ? 1 : d < -reach ? 0 : d > (mist(x, y) - .5)*2.8*reach ? 1 : 0;
        }
        // halo (幅 du、flat 専用): 先に刷った色との境に、地色の細い線を残す。幅を場 iSoft で変え、線を所々で途切れさせる
        if(al <= 0 && L.halo && wt[0] < 1 && v[L.iEdge] > -L.halo*sstep(-.25, .2, v[iSoft])){ wt.fill(0); wt[0] = 1; }
        if(al <= 0) continue;
        if(ribs) ribs[y*w+x] = L.iVein != null && v[L.iVein] > 0 ? layers.indexOf(L) + 1 : 0;
        if(L.mix){ const o = L.mix[wt.indexOf(1)]; wt.fill(0); wt[o] = 1; continue; }
        // trap {w, colors: {下の色: 重なりの色}} (flat 専用): 先に刷った色へ少しだけ食い込み、縁の内側に濃い帯が出る。幅は最大 w du で、halo の抜けが無い側でだけ太くなる
        if(L.trap){
          const o = L.trap.colors[wt.indexOf(1)];
          if(o != null && v[L.iEdge] < L.trap.w*sstep(-.03, .22, -v[iSoft])){ wt.fill(0); wt[o] = 1; continue; }
        }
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
  // chips: 大きな塊の上に散る、黒い縁の付いた小石 (6 色デザート系)。genQuilt と同じ層を最後に刷る。
  // 置ける場所を選ばない (pure 0) ので、配置の判定に使う図は渡さない
  if(P.chips) applyChips(out, w, h, seed, (rw/512)/scale, {...P.chips, pure: 0}, wrap, {index: new Uint8Array(rw*rh), w: rw, h: rh});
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

/* ================= 枝分かれする帯 (genBranch、Tundra 系) ================= */
// 雪上迷彩 Tundra: 広い白地に、太い帯と細い帯が枝分かれしながら続く図案。実物の特徴と、それを担う仕組み:
//   - 帯は途中で切れず、三つ又に分かれて画面の外まで続く → 点の網目の上で道を選び、選んだ辺を帯にする。
//     幹を先に引き、そこから枝を伸ばす。幹の長さは画面ではなく図案の寸法で決める (画面を貫かせると、細かいスケールで水平な線の束になる)
//   - 太い帯が輪に閉じず、交差もせず、白地が広く残る → 幹も枝も、まだ使っていない点のうち既存の帯から最も離れた点へだけ伸ばす
//   - 枝先は丸く、帯の幅はゆるく変わり、股は水かきのように丸い → 円の列で描き、距離場をぼかして入隅を丸める
//   - 2 色目の細い帯は 1 色目をよけて白地を通り、先端だけがときどき 1 色目に載る → 辺ごとに 1 色目までの距離を見て選ぶ
// 斑点の腕 (genSpots の limbs) や筆の枝 (genLayered の limb) は図形を 1 個ずつ置くので、帯が図形の端で必ず途切れる。
// 長さはすべて du (参照布の 1px。scale 1 のキャンバス幅 = P.view)。道の選択も面積合わせも du の格子の上で行い、出力の画素数を
// 見ないので、プレビューと書き出しが同じ絵になる。周期的にしか作らないため opt.tileable は欠片除去だけに効く。
// P.layers を順に刷る。color / frac (塗る面積比) / pitch 網目の間隔 / r [min,max] 帯の半幅 /
//   pool [min,max,割合] 溜まりの半幅。分かれ目と、残りの点のうちこの割合に付く / load 面積を見積もるときの帯の平均幅 /
//   trunk [min,max] 枝を出す前に、向きをそろえて伸ばす幹の辺の数 (省略時は幹なし) / size [min,max] 1 本の帯の辺の数 /
//   ripple [波長, 振幅] 縁の波打ち / clear 先に刷った帯から空ける幅 / over 先端を先の帯に載せてよい枝の割合 /
//   under なら、後から刷る帯はこの版をよけない (地の色むら)
export function genBranch(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  // 縦横比は genVine と同じく基準寸法を長辺 768px に縮めてから 1/24 刻みに丸める (寸法の端数で網目の数を変えない)
  const {rw, rh} = refSize(w, h, opt), shrink = 768/Math.max(rw, rh);
  const pw = Math.max(1, Math.round(rw*shrink)), ph = Math.max(1, Math.round(rh*shrink));
  const aspect = Math.round(Math.max(pw, ph)/Math.min(pw, ph)*24)/24, ratio = ph >= pw ? aspect : 1/aspect;
  // 短い辺の下限。帯 1 本と、並べたときの隣の帯との隙間が入る幅で、これより狭いと地が残らない。
  // 模様の大きさは他の手法と同じく幅だけで決める。横長で幅を広げるのは、短い辺がこの下限に届いたときだけ
  const W = Math.max(P.view*scale, P.least, P.least/ratio), H = W*ratio, fat = .22*Math.min(W, H);   // fat: 狭い画面で溜まりが隣の帯とつながらない半幅の上限
  const node = Math.max(3, Math.sqrt(W*H)/1024), gw = Math.round(W/node), gh = Math.round(H/node), N = gw*gh, cx = W/gw, cy = H/gh;
  const FAR = 48, SOFT = 22;   // FAR: 帯の外側の距離を測る範囲、SOFT: ぼかす前に距離を切る値
  const rng = mulberry32(seed ^ 0x6b2d), fields = [], index = new Uint8Array(w*h);
  P.layers.forEach((L, li) => {
    // 三角格子の網目 (行の間隔は pitch の flat 倍。正三角形の 0.87 より小さくすると帯が横へ寝る)。点 (i, j) は折り返す前の番号で持ち、ずらす量だけを折り返した番号から引く
    const nx = Math.max(2, Math.round(W/L.pitch)), ny = 2*Math.max(1, Math.round(H/L.pitch/P.flat/2)), salt = seed ^ Math.imul(li+1, 0x3c71);
    const id = (i, j) => wrapI(j, ny)*nx + wrapI(i, nx);
    const pos = (i, j) => { const k = id(i, j); return [(i + (wrapI(j, 2) ? .75 : .25) + .7*(hash2(k, 1, salt)-.5))*W/nx, (j + .5 + .7*(hash2(k, 2, salt)-.5))*H/ny]; };
    const around = (i, j) => { const o = wrapI(j, 2) ? 0 : -1; return [[i+1, j], [i-1, j], [i+o, j-1], [i+o+1, j-1], [i+o, j+1], [i+o+1, j+1]]; };
    const used = new Map(), order = [], edges = [];   // used: 点 → その点から出る辺の向き。order は使った順
    const heading = (p, q) => Math.atan2(q[1]-p[1], q[0]-p[0]);
    const join = (a, b) => {
      const p = pos(...a), q = pos(...b);
      for(const [n, t, o] of [[a, heading(p, q), b], [b, heading(q, p), a]]){
        const k = id(...n);
        if(!used.has(k)){ used.set(k, {at: n, dirs: [], next: []}); order.push(used.get(k)); }
        used.get(k).dirs.push(t); used.get(k).next.push(id(...o));
      }
      edges.push({a, b, p, q});
      return Math.hypot(q[0]-p[0], q[1]-p[1]);
    };
    const wide = L.load, target = L.frac*W*H, most = target/(L.pitch*wide);   // most: 予算で引ける辺の数
    // 先に刷った帯までの距離 (負が内側)。over の枝は先端だけ載ってよい。tight は、狭い画面で置き場が無いときの緩和 (1 で空ける幅を半分にし、2 で帯に載るのを許す)
    const near = (x, y) => { let m = Infinity; for(const f of fields) m = Math.min(m, f[wrapI(Math.floor(y/cy), gh)*gw + wrapI(Math.floor(x/cx), gw)]); return m; };
    const open = (p, q, over, tight) => {
      for(let t=0;t<=8;t++) if(near(p[0] + (q[0]-p[0])*t/8, p[1] + (q[1]-p[1])*t/8) < (L.r[1] + (L.clear ?? 0))*(tight ? .5 : 1) && tight < 2 && !(over && t > 5)) return false;
      return true;
    };
    let area = 0, rest = 0, tree = 0, lead = 0, aim = 0, keep = false;   // keep: 取り消さない帯 (1 周する幹、伸ばし直している帯)。rest: 伸ばす残りの辺の数、tree: 伸ばしている帯の点の数、lead: 幹の残り、aim: 幹の向き
    const count = ([lo, hi]) => randInt(rng, lo, hi+1);
    // 幹 (trunk) より狭い画面では、幹が 1 周して同じ点へ戻る道を引く。端で切れた短い棒が残らず、並べると帯が続いて見える
    if(L.trunk && nx <= L.trunk[1]){
      // 右上・右下への半歩を同じ数だけ使うと、ちょうど 1 周する。同じ向きを続けやすくして、大きく蛇行させる
      // 上下に動く幅を網目の行数より小さく抑え、上下に並ぶ自分の帯とつながらないようにする (2 行なら横へまっすぐ)
      const k = Math.min(ny-2, Math.max(1, Math.round(nx*randRange(rng, .3, .7)))), left = [k, k, nx-k];
      let at = [randInt(rng, 0, nx), randInt(rng, 0, ny)], last = rng() < .5 ? 0 : 1;
      for(let s=k+nx;s>0;s--){
        if(!left[last] || rng() < .45){ const r = rng()*s; last = r < left[0] ? 0 : r < left[0]+left[1] ? 1 : 2; }
        left[last]--;
        const o = wrapI(at[1], 2) ? 1 : 0, to = last === 2 ? [at[0]+1, at[1]] : [at[0]+o, at[1] + (last ? 1 : -1)];
        area += join(at, to)*wide;
        at = to;
      }
      tree = order.length; rest = Math.max(1, count(L.size) - edges.length); keep = true;
    }
    // 枝を伸ばす。候補は、使った点の隣で、出発点とそのつながる先のほかに使った点と隣り合わないもの。
    // 幹の無い版は面積を満たすため、隣り合う点 1 つにつき 15% は見逃し、置き場が尽きてきたら (miss > 40) 60% まで緩める。帯から最も離れた候補を選ぶ
    for(let miss=0;area < target && miss < 300;){
      // 残りが帯 1 本ぶんに満たなければ、新しい帯を始めず、今ある帯のどれかを伸ばす (始めると、最後の 1 本だけ短い棒で終わる)
      if(rest <= 0 && order.length && target - area < L.size[0]*.6*L.pitch*wide){ rest = 1; tree = order.length; lead = 0; keep = true; }
      const fresh = rest <= 0, first = order.length - tree;   // 枝を出せるのは、いま伸ばしている帯の点だけ
      if(fresh){ lead = L.trunk ? count(L.trunk) : 0; aim = randRange(rng, .2, .9)*(rng() < .5 ? -1 : 1) + (rng() < .5 ? Math.PI : 0); }
      let best = null, far = -Infinity;
      for(let t=0;t<24;t++){
        const a = fresh ? [randInt(rng, 0, nx), randInt(rng, 0, ny)] : order[lead > 0 ? order.length-1 : randInt(rng, first, order.length)].at, from = used.get(id(...a));
        const b = around(...a)[randInt(rng, 0, 6)], over = rng() < (L.over ?? 0);
        if(fresh ? from || around(...a).some(n => used.has(id(...n))) : from.dirs.length > 2) continue;
        if(used.has(id(...b)) || around(...b).some(n => id(...n) !== id(...a) && used.has(id(...n)) && !from?.next.includes(id(...n)) && (L.trunk || rng() < (miss > 40 ? .4 : .85)))) continue;
        const p = pos(...a), q = pos(...b), d = heading(p, q);
        if(from?.dirs.some(v => Math.cos(v-d) > (lead > 0 ? -.2 : .55)) || !open(p, q, over && !fresh, miss > 250 ? 2 : miss > 200 ? 1 : 0)) continue;
        let gap = 2.5*L.pitch;
        for(let y=-4;y<=4;y++) for(let x=-3;x<=3;x++){
          const n = used.get(id(b[0]+x, b[1]+y));
          if(n && n !== from){ const z = pos(b[0]+x, b[1]+y); gap = Math.min(gap, Math.hypot(z[0]-q[0], z[1]-q[1])); }
        }
        gap += (lead > 0 ? Math.cos(d-aim)*1.5 : rng()*.8)*L.pitch;
        if(gap > far){ far = gap; best = {a, b, over}; }
      }
      if(!best){
        if(lead > 0 && !fresh){ lead = 0; continue; }   // 幹が行き止まりなら、そこからは枝にする
        // 伸びる先が無く短いまま止まった帯は、離れた棒に見えるので取り消して別の場所からやり直す
        if(!fresh && !keep && tree < 1 + Math.min(most, L.size[0]*(miss < 150 ? .6 : .4))) for(const {a, b, p, q} of edges.splice(1-tree)){
          for(const n of [a, b]) if(used.delete(id(...n))) order.pop();
          area -= Math.hypot(q[0]-p[0], q[1]-p[1])*wide;
        }
        miss++; rest = 0;
        continue;
      }
      if(fresh){ rest = count(L.size); tree = 1; keep = false; }
      area += join(best.a, best.b)*wide; rest--; tree++; lead--;
      aim += randRange(rng, -.5, .5);
    }
    // 辺を円の列にする。両端の太さは点ごとに決め、辺どうしでそろえる。行き止まりの先端は少し手前で止める
    const f = new Float32Array(N).fill(FAR);
    // 溜まり: 分かれ目と、帯の途中のところどころを pool の太さまで膨らませる
    const thick = (n) => { const k = id(...n), R = used.get(k).dirs.length > 2 || hash2(k, 4, salt) < L.pool[2] ? L.pool : L.r; return Math.min(fat, R[0] + (R[1]-R[0])*hash2(k, 3, salt)); };
    for(const {a, b, p, q} of edges){
      const len = Math.hypot(q[0]-p[0], q[1]-p[1]), ux = (q[0]-p[0])/len, uy = (q[1]-p[1])/len;
      const tip = (n) => used.get(id(...n)).dirs.length < 2, cutA = tip(a) ? randRange(rng, 0, .3) : 0, cutB = tip(b) ? randRange(rng, 0, .3) : 0;
      const pts = [], rad = [], m = Math.max(3, Math.round(len/48));
      for(let i=0;i<=m;i++){
        const t = cutA + (1-cutA-cutB)*i/m, off = i === 0 || i === m ? 0 : randRange(rng, -1, 1)*L.r[1]*.55;
        pts.push([p[0] + ux*len*t - uy*off, p[1] + uy*len*t + ux*off]);
        // 溜まりの隣は、太さを急に戻さない (戻すと数珠玉に見える)
        const side = i === 1 ? thick(a) : i === m-1 ? thick(b) : 0;
        rad.push(i === 0 ? thick(a)*(tip(a) ? randRange(rng, .5, .9) : 1) : i === m ? thick(b)*(tip(b) ? randRange(rng, .5, .9) : 1) : Math.max(side*.7, randRange(rng, L.r[0], L.r[1])));
      }
      let px = 1e9, py = 0;
      for(const [x, y, r] of inkLine(pts, rad, [])){
        if(Math.hypot(x-px, y-py) < r*.35) continue;   // 円の間隔。輪郭のくぼみは半径の 2% 以下で、下のぼかしで消える
        px = x; py = y;
        const R = r + FAR;
        for(let gy=Math.ceil((y-R)/cy-.5);gy<=(y+R)/cy-.5;gy++){
          const row = wrapI(gy, gh)*gw, dy = (gy+.5)*cy - y;
          for(let gx=Math.ceil((x-R)/cx-.5);gx<=(x+R)/cx-.5;gx++){
            const k = row + wrapI(gx, gw), dx = (gx+.5)*cx - x, v = r + f[k];
            if(v > 0 && dx*dx + dy*dy < v*v) f[k] = Math.sqrt(dx*dx + dy*dy) - r;
          }
        }
      }
    }
    if(!L.under) fields.push(f);
    // 入隅を丸め、縁を波打たせてから、面積が frac になるように輪郭を一律に動かす (動かす幅は fit まで)
    const cell = Math.max(1.01, P.round/node), clip = f.map(v => Math.max(-SOFT, Math.min(SOFT, v)));
    const g = wormBlur(wormBlur(clip, gw, gh, cell, true), gw, gh, cell, false);
    [1, 2.3].forEach((m, o) => {
      const kx = Math.max(2, Math.round(W*m/L.ripple[0])), ky = Math.max(2, Math.round(H*m/L.ripple[0])), noise = pgnoiseOf(kx, ky, salt ^ (0x91+o));
      for(let y=0;y<gh;y++) for(let x=0;x<gw;x++) g[y*gw+x] += noise((x+.5)/gw*kx, (y+.5)/gh*ky)*2*L.ripple[1]/m;
    });
    const cut = Math.max(-P.fit, Math.min(P.fit, quantile(g, L.frac)));
    for(let y=0;y<h;y++){
      const v = (y+.5)/h*gh - .5, y0 = Math.floor(v), fy = v-y0, r0 = wrapI(y0, gh)*gw, r1 = wrapI(y0+1, gh)*gw;
      for(let x=0;x<w;x++){
        const t = (x+.5)/w*gw - .5, x0 = Math.floor(t), fx = t-x0, c0 = wrapI(x0, gw), c1 = wrapI(x0+1, gw);
        if((g[r0+c0]*(1-fx) + g[r0+c1]*fx)*(1-fy) + (g[r1+c0]*(1-fx) + g[r1+c1]*fx)*fy < cut) index[y*w+x] = L.color;
      }
    }
    if(progress) progress((li+1)/P.layers.length*.9);
  });
  for(let p=0;p<8;p++) if(!cleanupFragments(index, w, h, P.minFrag*(w/W)**2, opt.tileable !== false, P.colors.length)) break;
  if(progress) progress(1);
  return {type:'branch', w, h, index};
}

/* ================= 葉の束 (genSheaf、南アフリカ警察 2nd パターン系) ================= */
// 図案そのものがペン画で、面・刃・1px の線・点描が 1 枚の版に同居する。実物の特徴と、それを担う仕組み:
//   - 緑は 1 株ずつの草の束。根元は幅広の葉が重なって塗り潰しになり、所々に葉の形の抜きが残り、先は細い刃と線にほどける
//     → 株ごとに向きと曲がりを 1 つだけ決め、葉・抜き・刃・線のすべてがそれに従う。1 本ずつ向きを振ると、ばらばらの草むらに見える
//   - 刃は両端とも針のように尖り、左右の縁が別々に膨らむ。平行な線の列ではない → 扇形に開き、長さと太さを大きく変える
//   - 赤茶は角の尖った破片。角の間の辺は内側へえぐれ、所々だけ丸く膨らむ → 頂点の間を弧で結んだ多角形
//   - 緑と赤茶は互いに避けず、重なりは独立した第 3 の色になる (重なりの面積が、2 版の面積比の積にほぼ等しい) → 版ごとに独立に置く
// genLayered の筆 (fang / sweep など) は円の列を格子の距離場で描くので、鋭い角が丸まり、格子の間隔より細い線が消える。
// ここでは輪郭を多角形のまま持ち、出力の画素で直接塗る。角も線も出力解像度のとおりに出る。
// 寸法はすべて du (参照布の 1px。scale 1 のキャンバス幅 = P.view)。配置と面積合わせは du の格子で行い、出力の画素数を見ない。
// 周期的にしか作らないので opt.tileable は参照しない。index は版のビット和 (1: 破片、2: 束、3: 両方の重なり)。
// P.shard / P.sheaf 共通: pitch 図形 1 個の升目の大きさ / frac 面積比
//   shard: r 中心から角までの半径 / corners 角の数 / long 縦横比 / dent 辺をえぐる深さ (辺の長さ比) / bulge 丸く膨らむ辺の割合 /
//     pair 2 つ目の片が角につながる確率 / horn 角が細長く伸びる確率
//   sheaf: spine 背骨の長さ / bend 背骨の曲がり (rad) / fan 葉と刃の開き (rad) / root 根元の葉 / slit 葉の形の抜き / blade 刃 / hair 細線
//     (それぞれ n 本数・len 長さ・w 最大の幅、rag は縁のちぎれ) / speck 点描 {n 群れの数, dots 1 群れの粒, size 群れの広がり, r 粒の半径}
export function genSheaf(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh } = refSize(w, h, opt), W = P.view*scale, H = W*rh/rw;
  const thin = previewPx(rw, rh)*W/rw;   // 基準の画面で 1px にあたる du。これより細い線は、本数を減らして太さを保つ
  const index = new Uint8Array(w*h);
  // 多角形を非ゼロ規則で塗る。はみ出した分は反対の端へ折り返す
  const fill = (map, mw, mh, pts, x, y, z, bit, cut) => {
    const kx = mw/W, ky = mh/H, n = pts.length;
    let lo = Infinity, hi = -Infinity;
    for(const p of pts){ const v = (y + p[1]*z)*ky; if(v < lo) lo = v; if(v > hi) hi = v; }
    const y0 = Math.ceil(lo-.5), rows = Math.ceil(hi-.5) - y0;
    if(rows <= 0) return;
    const hits = Array.from({length: rows}, () => []);
    for(let i=0;i<n;i++){
      const a = pts[i], b = pts[(i+1)%n], ay = (y + a[1]*z)*ky - .5, by = (y + b[1]*z)*ky - .5;
      if(ay === by) continue;
      const ax = (x + a[0]*z)*kx - .5, k = ((x + b[0]*z)*kx - .5 - ax)/(by-ay), dir = ay < by ? 1 : -1;
      for(let j=Math.ceil(Math.min(ay, by));j<Math.max(ay, by);j++) hits[j-y0].push([ax + (j-ay)*k, dir]);
    }
    for(let j=0;j<rows;j++){
      const row = wrapI(j+y0, mh)*mw, q = hits[j].sort((a, b) => a[0]-b[0]);
      for(let i=0, turn=0;i<q.length-1;i++){
        turn += q[i][1];
        if(turn) for(let v=Math.ceil(q[i][0]);v<q[i+1][0];v++){
          const k = row + wrapI(v, mw);
          if(cut) map[k] &= ~bit; else map[k] |= bit;
        }
      }
    }
  };
  // 刃: 緩く曲がる中心線の両側へ、別々に波打つ幅を足す。peak は最も太い所の位置で、両端は 0 まで細る
  const blade = (r, x, y, a, len, wide, turn, peak, rag=0) => {
    const m = rag ? 26 : 20, L = [], R = [], p = r()*6.28, q = r()*6.28, curl = randRange(r, -.25, .25);
    for(let i=0;i<=m;i++){
      const t = i/m, d = a + turn*t + curl*Math.sin(t*5 + p), v = t < peak ? Math.pow(t/peak, .65) : Math.pow((1-t)/(1-peak), .85);
      const nx = -Math.sin(d), ny = Math.cos(d), s = wide/2*v;   // 三角関数がこの手法の計算時間の大半なので、下で使い回す
      const l = s*(1 + .3*Math.sin(p + t*8) + (rag && r() < .16 ? randRange(r, -.5, 1)*rag : 0)), k = s*(1 + .3*Math.sin(q + t*9) + (rag && r() < .16 ? randRange(r, -.5, 1)*rag : 0));
      L.push([x + nx*l, y + ny*l]); R.push([x - nx*k, y - ny*k]);
      x += ny*len/m; y -= nx*len/m;
    }
    return L.concat(R.reverse());
  };
  const count = (r, [a, b]) => a + Math.floor(r()*(b-a+1));
  const shard = (r, S) => {
    const ops = [], size = randRange(r, S.r[0], S.r[1]);
    // 角を持つ片 1 つ。o は片の中心、a0 は長い向き
    const chip = (ox, oy, a0, size, n) => {
      const long = Math.sqrt(randRange(r, S.long[0], S.long[1])), c = Math.cos(a0), s = Math.sin(a0), v = [], out = [];
      for(let i=0;i<n;i++){
        const a = (i + randRange(r, -.32, .32))*Math.PI*2/n, R = size*randRange(r, .55, 1.3), px = Math.cos(a)*R*long, py = Math.sin(a)*R/long;
        v.push([ox + px*c - py*s, oy + px*s + py*c]);
      }
      for(let i=0;i<n;i++){
        const p = v[i], q = v[(i+1)%n], dx = q[0]-p[0], dy = q[1]-p[1];
        const d = r() < S.bulge ? -randRange(r, .15, .4) : randRange(r, S.dent[0], S.dent[1]), k = randRange(r, .25, .75);   // 正でえぐれ、負で膨らむ
        const cx = p[0] + dx*k - dy*d*2, cy = p[1] + dy*k + dx*d*2, wob = randRange(r, -.05, .05), f = randRange(r, 6, 13);
        for(let j=0;j<16;j++){
          const t = j/16, o = wob*Math.sin(t*f)*(1-t)*t*4;
          out.push([p[0]*(1-t)*(1-t) + 2*cx*t*(1-t) + q[0]*t*t - dy*o, p[1]*(1-t)*(1-t) + 2*cy*t*(1-t) + q[1]*t*t + dx*o]);
        }
      }
      ops.push({pts: out});
      return v;
    };
    const a0 = r()*Math.PI*2, v = chip(0, 0, a0, size, count(r, S.corners));
    if(r() < S.pair){   // 2 つ目の片を角へつなぐ。首のくびれた、手足のある塊になる
      const p = v[(r()*v.length)|0];
      chip(p[0]*.95, p[1]*.95, a0 + randRange(r, .6, 1.8), size*randRange(r, .45, .75), 5);
    }
    if(r() < S.horn){
      const p = v[(r()*v.length)|0], a = Math.atan2(p[1], p[0]);
      ops.push({pts: blade(r, p[0]*.6, p[1]*.6, a + randRange(r, -.3, .3), size*randRange(r, 1.1, 1.9), size*randRange(r, .2, .36), randRange(r, -1.8, 1.8), .2)});
    }
    return ops;
  };
  // solid: 面積合わせに使う面だけを作り、乱数列の末尾にある細線と点描を省く
  const sheaf = (r, S, solid) => {
    const ops = [], a = r()*Math.PI*2, bend = (r() < .5 ? -1 : 1)*randRange(r, S.bend[0], S.bend[1]), g = randRange(r, .75, 1.2), len = randRange(r, S.spine[0], S.spine[1])*g;
    // 株の背骨: 曲率 bend の弧。u は葉先へ向かう位置 (0..1 が背骨、1 より先は葉先)、v は横へのずれ (du)
    const at = (u, v) => {
      const d = a + bend*(u-.5), q = Math.abs(bend) < .05 ? null : len/bend;
      const x = q ? q*(Math.sin(d) - Math.sin(a)) : Math.cos(a)*len*(u-.5), y = q ? q*(Math.cos(a) - Math.cos(d)) : Math.sin(a)*len*(u-.5);
      return [x - Math.sin(d)*v, y + Math.cos(d)*v, d];
    };
    // tilt は背骨からの開き。同じ側の葉は同じ側へ開くので、向きが揃ったまま扇になる
    const put = (K, u, v, tilt, turn, peak, extra) => {
      const [x, y, d] = at(u, v*g), f = r();
      ops.push({pts: blade(r, x, y, d + tilt, randRange(r, K.len[0], K.len[1])*g, (K.w[0] + (K.w[1]-K.w[0])*f*f)*(extra?.hair ? 1 : g), turn, peak, K.rag), ...extra});
    };
    const side = r() < .5 ? -1 : 1;
    // 根元: 背骨の左右から交互に出る幅広の葉。重なって塗り潰しになり、葉先だけが縁から尖って出る
    for(let n=count(r, S.root.n), k=0;k<n;k++){
      const e = k%2 ? 1 : -1;
      put(S.root, (k + r())/n*.95 - .25, e*randRange(r, 2, 14), e*randRange(r, .05, S.fan*.8), bend*.4 + randRange(r, -.4, .4), randRange(r, .35, .55));
    }
    for(let n=count(r, S.blade.n), k=0;k<n;k++){
      const v = (k + randRange(r, .1, .9))/n*2 - 1;
      put(S.blade, randRange(r, .45, 1.05), v*24, v*S.fan + randRange(r, -.12, .12), bend*randRange(r, .5, 1.5) + randRange(r, -.3, .3), randRange(r, .2, .5));
    }
    for(let k=count(r, S.slit.n);k>0;k--) put(S.slit, randRange(r, 0, 1.1), randRange(r, -30, 30), randRange(r, -.35, .35), bend*.5, randRange(r, .3, .7), {cut: true});
    if(solid) return ops;
    // 細線: 片側に並ぶ、肋骨のような弧の列
    for(let n=count(r, S.hair.n), k=0, u0=randRange(r, -.1, .5), v0=randRange(r, 14, 40), t0=randRange(r, .2, .9);k<n;k++)
      put(S.hair, u0 + randRange(r, -.12, .3), side*(v0 + k*randRange(r, 6, 10)), side*t0 + randRange(r, -.12, .12), bend + randRange(r, -.2, .2), .4, {hair: true, keep: r()});
    const dots = [];
    for(let k=count(r, S.speck.n);k>0;k--){
      const [x, y, d] = at(randRange(r, -.1, 1.2), (r() < .7 ? side : -side)*randRange(r, 25, 65)), c = Math.cos(d), s = Math.sin(d), z = randRange(r, S.speck.size[0], S.speck.size[1]);
      for(let i=count(r, S.speck.dots);i>0;i--){
        const q = z*Math.sqrt(-Math.log(1 - r()*.95)), b = r()*6.28;
        dots.push([x + c*Math.cos(b)*q*1.35 - s*Math.sin(b)*q*.8, y + s*Math.cos(b)*q*1.35 + c*Math.sin(b)*q*.8, randRange(r, S.speck.r[0], S.speck.r[1]), r()]);
      }
    }
    ops.dots = dots;
    return ops;
  };
  // 細線の幅は基準の画面の 1.5px、点描の直径は 1.24px を下限にする。それより細いものは残りを下限まで太らせ、
  // その分だけ (細線は幅の比、点描は面積の比で) 数を減らす
  const draw = (map, mw, mh, ops, x, y, z, bit, fine) => {
    for(const o of ops) if(!o.hair) fill(map, mw, mh, o.pts, x, y, z, bit, o.cut);
    if(!fine) return;
    for(const o of ops) if(o.hair){
      const m = o.pts.length/2, mid = Math.round(m*.4), a = o.pts[mid], b = o.pts[2*m-1-mid], d = Math.hypot(a[0]-b[0], a[1]-b[1])*z, need = thin*1.5;
      if(o.keep > d/need) continue;
      const k = Math.max(1, need/d);
      fill(map, mw, mh, o.pts.map((p, i) => { const q = o.pts[2*m-1-i], cx = (p[0]+q[0])/2, cy = (p[1]+q[1])/2; return [cx + (p[0]-cx)*k, cy + (p[1]-cy)*k]; }), x, y, z, bit);
    }
    for(const [dx, dy, R, keep] of ops.dots ?? []){
      const need = thin*.62, r = Math.max(R, need);
      if(keep > (R/r)**2) continue;
      fill(map, mw, mh, [0, 1, 2, 3, 4, 5, 6, 7].map(i => [Math.cos(i*Math.PI/4)*r, Math.sin(i*Math.PI/4)*r]), x + dx*z, y + dy*z, 1, bit);
    }
  };
  const step = Math.max(2.5, Math.sqrt(W*H)/1000), gw = Math.max(8, Math.round(W/step)), gh = Math.max(8, Math.round(H/step));
  [[P.shard, shard, 1], [P.sheaf, sheaf, 2]].forEach(([S, make, bit], li) => {
    // 升目が多いとき (keep でないとき) は輪郭を保持せず、位置と乱数の開始点だけを残して、描くたびに作り直す。縦長の高スケールでは
    // 図形が数万個になり、全頂点を持つと 2GB 近くになる。一部だけ保持する案は、回収が遅れて最大使用量がほとんど減らない。
    // mulberry32 の状態は 1 回引くごとに一定の数だけ進むので、引いた回数から途中の状態を作れる
    const salt = seed ^ (0x5e1f + li*0x2d3b), draws = mulberry32(salt), from = c => mulberry32((salt + Math.imul(c, 0x6D2B79F5)) | 0);
    let calls = 0;
    const rng = () => { calls++; return draws(); }, nx = Math.max(1, Math.round(W/S.pitch)), ny = Math.max(1, Math.round(H/S.pitch)), n = nx*ny, keep = n <= 2500;
    const order = Array.from({length: n}, (_, i) => i), map = new Uint8Array(gw*gh), put = [], target = S.frac*gw*gh;
    const area = m => { let on = 0; for(let i=0;i<m.length;i++) if(m[i]) on++; return on; };
    for(let i=n-1;i>0;i--){ const j = (rng()*(i+1))|0; [order[i], order[j]] = [order[j], order[i]]; }
    // 升目を 1 巡して足りなければ、半升ずらして置き足す。面積は 1 巡に 32 回ほど測る
    const every = Math.max(1, Math.floor(n/32));
    for(let k=0;k<n*3;k++){
      const i = order[k%n], o = (k/n|0)*.5, x = (i%nx + .5 + o + randRange(rng, -.4, .4))*W/nx, y = ((i/nx|0) + .5 + o + randRange(rng, -.4, .4))*H/ny;
      const start = calls, ops = make(rng, S);
      put.push([start, x, y, keep ? ops : null]);
      draw(map, gw, gh, ops, x, y, 1, bit);
      if(k%every === 0 && area(map) >= target) break;
    }
    // 残りの差は全体の拡大縮小で合わせる。輪郭を太らせると、角と線の先が鈍る
    let z = 1;
    for(let t=0;t<4;t++){
      const prev = z;
      z = Math.max(.45, Math.min(1.35, z*Math.sqrt(target/Math.max(1, area(map)))));
      if(z === prev || t === 3) break;   // 大きさが動かないときと、もう測らない最後の回は描き直さない
      map.fill(0);
      for(const [c, x, y, ops] of put) draw(map, gw, gh, ops ?? make(from(c), S, true), x, y, z, bit);
    }
    for(const [c, x, y, ops] of put) draw(index, w, h, ops ?? make(from(c), S), x, y, z, bit, true);
    if(progress) progress((li+1)*.45);
  });
  if(progress) progress(1);
  return {type:'sheaf', w, h, index};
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

/* ================= 重なる葉片 (genFlakes、A-TACS 系) ================= */
// 四角い画素の代わりに、不定形の小片で濃淡を作る商用迷彩。参照画像で見える特徴と、それを担う仕組み:
//   - 図案はどこを拡大しても、縁のぎざついた小片が重なったもの。平塗りの所が無い
//     → 縁を角張らせた星形の片を、大きい順に、順番をばらして重ねる (後の片が前の片を隠す)
//   - 片 1 枚の中は 1 色で、隣の片と少しだけ明るさが違う → 片の中心で濃淡の場を読み、片ごとの乱数を足して段に落とす
//   - 明るい面は、片側が急に暗くなって終わり、反対側はなだらかに暗くなる → 低周波の場をのこぎり波に通して足す (cliff)。
//     全面に掛けると段差が等高線のようにつながって別の柄に見えるので、別の場で所々だけに効かせる
//   - 中くらいの明るさの所だけに、緑みのある片が群れる → 別の場 (tint) で色を差し替える
// 寸法は参照画像の px (scale 1 のキャンバス幅 = P.view)。片の配置と段の境は基準寸法 (refSize) から決め、画素を塗る所だけが
// 出力の画素数を見る。周期的にしか作らないので opt.tileable は見ない。片の数が画素数によらないので opt.baseMax も見ない。
//   fields [[波長, 強さ], ...] 濃淡の場。warp [波長, ずれ] 場の歪み。cliff {cell, k, amp} のこぎり波にする場の波長・山の数・強さ
//   flakes [{r: [最小, 最大], pitch 間隔 (最大半径比), p 置く確率, speck 片ごとの乱数の強さ}] 大きい順
//   steps 暗い順の各色の面積、tint {color, area, from, to, cell} 段 from..to のうち area だけをこの色に差し替える
export function genFlakes(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh } = refSize(w, h, opt);
  const W = Math.max(P.view*scale, P.least*Math.max(1, rw/rh)), H = W*rh/rw, u = w/W;
  // 片の半径はプレビューで 1.3px を下回らせない。それより細かいと砂目になり、片の数だけが増える
  const thin = 1.3*previewPx(rw, rh)*W/rw;
  const noise = (cell, salt) => {
    const nx = Math.max(2, Math.round(W/cell)), ny = Math.max(2, Math.round(H/cell)), at = pgnoiseOf(nx, ny, seed ^ salt);
    return (x, y) => at(x/W*nx, y/H*ny);
  };
  const wx = noise(P.warp[0], 0x5a1), wy = noise(P.warp[0], 0x5a2), soft = P.fields.map(([cell, amp], o) => ({amp, f: noise(cell, 0x5b0 + o*17)}));
  const cliff = noise(P.cliff.cell, 0x5c1), gate = noise(P.cliff.cell*.8, 0x5c2), green = noise(P.tint.cell, 0x5d1), green2 = noise(P.tint.cell*.35, 0x5d2);
  const tone = (x, y) => {
    const X = x + P.warp[1]*wx(x, y), Y = y + P.warp[1]*wy(x, y);
    let v = 0;
    for(const q of soft) v += q.amp*q.f(X, Y);
    const t = cliff(X, Y)*P.cliff.k + 100;
    return v + P.cliff.amp*sstep(-.12, .3, gate(X, Y))*(t - Math.floor(t) - .5);
  };
  const hue = (x, y) => green(x, y) + .6*green2(x, y);
  const gauss = (i, j, salt) => Math.sqrt(-2*Math.log(1 - hash2(i, j, seed ^ salt)*.9999))*Math.cos(2*Math.PI*hash2(i, j, seed ^ (salt+1)));

  // 段の境: 片の乱数を足した値の分位点で決める。差し替える分だけ、from..to の段を先に広げておく
  const M = 96, T = P.tint, mid = P.steps.reduce((a, s, i) => a + (i >= T.from && i <= T.to ? s : 0), 0), grow = (mid + T.area)/mid, spread = P.flakes[0].speck;
  const val = new Float32Array(M*M), hv = new Float32Array(M*M);
  for(let j=0;j<M;j++) for(let i=0;i<M;i++){
    const x = (i + hash2(i, j, 5))/M*W, y = (j + hash2(i, j, 6))/M*H;
    val[j*M+i] = tone(x, y) + spread*gauss(i, j, 0x71); hv[j*M+i] = hue(x, y);
  }
  let acc = 0;
  const cuts = P.steps.slice(0, -1).map((s, i) => quantile(val, acc += s*(i >= T.from && i <= T.to ? grow : 1)));
  const step = v => { let k = 0; while(k < cuts.length && v > cuts[k]) k++; return k; };
  const inMid = hv.filter((_, i) => { const k = step(val[i]); return k >= T.from && k <= T.to; });
  const hueCut = quantile(inMid.length ? inMid : hv, 1 - T.area/(mid + T.area));
  const colorAt = (x, y, dv, dh) => {
    const k = step(tone(x, y) + dv);
    return k >= T.from && k <= T.to && hue(x, y) + dh > hueCut ? T.color : k < T.color ? k : k + 1;
  };
  if(progress) progress(.1);

  const out = new Uint8Array(w*h), K = 20, rad = new Float32Array(K+1);
  // 片 1 枚。縁は K 個の方向の半径を直線でつなぐ。角度の代わりに、単調に増える安い値 (菱形の周に沿った位置) を使う
  const stamp = (cx, cy, R, c, i, j, salt) => {
    for(let k=0;k<K;k++) rad[k] = R*(k%2 ? .5 + .35*hash2(i*K+k, j, seed ^ salt) : .72 + .5*hash2(i*K+k, j, seed ^ salt));
    rad[K] = rad[0];
    const X = cx*u, Y = cy*u, B = R*1.22*u, x1 = Math.floor(X+B), y1 = Math.floor(Y+B);
    for(let y=Math.ceil(Y-B);y<=y1;y++){
      const dy = (y+.5-Y)/u, row = wrapI(y, h)*w;
      for(let x=Math.ceil(X-B);x<=x1;x++){
        const dx = (x+.5-X)/u, s = Math.abs(dx) + Math.abs(dy);
        if(s === 0){ out[row + wrapI(x, w)] = c; continue; }
        const q = dx/s, t = (dy >= 0 ? 1 - q : 3 + q)*K/4, a = Math.min(K-1, t|0), lim = rad[a] + (rad[a+1]-rad[a])*(t-a);
        if(dx*dx + dy*dy <= lim*lim) out[row + wrapI(x, w)] = c;
      }
    }
  };
  P.flakes.forEach((F, li) => {
    const r1 = Math.max(F.r[1], thin*1.6), r0 = Math.max(F.r[0], thin), pitch = r1*F.pitch, nx = Math.max(2, Math.round(W/pitch)), ny = Math.max(2, Math.round(H/pitch));
    const order = Uint32Array.from({length: nx*ny}, (_, k) => k), rng = mulberry32((seed ^ (0x6f1 + li*0x35)) >>> 0), salt = 0x801 + li*0x41;
    for(let k=order.length-1;k>0;k--){ const q = Math.floor(rng()*(k+1)), v = order[k]; order[k] = order[q]; order[q] = v; }
    for(const k of order){
      const i = k%nx, j = (k/nx)|0;
      if(hash2(i, j, seed ^ (salt+2)) >= F.p) continue;
      const x = (i + .5 + .9*(hash2(i, j, seed ^ (salt+3)) - .5))*W/nx, y = (j + .5 + .9*(hash2(i, j, seed ^ (salt+4)) - .5))*H/ny;
      const R = r0 + (r1-r0)*hash2(i, j, seed ^ (salt+5));
      stamp(x, y, R, colorAt(x, y, F.speck*gauss(i, j, salt+6), T.speck*gauss(i, j, salt+8)), i, j, salt+9);
    }
    if(progress) progress(.1 + .85*(li+1)/P.flakes.length);
  });
  cleanupFragments(out, w, h, P.minFrag*u*u, true, P.colors.length);
  if(progress) progress(1);
  return {type:'flakes', w, h, index: out};
}

/* ================= 引き伸ばした網目 (genScales、クリプテック系) ================= */
// ピントの外れた地に、爬虫類の鱗のような網目を重ねる商用迷彩。参照画像で見える特徴と、それを担う仕組み:
//   - 地は、焦げ茶・オリーブ・カーキ・白が、輪郭を持たずに溶け合う → 1 つの濃淡の場を、暗い順に並べた色の間で滑らかに読む。
//     色ごとに面を重ねる (genLayered) と、3 色が接する所に縁が出て平塗りに見える。2 色の中間は blendIndex で表す
//   - 網目はいくつかの群れに分かれ、群れの中心は細かい六角形、外側ほど放射方向に長く大きい
//     → 少し乱した六角格子を、中心からの距離 q を a·ln(1 + q/a) へ縮めた座標で引く。大きさが途切れずに変わる
//   - 線は黒い所と淡い所がある。区画の一部だけが数個ずつ固まって塗りつぶされる → 群れより大きい場と、細かい場で選ぶ
// 寸法は du (512px・scale 1.0 で 1024 du 四方)。群れの数と配置は基準寸法 (refSize) で決める。周期的にしか作らないので opt.tileable は見ない。
//   fog {chain: 暗い順の色, share: 各色の割合, fields: [[波長, 強さ], ...]}
//   mesh.cell 中心の区画の間隔、grow 上の a (小さいほど外側が早く大きくなる)、R [最小, 最大] 群れの半径、gap 群れの間隔、jitter 格子の乱れ、
//     line 線の半幅、holes 網目が途切れるむらの強さ、dark / light 線の色、lean 淡い線を使う所の少なさ、
//     fill [{color, over}] 塗りつぶす区画 (over が大きいほど少ない)、glow {color, reach, step} 中心寄りの区画の中を明るくする
export function genScales(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh } = refSize(w, h, opt), n = P.colors.length;
  const W = 1024*scale, H = W*rh/rw, u = w/W, fine = previewPx(rw, rh)*W/rw;   // fine: プレビューの 1 画素の長さ (du)
  const solid = Uint8Array.from({length: 256}, (_, i) => i);   // 中間の index → 重い側の色
  for(let a=0;a<n;a++) for(let b=a+1;b<n;b++) for(let s=1;s<=BLEND_STEPS;s++) solid[blendIndex(n, a, b, s)] = s*2 > BLEND_STEPS ? b : a;
  const mix = (a, b, t) => {   // a の上に b を t だけ重ねた index
    const s = Math.floor(t*(BLEND_STEPS+1) + .5);
    return a === b || s <= 0 ? a : s > BLEND_STEPS ? b : a < b ? blendIndex(n, a, b, s) : blendIndex(n, b, a, BLEND_STEPS+1-s);
  };
  const noise = (cell, salt) => {
    const nx = Math.max(2, Math.round(W/cell)), ny = Math.max(2, Math.round(H/cell)), at = pgnoiseOf(nx, ny, seed ^ salt);
    return (x, y) => at(wrapI(x, W)/W*nx, wrapI(y, H)/H*ny);
  };

  /* --- 地: 濃淡の場の分位点に、暗い順の色の中心を置く --- */
  const F = P.fog, soft = F.fields.map(([cell, amp], i) => ({ amp, f: noise(cell, 0xd01 + i*13) })), fog = (x, y) => soft.reduce((s, q) => s + q.amp*q.f(x, y), 0);
  const M = 96, val = Float32Array.from({length: M*M}, (_, k) => fog((k%M + hash2(k%M, k/M|0, 5))/M*W, ((k/M|0) + hash2(k%M, k/M|0, 6))/M*H));
  let acc = 0;
  const mids = F.share.map(s => { const v = quantile(val, acc + s/2); acc += s; return v; }), bn = blueNoise(), out = new Uint8Array(w*h);
  // 場は滑らかなので、最大 4 画素おきに読んで間を補う。間隔は 5 du まで。それより粗いと、高い倍率でプレビューと書き出しの地が別の絵になる
  const G = Math.max(1, Math.min(4, Math.floor(5*u))), cw = Math.ceil(w/G)+1, ch = Math.ceil(h/G)+1, grid = new Float32Array(cw*ch);
  for(let j=0;j<ch;j++) for(let i=0;i<cw;i++) grid[j*cw+i] = fog(i*G/u, j*G/u);
  for(let y=0;y<h;y++){
    const j = (y/G)|0, b = y/G-j;
    for(let x=0;x<w;x++){
      const i = (x/G)|0, a = x/G-i, k = j*cw+i, v = (grid[k]*(1-a) + grid[k+1]*a)*(1-b) + (grid[k+cw]*(1-a) + grid[k+cw+1]*a)*b;
      let c = 0;
      while(c < mids.length && v > mids[c]) c++;
      out[y*w+x] = c === 0 ? F.chain[0] : c === mids.length ? F.chain[c-1]
        : mix(F.chain[c-1], F.chain[c], (v-mids[c-1])/(mids[c]-mids[c-1]) + (bn[(y&63)*64 + (x&63)] - .5)/(BLEND_STEPS+1));
    }
  }
  if(progress) progress(.35);

  /* --- 網目 --- */
  const Q = P.mesh, S = Q.cell, row = S*Math.sqrt(3)/2, a = Q.grow, half = Math.max(Q.line, .55*fine);
  const hole = noise(190, 0xe11), hole2 = noise(80, 0xe12), tone = noise(300, 0xe13), lump = Q.fill.map((_, i) => noise(105, 0xe21 + i));
  const gx = Math.max(1, Math.round(W/Q.gap)), gy = Math.max(1, Math.round(H/Q.gap)), cells = new Map();
  const groups = Array.from({length: gx*gy}, (_, id) => {
    const r = mulberry32((seed ^ (0xe31 + id*0x9e5)) >>> 0);
    return { ox: (id%gx + randRange(r, .2, .8))*W/gx, oy: ((id/gx|0) + randRange(r, .2, .8))*H/gy, R: randRange(r, Q.R[0], Q.R[1]), spin: r()*Math.PI*2 };
  });
  groups.forEach(({ox, oy, R, spin}, id) => {
    const cs = Math.cos(spin), sn = Math.sin(spin), far = R*1.3;
    // 1 画素は、半径に対する距離が最も近い群れだけが描く。割り込んできうる群れを先に絞る
    const rival = groups.filter((q, k) => k !== id && Math.hypot(wrapD(q.ox-ox, W), wrapD(q.oy-oy, H)) < far + q.R*1.3);
    cells.clear();
    // 区画 (c, d) の中心と、そこでの網目の濃さ・塗り。引き伸ばした先の位置で決める
    const cell = (c, d) => {
      const key = (c+512)*1024 + d+512, got = cells.get(key);
      if(got) return got;
      const X = (c + (d&1)*.5 + Q.jitter*(hash2(c, d, seed ^ (0xe41+id*7)) - .5))*S, Y = d*row + Q.jitter*(hash2(c, d, seed ^ (0xe42+id*7)) - .5)*S;
      const L = Math.hypot(X, Y), q = a*(Math.exp(L/a)-1), k = L > 0 ? q/L : 1, x = ox + (X*cs - Y*sn)*k, y = oy + (X*sn + Y*cs)*k;
      // 区画がプレビューで 4px を割る所は、線で塗りつぶされるので描かない。1 画素が 7 du を超える倍率では、端の大きな区画だけが
      // 切れ端として散らばるので、網目そのものを描かない
      const on = Math.min(1 - q/R + Q.holes*(hole(x, y) + .5*hole2(x, y)), (S*(1 + .5*q/a)/fine - 4)*.4, 9*(1 - fine/7)), fill = on < .12 ? -1 : Q.fill.findIndex((f, m) => lump[m](x, y) > f.over);
      const v = {X, Y, q, on, tone: tone(x, y), fill: fill < 0 ? -1 : Q.fill[fill].color};
      cells.set(key, v);
      return v;
    };
    // 群れが布より大きいときは、中心から半周までに限り、自分自身と重ねない
    const hx = Math.min(far, W/2), hy = Math.min(far, H/2), x1 = Math.ceil((ox+hx)*u-.5), y1 = Math.ceil((oy+hy)*u-.5);
    for(let py=Math.ceil((oy-hy)*u-.5);py<y1;py++) for(let px=Math.ceil((ox-hx)*u-.5);px<x1;px++){
      const dx = (px+.5)/u - ox, dy = (py+.5)/u - oy, q = Math.hypot(dx, dy);
      if(q > far) continue;
      let next = 1e9;
      for(const v of rival){ const ex = wrapD(ox+dx-v.ox, W), ey = wrapD(oy+dy-v.oy, H), e = (ex*ex + ey*ey)/(v.R*v.R); if(e < next) next = e; }
      // 自分自身の周期像 (布の反対側から回り込む同じ群れ) とも競わせる。布が群れより小さいとき、半周の所で網目が直線に断ち切られるのを防ぐ
      const lead = Math.min(Math.sqrt(next), Math.hypot(W-Math.abs(dx), dy)/R, Math.hypot(dx, H-Math.abs(dy))/R) - q/R;
      if(lead <= 0) continue;
      const g = a*Math.log(1 + q/a), k = q > 0 ? g/q : 1, X = (dx*cs + dy*sn)*k, Y = (-dx*sn + dy*cs)*k, d0 = Math.round(Y/row);
      let A = null, B = null, da = Infinity, db = Infinity;
      for(let d=d0-1;d<=d0+1;d++){
        const c0 = Math.round(X/S - (d&1)*.5);
        for(let c=c0-1;c<=c0+1;c++){
          const v = cell(c, d), D = (v.X-X)**2 + (v.Y-Y)**2;
          if(D < da){ B = A; db = da; A = v; da = D; } else if(D < db){ B = v; db = D; }
        }
      }
      const on = Math.max(A.on, B.on), to = wrapI(py, h)*w + wrapI(px, w);
      if(on <= 0) continue;
      // 境までの距離を、引き伸ばした後の長さに直す。放射方向は 1 + q/a 倍、円周方向は q/g 倍に伸びている
      const nx = B.X-A.X, ny = B.Y-A.Y, nl = Math.hypot(nx, ny), gl = Math.max(1e-6, Math.hypot(X, Y)), nr = (nx*X + ny*Y)/(nl*gl), nt = Math.sqrt(Math.max(0, 1-nr*nr));
      const dist = (db-da)/(2*nl) / Math.hypot(nr/(1 + q/a), nt*k), wide = half*Math.min(1, .4 + on*2)*(1 + Math.min(.7, q/R*.7));
      let o = out[to];
      if(A.fill >= 0) o = mix(solid[o], A.fill, Math.min(1, Math.max(0, (dist - wide*1.2)*u + .5), lead*9));
      else if(A.on > .1){
        const t = Q.glow.step*(1 - A.q/(R*Q.glow.reach))*Math.min(1, lead*9);
        if(t > .1) o = mix(solid[o], Q.glow.color, t);
      }
      const al = Math.min(1, Math.max(0, (wide-dist)*u + .5))*Math.min(1, on*6, lead*9);   // 隣の群れとの境では、線が切れ端にならないように薄くして消す
      if(al > .08) o = mix(solid[o], A.tone + B.tone > 2*Q.lean ? Q.light : Q.dark, al);
      out[to] = o;
    }
    if(progress) progress(.35 + .64*(id+1)/groups.length);
  });
  if(progress) progress(1);
  return {type:'scales', w, h, index: out};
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

/* ================= 弾ける斑 (genBurst、Bundeswehr Schneetarn 系) ================= */
// 雪上迷彩に多い「白地に、縁が粒に崩れる大きな斑がぽつぽつとある」図案。参照画像で見える特徴と、それを担う仕組み:
//   - 斑は互いに離れ、地が大半を占める → 斑の数を面積から決め、トーラス上で互いに離して置く
//   - 斑は数個の芯が不揃いにつながった形 → 芯 (lobe) を枝分かれに継ぎ足し、いちばん濃い芯の値を採る
//   - 芯は塗りつぶしで、外側は濃さを保ったまま粒に崩れ、ある所で急に途切れる → 芯の縁から測った距離の折れ線 (profile) を濃さにする
//   - 粒は芯から外へ向かう細い筋に並び、筋の先が輪郭から突き出す → 芯の外周に沿った乱数で、濃さと届く距離を変える (streak)。
//     濃い芯を 1 つだけ選ぶので、芯と芯の境で筋の向きが切り替わる所も実物と同じになる
//   - 粒は大きさがそろい、固まりすぎない → 格子点ごとに濃さとしきい値を比べる。しきい値はブルーノイズを主にする
// プリセットの指定:
//   view 参照の幅 / area 塗る面積の割合 / per 斑 1 個あたりの面積 / grain 粒の間隔 / jitter 粒の位置の揺れ (間隔の倍数)
//   rough しきい値に混ぜる白色ノイズ。大きいほど粒がつながって固まる
//   lobes {n 芯の数, r 芯の半径, step 芯の間隔, link 芯どうしを帯でつなぐ確率} / fringe 粒の届く距離
//   profile [[芯の縁からの距離 (fringe の倍数), 濃さ], ...]
//   streak {gap 筋の間隔, tuft 筋の束の間隔, amp 濃さの差, len 届く距離の差, core 芯の縁の凹凸}。無ければ筋の無い雲になる
//   lobes.lean 芯を継ぐ向きを、斑ごとに決めた 1 本の軸からこの角度 (ラジアン) までに抑える。小さいほど細長い斑になる
//   clump [[むらの差し渡し, 強さ], ...] しきい値をブルーノイズの代わりに、粗さの違うノイズの和にする。粒が不揃いな大きさの
//     飛沫に固まり、斑の中にも濃い所と薄い所ができる。rough はその和に混ぜる白色ノイズの強さになる
//   pale [割合, 濃さの上限] この割合の斑には濃い芯を作らない
//   sizes [最小, 最大] 斑ごとの大きさの倍率。省略すると揃える (面積合わせで全体の倍率は別に決まる)
//   rim 塗った所を縁・内側・粒の 3 色に分ける (pixel のときだけ)。{color, width 縁の厚み, share 縁の色が塗った所に占める割合,
//     noise 内側に縁の色が食い込むむら (clump と同じ形), speck {color, share, noise} 内側に散る粒}
//   pixel 粒を縦横に揃った正方形にする。正方形の格子 (grid) を返すので SVG でも書き出せる。jitter は使わない
// 寸法はすべて参照画像の px (scale 1 のキャンバス幅 = P.view)。斑の配置・面積合わせ・粒の格子は基準寸法 (refSize) から決め、
// 画素を塗る所だけが出力の画素数を見る。周期的にしか作らないため opt.tileable は見ない。計算量が画素数に線形なので opt.baseMax も見ない。
export function genBurst(w, h, seed, scale, P, opt={}){
  const progress = typeof opt.progress === 'function' ? opt.progress : null;
  const { rw, rh } = refSize(w, h, opt);
  const W = P.view*scale, H = W*rh/rw, TAU = Math.PI*2;
  const pixel = !!P.pixel, streak = P.streak ?? {gap: 1e9, tuft: 1e9, amp: 0, len: 0, core: 0};
  // 粒はプレビューで 1.5px を下回らせない (それより細かいと灰色に潰れる)。間隔だけを広げ、濃さは変えない。
  // 正方形は 2.5px を下限にする (1px と 2px の辺が混ざると、大きさのそろった正方形に見えない)
  const grain = Math.max(P.grain, (pixel ? 2.5 : 1.5)*previewPx(rw, rh)*W/rw);
  const nx = Math.max(3, Math.round(W/grain)), ny = Math.max(3, Math.round(H/grain));
  const rng = mulberry32(seed ^ 0x6b57);

  // 斑の置き場所: 候補のうち、置いた斑から最も遠いものを採る。細長いキャンバスでは長辺に沿って数を増やし、1 つの斑が短辺を巻かないようにする。
  // ただし長辺に並ぶ斑の数の 2 倍までにする。scale が小さいと面積も狭く、縦横比だけで増やすと、斑を縮めきれずに地が埋まる
  const count = Math.max(1, Math.round(W*H/P.per), Math.min(Math.round(Math.max(W/H, H/W)), Math.round(2*Math.max(W, H)/Math.sqrt(P.per))));
  // pale の斑は番号に対して等間隔に選ぶ。1 個ずつ抽選すると、数個しか無い斑が全部薄くなるシードが出る
  const spots = [], [paleRate, paleMax] = P.pale ?? [0, 1], palePhase = hash2(3, 9, seed ^ 0x3d29);
  for(let i=0;i<count;i++){
    let at = null, far = -1;
    for(let c=0;c<8;c++){
      const x = rng()*W, y = rng()*H;
      let d = Infinity;
      for(const q of spots) d = Math.min(d, Math.hypot(wrapD(Math.abs(q.x-x), W), wrapD(Math.abs(q.y-y), H)));
      if(d > far){ far = d; at = {x, y}; }
    }
    spots.push({...at, max: Math.floor((i+1)*paleRate + palePhase) > Math.floor(i*paleRate + palePhase) ? paleMax : Infinity, size: P.sizes ? P.sizes[0] + (P.sizes[1]-P.sizes[0])*hash2(i, 11, seed ^ 0x3d29) : 1});
  }
  // 外周の位置 0..1 → -1..1 の周期ノイズ。comb は山と谷を交互に並べ、間隔のそろった筋にする (n は偶数)。
  // 筋の数は粒の下限で変わるので、rng を使わない (使うと、キャンバスの画素数で斑の配置まで変わる)
  const ring = (n, id, comb) => {
    const g = Float32Array.from({length: n}, (_, i) => {
      const v = hash2(i, id, seed ^ 0x3d29);
      return comb ? (i&1 ? 1 : -1)*(.35 + .65*v) : v*2-1;
    });
    return (a) => { const x = a*n, i = Math.floor(x), f = x-i, u = f*f*(3-2*f); return g[i%n]*(1-u) + g[(i+1)%n]*u; };
  };
  // 斑の形: 芯を枝分かれに継ぎ足す。継ぐ向きは、ほかの芯から離れる候補を採る (丸く固まらせない)
  const lobes = [];
  for(const s of spots){
    const n = randInt(rng, P.lobes.n[0], P.lobes.n[1]+1), own = [], axis = hash2(lobes.length, 7, seed ^ 0x3d29)*TAU, lean = P.lobes.lean;
    for(let k=0;k<n;k++){
      const r = k ? P.lobes.r[0] + (P.lobes.r[1]-P.lobes.r[0])*rng()**1.5 : P.lobes.r[1], fringe = randRange(rng, ...P.fringe);
      let at = {x: 0, y: 0, dx: 0, dy: 0}, far = -1;
      for(let c=0;c<3 && k;c++){
        const q = own[Math.floor(rng()*k)], b = rng(), a = lean == null ? b*TAU : axis + (b < .5 ? 0 : TAU/2) + (b*4%2-1)*lean, d = randRange(rng, ...P.lobes.step);
        const x = q.x + Math.cos(a)*d, y = q.y + Math.sin(a)*d;
        let m = Infinity;
        for(const o of own) m = Math.min(m, Math.hypot(o.x-x, o.y-y));
        if(m > far){ far = m; at = {x, y, dx: q.x-x, dy: q.y-y, r0: q.r}; }
      }
      // 親の芯まで太さの変わる帯でつなぐ (link の確率)。つながない芯は、粒の中に浮く小さな芯になる
      if(rng() >= P.lobes.link) at.dx = at.dy = 0;
      const around = TAU*(r + fringe*.7) + 2*Math.hypot(at.dx, at.dy), id = (lobes.length + k)*8;
      own.push({...at, s, r, fringe, bend: ring(5, id), edge: ring(11, id+1), len: ring(7, id+2),
        tuft: ring(Math.max(8, Math.round(around/streak.tuft)), id+3),
        streak: ring(2*Math.max(4, Math.round(around/Math.max(streak.gap, 4*grain))), id+4, true)});
    }
    // 斑の重心を置き場所に合わせる
    const mx = own.reduce((a, o) => a+o.x, 0)/n, my = own.reduce((a, o) => a+o.y, 0)/n;
    for(const o of own){ o.x -= mx; o.y -= my; lobes.push(o); }
  }

  const prof = (t) => {
    if(t <= P.profile[0][0]) return P.profile[0][1];
    for(let i=1;i<P.profile.length;i++){
      const [b, v] = P.profile[i];
      if(t < b){ const [a, u] = P.profile[i-1]; return u + (v-u)*(t-a)/(b-a); }
    }
    return 0;
  };
  // gx×gy の格子点に濃さ 0..1 を書く。k = 斑の大きさの倍率 (粒の大きさは変えない)
  const paint = (gx, gy, all) => {
    const F = new Float32Array(gx*gy), sx = W/gx, sy = H/gy, end = P.profile.at(-1)[0];
    for(const L of lobes){
      const k = all*L.s.size;
      const cx = L.s.x + L.x*k, cy = L.s.y + L.y*k, vx = L.dx*k, vy = L.dy*k, len = Math.hypot(vx, vy), ex = len ? vx/len : 1, ey = vy/(len || 1);
      const E = k*(Math.max(L.r, L.r0 ?? 0)*1.45 + L.fringe*1.7*end), R = k*(L.r + L.fringe*.7), around = 2*len + TAU*R;
      for(let j=Math.floor((Math.min(cy, cy+vy)-E)/sy); j<=(Math.max(cy, cy+vy)+E)/sy; j++){
        const y = (j+.5)*sy - cy, row = wrapI(j, gy)*gx;
        for(let i=Math.floor((Math.min(cx, cx+vx)-E)/sx); i<=(Math.max(cx, cx+vx)+E)/sx; i++){
          // 芯の軸 (親へ向かう線分) から見た位置。u = 軸に沿った位置、v = 軸からの横のずれ
          const x = (i+.5)*sx - cx, u = x*ex + y*ey, v = y*ex - x*ey, m = Math.max(0, Math.min(len, u)), d = Math.hypot(u-m, v);
          if(d > E) continue;
          // a = 帯の外周に沿った位置 0..1。筋と凹凸はこの上の周期ノイズにするので、輪郭に垂直に並ぶ
          const cap = m === 0 ? R*Math.atan2(v, -u) : m === len ? len + R*(Math.PI - Math.atan2(v, u-m)) : v > 0 ? R*TAU/4 + m : R*TAU*.75 + 2*len - m;
          const a = Math.min(.999999, (cap < 0 ? cap + around : cap)/around);
          const q = row + wrapI(i, gx), z = (L.streak(a) + L.tuft(a))*.6;
          const core = k*(L.r + ((L.r0 ?? 0) - L.r)*(len ? m/len : 0))*(1 + .3*L.bend(a) + .15*L.edge(a));
          const t = (d - core - k*streak.core*z)/(k*L.fringe*(1 + .5*L.len(a) + streak.len*z));
          if(t >= end) continue;
          const c = Math.min(L.s.max, prof(t)*(1 + streak.amp*z*Math.min(1, Math.max(0, .3 + t*1.5))));
          if(c > F[q]) F[q] = c;
        }
      }
    }
    return F;
  };
  // 面積合わせ: 斑の数はシードと丸めで振れるので、斑の大きさで地の割合を揃える。scale を下げてキャンバスが斑 1 個ぶんより
  // 狭くなったときも、斑のほうが縮んで地が残る (粒の大きさは scale に従う)
  const mx = Math.min(nx, 180), my = Math.min(ny, Math.max(24, Math.round(mx*Math.min(4, H/W))));
  let lo = .05, hi = 3;
  for(let i=0;i<9;i++){
    const k = Math.sqrt(lo*hi), F = paint(mx, my, k);
    let sum = 0;
    for(let q=0;q<F.length;q++) sum += Math.min(1, F[q]);
    if(sum/F.length > P.area) hi = k; else lo = k;
  }
  if(progress) progress(.2);
  const F = paint(nx, ny, Math.sqrt(lo*hi)), on = new Uint8Array(nx*ny);
  const blue = blueNoise();
  // clump のしきい値。濃さがそのまま塗る割合になるよう、順位 0..1 に直す
  const ranked = (layers, rough, salt) => {
    const v = new Float32Array(nx*ny), N = 4096, bin = new Float64Array(N+1);
    for(const [o, [cell, amp]] of layers.entries()){
      const c = Math.max(cell, 2*grain), gx = Math.max(2, Math.round(W/c)), gy = Math.max(2, Math.round(H/c)), f = pgnoiseOf(gx, gy, seed ^ (0x61a7 + salt + o*977));
      for(let q=0;q<v.length;q++) v[q] += amp*f((q%nx+.5)*gx/nx, (((q/nx)|0)+.5)*gy/ny);
    }
    let a = Infinity, b = -Infinity;
    for(let q=0;q<v.length;q++){ v[q] += rough*(hash2(q%nx, (q/nx)|0, seed ^ (0x51c3 + salt))-.5); a = Math.min(a, v[q]); b = Math.max(b, v[q]); }
    for(let q=0;q<v.length;q++) bin[(v[q]-a)/(b-a)*(N-1)|0]++;
    let sum = 0;
    for(let i=0;i<=N;i++){ const n = bin[i]; bin[i] = sum/v.length; sum += n; }
    return v.map(x => { const t = (x-a)/(b-a)*(N-1), i = t|0; return bin[i] + (bin[i+1]-bin[i])*(t-i); });
  };
  const rank = P.clump && ranked(P.clump, P.rough, 0);
  for(let q=0;q<on.length;q++){
    const i = q%nx, j = (q/nx)|0;
    on[q] = (rank ? rank[q] < F[q] : blue[(j&63)*64 + (i&63)] + P.rough*(hash2(i, j, seed ^ 0x51c3)-.5) < F[q]*(1+P.rough) - P.rough/2) ? 1 : 0;
  }
  if(progress) progress(.4);
  if(P.rim) burstRim(on, nx, ny, P.rim, grain, ranked);
  if(pixel){
    const out = new Uint8Array(w*h);
    for(let y=0;y<h;y++){
      const row = Math.floor((y+.5)*ny/h)*nx;
      for(let x=0;x<w;x++) out[y*w+x] = on[row + Math.floor((x+.5)*nx/w)];
    }
    if(progress) progress(1);
    return {type:'burst', w, h, index: out, grid: {gw: nx, gh: ny, cellPx: w/nx, cellColor: on}};
  }

  const px = new Float32Array(nx*ny), py = new Float32Array(nx*ny);
  for(let q=0;q<on.length;q++){
    const i = q%nx, j = (q/nx)|0;
    px[q] = i + .5 + P.jitter*(hash2(i, j, seed ^ 0x1f3b) - .5);
    py[q] = j + .5 + P.jitter*(hash2(i, j, seed ^ 0x2e75) - .5);
  }
  // 粒: 揺らした格子点を、近いほど重く混ぜた多数決で塗る。つながった粒は丸く溶け、孤立した粒も残る
  const out = new Uint8Array(w*h);
  for(let y=0;y<h;y++){
    const Y = (y+.5)*ny/h, iy = Math.floor(Y);
    for(let x=0;x<w;x++){
      const X = (x+.5)*nx/w, ix = Math.floor(X);
      let v = 0, n = 0;
      for(let dj=-1;dj<=1;dj++){
        const row = wrapI(iy+dj, ny)*nx;
        for(let di=-1;di<=1;di++) n += on[row + wrapI(ix+di, nx)];
      }
      if(n === 0) continue;
      if(n < 9) for(let dj=-1;dj<=1;dj++){
        const j = wrapI(iy+dj, ny);
        for(let di=-1;di<=1;di++){
          const i = wrapI(ix+di, nx), q = j*nx+i, dx = px[q] + ix+di-i - X, dy = py[q] + iy+dj-j - Y, t = 1.7 - dx*dx - dy*dy;
          if(t > 0){ const e = t*t*t*t; v += on[q] ? e : -e; }
        }
      }
      if(n === 9 || v > 0) out[y*w+x] = 1;
    }
    if(progress && (y & 63) === 63) progress(.4 + .55*y/h);
  }
  if(progress) progress(1);
  return {type:'burst', w, h, index: out};
}

// 塗ったセル (1) を、縁の色・内側の色 (1)・粒の色に塗り分ける (P.rim)。
// 地に接するセルは必ず縁の色にし、残りは「地からの距離 + むら」の順に、割合 share まで縁の色にする。
// 実物は輪郭だけでなく、塊の中の小さな穴のまわりも縁の色が囲む。距離は穴からも測るので、同じ形になる
function burstRim(on, nx, ny, R, grain, ranked){
  const n = nx*ny, far = new Int32Array(n).fill(-1), queue = [];
  for(let q=0;q<n;q++) if(!on[q]){ far[q] = 0; queue.push(q); }
  for(let k=0;k<queue.length;k++){
    const q = queue[k], x = q%nx, y = (q/nx)|0;
    for(const p of [y*nx + wrapI(x+1, nx), y*nx + wrapI(x-1, nx), wrapI(y+1, ny)*nx + x, wrapI(y-1, ny)*nx + x])
      if(far[p] < 0){ far[p] = far[q]+1; queue.push(p); }
  }
  const painted = queue.filter(q => on[q]), mottle = ranked(R.noise, 1.1, 0x1d3), score = new Float32Array(n);
  for(const q of painted) score[q] = far[q] === 1 ? Infinity : mottle[q] - (far[q]-1)*grain/R.width;
  const top = (cells, v, share) => cells.sort((a, b) => v[b]-v[a] || a-b).splice(0, Math.round(share));
  const edge = painted.filter(q => far[q] === 1).length;
  const inner = painted.slice(), total = painted.length;
  for(const q of top(inner, score, Math.max(edge, total*R.share))) on[q] = R.color;
  for(const q of top(inner, ranked(R.speck.noise, 1.2, 0x2b7), total*R.speck.share)) on[q] = R.speck.color;
}

export { PRESETS };
export { blendIndex, hash2, hexToRgb, toRGBA };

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
    case 'dots':   return genDots(w, h, seed, scale, P, opt);
    case 'shards': return genShards(w, h, seed, scale, P, opt);
    case 'cells':  return genCells(w, h, seed, scale, P, opt);
    case 'rosettes': return genRosettes(w, h, seed, scale, P, opt);
    case 'rain':   return genRain(w, h, seed, scale, P, opt);
    case 'grid':   return genGrid(w, h, seed, scale, P, opt);
    case 'paint':  return genPaint(w, h, seed, scale, P, opt);
    case 'worm':   return genWorm(w, h, seed, scale, P, opt);
    case 'layered': return genLayered(w, h, seed, scale, P, opt);
    case 'vine':   return genVine(w, h, seed, scale, P, opt);
    case 'branch': return genBranch(w, h, seed, scale, P, opt);
    case 'sheaf':  return genSheaf(w, h, seed, scale, P, opt);
    case 'drip':   return genDrip(w, h, seed, scale, P, opt);
    case 'mottle': return genMottle(w, h, seed, scale, P, opt);
    case 'flakes': return genFlakes(w, h, seed, scale, P, opt);
    case 'scales': return genScales(w, h, seed, scale, P, opt);
    case 'burst':  return genBurst(w, h, seed, scale, P, opt);
    default: throw new Error('unknown kind: ' + P.kind);
  }
}

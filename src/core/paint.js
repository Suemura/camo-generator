// 着色と、画面側でも使う小さな共通関数 (browser / node 共用, 依存なし)。
// 画面の初期バンドルに生成コアと図案を含めないため、camo.js から分けてある。ここから camo.js や図案を import しない。
'use strict';
/** 座標ハッシュ (決定的乱数) */
export function hash2(ix, iy, seed){
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263) ^ Math.imul(seed|0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1103515245);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
export function hexToRgb(hex){
  const v = parseInt(hex.slice(1), 16);
  return [(v>>16)&255, (v>>8)&255, v&255];
}
// 多層グラデーション (camo.js の genLayered) の中間色。index の n 以上を 2 色の中間に割り当てる
export const BLEND_STEPS = 11;
export function blendIndex(n, lo, hi, step){   // step 1..BLEND_STEPS (大きいほど hi 寄り)
  return n + (lo*(2*n-1-lo)/2 + (hi-lo-1))*BLEND_STEPS + step - 1;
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

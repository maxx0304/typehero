// HD-2D 場景引擎（480×270）：分層算出 RGBA，不碰 DOM，node 也能跑。靜態層只算一次，粒子另外用 particles() 每格算。
import { light, rng } from './core.js';

/* 跟 core.js 的 noise 同一個公式，只把格點雜湊記下來：建場景時呼叫幾百萬次，Math.sin 是大宗 */
const G = 1024, lattice = new Float64Array(G * G).fill(-1);
const h2 = (x, y) => {
  const k = x >= -512 && x < 512 && y >= -512 && y < 512 ? (y + 512) * G + x + 512 : -1;
  if (k >= 0 && lattice[k] >= 0) return lattice[k];
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453, v = s - Math.floor(s); if (k >= 0) lattice[k] = v; return v;
};
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };

export const W = 480, H = 270, HZ = 118, FOOT = { x: 240, y: 208 };
/* 寬版：戰鬥場景左右各多畫 120 格、上面多 24 格，給寬螢幕鋪滿用。座標不變（中央 480×270 就是原本的構圖），
   只有圖層變大。OX／OY 是出血寬度，場景的 build 看 OX 決定要不要擺兩側的東西；平常是 0，輸出和以前逐格相同。 */
export const BLEED = { x: 120, y: 24 };
export let OX = 0, OY = 0, PW = W, PH = H;
function sized(wide, f) {
  const old = [OX, OY]; const set = (x, y) => { OX = x; OY = y; PW = W + x * 2; PH = H + y; };
  set(wide ? BLEED.x : 0, wide ? BLEED.y : 0);
  try { return f(); } finally { set(...old); }
}
/** 場景座標 → 圖層陣列索引 */
export const idx = (x, y) => ((y + OY) * PW + x + OX) * 4;
const HEX = new Map();
/** 回傳的陣列是共用的，不要改裡面的值 */
export const hex = c => { let v = HEX.get(c); if (!v) HEX.set(c, v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16))); return v; };
export const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
export const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
export const bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + .5) / 16;
/** 在色票裡挑色（t 0～1），交界用網點混，保留像素感 */
export function pick(cols, t, x, y) { const f = clamp(t) * (cols.length - 1), i = Math.floor(f); return cols[Math.min(cols.length - 1, i + ((f - i - .5) * 2.2 + .5 > bayer(x, y) ? 1 : 0))]; }
/** 色票漸層（平滑） */
export function grad(cols, t) { const f = clamp(t) * (cols.length - 1), i = Math.min(cols.length - 2, Math.floor(f)); return mix(cols[i], cols[i + 1], f - i); }

/* 圖層：預乘 alpha 的 RGBA 浮點 */
export const layer = () => new Float32Array(PW * PH * 4);
export function put(L, x, y, c, a = 1) {
  x = (x + OX) | 0; y = (y + OY) | 0; if (x < 0 || y < 0 || x >= PW || y >= PH || a <= 0) return; const i = (y * PW + x) * 4, k = 1 - a;
  L[i] = c[0] * a + L[i] * k; L[i + 1] = c[1] * a + L[i + 1] * k; L[i + 2] = c[2] * a + L[i + 2] * k; L[i + 3] = a + L[i + 3] * k;
}
/** 整層逐格填：f(x,y) → [r,g,b] 或 [r,g,b,a] 或 null */
export function paint(L, f, y0 = 0, y1 = H) { for (let y = y0 <= 0 ? -OY : y0; y < Math.min(H, y1); y++) for (let x = -OX; x < PW - OX; x++) { const c = f(x, y); if (c) put(L, x, y, c, c[3] ?? 1); } return L; }
export function over(d, s) { for (let i = 0; i < d.length; i += 4) { const k = 1 - s[i + 3]; if (k === 1 && !s[i] && !s[i + 1] && !s[i + 2]) continue; for (let j = 0; j < 4; j++) d[i + j] = s[i + j] + d[i + j] * k; } return d; }
/** 方框模糊兩次（景深用）。只算有圖的範圍；直向那趟一列一列掃，才吃得到快取 */
export function blur(L, r) {
  if (r < 1) return L;
  let y0 = PH, y1 = -1; for (let i = 0; i < L.length; i++) if (L[i] !== 0) { const y = i / (PW * 4) | 0; if (y < y0) y0 = y; y1 = y; }
  if (y1 < 0) return L;
  const t = new Float32Array(L.length), d = 2 * r + 1, row = PW * 4, sum = new Float64Array(row);
  for (let k = 0; k < 2; k++) {
    for (let y = y0; y <= y1; y++) for (let c = 0; c < 4; c++) {
      const o = y * row + c, end = o + (PW - 1) * 4; let s = 0;
      for (let i = -r; i <= r; i++) s += L[i < 0 ? o : o + i * 4];
      for (let i = 0, j = o; i < PW; i++, j += 4) { t[j] = s / d; const hi = i + r + 1, lo = i - r; s += L[hi < PW ? o + hi * 4 : end] - L[lo > 0 ? o + lo * 4 : o]; }
    }
    y0 = Math.max(0, y0 - r); y1 = Math.min(PH - 1, y1 + r); sum.fill(0);
    for (let i = y0 - r; i <= y0 + r; i++) { const o = clamp(i, 0, PH - 1) * row; for (let c = 0; c < row; c++) sum[c] += t[o + c]; }
    for (let y = y0; y <= y1; y++) {
      const j = y * row, hi = Math.min(PH - 1, y + r + 1) * row, lo = Math.max(0, y - r) * row;
      for (let c = 0; c < row; c++) { L[j + c] = sum[c] / d; sum[c] += t[hi + c] - t[lo + c]; }
    }
  }
  return L;
}
/** 空氣透視：有圖的地方往霧色靠，k 可以是數字或 (x,y)→數字 */
export function haze(L, col, k) {
  const c = hex(col), f = typeof k === 'function' ? k : () => k;
  for (let y = -OY; y < H; y++) for (let x = -OX; x < PW - OX; x++) { const i = idx(x, y), a = L[i + 3]; if (!a) continue; const t = clamp(f(x, y)); for (let j = 0; j < 3; j++) L[i + j] += (c[j] * a - L[i + j]) * t; }
  return L;
}
/** 蓋一張 {w,h,data} 上去；s 是整數倍，o.ax/ay 是貼齊點（預設底部中央） */
export function blit(L, img, x, y, { s = 1, flip = false, a = 1, ax = .5, ay = 1 } = {}) {
  const x0 = Math.round(x - img.w * s * ax), y0 = Math.round(y - img.h * s * ay);
  for (let j = 0; j < img.h * s; j++) for (let i = 0; i < img.w * s; i++) { const u = Math.floor(i / s), q = (Math.floor(j / s) * img.w + (flip ? img.w - 1 - u : u)) * 4; if (img.data[q + 3]) put(L, x0 + i, y0 + j, [img.data[q], img.data[q + 1], img.data[q + 2]], img.data[q + 3] / 255 * a); }
  return L;
}

/** 透視地面：tex(wx, wz, x, y) → 顏色。wz 越大越遠 */
export const project = (wx, wz) => [240 + wx * 240 / wz, HZ + 14400 / wz];
export function ground(L, tex, top = HZ) { return paint(L, (x, y) => { const z = 14400 / (y - HZ + .5); return tex((x - 240) * z / 240, z, x, y); }, Math.ceil(top)); }
/** 把小東西撒在地面上（由遠到近），f(sx,sy,scale,R) */
export function scatter(n, seed, f, o = {}) {
  sow(n, seed, f, o);
  /* 兩側另撒一批（中央那批的亂數不動） */
  if (OX) sow(Math.round(n * 1.4), seed + 1000, f, { ...o, spread: (o.spread || 1.15) * 1.4 }, (o.spread || 1.15) * 240);
}
function sow(n, seed, f, { z0 = 92, z1 = 900, spread = 1.15 } = {}, inner = 0) {
  const R = rng(seed), list = [];
  for (let i = 0; i < n; i++) { const t = R(), z = 1 / (1 / z0 + (1 / z1 - 1 / z0) * t), x = (R() * 2 - 1) * z * spread; list.push([x, z]); }
  list.sort((a, b) => b[1] - a[1]).forEach(([x, z]) => { const [sx, sy] = project(x, z); if (Math.abs(sx - 240) >= inner) f(sx, sy, 165 / z, R, x, z); });
}

/** 柔光（加在 add 層，之後用濾色疊上去） */
export function glow(A, cx, cy, rx, ry, col, k = .5) {
  const c = hex(col);
  for (let y = Math.max(-OY, cy - ry | 0); y < Math.min(H, cy + ry); y++) for (let x = Math.max(-OX, cx - rx | 0); x < Math.min(PW - OX, cx + rx); x++) {
    const d = Math.hypot((x - cx) / rx, (y - cy) / ry); if (d >= 1) continue; const a = (1 - d) ** 2 * k, i = idx(x, y); for (let j = 0; j < 3; j++) A[i + j] += c[j] * a; A[i + 3] += a;
  }
  return A;
}
/** 光束：從 (ox,oy) 射出，beams=[[角度(度，90＝正下), 半寬(度), 強度]] */
export function rays(A, ox, oy, beams, col, len = 320) {
  const c = hex(col);
  for (let y = -OY; y < H; y++) for (let x = -OX; x < PW - OX; x++) {
    const d = Math.hypot(x - ox, y - oy); if (d >= len || d === 0) continue;
    const t = Math.atan2(y - oy, x - ox) * 180 / Math.PI; let s = 0;
    for (const [a, w, k] of beams) { const u = Math.abs(t - a) / w; if (u < 1) s += (1 - u * u) * k; }
    if (!s) continue; s *= clamp(1 - d / len) * clamp(d / 60) * (.65 + noise(t * .9, d * .012) * .7);
    const i = idx(x, y); for (let j = 0; j < 3; j++) A[i + j] += c[j] * s; A[i + 3] += s;
  }
  return A;
}

/* 把魔物依場景的光重新打光放進畫面，回傳要蓋的影子、本體、發光暈 */
function stage(mon, look, foot, A) {
  const img = mon.data ? mon : light(mon, look), sh = layer(), body = layer();
  let bottom = 0; for (let y = img.h - 1; y >= 0 && !bottom; y--) for (let x = 0; x < img.w; x++) if (img.data[(y * img.w + x) * 4 + 3]) { bottom = y; break; }
  const x0 = Math.round(foot.x - img.w / 2), y0 = foot.y - bottom, skew = -look.dir[0] * 1.1;
  let l = img.w, r = 0;
  for (let y = 0; y <= bottom; y++) for (let x = 0; x < img.w; x++) {
    if (!img.data[(y * img.w + x) * 4 + 3]) continue; if (y > bottom - 9) { l = Math.min(l, x); r = Math.max(r, x); }
    const hh = bottom - y; for (let k = 0; k < 2; k++) put(sh, x0 + x + hh * skew + k, foot.y - hh * .2 + 1, [0, 0, 0], 1);
  }
  blur(sh, 2);
  const cx = x0 + (l + r) / 2, rx = (r - l) / 2 + 8;
  for (let y = foot.y - 7; y <= foot.y + 7; y++) for (let x = cx - rx | 0; x <= cx + rx; x++) { const d = Math.hypot((x - cx) / rx, (y - foot.y - 1) / 6); if (d < 1) put(sh, x, y, [0, 0, 0], clamp((1 - d) * 2) * .7); }
  blit(body, img, x0, y0, { ax: 0, ay: 0 });
  if (mon.px) for (let y = 0; y < mon.h; y++) for (let x = 0; x < mon.w; x++) { const p = mon.px[y * mon.w + x]; if (p && p.glow > .65 && (x + y) % 3 === 0) glow(A, x0 + x, y0 + y, 9, 9, p.r[2], .045); }
  return { sh, body };
}

/** 一個區域先算好靜態層。def = { look, shade, build(L) }，L = {back, add, front}；wide＝連兩側一起畫（720×294） */
export function buildScene(def, { wide = false } = {}) {
  return sized(wide, () => {
    const L = { back: layer(), add: layer(), front: layer() };
    def.build(L);
    return { def, wide, ...L };
  });
}
/** 靜態層＋魔物 → {w,h,data}。mon 可以是還沒打光的 sprite（會依場景重打光）；front 給 null 就不蓋前景 */
export function compose(sc, mon = null, foot = FOOT) {
  return sized(sc.wide, () => {
    const base = sc.back.slice(), A = sc.add.slice(), shade = hex(sc.def.shade);
    if (mon) {
      const { sh, body } = stage(mon, sc.def.look, foot, A);
      for (let i = 0; i < base.length; i += 4) { const a = sh[i + 3] * .66; if (a > 0) for (let j = 0; j < 3; j++) base[i + j] *= 1 - a * (1 - shade[j] / 255); }
      over(base, body);
    }
    if (sc.front) over(base, sc.front);
    const out = new Uint8ClampedArray(PW * PH * 4), v = sc.def.vignette ?? .42, vx = 300 * PW / W;
    for (let y = -OY; y < H; y++) for (let x = -OX; x < PW - OX; x++) {
      const i = idx(x, y), d = Math.hypot((x - 240) / vx, (y - 150) / 200), k = v * clamp((d - .45) / .6) ** 1.3;
      const G = sc.def.grade, lum = G ? base[i] * .3 + base[i + 1] * .59 + base[i + 2] * .11 : 0;
      for (let j = 0; j < 3; j++) {
        let c = base[i + j];
        /* 降彩度、拉對比、壓一點亮度：要冒險感，不要糖果色 */
        if (G) c = Math.max(0, Math.min(255, ((lum + (c - lum) * (G.sat ?? 1)) - 118) * (G.con ?? 1) + 118)) * (G.mul ? G.mul[j] : 1);
        c = 255 - (255 - c) * (1 - Math.min(.92, A[i + j] / 255)); out[i + j] = c * (1 - k * (1 - shade[j] / 400));
      }
      out[i + 3] = 255;
    }
    return { w: PW, h: PH, data: out };
  });
}
export const render = (def, mon) => compose(buildScene(def), mon);

/** 動態粒子：回傳這一刻要畫的點 {x,y,s(大小),a,c,halo(光暈半徑)}。t 是秒。spec=[{type,n,c,box:[x,y,w,h],seed}] */
export function particles(specs, t, wide = false) {
  const out = [];
  for (const sp of specs) {
    let [bx, by, bw, bh] = sp.box || [0, 0, W, H], n = sp.n;
    if (wide && bw >= 300) { n = Math.round(n * (bw + BLEED.x * 2) / bw); bx -= BLEED.x; bw += BLEED.x * 2; }
    const R = rng(sp.seed || 11), md = (v, m) => ((v % m) + m) % m;
    for (let i = 0; i < n; i++) {
      const a = R(), b = R(), c = R(), d = R(), col = sp.c[i % sp.c.length], ph = d * 6.28;
      const p = { c: col, s: c > .75 ? 2 : 1, halo: 0 };
      if (sp.type === 'fly') { p.x = bx + a * bw + Math.sin(t * (.3 + c * .4) + ph) * 14; p.y = by + b * bh + Math.sin(t * (.5 + a * .4) + ph * 2) * 8; p.a = .35 + .65 * Math.max(0, Math.sin(t * (1.1 + c) + ph)); p.halo = 6; }
      else if (sp.type === 'fall') { const v = 9 + c * 14; p.x = bx + md(a * bw + t * v * .7 + Math.sin(t * 1.4 + ph) * 9, bw); p.y = by + md(b * bh + t * v, bh); p.a = .9; p.s = 2; p.h = Math.sin(t * 3 + ph) > 0 ? 1 : 2; }
      else if (sp.type === 'rise') { const v = 8 + c * 18, q = md(b * bh + t * v, bh); p.x = bx + a * bw + Math.sin(t * 1.2 + ph) * 6; p.y = by + bh - q; p.a = .9 * (1 - q / bh); p.halo = 4; }
      else if (sp.type === 'twinkle') { p.x = bx + a * bw; p.y = by + b * bh; p.a = Math.max(0, Math.sin(t * (.8 + c) + ph)) ** 3; p.halo = 3; }
      else if (sp.type === 'flame') { p.x = bx + Math.sin(t * 9 + ph) * 2; p.y = by; p.a = .55 + .25 * Math.sin(t * 13 + ph) + .2 * Math.sin(t * 7); p.halo = sp.r || 30; p.s = 0; }
      else { p.x = bx + md(a * bw + t * (2 + c * 4), bw); p.y = by + b * bh + Math.sin(t * .6 + ph) * 5; p.a = .25 + .45 * (.5 + .5 * Math.sin(t + ph)); }
      out.push(p);
    }
  }
  return out;
}

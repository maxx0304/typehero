// HD-2D 繪圖核心：用「零件＋材質」疊出立體的像素圖，存顏色階與法線，之後可以依場景的光重新打光。
// 不碰 DOM（除了最後的 toCanvas），所以 node 也能算圖出 PNG（tools/art/hd-preview.mjs）。規範在 docs/ART-HD2D.md。

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const norm = v => { const n = Math.hypot(...v) || 1; return v.map(x => x / n); };
/** 固定種子亂數：同一張圖每次畫出來都一樣 */
export const rng = seed => () => { seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const h2 = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
/** 平滑雜訊 0～1 */
export const noise = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return (h2(i, j) * (1 - a) + h2(i + 1, j) * a) * (1 - b) + (h2(i, j + 1) * (1 - a) + h2(i + 1, j + 1) * a) * b; };

/** 色階：亮 → 暗 6 階。暗部偏冷、亮部偏暖，不是單純加白加黑 */
export const RAMP = {
  steel: ['#ffffff', '#dfe8f2', '#a9b6c9', '#74819c', '#4a5270', '#2b2e48'],
  dark: ['#c3c8e0', '#8188ab', '#565b80', '#3a3c5c', '#262641', '#16152a'],
  gold: ['#fffbd6', '#ffe07a', '#f0b03a', '#b9742a', '#7a4424', '#45241f'],
  copper: ['#ffe9cf', '#f7b27c', '#d27a48', '#96502f', '#5f3029', '#371c22'],
  leather: ['#f0c48c', '#c98d56', '#98613a', '#6b402c', '#472a26', '#2b1a20'],
  wood: ['#f2cf98', '#cf9a5f', '#a06d40', '#724a32', '#4a2f2a', '#2d1d22'],
  bone: ['#fffdf0', '#f3e7c8', '#d6c19c', '#a98f78', '#75605c', '#473a42'],
  cloth: ['#fbf4e4', '#e2d3b8', '#bba78c', '#8c7a6c', '#5f5254', '#3b3339'],
  green: ['#f1ffb4', '#b9e36a', '#77bb45', '#458a42', '#2a5e44', '#1b3a38'],
  leaf: ['#e4f79a', '#98cf55', '#589c42', '#33713f', '#1f4c3b', '#143030'],
  blue: ['#e2fbff', '#93dcf7', '#4fa9e2', '#3273bd', '#274a8a', '#1d2c59'],
  teal: ['#dbfff0', '#86ead0', '#3fbdac', '#27858a', '#1f5768', '#183647'],
  purple: ['#f9dcff', '#d39af5', '#9f63d6', '#6e41a6', '#482b75', '#2b1b4b'],
  red: ['#ffe0c4', '#ff9a72', '#e8503f', '#ad2c3c', '#701f39', '#42152f'],
  orange: ['#fff3c0', '#ffc35c', '#f58a32', '#c4562b', '#833329', '#4c1f28'],
  pink: ['#fff0f2', '#ffc2cf', '#f38ba8', '#c25b86', '#843d68', '#4f2748'],
  skin: ['#fff3dc', '#ffd8b0', '#eeb083', '#c58064', '#8c5550', '#573640'],
  white: ['#ffffff', '#eef3fb', '#cbd6ea', '#9caccb', '#6c7ba3', '#434d74'],
  ink: ['#9fb4e8', '#5c70b8', '#3a4588', '#282c60', '#1b1b41', '#100f28'],
  stone: ['#f1eee6', '#c8c5c0', '#99979c', '#6d6c7a', '#494a5b', '#2d2d3e'],
  lava: ['#fffbd0', '#ffd94a', '#ff9626', '#ee4f1e', '#a3241f', '#54162a']
};
/** 由一個主色做 6 階（沒有現成色階時用） */
export function rampOf(c) {
  const b = hex(c), to = (t, k) => '#' + b.map((v, i) => Math.round(v + (t[i] - v) * k).toString(16).padStart(2, '0')).join('');
  return [to([255, 252, 228], .75), to([255, 244, 196], .38), c, to([44, 30, 92], .32), to([34, 24, 76], .58), to([22, 15, 48], .8)];
}

/** 開一張畫布。零件後畫的在上面。每個零件的 o（選項）：
    m 材質名或色階陣列、z 離鏡頭多近（影響接觸陰影，預設依序增加）、glow 自己會亮（0～1，不吃光）、
    tex(u,v,x,y) 回傳 -1～1 的明暗起伏、bias 固定調亮暗、flat 0～1 越大越平、id 同一個 id 之間不畫內線 */
export function sprite(w, h) {
  const N = w * h, px = new Array(N).fill(null); let seq = 0;
  const S = { w, h, px };
  const place = (x, y, p) => { if (x >= 0 && y >= 0 && x < w && y < h) px[y * w + x] = p; };
  /* 所有形狀都走這裡：f(x,y) 回傳 null（不在裡面）或 {n:[nx,ny,nz],u,v} */
  const part = (x0, y0, x1, y1, f, o = {}) => {
    seq++; const id = o.id ?? seq, z = o.z ?? seq, r = typeof o.m === 'string' ? RAMP[o.m] : o.m;
    if (!r) throw new Error('沒有這個材質：' + o.m);
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(h - 1, Math.ceil(y1)); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(w - 1, Math.ceil(x1)); x++) {
      if (o.clip && !o.clip(x, y)) continue;
      const q = f(x + .5, y + .5); if (!q) continue;
      const fl = o.flat || 0, n = norm([q.n[0] * (1 - fl), q.n[1] * (1 - fl), q.n[2] + fl]);
      place(x, y, { r, n, id, z, glow: o.glow || 0, b: (o.bias || 0) + (o.tex ? o.tex(q.u, q.v, x, y) * .22 : 0), spec: o.spec || 0 });
    }
    return S;
  };
  /** 橢圓球 */
  S.ell = (cx, cy, rx, ry, o = {}) => {
    const a = (o.rot || 0) * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), R = Math.max(rx, ry);
    return part(cx - R, cy - R, cx + R, cy + R, (x, y) => {
      const dx = x - cx, dy = y - cy, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, d = u * u + v * v; if (d > 1) return null;
      return { n: [u * c - v * s, u * s + v * c, Math.sqrt(1 - d)], u, v };
    }, o);
  };
  /** 折線粗管（手腳、尾巴、觸手、樹枝）：pts=[[x,y,半徑],…]，自動補成平滑曲線 */
  S.tube = (pts, o = {}) => {
    const P = [], n = pts.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)], k = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.5));
      for (let j = 0; j < k; j++) { const t = j / k; P.push([0, 1, 2].map(a => o.straight ? p1[a] + (p2[a] - p1[a]) * t : .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t))); }
    }
    P.push(pts[n - 1]);
    const R = Math.max(...P.map(p => p[2])) + 1, xs = P.map(p => p[0]), ys = P.map(p => p[1]);
    return part(Math.min(...xs) - R, Math.min(...ys) - R, Math.max(...xs) + R, Math.max(...ys) + R, (x, y) => {
      let best = null, bd = 1;
      for (let i = 0; i < P.length - 1; i++) {
        const [ax, ay, ar] = P[i], [bx, by, br] = P[i + 1], vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy || 1, t = clamp(((x - ax) * vx + (y - ay) * vy) / L), r = Math.max(.35, ar + (br - ar) * t), dx = x - ax - vx * t, dy = y - ay - vy * t, d = Math.hypot(dx, dy) / r;
        if (d <= bd) { bd = d; best = { n: [dx / r, dy / r, Math.sqrt(Math.max(0, 1 - d * d))], u: (i + t) / (P.length - 1), v: (dx * -vy + dy * vx) / Math.sqrt(L) / r }; }
      }
      return best;
    }, o);
  };
  /** 多邊形板：bevel＝邊緣斜面寬（刀刃、盔甲片、翅膀、岩石） */
  S.poly = (pts, o = {}) => {
    const bv = o.bevel ?? 3, xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    return part(x0, y0, x1, y1, (x, y) => {
      let inn = false, md = 1e9, nx = 0, ny = 0;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[j], [bx, by] = pts[i];
        if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) inn = !inn;
        const vx = bx - ax, vy = by - ay, t = clamp(((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)), dx = ax + vx * t - x, dy = ay + vy * t - y, d = Math.hypot(dx, dy);
        if (d < md) { md = d; nx = dx / (d || 1); ny = dy / (d || 1); }
      }
      if (!inn) return null;
      const k = clamp(1 - md / bv), tl = o.tilt || [0, 0];
      return { n: [nx * k * .85 + tl[0], ny * k * .85 + tl[1], 1 - k * .55], u: (x - x0) / (x1 - x0 || 1) * 2 - 1, v: (y - y0) / (y1 - y0 || 1) * 2 - 1 };
    }, o);
  };
  /** 任意形狀：自己給 f(x,y) → {n,u,v} 或 null */
  S.part = part;
  /** 直接點一格固定色（眼睛亮點、刀刃高光）；glow=1 不吃光 */
  S.dot = (x, y, c, glow = 1) => { const i = Math.round(y) * w + Math.round(x), p = px[i]; place(Math.round(x), Math.round(y), { r: [c, c, c, c, c, c], n: [0, 0, 1], id: p ? p.id : 'dot', z: p ? p.z : ++seq, glow, b: 0, fix: 1 }); return S; };
  S.dots = (list, c, glow) => { list.forEach(([x, y]) => S.dot(x, y, c, glow)); return S; };
  /** 只改已經有圖的格子的明暗（花紋、髒污、裂縫）：f(x,y) 回傳加減量 */
  S.shade = (x0, y0, x1, y1, f) => { for (let y = Math.max(0, y0); y <= Math.min(h - 1, y1); y++) for (let x = Math.max(0, x0); x <= Math.min(w - 1, x1); x++) { const p = px[y * w + x]; if (p && !p.fix) p.b += f(x, y) || 0; } return S; };
  /** 左右鏡像已畫好的部分（正面的角色、頭盔）：以 cx 為軸，左半蓋到右半 */
  S.mirror = cx => { for (let y = 0; y < h; y++) for (let x = 0; x < cx; x++) { const p = px[y * w + x], X = Math.round(2 * cx - 1 - x); if (X >= 0 && X < w) px[y * w + X] = p ? { ...p, n: [-p.n[0], p.n[1], p.n[2]], id: p.id + 'm' } : null; } return S; };
  return S;
}

/* 材質的紋理函式，給 o.tex 用 */
export const TEX = {
  fur: (k = 1) => (u, v, x, y) => { const a = noise(x * .55 * k + y * .18, y * .3 * k); return a > .62 ? .9 : a < .34 ? -.9 : 0; },
  scale: (s = 5) => (u, v, x, y) => { const r = Math.floor(y / (s * .7)), X = ((x + (r % 2) * s / 2) % s + s) % s - s / 2, Y = (y % (s * .7)) / (s * .7); return X * X / (s * s / 4) + Y * Y > .95 ? -1 : Y < .35 ? .5 : 0; },
  wood: (k = 1) => (u, v, x, y) => { const a = noise(u * 3, v * 5 * k + noise(u * 6, v * 2) * 2); return a > .66 ? .8 : a < .33 ? -1 : 0; },
  rock: (k = 1) => (u, v, x, y) => { const a = noise(x * .22 * k, y * .22 * k) * .65 + noise(x * .6 * k, y * .6 * k) * .35; return a > .62 ? .9 : a < .38 ? -1 : 0; },
  cloth: (k = 6) => (u, v) => Math.sin((u + v * .35) * k) * .9,
  feather: (s = 6) => (u, v, x, y) => { const r = Math.floor(y / 4), X = ((x + (r % 2) * s / 2) % s + s) % s; return X < 1 || (y % 4) > 2.6 ? -.8 : X > s * .55 ? .4 : 0; },
  hammered: () => (u, v, x, y) => (noise(x * .5, y * .5) - .5) * 1.4
};

/** 打光：回傳 {w,h,data(RGBA)}。
    dir 主光方向（x 左負、y 上負、z 朝鏡頭）、amb 環境亮度、rim 背光色（null＝不要）、tint 主光色、shadow 暗部色、outline 要不要外框 */
export function light(S, { dir = [-.55, -.7, .6], amb = .30, dif = .78, rim = '#ffe9b8', rimDir = [.7, -.5], tint = null, shadow = null, outline = true } = {}) {
  const { w, h, px } = S, L = norm(dir), out = new Uint8ClampedArray(w * h * 4), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? null : px[y * w + x], idx = new Int8Array(w * h).fill(-1);
  const sx = L[0] < 0 ? -1 : 1, sy = L[1] < 0 ? -1 : 1, HV = norm([L[0], L[1], L[2] + 1]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = px[y * w + x]; if (!p) continue;
    if (p.fix) { idx[y * w + x] = 2; continue; }
    const d = Math.max(0, p.n[0] * L[0] + p.n[1] * L[1] + p.n[2] * L[2]);
    let s = amb + dif * d + p.b;
    /* 接觸陰影：靠光那一側有比較近的零件擋著，就暗下去（層次感主要靠這個） */
    for (let k = 1; k <= 3; k++) { const q = at(x + sx * Math.round(k * .7), y + sy * k); if (q && q.id !== p.id && q.z > p.z && !q.fix) { s -= .30 - k * .06; break; } }
    if (y > h * .6) s -= .05;
    s = s * (1 - p.glow) + .95 * p.glow;
    if (p.spec && Math.max(0, p.n[0] * HV[0] + p.n[1] * HV[1] + p.n[2] * HV[2]) ** 24 * p.spec > .45) s = 2;
    idx[y * w + x] = s > 1.06 ? 0 : s > .86 ? 1 : s > .62 ? 2 : s > .41 ? 3 : s > .22 ? 4 : 5;
  }
  /* 去掉孤零零的一格雜點：高細節不等於雜訊 */
  const id2 = idx.slice();
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x, p = px[i]; if (!p || p.fix || p.spec) continue; const c = {}; let same = 0;
    for (const j of [i - 1, i + 1, i - w, i + w]) { const q = px[j]; if (!q || q.id !== p.id) { same = 9; break; } if (idx[j] === idx[i]) same++; c[idx[j]] = (c[idx[j]] || 0) + 1; }
    if (!same) id2[i] = +Object.keys(c).sort((a, b) => c[b] - c[a])[0];
  }
  const T = tint && hex(tint), D = shadow && hex(shadow), RM = rim && hex(rim), rx = Math.sign(rimDir[0]), ry = Math.sign(rimDir[1]);
  const set = (i, c) => { out[i * 4] = c[0]; out[i * 4 + 1] = c[1]; out[i * 4 + 2] = c[2]; out[i * 4 + 3] = 255; };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x, p = px[i];
    if (!p) {
      if (!outline) continue; let q = null; for (const [a, b] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { const n = at(x + a, y + b); if (n && (!q || n.glow < q.glow)) q = n; }
      if (q) set(i, hex(q.fix ? '#1a1226' : q.r[5]).map(v => v * (q.glow > .5 ? .9 : .55)));   // 外框用自己的最暗色，不用死黑
      continue;
    }
    let k = id2[i];
    if (!p.fix && !p.glow) { const u = at(x, y - 1), l = at(x - 1, y); if ((u && u.id !== p.id && u.z > p.z) || (l && l.id !== p.id && l.z > p.z)) k = Math.min(5, k + 1); }   // 零件交界壓一條暗線
    let c = hex(p.r[k]);
    if (T && !p.glow) { const f = k < 3 ? .30 : .12; c = c.map((v, j) => v * (1 - f) + v * T[j] / 255 * f * 1.15); }
    if (D && !p.glow && k >= 3) c = c.map((v, j) => v + (D[j] - v) * (k - 2) * .11);
    if (RM && !p.fix && !p.glow && ((rx && !at(x + rx, y)) || (ry && !at(x, y + ry))) && p.n[0] * rimDir[0] + p.n[1] * rimDir[1] > .25) c = c.map((v, j) => v + (RM[j] - v) * .55);
    set(i, c);
  }
  return { w, h, data: out };
}

/** 變成 canvas（瀏覽器用），scale 只能是整數 */
export function toCanvas(img, scale = 1) {
  const a = document.createElement('canvas'); a.width = img.w; a.height = img.h; a.getContext('2d').putImageData(new ImageData(img.data, img.w, img.h), 0, 0);
  if (scale === 1) return a;
  const c = document.createElement('canvas'); c.width = img.w * scale; c.height = img.h * scale; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(a, 0, 0, c.width, c.height); return c;
}

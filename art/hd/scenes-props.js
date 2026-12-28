// HD-2D 場景的立體道具（樹、草叢、石頭、蘑菇、樹幹…）：用 core.js 疊零件，再依場景的光打光。
import { sprite as coreSprite, light, rng, TEX } from './core.js';
import { noise, hex, put, clamp, layer, blit, haze, blur, over, paint, pick, mix, grad, HZ, OX, PW } from './scene.js';

/* core.js 的 tube 對外框裡每一格都掃全部線段，大樹幹佔掉建場景一半以上的時間。
   這裡改成每段只掃自己附近的格子，取捨規則相同，畫出來逐格一樣。 */
function tube(S, pts, o = {}) {
  const P = [], n = pts.length;
  let lx = Infinity, hx = -Infinity, ly = Infinity, hy = -Infinity, R = 0;
  const add = (x, y, r) => { P.push(x, y, r); if (x < lx) lx = x; if (x > hx) hx = x; if (y < ly) ly = y; if (y > hy) hy = y; if (r > R) R = r; };
  for (let i = 0; i < n - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)], k = Math.max(2, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / 1.5));
    const at = (a, t) => o.straight ? p1[a] + (p2[a] - p1[a]) * t : .5 * (2 * p1[a] + (p2[a] - p0[a]) * t + (2 * p0[a] - 5 * p1[a] + 4 * p2[a] - p3[a]) * t * t + (3 * p1[a] - p0[a] - 3 * p2[a] + p3[a]) * t * t * t);
    for (let j = 0; j < k; j++) { const t = j / k; add(at(0, t), at(1, t), at(2, t)); }
  }
  add(pts[n - 1][0], pts[n - 1][1], pts[n - 1][2]); R += 1;
  const x0 = Math.max(0, Math.floor(lx - R)), x1 = Math.min(S.w - 1, Math.ceil(hx + R)), y0 = Math.max(0, Math.floor(ly - R)), y1 = Math.min(S.h - 1, Math.ceil(hy + R));
  if (x1 < x0 || y1 < y0) return S.part(0, 0, 0, 0, () => null, o);
  const W = x1 - x0 + 1, N = W * (y1 - y0 + 1), segs = P.length / 3 - 1, bd = new Float64Array(N).fill(1), si = new Int32Array(N).fill(-1), st = new Float64Array(N);
  for (let i = 0; i < segs; i++) {
    const ax = P[i * 3], ay = P[i * 3 + 1], ar = P[i * 3 + 2], bx = P[i * 3 + 3], by = P[i * 3 + 4], br = P[i * 3 + 5], vx = bx - ax, vy = by - ay, L = vx * vx + vy * vy || 1, m = Math.max(.35, ar, br) + 1;
    const ya = Math.max(y0, Math.floor(Math.min(ay, by) - m)), yb = Math.min(y1, Math.ceil(Math.max(ay, by) + m)), xa = Math.max(x0, Math.floor(Math.min(ax, bx) - m)), xb = Math.min(x1, Math.ceil(Math.max(ax, bx) + m));
    for (let y = ya; y <= yb; y++) for (let x = xa; x <= xb; x++) {
      const px = x + .5, py = y + .5, u = ((px - ax) * vx + (py - ay) * vy) / L, t = u < 0 ? 0 : u > 1 ? 1 : u, r0 = ar + (br - ar) * t, r = r0 > .35 ? r0 : .35, dx = px - ax - vx * t, dy = py - ay - vy * t;
      if (dx * dx + dy * dy > r * r * 1.000001) continue;
      const d = Math.hypot(dx, dy) / r, q = (y - y0) * W + x - x0;
      if (d <= bd[q]) { bd[q] = d; si[q] = i; st[q] = t; }
    }
  }
  return S.part(x0, y0, x1, y1, (x, y) => {
    const q = (y - .5 - y0) * W + x - .5 - x0, i = si[q]; if (i < 0) return null;
    const ax = P[i * 3], ay = P[i * 3 + 1], ar = P[i * 3 + 2], vx = P[i * 3 + 3] - ax, vy = P[i * 3 + 4] - ay, t = st[q], r = Math.max(.35, ar + (P[i * 3 + 5] - ar) * t), dx = x - ax - vx * t, dy = y - ay - vy * t, d = bd[q];
    return { n: [dx / r, dy / r, Math.sqrt(Math.max(0, 1 - d * d))], u: (i + t) / segs, v: (dx * -vy + dy * vx) / Math.sqrt(vx * vx + vy * vy || 1) / r };
  }, o);
}
/** 場景道具用的畫布：跟 core.js 的 sprite 一樣，只換掉較快的 tube */
export function sprite(w, h) { const s = coreSprite(w, h); s.tube = (pts, o) => tube(s, pts, o); return s; }

export const lit = (s, look, extra) => light(s, { ...look, ...extra });

/** 一團樹葉：很多小葉簇，下面暗上面亮，邊緣長出零星葉片 */
export function foliage(s, cx, cy, rx, ry, m, seed, { r = 5, n = 0, bias = 0 } = {}) {
  const R = rng(seed), N = n || Math.round(rx * ry / (r * r) * 2.6), list = [];
  for (let i = 0; i < N; i++) { const a = R() * 6.283, d = Math.sqrt(R()); list.push([cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry, r * (.65 + R() * .6)]); }
  list.sort((a, b) => b[1] - a[1]).reverse();
  list.forEach(([x, y, q], i) => {
    const b = bias - (y - cy) / ry * .2 + (cx - x) / rx * .06;
    s.ell(x, y, q, q * .78, { m, bias: b - .04, tex: (u, v, px, py) => { const t = noise(px * .75, py * .75); return t > .63 ? .9 : t < .36 ? -1 : 0; }, id: 'f' + (i % 5) });
    for (let k = 0; k < 5; k++) { const a = R() * 6.283, ex = x + Math.cos(a) * q * 1.05, ey = y + Math.sin(a) * q * .85; s.tube([[ex, ey, 1.4], [ex + Math.cos(a) * 3, ey + Math.sin(a) * 2 + 1, .5]], { m, bias: b, id: 'f' + (i % 5) }); }
  });
  return s;
}

/** 一團尖葉：一片片朝外下垂的葉尖疊成，輪廓是鋸齒，不是圓球 */
export function leaves(s, cx, cy, rx, ry, m, seed, { r = 6, bias = 0 } = {}) {
  const R = rng(seed), N = Math.round(rx * ry / (r * r) * 3.4), list = [];
  for (let i = 0; i < N; i++) { const a = R() * 6.283, d = Math.sqrt(R()); list.push([cx + Math.cos(a) * d * rx, cy + Math.sin(a) * d * ry * .9, r * (.7 + R() * .6)]); }
  list.sort((a, b) => a[1] - b[1]);
  list.forEach(([x, y, q], i) => {
    const out = (x - cx) / rx, b = bias - (y - cy) / ry * .24 - out * .06 + (R() - .5) * .14;
    s.poly([[x - q, y - q * .25], [x - q * .2, y - q * .8], [x + q * .7, y - q * .5], [x + q * 1.1 + out * 2, y + q * .15], [x + q * .3, y + q * .12], [x + out * q * .8, y + q * 1.05], [x - q * .35, y + q * .2], [x - q * 1.1 + out * 2, y + q * .5]], { m, bevel: 1.4, bias: b, id: 'f' + (i % 5) });
  });
  return s;
}

/** 草原的樹：粗糙扭曲的幹、分層的尖葉冠。回傳 {w,h,data} */
export function tree(look, pal, seed, k = 1) {
  const s = sprite(Math.round(150 * k), Math.round(170 * k)), K = pts => pts.map(([x, y, r]) => [x * k, y * k, r * k]), bark = { m: pal.bark, tex: TEX.wood(2.2) };
  s.tube(K([[75, 160, 12], [70, 136, 8], [78, 108, 7.5], [70, 80, 5]]), bark);
  s.tube(K([[74, 160, 7], [54, 169, 3], [44, 169, 1]]), bark); s.tube(K([[78, 160, 7], [98, 168, 3], [110, 169, 1]]), bark);
  s.tube(K([[75, 112, 5], [52, 96, 3], [32, 82, 1.4]]), bark); s.tube(K([[76, 104, 5], [102, 90, 3], [122, 70, 1.4]]), bark); s.tube(K([[72, 84, 4], [86, 56, 2.4], [84, 34, 1]]), bark);
  [[40, 82, 34, 17, -.14], [112, 74, 36, 18, -.18], [76, 64, 32, 17, -.2], [54, 50, 36, 20, -.02], [104, 46, 32, 18, 0], [80, 28, 30, 18, .06]]
    .forEach(([x, y, rx, ry, b], i) => leaves(s, x * k, y * k, rx * k, ry * k, pal.leaf, seed + i, { r: Math.max(2.6, 6.4 * k), bias: b }));
  return lit(s, look);
}

/** 灌木叢：同樣的尖葉 */
export function bush(look, m, seed, w = 44, h = 28) {
  const s = sprite(w, h); leaves(s, w / 2, h * .62, w * .4, h * .32, m, seed, { r: Math.max(2.6, w * .1) });
  return lit(s, look);
}

/** 稜角分明的岩塊：兩三個切面加裂縫，不用圓滑的倒角 */
export function crag(look, m, seed, w = 32, h = 20, moss) {
  const s = sprite(w, h), R = rng(seed), tx = TEX.rock(1.3), top = [w * (.3 + R() * .14), 1], ridge = [w * (.5 + R() * .1), h * (.42 + R() * .2)];
  s.poly([[1, h - 1], [w * .06, h * (.46 + R() * .16)], [w * .22, h * .16], top, ridge, [w * .46, h - 1]], { m, bevel: 2, tex: tx, bias: .08 });
  s.poly([top, [w * .66, h * (.1 + R() * .2)], [w * .76, h * .34], ridge], { m, bevel: 1.5, tex: tx, bias: .2 });
  s.poly([ridge, [w * .76, h * .34], [w * .92, h * (.44 + R() * .2)], [w - 1, h - 1], [w * .46, h - 1]], { m, bevel: 2, tex: tx, bias: -.22 });
  s.tube([[top[0], h * .2, .6], [ridge[0] - w * .1, h * .6, .5], [ridge[0] - w * .08, h * .86, .4]], { m, bias: -.45, straight: true });
  if (moss) for (let i = 0; i < w / 5; i++) { const x = w * .18 + R() * w * .5, y = h * .14 + R() * h * .14 + 1; s.poly([[x - 3, y], [x + 1, y - 2], [x + 4, y], [x + 1, y + 3]], { m: moss, bevel: 1 }); }
  return lit(s, look);
}

/** 插在地上的戰旗（破邊）與斷劍 */
export function banner(look, cloth, seed, h = 56) {
  const s = sprite(34, h + 4);
  s.tube([[6, h + 3, 1.4], [8, 3, 1.2]], { m: 'wood', straight: true }); s.poly([[5, 3], [8, 0], [11, 3]], { m: 'steel', bevel: 1 });
  s.poly([[9, 6], [30, 9], [26, 15], [32, 22], [22, 23], [27, 33], [18, 29], [14, 35], [8, 31]], { m: cloth, bevel: 3, tex: (u, v, x) => (x % 7 < 2 ? -.7 : 0) });
  s.poly([[16, 12], [20, 18], [16, 24], [12, 18]], { m: 'gold', bevel: 1 });
  return lit(s, look);
}
export function sword(look, h = 34) {
  /* 斜插、寬刃、短護手：直立的細劍遠看像十字架 */
  const s = sprite(Math.round(h * .8) + 8, h + 2), tipX = 6, tipY = h + 1, gx = tipX + h * .42, gy = h * .3, hx = gx + h * .16, hy = gy - h * .24;
  s.poly([[tipX, tipY], [tipX + 1, tipY - 6], [gx - 3, gy - 2], [gx + 3, gy + 2], [tipX + 6, tipY - 3]], { m: 'steel', bevel: 2.5, spec: .8 });
  s.tube([[tipX + 3, tipY - 6, .5], [gx, gy, .5]], { m: 'steel', bias: -.35, straight: true });
  s.tube([[gx - 4.5, gy - 3, 1.6], [gx + 4.5, gy + 3, 1.6]], { m: 'copper', straight: true });
  s.tube([[gx, gy - 1, 1.5], [hx, hy, 1.5]], { m: 'leather', straight: true }); s.ell(hx + .5, hy - 1, 2.2, 2.2, { m: 'gold' });
  return lit(s, look);
}

/** 崩掉一半的石造瞭望塔 */
export function tower(look, m, seed, w = 56, h = 96) {
  const s = sprite(w, h), R = rng(seed), brick = (u, v, x, y) => (y % 7 === 0 || (x + (Math.floor(y / 7) % 2) * 6) % 12 === 0 ? -1.2 : noise(x * .3, y * .3) > .66 ? .5 : 0);
  s.poly([[6, h - 1], [10, h * .2], [16, h * .22], [18, h * .08], [26, h * .14], [30, h * .3], [w - 16, h * .34], [w - 8, h - 1]], { m, bevel: 6, tex: brick });
  s.poly([[w * .34, h * .52], [w * .34, h * .42], [w * .42, h * .37], [w * .5, h * .42], [w * .5, h * .52]], { m: 'ink', bevel: 1 });
  s.poly([[w * .36, h - 1], [w * .36, h * .8], [w * .47, h * .74], [w * .58, h * .8], [w * .58, h - 1]], { m: 'ink', bevel: 1 });
  for (let i = 0; i < 5; i++) { const x = 2 + R() * (w - 14), y = h - 3 - R() * 5; s.poly([[x, y], [x + 4 + R() * 5, y - 4], [x + 12, y + 2], [x + 3, h - 1]], { m, bevel: 1.5, bias: -.1 }); }
  return lit(s, look);
}

export function rock(look, m, seed, w = 32, h = 20, moss) {
  const s = sprite(w, h), R = rng(seed);
  const pts = [[2, h - 2], [w * .08, h * .5], [w * (.25 + R() * .1), h * .14], [w * .6, h * (.06 + R() * .14)], [w * .9, h * .46], [w - 2, h - 2]];
  s.poly(pts, { m, bevel: Math.min(w, h) * .45, tex: TEX.rock(1) });
  s.poly([[w * .5, h - 2], [w * .6, h * .45], [w * .82, h * .4], [w * .93, h - 2]], { m, bevel: 5, tex: TEX.rock(1.3), bias: -.08 });
  if (moss) s.shade(0, 0, w, h * .45, (x, y) => noise(x * .4, y * .4) > .45 ? .12 : 0);
  if (moss) for (let i = 0; i < w / 3; i++) s.ell(w * .2 + R() * w * .55, h * .13 + R() * h * .2 + 1, 2.4, 1.5, { m: moss, tex: TEX.fur(1) });
  return lit(s, look);
}

/** 蘑菇一叢；glowing 時傘蓋自己發亮 */
export function shrooms(look, cap, seed, glowing = 0, w = 40, h = 36) {
  const s = sprite(w, h), R = rng(seed);
  [[w * .42, h * .42, w * .25], [w * .74, h * .64, w * .15], [w * .17, h * .72, w * .12]].forEach(([x, y, r], i) => {
    s.tube([[x + 1, h - 2, r * .34], [x - 1, y + r * .3, r * .22]], { m: 'bone', bias: -.1 });
    s.ell(x, y + r * .22, r * .9, r * .22, { m: 'bone', bias: -.3, glow: glowing * .5 });
    s.part(x - r, y - r, x + r, y + r * .25, (px, py) => { const u = (px - x) / r, v = (py - y - r * .2) / (r * .85), d = u * u + v * v; return d > 1 || v > 0 ? null : { n: [u, v, Math.sqrt(1 - d)], u, v }; }, { m: cap, glow: glowing });
    for (let k = 0; k < 4 + (i ? 0 : 3); k++) s.ell(x + (R() - .5) * r * 1.4, y - R() * r * .45, 1.3, 1, { m: 'white', glow: glowing, bias: .1 });
  });
  return lit(s, look);
}

/** 直接在圖層上長一叢草（葉片由根往外彎） */
export function tuft(L, x, y, size, cols, R, n = 6) {
  const C = cols.map(c => typeof c === 'string' ? hex(c) : c);
  for (let i = 0; i < n; i++) {
    const h = size * (.45 + R() * .55), bend = (R() - .5) * size * .9, bx = x + (R() - .5) * size * .7, c = Math.floor(R() * (C.length - 1));
    for (let k = 0; k <= h; k++) { const t = k / (h || 1); put(L, bx + bend * t * t, y - k + bend * t * t * t * .25, C[t > .7 ? c + 1 : c]); if (size > 12 && t < .55) put(L, bx + bend * t * t + 1, y - k, C[c]); }
  }
}
export function flower(L, x, y, s, col, stem = '#2f6a34') {
  const c = hex(col), st = hex(stem), h = Math.round(2 + s * 3);
  for (let k = 0; k < h; k++) put(L, x, y - k, st);
  const r = s > 1.1 ? 1 : 0;
  put(L, x, y - h, r ? hex('#ffd23c') : c);
  if (r) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => put(L, x + a, y - h + b, c)); else if (s > .7) put(L, x + 1, y - h, c);
}

/** 山稜／林線：top(x) 回傳稜線高度；面向主光（左）的坡亮一點 */
export function ridge(L, top, bottom, cols, { lightK = .5, rough = 1, rim } = {}) {
  const C = cols.map(hex), Rm = rim && hex(rim);
  for (let x = -OX; x < PW - OX; x++) {
    const t0 = Math.round(top(x) + (noise(x * .2, 3) - .5) * 3 * rough), sl = (top(x - 5) - top(x + 5)) / 10;
    for (let y = t0; y < bottom; y++) {
      const d = (y - t0) / Math.max(1, bottom - t0), n = noise(x * .06 + y * .03, y * .11) - .5;
      const t = clamp(.45 + sl * lightK + n * .5 * rough - d * .25), i = t * (C.length - 1), c = C[Math.round(i)];
      put(L, x, y, y === t0 && Rm && sl > -.1 ? Rm : c);
    }
  }
}

/** 地平線上的一排矮樹叢：把「天地交界的直線」打散。list=[[x,y,寬,高]] */
export function band(back, look, mats, list, seed, fogCol, fogK, r = 1) {
  const L = layer();
  [...list].sort((a, b) => a[1] - b[1]).forEach(([x, y, w, h], i) => blit(L, bush(look, mats[i % mats.length], seed + i, w, h), x, y));
  haze(L, fogCol, fogK); over(back, blur(L, r));
}
/** 沿地平線排出 band 要的清單 */
export function row(seed, n, y, dy, w, gap = [0, 0]) {
  const R = rng(seed), out = [];
  for (let i = 0; i < n; i++) { const x = (i + R()) * 480 / n, k = .5 + R() * .8; if (x > gap[0] && x < gap[1]) continue; out.push([x, Math.round(y + R() * dy), Math.round(w * k) + 8, Math.round(w * k * .6) + 6]); }
  return out;
}

/** 寬版兩側的 band 清單：左右各 n 叢（中央的清單不動） */
export function sideRow(seed, n, y, dy, w) {
  const R = rng(seed), out = [];
  if (OX) for (const x0 of [-OX, 480]) for (let i = 0; i < n; i++) { const k = .5 + R() * .8; out.push([x0 + (i + R()) * OX / n, Math.round(y + R() * dy), Math.round(w * k) + 8, Math.round(w * k * .6) + 6]); }
  return out;
}

/** 地上的一灘影子（邊緣帶雜訊，像樹影） */
export function shade(L, cx, cy, rx, ry, col, k) {
  paint(L, (x, y) => { const d = Math.hypot((x - cx) / rx, (y - cy) / ry) + (noise(x * .1, y * .2) - .5) * .7; return d < 1 ? [...col, k * clamp((1 - d) * 3)] : null; }, cy - ry * 2 | 0, cy + ry * 2);
}
/** 舞台前緣：地面切面，像模型底座。edge(x) 是邊線高度；top 兩色(中央亮、兩側)、fringe 垂下的草／雪 3 色、soil 土層 5 色 */
export function lip(L, edge, top, fringe, soil, drop = 7) {
  const F = fringe.map(hex), S = soil.map(hex), T = top.map(hex);
  paint(L, (x, y) => {
    const e = Math.round(edge(x)); if (y < e - 1) return null; if (y < e + 1) return T[Math.abs(x - 240) < 130 ? 0 : 1];
    const d = y - e; if (d < 2 + noise(x * .45, 1) * drop) return pick(F, 1 - d / 8, x, y);
    return pick(S, .68 - d / 30 + (noise(x * .12, y * .17) * .7 + noise(x * .4, y * .4) * .3 - .5) * 1.2, x, y);
  }, 232);
}

export const P = list => list.map(hex);
export const sky = (L, cols, h = 108) => { const C = P(cols); paint(L, (x, y) => grad(C, y / h), 0, HZ + 6); };
/* 雲：上緣受光、下緣轉暗 */
export function cloud(L, cx, cy, rx, ry, cols, a = 1, k = 1) {
  const C = P(cols);
  paint(L, (x, y) => {
    const u = (x - cx) / rx, v = (y - cy) / ry; if (u * u + (v > 0 ? v * v * 2.6 : v * v) >= 1.25) return null;
    const n = noise(x * .08 + k * 7, y * .13) * .8 + noise(x * .23, y * .28) * .35, d = 1.25 - u * u - (v > 0 ? v * v * 2.6 : v * v) - n * 1.1;
    return d <= 0 ? null : [...pick(C, clamp(v * .7 + .45 + u * .18 - n * .35), x, y), clamp(d * 4) * a];
  }, cy - ry * 2 | 0, cy + ry * 2);
}
export const spr = (w, h, look, f) => { const s = sprite(w, h); f(s); return lit(s, look); };
/* 一根水晶（可發光） */
export function crystal(s, x, base, h, w, lean, m, glowing) {
  const tx = x + lean, top = base - h;
  s.poly([[x - w, base], [x - w * .8 + lean * .6, top + w * 1.6], [tx, top], [x, base]], { m, bevel: 2, glow: glowing * .7, bias: .1, spec: .8 });
  s.poly([[x, base], [tx, top], [x + w * .8 + lean * .6, top + w * 1.4], [x + w, base]], { m, bevel: 2, glow: glowing * .35, bias: -.2 });
  s.tube([[tx, top + 1, .6], [x - w * .1 + lean * .2, base - h * .45, .8], [x, base - 1, .5]], { m: [m[0], m[0], m[0], m[1], m[2], m[3]], glow: .8, straight: true });
}

/** 地平線上的起伏：上緣是稜線、下緣參差淡出，把天地交界的直線蓋掉。top/bot 是 x → y */
export function mound(L, top, bot, cols, { fog, fogK = 0, rim, a = 1 } = {}) {
  const C = cols.map(hex), F = fog && hex(fog), Rm = rim && hex(rim);
  for (let x = -OX; x < PW - OX; x++) {
    const t0 = Math.round(top(x)), b = bot(x), sl = (top(x - 4) - top(x + 4)) / 8;
    for (let y = t0; y < b; y++) {
      const d = (y - t0) / Math.max(1, b - t0), t = clamp(.55 + sl * .7 - d * .45 + (noise(x * .11 + y * .05, y * .2) - .5) * .8);
      let c = y === t0 && Rm ? Rm : pick(C, t, x, y); if (F) c = mix(c, F, fogK);
      put(L, x, y, c, a * (d > .55 ? clamp((1 - d) / .45) : 1));
    }
  }
}

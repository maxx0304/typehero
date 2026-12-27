// HD-2D 場景的立體道具（樹、草叢、石頭、蘑菇、樹幹…）：用 core.js 疊零件，再依場景的光打光。
import { sprite, light, noise, rng, TEX } from './core.js';
import { hex, put, clamp, layer, blit, haze, blur, over, paint, pick } from './scene.js';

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

/** 圓冠樹（草原用）。回傳 {w,h,data} */
export function tree(look, pal, seed, k = 1) {
  const s = sprite(Math.round(150 * k), Math.round(170 * k)), K = pts => pts.map(([x, y, r]) => [x * k, y * k, r * k]), bark = { m: pal.bark, tex: TEX.wood(1.6) };
  s.tube(K([[75, 158, 11], [73, 138, 9], [76, 110, 8], [72, 84, 6]]), bark);
  s.tube(K([[74, 160, 7], [58, 168, 3], [50, 169, 1]]), bark); s.tube(K([[77, 160, 7], [95, 168, 3], [104, 169, 1]]), bark);
  s.tube(K([[75, 112, 5], [52, 90, 3.5], [40, 72, 2]]), bark); s.tube(K([[75, 104, 5], [100, 86, 3.5], [112, 70, 2]]), bark);
  [[44, 72, 36, 28, -.12], [108, 68, 36, 28, -.16], [78, 76, 36, 24, -.2], [52, 46, 36, 30, 0], [100, 42, 36, 30, -.02], [74, 30, 36, 28, .04], [72, 58, 28, 22, .02]]
    .forEach(([x, y, rx, ry, b], i) => foliage(s, x * k, y * k, rx * k, ry * k, pal.leaf, seed + i, { r: Math.max(2.4, 6 * k), bias: b }));
  return lit(s, look);
}

/** 樹叢 */
export function bush(look, m, seed, w = 44, h = 28, flowers) {
  const s = sprite(w, h); foliage(s, w / 2, h * .66, w * .4, h * .34, m, seed, { r: Math.max(2.4, w * .09) });
  if (flowers) { const R = rng(seed + 3); for (let i = 0; i < w / 5; i++) { const x = 6 + R() * (w - 12), y = h * .32 + R() * h * .42; s.ell(x, y, 1.7, 1.5, { m: flowers, glow: .35 }); } }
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
  for (let x = 0; x < 480; x++) {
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

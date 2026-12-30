/* 海龜頭盔。照 docs/research/art/gear/turtle_c_hat.md 的設定單畫，要改造型先改設定單。 */
import { forge } from './forge.mjs';
export const key = 'turtle_c_hat';
const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const line = (x, y, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy); };
const DOME = [[17, 4], [30, 4], [37, 8], [42, 15], [44, 27.5], [4, 27.5], [6, 15], [10, 8]];
const A = [17.5, 10], B = [30, 10], C = [33.5, 18.5], D = [30, 27.5], E = [17.5, 27.5], F = [14, 18.5];
const SEAM = [[A, B], [B, C], [C, D], [E, F], [F, A], [A, [13.5, 5.5]], [B, [33.5, 5.5]], [C, [43.5, 18.5]], [F, [4.5, 18.5]]];
const seam = (x, y) => SEAM.some(([p, q]) => line(x, y, p, q) < .55), edge = (x, y) => !inside(x, y, DOME) || seam(x, y);
const NOSE = [[20.5, 29], [27.5, 29], [26.5, 35], [24, 39.5], [21.5, 35]], CHEEK = [[4.5, 32], [13.5, 32], [13, 37], [15.5, 41.5], [11.5, 45], [7, 41]];
export const grid = () => forge((x, y) => {
  const X = x + .5, Y = y + .5, m = X > 24 ? 48 - X : X, right = X > 24;
  if (inside(X, Y, NOSE)) return { m: 'horn', h: .8, lvl: X < 22.6 ? 0 : X < 25 ? 1 : 2 };
  /* 殼邊：中間厚、兩端微微上翹 */
  const top = 26.6 - (m < 8 ? (8 - m) * .25 : 0), bot = 31.6 - (m < 8 ? (8 - m) * .3 : 0) + (m > 17 ? (m - 17) * .3 : 0);
  if (m > 2 && Y > top && Y < bot) return { m: 'sand', h: .8, lvl: Math.min(3, ([9.5, 17].some(v => Math.abs(m - v) < .5) ? 3 : Y < top + 1.3 ? 0 : Y > bot - 1.5 ? 2 : 1) + (X > 38 ? 1 : 0)) };
  if (inside(X, Y, DOME)) {
    if (seam(X, Y)) return { m: 'carap', h: .8, lvl: 3 };
    const base = X + Y * .7 < 26 ? 0 : X + Y * .5 < 43 ? 1 : 2;                      // 整個圓頂的明暗：左上亮、右下暗
    return { m: 'carap', h: .8, lvl: edge(X + 1.7, Y + 1.7) ? Math.min(2, base + 1) : edge(X - 1.3, Y - 1.3) ? Math.max(0, base - 1) : base };
  }
  if (inside(m, Y, CHEEK)) return { m: 'sand', h: .8, lvl: Math.min(3, (Y < 33.5 ? 2 : m < 9 ? 0 : m < 12 ? 1 : 2) + (right ? 1 : 0)) };
  if (m > 11 && Y > 30 && Y < 41 - (24 - m) * .15) return { m: 'dark', h: .8, lvl: Y < 34 ? 3 : 2 };
  return null;
});

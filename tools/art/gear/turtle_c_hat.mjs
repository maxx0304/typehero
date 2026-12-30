/* 龜甲盔。照 docs/research/art/gear/turtle_c_hat.md 的設定單畫，要改造型先改設定單。 */
import { forge } from './forge.mjs';
export const key = 'turtle_c_hat';
const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const line = (x, y, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy); };
/* 正面，只寫左半邊（m＝離左邊多遠，中線 24）；右半邊整個暗一階，才有光從左上來的感覺 */
const DOME = [[24.1, 4], [18.5, 5.5], [12, 10], [8, 17], [8, 23], [24.1, 28]], SEAM = [[[24.1, 7.6], [18.6, 7.6]], [[18.6, 7.6], [15, 13.8]], [[15, 13.8], [18.6, 21]], [[15, 13.8], [7.5, 13.8]], [[18.6, 7.6], [16.6, 5.6]]];
const BROW = [[1.6, 9.5], [6.5, 15.5], [15, 19.5], [24.1, 23.5], [24.1, 28.6], [13.5, 24.2], [5.5, 20.5]];
const NOSE = [[20.8, 24.6], [24.1, 21], [24.1, 41], [22, 35.5]], SLIT = [[9, 22], [24.1, 28], [24.1, 43], [20, 43], [18, 33], [9, 29]];
const CHEEK = [[9.4, 28], [20.6, 32.6], [21.6, 37.5], [19.6, 45.5], [14.4, 42.5], [10, 36]];
const WING = [[[6, 20.5], [10.5, 23], [10.4, 30], [1.4, 30.6]], [[4, 31], [10.2, 30.2], [13, 40], [3.4, 40]]];     // 兩層往外張的護頸片
export const grid = () => forge((x, y) => {
  const X = x + .5, Y = y + .5, right = X > 24, m = right ? 48 - X : X, out = (P, a, b) => !inside(m + a, Y + b, P), R = right ? 1 : 0, cap = v => Math.max(0, Math.min(3, v));
  if (inside(m, Y, NOSE)) return { m: 'horn', h: .8, lvl: cap(m > 23 && !right ? 0 : 1 + R) };
  if (inside(m, Y, BROW)) return { m: 'sand', h: .8, lvl: cap((out(BROW, 0, -1.3) ? 0 : out(BROW, 0, 1.5) ? 2 : 1) + R) };
  if (inside(m, Y, CHEEK)) return { m: 'sand', h: .8, lvl: cap((m < 13 ? 1 : m < 17 ? 1 : 2) + (out(CHEEK, 0, -1.3) ? -1 : 0) + R) };
  if (inside(m, Y, DOME)) {
    const s = (a, b) => SEAM.some(([p, q]) => line(m + a, Y + b, p, q) < .55);
    if (s(0, 0)) return { m: 'carap', h: .8, lvl: 3 };
    return { m: 'carap', h: .8, lvl: cap(Math.min(2, (out(DOME, 0, -1.4) || s(0, -1.4) || s(-1.3, 0) ? 0 : 1) + R)) };
  }
  for (const W of WING) if (inside(m, Y, W)) return out(W, 0, 1.6) ? { m: 'sand', h: .8, lvl: cap(1 + R) } : { m: 'carap', h: .8, lvl: cap(Math.min(2, (out(W, 0, -1.6) ? 2 : 1) + R)) };
  if (inside(m, Y, SLIT)) return { m: 'dark', h: .8, lvl: 3 };
  return null;
});

/* 龜甲胸甲。照 docs/research/art/gear/turtle_c_vest.md 的設定單畫，要改造型先改設定單。 */
import { forge } from './forge.mjs';
export const key = 'turtle_c_vest';
const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const line = (x, y, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy); };
/* 正面，只寫左半邊（中線 24）；右半邊整個暗一階，跟龜甲盔同一種做法 */
const BEAK = [[19.8, 30], [24.1, 28], [24.1, 41], [21.6, 36.5]];
const COLLAR = [[13.6, 5.5], [17, 5.5], [24.1, 12.5], [24.1, 16.6], [12.6, 10]], NECK = [[17, 6.5], [24.1, 6.5], [24.1, 13]];
const CHEST = [[11.4, 9.6], [24.1, 16.4], [24.1, 32], [17, 28.5], [11.4, 22]], SEAM = [[[24.1, 18.6], [18.4, 18.2]], [[18.4, 18.2], [15.2, 23]], [[15.2, 23], [18, 29]], [[15.2, 23], [11, 20.5]], [[18.4, 18.2], [15.5, 12.5]], [[11.6, 9], [11.6, 24]]];
const RIM = [[11, 21], [17, 27.4], [24.1, 30.4], [24.1, 33.8], [16, 31], [11, 25.4]];
const SHOULDER = [[[11.4, 8], [7, 4.6], [3.2, 7.6], [1.2, 18.6], [10.8, 15.4]], [[3.4, 19.2], [10.8, 16.8], [10.8, 23.6], [1.8, 27.8]]];     // 往外下斜，蓋住手臂；平的會像蝴蝶結
const TASSET = [[14.6, 32.4], [20.6, 34.6], [18.8, 45], [8.8, 40.6]], LINER = [[13.6, 26], [24.1, 32], [24.1, 42], [16, 40]];
export const grid = () => forge((x, y) => {
  const X = x + .5, Y = y + .5, right = X > 24, m = right ? 48 - X : X, R = right ? 1 : 0, out = (P, a, b) => !inside(m + a, Y + b, P), cap = (v, hi = 3) => Math.max(0, Math.min(hi, v));
  const plate = P => out(P, 0, 1.7) ? { m: 'sand', h: .8, lvl: cap(1 + R) } : { m: 'carap', h: .8, lvl: cap((out(P, 0, -1.5) ? 0 : 1) + R, 2) };      // 殼片：上緣亮、下緣沙色殼邊
  if (inside(m, Y, BEAK)) return { m: 'horn', h: .8, lvl: cap(m > 23 && !right ? 0 : 1 + R) };
  if (inside(m, Y, COLLAR)) return { m: 'sand', h: .8, lvl: cap((out(COLLAR, 1, -1.2) ? 0 : out(COLLAR, 0, 1.5) ? 2 : 1) + R) };
  if (inside(m, Y, NECK)) return { m: 'dark', h: .8, lvl: 3 };
  if (inside(m, Y, RIM)) return { m: 'sand', h: .8, lvl: cap((out(RIM, .8, -1.2) ? 0 : out(RIM, 0, 1.4) ? 2 : 1) + R) };
  if (inside(m, Y, CHEST)) {
    const s = (a, b) => SEAM.some(([p, q]) => line(m + a, Y + b, p, q) < .55);
    return { m: 'carap', h: .8, lvl: s(0, 0) ? 3 : cap((s(0, -1.4) || s(-1.4, 0) ? 0 : 1) + R, 2) };
  }
  for (const P of SHOULDER) if (inside(m, Y, P)) return plate(P);
  if (inside(m, Y, TASSET)) return plate(TASSET);
  if (inside(m, Y, LINER)) return { m: 'dark', h: .8, lvl: Math.floor(Y) % 3 ? 2 : 3 };
  return null;
});

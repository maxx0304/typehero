/* 浪花長弓（魔物：海鷗）。照 docs/research/art/gear/tide_bow.md 的設定單畫，要改造型先改設定單。 */
import { forge, R2 } from './forge.mjs';
export const key = 'tide_bow';
/* a＝離握把中心多遠（沿著弦），p＝離弦多遠（正＝左上，箭射出的方向）。兩支弓臂對稱，只寫一邊的輪廓。
   羽毛就是輪廓上的兩個大台階；另外加細羽毛在 48 格會變成亂鋸齒（試過兩次） */
const O = [28, 28];
const OUT = [[0, 12.4], [4.2, 12.4], [8, 16.4], [11.5, 18.8], [19.2, 16.8], [17.2, 13.6], [24.6, 10.4], [22, 7.4], [26.2, 1.4], [25, -.4]];
const IN = [[21, 4.8], [16.5, 10], [12.5, 12], [8.5, 11.2], [4.2, 8.8], [0, 8.8]], POLY = [...OUT, ...IN];
const inside = (x, y) => { let c = false; for (let i = 0, j = POLY.length - 1; i < POLY.length; j = i++) { const [a, b] = POLY[i], [d, e] = POLY[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const dist = (x, y, L) => Math.min(...L.slice(1).map((q, i) => { const p = L[i], dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy); }));
const EDGE = [OUT.at(-1), ...IN];
export const grid = () => forge((x, y) => {
  const dx = x + .5 - O[0], dy = y + .5 - O[1], q = (dx - dy) * R2, p = (-dx - dy) * R2, a = Math.abs(q);
  if (inside(Math.max(a, .01), p)) {
    if (a < 3.9) return { m: 'beak', h: .8, lvl: (q + 40 + p * .5) % 2.6 < .8 ? 3 : p > 10.8 ? 1 : 2 };
    if (a < 5.6) return { m: 'sea', h: .8, lvl: p > 11.4 ? 1 : 2 };
    if (a > 22.4 || (p > 8.6 && a > 21) || (p > 13.6 && a > 15.6)) return { m: 'slate', h: .8, lvl: 3 };   // 每片羽毛的黑尖
    const e = dist(a, p, EDGE);
    return { m: 'slate', h: .8, lvl: e < 1.15 ? 0 : e < 2.9 ? 2 : 1 };                                     // 內緣白邊、靠內暗、外面亮
  }
  if (Math.abs(p - .35) < .5 && a < 25) return { m: 'foam', h: .8, lvl: a < 7 ? 0 : a < 17 ? 1 : 2 };
  return null;
});

/* 浪花連弩（魔物：螃蟹）。照 docs/research/art/gear/tide_crossbow.md 的設定單畫，要改造型先改設定單。 */
import { forge, uv } from './forge.mjs';
export const key = 'tide_crossbow';
/* u＝沿弩身往箭頭，v＝左上。弩臂兩邊對稱，只寫一邊的輪廓 [u, |v|]：外緣到外鉗尖、鉗口缺口、內鉗尖、內緣 */
const FRONT = [[40, 0], [39.6, 5], [42.6, 8.6], [41, 14.6], [35, 19.4], [24, 19.8]], BACK = [[29.5, 17], [34.4, 14.4], [30.5, 12.6], [25, 12.6], [28.5, 9.4], [34.5, 8], [36.6, 5], [36.6, 0]], CLAW = [...FRONT, ...BACK];
const inside = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const line = (x, y, p, q) => { const dx = q[0] - p[0], dy = q[1] - p[1], t = Math.max(0, Math.min(1, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy))); return Math.hypot(x - p[0] - t * dx, y - p[1] - t * dy); };
const dist = (x, y, L) => Math.min(...L.slice(1).map((q, i) => line(x, y, L[i], q)));
export const grid = () => forge((x, y) => {
  const [u, v] = uv(x, y, 5, 43), w = Math.abs(v);
  if (u > 46 && u < 53.5 && w <= (53.5 - u) * .5) return { m: 'foam', h: .8, lvl: v > .7 ? 0 : v > -.7 ? 1 : 2 };
  if (u > 41 && u <= 46 && w <= 1.1) return { m: 'wood', h: .8, lvl: v > 0 ? 0 : 2 };
  if (u > 20.5 && u < 34 && w <= Math.min(3.7, (u - 20.5) + 2.2, (34 - u) + 2.2)) return { m: 'sea', h: .8, lvl: [24.4, 28, 31.6].some(s => Math.abs(u - s) < .5) ? 3 : v > 1.4 ? 0 : v > -1.4 ? 1 : 2 };
  if (u >= 34 && u < 36.6 && w <= 3) return { m: 'gold', h: .8, lvl: v > 1.4 ? 0 : v > -.6 ? 1 : v > -1.8 ? 2 : 3 };
  if (inside(u, w, CLAW)) {
    const f = dist(u, w, FRONT);                                                   // 光從左上來：上面那隻外緣受光，下面那隻朝右下、整隻暗一階
    return { m: 'coral', h: .8, lvl: Math.min(3, (f < 2.2 ? 0 : f < 4.6 ? 1 : 2) + (v < 0 ? 1 : 0)) };
  }
  if (u > 1 && u < 21) {
    const half = u < 9 ? 3.4 - (u > 6 ? (u - 6) * .45 : 0) : 2;                    // 後托厚，往前收
    if (w <= half) {
      if (u < 2.8) return { m: 'gold', h: .8, lvl: v > .5 ? 1 : 3 };
      if (u > 11 && u < 17.5) return { m: 'coral', h: .8, lvl: (u + v * .8) % 3 < .9 ? 3 : v > .2 ? 1 : 2 };
      return { m: 'wood', h: .8, lvl: v > half * .35 ? 0 : v > -half * .3 ? 1 : v > -half * .7 ? 2 : 3 };
    }
  }
  if (u > 17.6 && u < 19.4 && v < 0 && v > -5) return { m: 'gold', h: .8, lvl: 2 };
  if (line(u, w, [25.6, 11.8], [19.4, 2]) < .5) return { m: 'slate', h: .8, lvl: 0 };
  return null;
});

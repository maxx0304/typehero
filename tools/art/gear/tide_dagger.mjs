/* 浪花雙刀（魔物：螳螂蝦）。照 docs/research/art/gear/tide_dagger.md 的設定單畫，要改造型先改設定單。 */
import { forge } from './forge.mjs';
export const key = 'tide_dagger';
/* 中心線：握柄直，刀身一路往上彎。每格找最近的一點，s＝離柄尾多遠，w＝離中心線多遠（正＝刀背、左上） */
const A0 = 31, A1 = 74, GRIP = 13, LEN = 52, path = [];
for (let s = 0, x = 4.5, y = 42.5; s <= LEN; s += .1) {
  const a = (A0 + (A1 - A0) * Math.max(0, (s - GRIP) / (LEN - GRIP)) ** 1.15) * Math.PI / 180;
  path.push([s, x, y, a]); x += Math.cos(a) * .1; y -= Math.sin(a) * .1;
}
const seg = (k, pts) => { for (let i = 1; i < pts.length; i++) if (k <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + (q - p) * (k - a) / (b - a); } return pts.at(-1)[1]; };
export const grid = () => forge((x, y) => {
  const X = x + .5, Y = y + .5; let d = 1e9, p; for (const q of path) { const e = (X - q[1]) ** 2 + (Y - q[2]) ** 2; if (e < d) { d = e; p = q; } }
  const [s, px, py, a] = p, w = -(X - px) * Math.sin(a) - (Y - py) * Math.cos(a), al = (X - px) * Math.cos(a) - (Y - py) * Math.sin(a);
  if (Math.abs(al) > .8) return null;
  if (s < 3) return Math.abs(w) <= 1.5 + s * .3 ? { m: 'gold', h: .8, lvl: w > .6 ? 1 : w > -.8 ? 2 : 3 } : null;
  const g = s - 13.4 - Math.abs(w) * .22;                                       // 護手：小，兩端微微往刀身收
  if (Math.abs(g) <= 1.35 && Math.abs(w) <= 5.2) return { m: 'gold', h: .8, lvl: w > 3.6 && g > 0 ? 0 : w > .5 ? 1 : w > -2.5 ? 2 : 3 };
  if (s < 13) return Math.abs(w) <= 1.9 ? { m: 'coral', h: .8, lvl: (s + w * .8) % 3 < .9 ? 3 : w > .2 ? 1 : 2 } : null;   // 斜纏的握柄
  if (s < 17) return Math.abs(w) <= 2.5 ? { m: 'shell', h: .8, lvl: w > .8 ? 1 : w > -1 ? 2 : 3 } : null;
  const k = (s - 17) / (LEN - 17), hi = seg(k, [[0, 2.2], [.6, 3.4], [.69, 4.9], [.72, 2.2], [1, .3]]), lo = seg(k, [[0, 2.3], [.4, 3.2], [.68, 4.5], [.86, 3.4], [1, .4]]);
  if (w > hi || w < -lo) return null;
  const e = w + lo;                                                              // 離刀刃多遠：浪花在刀刃，自己亮
  if (e < 1.1) return { m: 'foam', h: .8, lvl: 0 };
  if (e < 2) return { m: 'foam', h: .8, lvl: 1 };
  if (e < 2.8 && k < .93) return { m: 'foam', h: .8, lvl: 2 };
  const t = (w + lo) / (hi + lo);
  if (Math.abs(t - .6) < .07 && ((k > .16 && k < .28) || (k > .5 && k < .6))) return { m: 'steel', h: .8, lvl: 0 };
  return { m: 'steel', h: .8, lvl: t < .66 ? 2 : t < .8 ? 3 : 4 };
});

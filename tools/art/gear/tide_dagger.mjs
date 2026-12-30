/* 浪花雙刀（魔物：螳螂蝦）。照 docs/research/art/gear/tide_dagger.md 的設定單畫，要改造型先改設定單。 */
import { forge, uv, sq } from './forge.mjs';
export const key = 'tide_dagger';
const TIP = 50;
export const grid = () => forge((x, y) => {
  const [u, v] = uv(x, y);
  /* 護手：兩個鈍頭錘。殼不反光，只分受光面、側面、背光面，不畫白點（老師：圓珠加大亮面看起來像塑膠） */
  for (const s of [-1, 1]) {
    const w = v * s; if (w < 2.4 || w > 8.2) continue;
    const half = w < 4.6 ? 1.5 : w > 7.3 ? 2.1 : 3, d = u - 16.4;
    if (Math.abs(d) <= half) return { m: 'coral', h: .6, lvl: Math.min(3, (d > 1.2 ? 0 : d > -1 ? 1 : 2) + (s < 0 ? 1 : 0)) };
  }
  if (u >= 14.2 && u <= 18.6 && Math.abs(v) <= 3) return { m: 'gold', h: .9 - .2 * Math.abs(u - 16.2) - .12 * Math.abs(v) };
  if (Math.abs(u - 2.6) + Math.abs(v) * .8 <= 3.3) return { m: 'gold', h: .9 - .22 * Math.abs(u - 2.6) - .2 * Math.abs(v) };   // 柄尾切成菱形
  if (u >= 4.4 && u <= 14.6 && Math.abs(v) <= 2.1) { const seam = u % 3.4 < 1; return { m: 'shell', h: .7 * sq(1 - (v / 2.4) ** 2), o: seam ? 1 : 0 }; }
  if (u < 18 || u > TIP) return null;
  /* 刀背（上緣）與刀刃（下緣）都用直線折出來：中段往前折，前端最寬，尖端斜切 */
  const k = u - 18, seg = pts => { for (let i = 1; i < pts.length; i++) if (k <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + (q - p) * (k - a) / (b - a); } return pts.at(-1)[1]; };
  let hi = seg([[0, 3], [11, 4.6], [22, 2], [TIP - 18, -8.6]]); const lo = seg([[0, -2.6], [9, -1.4], [21, -8.6], [26, -9.8], [TIP - 18, -8.8]]);
  for (const c of [3.5, 10.5]) if (k > c && k < c + 7) hi += 2.4 * ((k - c) / 7) ** 1.6;      // 兩個浪頭，往刀尖捲
  if (v < lo || v > hi) return null;
  const ridge = lo + (hi - lo) * .42, b = hi - v;
  if (k > 1) { const lvl = b < .9 ? 0 : b < 1.6 ? 1 : b < 2.4 ? 2 : b < 2.9 ? 3 : -1; if (lvl >= 0) return { m: 'foam', h: .8, lvl }; }
  /* 上面是亮面，靠刃是暗面，刃口一條細亮邊只在寬的那段 */
  if (v - lo < 1 && k > 13 && k < 29) return { m: 'steel', h: .8, lvl: 1 };
  if (Math.abs(v - ridge) < .6 && ((k > 5 && k < 9) || (k > 19 && k < 23))) return { m: 'steel', h: .8, lvl: 0 };
  return { m: 'steel', h: .8, lvl: v > ridge ? 2 : v > ridge - 1.2 ? 3 : 4 };
});

/* 浪花雙刀（魔物：螳螂蝦）。折起來的橘紅錘肢當護手是招牌，刀背一道捲浪白沫；墨綠硬殼包柄。圖示畫一把，跟範本一樣。 */
import { forge, uv, sq } from './forge.mjs';
export const key = 'tide_dagger';
const TIP = 52.5;
export const grid = () => forge((x, y) => {
  const [u, v] = uv(x, y);
  /* 護手：兩支往刀尖折的硬殼，像收起來的錘肢。殼不反光：只有受光面、側面、背光面三塊，不畫白點（老師：圓珠加大亮面看起來像塑膠） */
  for (const s of [-1, 1]) {
    const w = v * s; if (w < 2.6 || w > 9) continue;
    const mid = w < 6 ? 16.4 : 16.4 + (w - 6) * 1.5, half = w < 6 ? 2.1 : 3.1 - (w - 6) * .75, d = u - mid;
    if (Math.abs(d) <= half) return { m: 'coral', h: .6, lvl: Math.min(3, (d > .4 ? 1 : 2) + (s < 0 ? 1 : 0) - (s > 0 && w > 6 && d > 1.2 ? 1 : 0)) };
  }
  if (u >= 14.2 && u <= 18.6 && Math.abs(v) <= 3) return { m: 'gold', h: .9 - .2 * Math.abs(u - 16.2) - .12 * Math.abs(v) };
  if (Math.abs(u - 2.6) + Math.abs(v) * .8 <= 3.3) return { m: 'gold', h: .9 - .22 * Math.abs(u - 2.6) - .2 * Math.abs(v) };   // 柄尾切成菱形
  if (u >= 4.4 && u <= 14.6 && Math.abs(v) <= 2.1) { const seam = u % 3.4 < 1; return { m: 'shell', h: .7 * sq(1 - (v / 2.4) ** 2), o: seam ? 1 : 0 }; }
  if (u < 18 || u > TIP) return null;
  const k = u - 18, c = -.0045 * k * k + .06 * k; let lo = c - 3.2, hi = c + 3.6;
  if (k > 4 && k < 25) { const ph = (k - 4) % 7; hi += 2.6 * (ph / 7) ** 1.6; }          // 刀背三道浪頭，往刀尖捲
  if (u > 43) { const t = sq((TIP - u) / (TIP - 43)); hi = lo + (hi - lo) * t; }
  if (v < lo || v > hi) return null;
  const ridge = lo + 2.2, h = v > ridge ? .85 - .13 * (v - ridge) : .85 - .28 * (ridge - v), b = hi - v;
  if (k > 1) { const lvl = b < .9 ? 0 : b < 1.7 ? 1 : b < 2.5 ? 2 : b < 3 ? 3 : -1; if (lvl >= 0) return { m: 'foam', h, lvl }; }
  return { m: 'steel', h, hi: Math.abs(v - ridge) < .6 && ((u > 25 && u < 30) || (u > 38 && u < 41)) };
});

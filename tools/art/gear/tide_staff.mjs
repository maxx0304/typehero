/* 浪花法杖（海岸每隻魔物都會掉，所以只用海洋元素）。照 docs/research/art/gear/tide_staff.md 的設定單畫，要改造型先改設定單。 */
import { forge } from './forge.mjs';
export const key = 'tide_staff';
/* 中心線：直的杖身 → 微微上彎 → 順時針捲成鉤。w 正＝鉤的外側（左上） */
const S1 = 27, S2 = 34, R = 8.6, TURN = 218, END = S2 + R * TURN * Math.PI / 180, path = [], C = [34.2, 21.2];
for (let s = 0, x = 4.5, y = 44; s <= END; s += .1) {
  const a = (s < S1 ? 47 : s < S2 ? 47 + (s - S1) / (S2 - S1) * 30 : 77 - (s - S2) / (END - S2) * TURN) * Math.PI / 180;
  path.push([s, x, y, a]); x += Math.cos(a) * .1; y -= Math.sin(a) * .1;
}
const RAYS = [[0, .5], [.17, 7.6], [.2, 1.6], [.37, 7.8], [.4, 1.4], [.55, 5.8], [.58, 0]];   // 浪：三道浪頭，都往浪捲的方向倒
const seg = (k, pts) => { for (let i = 1; i < pts.length; i++) if (k <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + (q - p) * (k - a) / (b - a); } return 0; };
export const grid = () => forge((x, y) => {
  const X = x + .5, Y = y + .5, dx = X - C[0], dy = Y - C[1];
  if (Math.abs(dx) / 4.3 + Math.abs(dy) / 6.2 <= 1) return { m: 'foam', h: .8, lvl: dx < -.6 && dy < -1.6 && dy > -4 ? 0 : dx < 0 ? (dy < .5 ? 1 : 2) : (dy < .5 ? 2 : 3) };
  let d = 1e9, p; for (const q of path) { const e = (X - q[1]) ** 2 + (Y - q[2]) ** 2; if (e < d) { d = e; p = q; } }
  const [s, px, py, a] = p, w = -(X - px) * Math.sin(a) - (Y - py) * Math.cos(a), al = (X - px) * Math.cos(a) - (Y - py) * Math.sin(a);
  if (Math.abs(al) > .8) return null;
  const k = (s - S1 - 3) / (END - S1 - 3), half = s < S1 ? 1.6 : k < .25 ? 1.6 + Math.max(0, k) * 4 : 2.6 - (k - .25) * 2.7;
  if (s < 3.4) return Math.abs(w) <= 1.7 ? { m: 'gold', h: .8, lvl: w > .4 ? 1 : 3 } : null;
  if (Math.abs(w) <= (s > 12 && s < 21 ? 2.1 : half)) {
    if (s > 12 && s < 21) return { m: 'coral', h: .8, lvl: (s + w * .8) % 3 < .9 ? 3 : w > .2 ? 1 : 2 };
    if (s > S1 - 1.6 && s < S1 + 1.2) return { m: 'gold', h: .8, lvl: w > .7 ? 0 : w > -.6 ? 1 : 3 };
    /* 光從左上來：看這一面朝哪，不是看內外側，捲過去以後亮暗才不會反 */
    const side = w * (Math.sin(a) * .65 + Math.cos(a) * .76) / Math.max(.8, half);
    return { m: 'wood', h: .8, lvl: side > .3 ? 0 : side > -.25 ? 1 : side > -.65 ? 2 : 3 };
  }
  const top = half + seg(k, RAYS); if (k <= 0 || k >= .58 || w < 0 || w > top) return null;
  const h = w - half, near = [.17, .37, .55].find(r => k <= r + .012) - k;         // near：離這道浪的浪尖多遠
  if (h > (k > .4 ? 3.3 : 4.7)) return { m: 'foam', h: .8, lvl: 1 };                 // 只有浪尖是白浪花，整圈亮會搶水晶
  return { m: 'sea', h: .8, lvl: near < .035 ? 0 : h < 1.2 ? 3 : near < .1 ? 1 : 2 };
});

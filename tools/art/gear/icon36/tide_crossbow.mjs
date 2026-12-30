/* 浪花連弩 36 格版。概念同設定單：兩隻蟹鉗當弩臂。弩臂是一條看得出走向的細彎臂，鉗子只長在末端、兩根彎指分得開；
   整團畫成鉗子會像破布或紅鳥（盲測抓到）。用色只留紅、灰鐵、金。 */
import { icon } from '../icon.mjs'; import { uvxy, ribbon, prof } from '../plate.mjs';
export const key = 'tide_crossbow';
const K = .93, xy = ([u, v]) => uvxy(4.4, 43.4)([u * K, v * K]), all = P => P.map(xy), both = f => [1, -1].flatMap(s => f(P => P.map(([u, v]) => xy([u, v * s])), s));
const curve = pts => { const o = []; pts.slice(1).forEach((q, i) => { const p = pts[i], a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 2)]; for (let t = 0; t < 1; t += .1) o.push([0, 1].map(j => .5 * (2 * p[j] + (q[j] - a[j]) * t + (2 * a[j] - 5 * p[j] + 4 * q[j] - b[j]) * t * t + (3 * p[j] - a[j] - 3 * q[j] + b[j]) * t ** 3))); }); return [...o, pts.at(-1)]; };
/* 亮的那側固定是左上，鏡射過去的那支才不會光源相反 */
const limb = (pts, w, o) => { const r = ribbon(pts, w), sum = L => L.reduce((n, [x, y]) => n + x + y, 0), flip = sum(r.hi) > sum(r.lo); return { P: r.P, hi: flip ? r.lo : r.hi, lo: flip ? r.hi : r.lo, ...o }; };
const ARM = curve([[37, 1], [39.6, 5], [40.4, 10], [38, 14.6]]), OUTER = curve([[40.4, 12], [39.6, 18], [34, 22.6], [26, 23.6], [19.6, 21]]), INNER = curve([[37.6, 13], [33.6, 16.4], [28.6, 16.8], [24, 14.4]]);
export const grid = () => icon([
  ...both(f => [{ wire: f([[20.4, 21], [18, 1.2]]) }]),
  { P: all([[16.4, -1], [19, -1], [17.8, -5.6], [16, -4.6]]), m: 'gold' },
  { P: all([[0, 1.6], [2, 2.6], [9, 2.2], [12, 1.5], [46, 1.2], [46, -1.2], [12, -1.5], [8, -2.6], [2, -3], [0, -1.6]]), m: 'horn', tex: 1, seams: [[[3.4, 3], [3.4, -3.4]]].map(all) },
  ...both((f, s) => [
    limb(f(INNER), prof([[0, 2.2], [.4, 1.9], [1, .2]]), { m: 'coral', g: s, q: .06 }),
    limb(f(OUTER), prof([[0, 2], [.3, 3.2], [.6, 2.2], [1, .2]]), { m: 'coral', g: s, q: s < 0 ? .06 : 0 }),
    limb(f(ARM), prof([[0, 1.8], [.5, 1.5], [1, 1.9]]), { m: 'horn' }),
    { P: f([[37.4, 10.6], [42.4, 10], [42, 13], [37, 13.4]]), m: 'gold' }
  ]),
  { P: all([[21, 1.6], [24, 3.2], [31, 3.4], [34, 2.4], [34, -2.4], [31, -3.4], [24, -3.2], [21, -1.6]]), m: 'horn', tex: 1, seams: [[[27.6, 4], [27.6, -4]]].map(all), trims: [{ L: all([[24, 3], [24, -3]]) }] },
  { P: all([[34, 2.4], [36.6, 4], [40.4, 2.4], [41, 0], [40.4, -2.4], [36.6, -4], [34, -2.4]]), m: 'gold' },
  { P: all([[37.4, 1.6], [39.4, 0], [37.4, -1.6], [35.6, 0]]), m: 'coral' },
  { P: all([[44.6, 3.6], [54.4, 0], [44.6, -3.6], [46.4, 0]]), m: 'steel' }
], 36, .75);

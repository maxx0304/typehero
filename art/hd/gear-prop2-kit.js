// 提案第二批（HGP）共用：交叉雙刀與長弓的座標寫法。
import { R, P, solid, line, curve, cord, axis } from './gear-prop-kit.js';
export { R, P, cv, solid, facet, line, curve, flame, gem, axis, uv, pairLR, cord } from './gear-prop-kit.js';
export { TEX, rampOf } from './core.js';

/* 交叉雙刀：fn(Q, 左右, 暗度, z, id)；Q(u,v) 沿刀往上、v 往外 */
export const twin = fn => {
  const K = Math.SQRT1_2;
  [-1, 1].forEach(side => fn((u, v = 0) => [23.5 - side * 18 + side * (u + v * .6) * K, 41 + (v * .6 - u) * K], side, side < 0 ? -.14 : 0, side < 0 ? 1 : 30, 'd' + side));
};
export const A = axis();
/* 星芒小光點 */
export const spark = (s, x, y, c = '#ffffff') => s.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], c);
export const hex = (x, y, r, n = 6, t = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(t + i * 2 * Math.PI / n) * r, y + Math.sin(t + i * 2 * Math.PI / n) * r]);

// 七區新魔物提案（HMP）共用小工具：可愛大眼、腮紅、細線。
export { TEX, RAMP, rampOf } from './core.js';
export { rig } from './rig.js';
export const solid = c => [c, c, c, c, c, c];
export const line = (s, pts, r, m, o = {}) => s.tube(pts.map(p => [p[0], p[1], p[2] ?? r]), { m, straight: true, ...o });
export const curve = (s, pts, m, o = {}) => s.tube(pts, { m, ...o });
export const flat = (s, pts, c, o = {}) => s.poly(pts, { m: solid(c), flat: 1, glow: 1, ...o });

/* 大眼睛：深色圓＋兩點高光，小學生一眼找得到臉；倒下時閉成一道弧 */
export function eye(s, x, y, rx = 3.4, ry = 4, iris = '#2a1a3a', o = {}) {
  const z = o.z ?? 80;
  if (s.pose?.shut) return line(s, [[x - rx, y], [x, y + 1.6], [x + rx, y]], .7, solid('#1a0c1e'), { glow: 1, z });
  s.ell(x, y, rx + .9, ry + .9, { m: solid('#1a0c1e'), glow: 1, z, id: 'eo' + x });
  s.ell(x, y, rx, ry, { m: solid(iris), glow: 1, z: z + 1, id: 'eo' + x });
  if (o.white) s.ell(x, y, rx, ry, { m: solid('#ffffff'), glow: 1, z: z + 1, id: 'eo' + x }), s.ell(x - .6, y + .3, rx * .66, ry * .72, { m: solid(iris), glow: 1, z: z + 2, id: 'eo' + x });
  const hx = Math.round(x - rx * .55), hy = Math.round(y - ry * .5);
  s.dots([[hx, hy], [hx + 1, hy], [hx, hy + 1], [hx + 1, hy + 1]], '#ffffff'); s.dot(Math.round(x + rx * .4), Math.round(y + ry * .5), '#ffffff');
}
/* 腮紅用兩條短橫排：小橢圓打成像素會像一朵花 */
export const blush = (s, x, y) => { x = Math.round(x); y = Math.round(y); for (let i = -2; i <= 2; i++) s.dot(x + i, y, '#f58aa8'); for (let i = -1; i <= 1; i++) s.dot(x + i, y + 1, '#f58aa8'); };
/* 閉著的嘴：一道小弧 */
export const mouth = (s, x, y, w = 3, c = '#3a1420', o = {}) => line(s, [[x - w, y], [x, y + 1.4], [x + w, y - .2]], .55, solid(c), { glow: 1, z: o.z ?? 82 });

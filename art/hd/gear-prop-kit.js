// 七區裝備提案（HGP）共用小工具：靴子與手套要畫一雙，這裡放鏡射與重複的寫法。正式的 HG（gear-set-*.js）也用它，提案沒選上也不能刪。
import { rampOf } from './core.js';
import { cv as base } from './gear-kit.js';
/* 提案件常有翅膀、煙、火往外伸：整張以中心等比縮一點，就不必逐點改座標還能留 1 格邊 */
export const cv = (k = 1, ox = 0, oy = 0) => {
  const s = base(); if (k === 1 && !ox && !oy) return s;
  const X = x => (x - 23.5) * k + 23.5 + ox, Y = y => (y - 23.5) * k + 23.5 + oy;
  const opt = o => o?.clip ? { ...o, clip: (x, y) => o.clip((x - ox - 23.5) / k + 23.5, (y - oy - 23.5) / k + 23.5) } : o;
  const { ell, tube, poly, dot } = s;
  s.ell = (x, y, rx, ry, o) => ell(X(x), Y(y), rx * k, ry * k, opt(o));
  s.tube = (p, o) => tube(p.map(([x, y, r]) => [X(x), Y(y), r <= .55 ? r : r * k]), opt(o));
  s.poly = (p, o) => poly(p.map(([x, y]) => [X(x), Y(y)]), opt(o));
  s.dot = (x, y, c, g) => dot(X(x), Y(y), c, g);
  return s;
};
export { R, solid, facet, line, curve, flame, gem, axis, uv } from './gear-kit.js';

export const P = {
  sea: rampOf('#2f9fb0'), coral: rampOf('#f0706a'), shell: rampOf('#f2c4a0'), basalt: rampOf('#5a5260'), obsidian: rampOf('#3a2c4c'),
  ice: rampOf('#9fd8f4'), stone: rampOf('#d8d4c4'), void: rampOf('#8a50d0'), moon: rampOf('#4a3c7c'), fern: rampOf('#3f8a50'), rope: rampOf('#c8a878')
};
/* 左右一雙（正面）：fn(X, k, 暗度)，X 把「離中線多遠」換成座標 */
export const pairLR = (fn, spread = 1) => [-1, 1].forEach(k => fn(x => 23.5 + k * x * spread, k, k > 0 ? -.1 : .02));
/* 弓弦、弩弦 */
export const cord = (s, pts, m, o = {}) => s.tube(pts.map(p => [p[0], p[1], .45]), { m, straight: true, glow: .6, id: 'str', ...o });

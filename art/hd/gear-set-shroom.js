// 菇菇系列：草原菇菇套（紅傘白點＋米色菇柄）、森林森菇套（暗紅傘＋金孢子＋青苔）、菇菇法杖與孢子連弩。
import { R, C, cv, facet, line, curve, gem, solid, axis, uv, pairLR, cord, above } from './gear-set-kit.js';
import { TEX } from './core.js';

export const HG_SH = {};
/* 一朵小菇傘：上半圓＋白點（或金孢子），下緣一圈菌褶色 */
const cap = (s, x, y, rx, ry, m, o = {}, spot = 'bone') => {
  s.ell(x, y, rx, ry, { m, spec: .8, clip: above(y + ry * .15), ...o });
  line(s, [[x - rx + 1, y + ry * .12], [x + rx - 1, y + ry * .12]], .9, 'bone', { ...o, bias: (o.bias || 0) - .18 });
  [[-.45, -.45, .24], [.28, -.66, .2], [.55, -.22, .17], [-.05, -.2, .15]].forEach(([a, b, r]) => s.ell(x + a * rx, y + b * ry, Math.max(1.1, r * rx), Math.max(1, r * ry), { ...o, m: spot, bias: (o.bias || 0) + .1, spec: 0, clip: undefined, z: (o.z || 1) + 1 }));
};

/* 菇菇背心：米色菇柄色的圍裙背心，兩肩各頂一朵紅菇 */
HG_SH.shroom_g_vest = () => {
  const s = cv(), St = R.cream;
  s.poly([[15, 9], [32, 9], [35, 20], [37, 34], [34, 43], [13, 43], [10, 34], [12, 20]], { m: St, bevel: 8, id: 'body', tex: TEX.cloth(5) });
  s.ell(23.5, 9, 6, 3.8, { m: St, bias: -.6, flat: .8, z: 5 });
  [15, 20, 24, 28, 32].forEach((x, i) => line(s, [[23.5 + (x - 23.5) * .7, 33], [x + (x - 23.5) * .2, 42]], .5, St, { bias: -.36, id: 'body' }));
  s.poly([[10, 29], [23.5, 32], [37, 29], [37, 33], [23.5, 36], [10, 33]], { m: C.shroom, bevel: 2, z: 10 });
  [14, 20, 27, 33].forEach((x, i) => s.ell(x, 32 + (i === 1 || i === 2 ? 1.6 : .4), 1.3, 1.3, { m: 'bone', z: 11 }));
  cap(s, 11, 14, 9.5, 8.5, C.shroom, { z: 20, id: 'l' }); cap(s, 36, 14, 9.5, 8.5, C.shroom, { z: 20, id: 'r', bias: -.1 });
  [[20.5, 20], [23.5, 26]].forEach(([x, y]) => { s.ell(x + 1.5, y, 2.2, 2.2, { m: C.shroom, z: 30, spec: 1 }); s.dot(x + .8, y - .8, '#ffffff'); });
  return s;
};
/* 菇菇護腕：圓鼓鼓的菇傘護在手背，米色菇柄當護腕筒 */
HG_SH.shroom_g_gloves = () => {
  const s = cv(.9, 1.3);
  const one = (x, y, b, id, z) => {
    s.poly([[x - 6, y], [x + 6, y], [x + 8, y + 15], [x - 8, y + 15]], { m: R.cream, bias: b, bevel: 5, z, id: id + 'c', tex: TEX.cloth(8) });
    line(s, [[x - 7.5, y + 13], [x + 7.5, y + 13]], 1.6, C.shroom, { bias: b, z: z + 1 });
    curve(s, [[x - 6, y + 8, 3.4], [x - 12, y + 7, 3], [x - 13, y + 2, 2.2]], R.cream, { bias: b + .06, z: z + 2, id: id + 't' });
    s.ell(x, y + 15, 6.4, 2.2, { m: R.dark, bias: -.35, flat: .9, z: z + 2 });
    cap(s, x + 1, y - 1, 10.5, 12, C.shroom, { bias: b, z: z + 3, id: id + 'k' });
  };
  one(33, 15, -.14, 'a', 1); one(16, 27, 0, 'b', 20);
  return s;
};
/* 菇菇鞋：整隻鞋頭就是一朵紅菇傘 */
HG_SH.shroom_g_boots = () => {
  const s = cv();
  pairLR((X, k, b) => {
    s.poly([[X(5), 13], [X(15), 13], [X(16), 32], [X(5), 32]], { m: R.cream, bias: b, bevel: 5, z: 2 });
    s.ell(X(10), 14, 5.6, 2.4, { m: R.cream, bias: -.62, flat: .9, z: 3 });
    curve(s, [[X(4.5), 18, 1.4], [X(10), 20, 1.6], [X(15.5), 18, 1.4]], C.shroom, { bias: b, z: 4 });
    cap(s, X(11), 38, 11, 13, C.shroom, { bias: b, z: 10, id: 'k' + k });
    s.poly([[X(1), 39], [X(21), 39], [X(19), 44], [X(3), 44]], { m: 'leather', bias: b - .1, bevel: 2, z: 20 });
  });
  return s;
};

/* 森菇兜帽：暗紅尖頂兜帽，像一朵往旁垂的毒菇，帽緣掛青苔 */
HG_SH.shroom_f_hat = () => {
  const s = cv(), M = C.woods, gold = solid('#ffd24a');
  s.poly([[10, 22], [37, 22], [43, 43], [33, 39], [23.5, 43], [14, 39], [4, 43]], { m: R.leaf, bevel: 4, bias: -.06 });
  s.ell(23.5, 28, 13.5, 13, { m: M, bias: -.62, flat: .6, z: 8 });
  s.poly([[3, 28], [8, 14], [18, 7], [30, 5], [39, 8], [45, 17], [41, 21], [38, 16], [35, 18], [44, 29], [33, 24], [23.5, 22], [14, 24]], { m: M, bevel: 7, z: 10, spec: .6 });
  [[13, 30], [34, 30]].forEach(([x, y], i) => curve(s, [[x, 22, 3], [x + (i ? 3 : -3), 31, 3], [x + (i ? 0 : 0), 40, 1.4]], M, { bias: i ? -.12 : 0, z: 11 }));
  [[13, 15, 2.6], [22, 10, 2.2], [31, 10, 2.8], [20, 18, 1.6], [42, 17, 2]].forEach(([x, y, r]) => { s.ell(x, y, r, r * .8, { m: 'orange', glow: .5, z: 20 }); s.dot(x - 1, y - 1, '#fff3a0'); });
  curve(s, [[8, 27, 1.8], [14, 23, 2.2], [23.5, 21, 2.4], [33, 23, 2.2], [40, 27, 1.8]], 'green', { z: 21, tex: TEX.fur(1) });
  [[11, 28], [19, 25], [30, 25], [37, 29]].forEach(([x, y]) => curve(s, [[x, y - 3, 1.3], [x, y + 1.5, .5]], 'green', { z: 22 }));
  return s;
};
/* 森菇皮甲：暗紅皮甲，胸口菌褶紋，一邊肩上長一叢小菇、青苔斜帶 */
HG_SH.shroom_f_vest = () => {
  const s = cv(.94, -1, .3), M = C.woods;
  s.poly([[14, 8], [33, 8], [40, 13], [36, 24], [35, 33], [37, 43], [10, 43], [12, 33], [11, 24], [7, 13]], { m: M, bevel: 7, id: 'body' });
  s.ell(23.5, 8.5, 6.4, 3.8, { m: M, bias: -.6, flat: .8, z: 4 });
  for (let i = -4; i <= 4; i++) line(s, [[23.5 + i * .7, 15], [23.5 + i * 2.6, 29 - Math.abs(i)]], .5, 'bone', { bias: -.24, z: 5, id: 'gill' });
  line(s, [[11, 33], [23.5, 35], [36, 33]], 2.2, 'leather', { z: 8, bias: -.2 });
  curve(s, [[9, 14, 2.6], [20, 24, 2.4], [31, 34, 2.6], [37, 40, 1.6]], 'green', { z: 10, tex: TEX.fur(1) });
  [[36, 13, 8, 7], [29, 8, 4.6, 4.4], [43, 22, 3.6, 3.6]].forEach(([x, y, rx, ry], i) => { line(s, [[x, y], [x - 1, y + 5]], 1.6, 'bone', { z: 19 }); cap(s, x, y, rx, ry, M, { z: 20 + i * 3, id: 'm' + i, bias: .12 }, 'orange'); });
  s.ell(23.5, 35, 2.8, 2.8, { m: 'gold', spec: 1, z: 40 });
  [[12, 39], [18, 41], [29, 40], [34, 38]].forEach(([x, y]) => s.dots([[x, y], [x + 1, y]], '#ffd24a'));
  return s;
};
/* 森菇護手：三層菇傘像鎧片一樣疊在前臂 */
HG_SH.shroom_f_gloves = () => {
  const s = cv(), M = C.woods;
  pairLR((X, k, b) => {
    s.poly([[X(5), 10], [X(16), 10], [X(14), 33], [X(6), 33]], { m: 'leather', bias: b, bevel: 4, z: 2 });
    s.ell(X(10), 37, 6, 6.4, { m: M, bias: b - .12, z: 3 });
    curve(s, [[X(5), 34, 2], [X(2.6), 38, 2.2], [X(4), 41, 1.4]], M, { bias: b - .12, z: 4 });
    [[30, 8, 7], [22, 9.5, 8], [13.5, 11, 9]].forEach(([y, rx, ry], i) => cap(s, X(10.5), y, rx, ry, M, { bias: b + i * .03, z: 10 + i * 4, id: 'c' + i + k }, 'orange'));
    curve(s, [[X(4), 32, 1.2], [X(10), 34, 1.8], [X(17), 32, 1.2]], 'green', { bias: b, z: 30 });
  });
  return s;
};
/* 森菇涼鞋：從斜上方看的一雙涼鞋（沒有腳），藤底、暗紅交叉帶，帶結上別一朵小菇 */
HG_SH.shroom_f_boots = () => {
  const s = cv(), M = C.woods;
  pairLR((X, k, b) => {
    const sole = [[X(6), 9], [X(13), 7], [X(19), 12], [X(19), 24], [X(16), 31], [X(18), 39], [X(14), 43], [X(7), 42], [X(5), 34], [X(3), 22], [X(3), 13]];
    s.poly(sole.map(([x, y]) => [x, y + 2.5]), { m: 'leather', bias: b - .16, bevel: 2, z: 1 });
    s.poly(sole, { m: 'wood', bias: b + .12, bevel: 3, z: 5, id: 'so' + k });
    [12, 17, 22, 31, 36].forEach(y => line(s, [[X(6), y], [X(16), y - 1]], .5, 'wood', { bias: b - .24, z: 6, id: 'so' + k }));
    curve(s, [[X(3.5), 30, 2], [X(6), 22, 2], [X(11), 16, 1.6]], M, { bias: b, z: 10 });
    curve(s, [[X(18.5), 30, 2], [X(16), 22, 2], [X(11), 16, 1.6]], M, { bias: b - .06, z: 10 });
    curve(s, [[X(14), 14, .8], [X(18), 11, 1.8], [X(19), 8, .5]], 'green', { bias: b, z: 11 });
    cap(s, X(11), 16, 4.8, 5.2, M, { bias: b + .12, z: 12, id: 'k' + k }, 'orange');
  });
  return s;
};

/* 菇菇法杖：菇柄色的杖身，杖頭一朵大紅菇，旁邊飄孢子 */
HG_SH.shroom_staff = () => {
  const s = cv(.9, -.5, 1), A = axis(), [x, y] = A(40);
  curve(s, [[...A(0), 1.8], [...A(14, 1), 2.2], [...A(28, -1), 2.2], [...A(36), 3.4]], 'wood', { tex: TEX.wood(1) });
  line(s, [A(9), A(19)], 2.5, 'leather');
  line(s, [A(32), A(40)], 3.8, R.cream, { z: 10 });
  s.ell(x + 1, y - 1, 12, 11, { m: C.shroom, rot: 45, spec: .8, z: 20, clip: (px, py) => (px - x) - (py - y) > -5 });
  line(s, [[x - 8, y - 6.5], [x + 1, y + 1], [x + 8, y + 8]], 1.3, 'bone', { z: 21, bias: -.16 });
  [[-2, -8, 2.4], [5, -5, 2], [7, 2, 1.8]].forEach(([a, b, r]) => s.ell(x + a, y + b, r, r, { m: 'bone', z: 22, bias: .1 }));
  [[x - 12, y - 6], [x + 7, y + 16], [x - 7, y - 11]].forEach(([a, b]) => s.ell(a, b, 1.7, 1.7, { m: 'gold', glow: .7 }));
  return s;
};
/* 孢子連弩：槍托是一朵紅菇，弩臂是兩根彎菇柄、箭頭是孢子球 */
HG_SH.shroom_crossbow = () => {
  const s = cv(.9, 0, 1), A = axis();
  cord(s, [A(19, 0), A(29, -14)], R.cream); cord(s, [A(19, 0), A(29, 14)], R.cream);
  line(s, [A(8), A(40)], 2.8, R.cream);
  [-1, 1].forEach(k => {
    curve(s, [[...A(38, 2 * k), 3], [...A(36, 10 * k), 2.6], [...A(29, 14.5 * k), 2]], 'wood', { bias: -.05, id: 'arm' + k });
    const [x, y] = A(28, 15 * k); s.ell(x, y, 3.8, 3.4, { m: C.shroom, spec: .8, z: 20 }); s.ell(x - 1, y - 1, 1.1, 1.1, { m: 'bone', z: 21 });
  });
  const [x, y] = A(9, 1);
  s.ell(x, y, 9.5, 9, { m: C.shroom, spec: .8, rot: 225, z: 25, clip: (px, py) => (py - y) - (px - x) > -3 });
  line(s, [[x - 6, y - 5], [x + 5, y + 6]], 1.3, 'bone', { z: 26, bias: -.16 });
  [[-4, 3, 1.8], [-1, 7, 1.5], [-6, -1, 1.2]].forEach(([a, b, r]) => s.ell(x + a, y + b, r, r, { m: 'bone', z: 27, bias: .1 }));
  curve(s, [[...A(17, 3), 1], [...A(16, 8), 1.1], [...A(21, 7), .8]], 'dark', { spec: 1 });
  line(s, [A(19), A(46)], .9, 'bone', { z: 28 });
  s.ell(...A(48), 4, 4, { m: 'gold', glow: .5, z: 29 });
  [[46, -6], [54, 0], [47, 6], [53, -5]].forEach(([u, v]) => s.ell(...A(u, v), 1.3, 1.3, { m: 'gold', glow: .8 }));
  return s;
};

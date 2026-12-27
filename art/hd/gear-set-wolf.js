// 炎狼系列（赭紅毛皮＋象牙獠牙＋火橘；盔甲在 gear-bodies.js、炎牙刀在 gear-daggers.js）與測試者之刃。
import { R, C, cv, facet, line, curve, gem, flame, solid, axis, uv, pairLR, cord } from './gear-set-kit.js';
import { TEX } from './core.js';

export const HG_W2 = {};
const W = C.wolf, IV = 'bone', F = TEX.fur(1);
const fang = (s, x, y, mx, my, tx, ty, r, o = {}) => curve(s, [[x, y, r], [mx, my, r * .68], [tx, ty, .35]], IV, { spec: .7, ...o });

/* 炎牙盔：狼頭骨朝前的盔，尖耳、黃眼、兩根大獠牙框住臉 */
HG_W2.wolf_f_hat = () => {
  const s = cv(.93, 0, .3);
  pairLR((X, k, b) => {
    facet(s, [[X(6), 16], [X(19), 3], [X(18), 23]], W, b - .02, 'ear' + k, { z: 1 });
    facet(s, [[X(10), 15], [X(17), 8], [X(16), 19]], R.dark, -.1, 'in' + k, { z: 2 });
    curve(s, [[X(13), 24, 4.4], [X(20), 32, 3.6], [X(20), 42, .6]], W, { bias: b - .12, tex: F, z: 3 });
  });
  s.ell(23.5, 33, 11, 10, { m: R.dark, bias: -.45, flat: .7, z: 4 });
  s.poly([[14, 12], [23.5, 8], [33, 12], [40, 23], [37, 30], [31, 28], [27, 32], [20, 32], [16, 28], [10, 30], [7, 23]], { m: W, bevel: 8, tex: F, z: 10 });
  s.poly([[19, 20], [28, 20], [29, 31], [23.5, 35], [18, 31]], { m: R.wolfbelly, bevel: 4, z: 20 });
  s.ell(23.5, 31, 3, 2.2, { m: 'ink', bias: -.2, z: 21, spec: 1 });
  pairLR((X, k) => {
    s.poly([[X(3.5), 22], [X(12), 18], [X(11), 24], [X(5), 25]], { m: solid('#ffd24a'), flat: 1, glow: 1, z: 22 });
    line(s, [[X(7.5), 20.5], [X(7.5), 24]], .55, solid('#2a0c10'), { glow: 1, z: 23 });
    line(s, [[X(2.5), 20.5], [X(13), 16]], 1.5, R.dark, { z: 24 });
    fang(s, X(7), 30, X(9), 38, X(6), 43, 2.8, { z: 30 });
    fang(s, X(3), 33, X(3.4), 36, X(2.6), 39, 1.3, { z: 31 });
  });
  flame(s, 23.5, 13, 10, -Math.PI / 2, 3.2);
  return s;
};
/* 狼爪護手：赭紅毛手套，三根圓手指各長一支象牙爪，掌心米白肉球 */
HG_W2.wolf_f_gloves = () => {
  const s = cv();
  pairLR((X, k, b) => {
    const id = 'g' + k;
    s.poly([[X(5), 31], [X(18), 31], [X(19), 44], [X(4), 44]], { m: 'leather', bias: b, bevel: 4, z: 2 });
    line(s, [[X(5), 40], [X(18.5), 40]], 2, 'bone', { bias: b - .1, z: 3 });
    for (let i = 0; i < 5; i++) s.ell(X(5 + i * 3.2), 31, 2.6, 2.4, { m: R.wolfbelly, bias: b, z: 30, id: id + 'f' + (i % 2) });
    [[4.6, 17], [11.5, 14], [18.4, 17]].forEach(([x, y], i) => {
      fang(s, X(x), y - 2, X(x + (i - 1) * .6), y - 8, X(x - (i - 1) * .6 - .5), y - 12, 2.2, { bias: b, z: 8, id: id + 'c' + i });
      s.ell(X(x), y, 3.4, 4, { m: W, bias: b + .08, z: 12 + i, id: id + i });
    });
    s.ell(X(11.5), 23.5, 8.6, 7.4, { m: W, bias: b, z: 20, id: id + 'p' });
    s.ell(X(11.5), 25, 4.2, 3.4, { m: R.wolfbelly, bias: b, z: 22 });
    [[7, 19.5], [11.5, 18.4], [16, 19.5]].forEach(([x, y]) => s.ell(X(x), y, 1.5, 1.5, { m: R.wolfbelly, bias: b, z: 23 }));
  });
  return s;
};
/* 炎狼靴：高筒毛皮靴，靴口一圈米白毛，鞋尖露獠牙般的爪，後跟冒火 */
HG_W2.wolf_f_boots = () => {
  const s = cv();
  const boot = (x, y, b, id, z) => {
    flame(s, x + 23, y + 22, 13, -1.15, 3.4);
    s.poly([[x + 9, y + 3], [x + 23, y + 3], [x + 22, y + 15], [x + 24, y + 25], [x + 4, y + 27], [x - 1, y + 24], [x + 2, y + 19], [x + 10, y + 17]], { m: W, bias: b, bevel: 6, z: z + 2, tex: F, id: id + 'b' });
    for (let i = 0; i < 5; i++) curve(s, [[x + 9 + i * 3.6, y + 2, 2.8], [x + 8.4 + i * 3.6, y + 7.5, .4]], R.wolfbelly, { bias: b, z: z + 3 });
    s.ell(x + 16, y + 2, 7.6, 2.8, { m: R.wolfbelly, bias: b, z: z + 4 }); s.ell(x + 16, y + 1.6, 5, 1.7, { m: R.dark, bias: -.3, flat: .9, z: z + 5 });
    line(s, [[x + 9, y + 14], [x + 22.5, y + 13]], 1.8, 'leather', { bias: b, z: z + 6 }); gem(s, x + 16, y + 13.5, 1.6, 'orange', { z: z + 7, bias: b, id: id + 'g' });
    s.poly([[x - 1, y + 26], [x + 24, y + 25], [x + 23, y + 29], [x, y + 29]], { m: 'leather', bias: b - .15, bevel: 2, z: z + 8 });
    [[2, 23], [6.5, 25]].forEach(([a, c]) => fang(s, x + a, y + c, x + a - 4, y + c + 1, x + a - 5, y + c + 5, 1.8, { bias: b, z: z + 9 }));
  };
  boot(17, 3, -.14, 'a', 1); boot(6, 14, 0, 'b', 20);
  return s;
};
/* 炎牙長弓：兩根大獠牙當弓臂，握把纏狼毛，中間燒著火 */
HG_W2.wolf_bow = () => {
  const s = cv(.88, .5, .5), A = axis();
  cord(s, [A(2, 5), A(27, 10), A(52, 5)], solid('#ffb23a'), { glow: 1 });
  flame(s, ...A(27, -12), 12, -2.36, 3.6);
  [-1, 1].forEach(k => {
    curve(s, [[...A(27, -8), 3.8], [...A(27 + 11 * k, -9), 3.4], [...A(27 + 20 * k, -3), 2.4], [...A(27 + 25 * k, 5), .5]], IV, { id: 'bow' + k, spec: .7, z: 10 });
    fang(s, ...A(27 + 10 * k, -11), ...A(27 + 13 * k, -16), ...A(27 + 18 * k, -17), 2.2, { z: 9 });
    line(s, [A(27 + 9 * k, -12), A(27 + 8 * k, -5)], 1.6, R.dark, { z: 15 });
  });
  line(s, [A(21, -8), A(33, -8)], 4, W, { z: 20, tex: F });
  [21, 33].forEach(u => line(s, [A(u, -12), A(u, -4)], 1.4, 'gold', { z: 21, spec: 1 }));
  gem(s, ...A(27, -8), 2, 'orange', { z: 22 });
  return s;
};
/* 餘燼法杖：焦黑木杖，三根獠牙像爪子握住一顆火球 */
HG_W2.wolf_staff = () => {
  const s = cv(.87, -.5, 2.6), A = axis(), [x, y] = A(43);
  curve(s, [[...A(0), 1.9], [...A(14, 1), 2.2], [...A(27, -1), 2.2], [...A(35), 3]], R.rock, { tex: TEX.wood(1) });
  [6, 14, 22, 30].forEach(u => line(s, [A(u, -1.4), A(u + 2.4, 1.4)], .6, solid('#ff7a22'), { glow: 1, id: 'cr' }));
  line(s, [A(9), A(18)], 2.6, W);
  flame(s, x, y - 3, 13, -Math.PI / 2 + .35, 6);
  s.ell(x, y, 7.6, 7.6, { m: 'lava', glow: .85, z: 20 });
  s.ell(x - 1, y - 1, 4.6, 4.4, { m: solid('#ffd94a'), glow: 1, z: 21 }); s.ell(x - 1.6, y - 1.6, 2.2, 2, { m: solid('#fff6c8'), glow: 1, z: 22 });
  fang(s, ...A(34, -2), ...A(38, -12), ...A(49, -9), 3, { z: 30 });
  fang(s, ...A(34, 2), ...A(38, 12), ...A(49, 9), 3, { z: 30 });
  fang(s, ...A(35), ...A(36, 2), ...A(42, 4), 2, { z: 31 });
  line(s, [A(32), A(36)], 3.4, 'gold', { spec: 1, z: 32 });
  return s;
};
/* 炎狼連弩：黑鐵弩身，鐵灰弩臂做成兩片狼顎（一排利齒），前端吐三支火箭 */
HG_W2.wolf_crossbow = () => {
  const s = cv(.92, -.5, .5), A = axis();
  cord(s, [A(17, 0), A(28, -15)], R.cream); cord(s, [A(17, 0), A(28, 15)], R.cream);
  s.poly(uv(A, [[1, -1], [16, -4], [36, -4], [36, 4], [16, 4], [3, 8]]), { m: R.rock, bevel: 3 });
  [-1, 1].forEach(k => {
    curve(s, [[...A(36, 3 * k), 4], [...A(36, 11 * k), 3.6], [...A(30, 15.5 * k), 2], [...A(24, 16 * k), .6]], 'steel', { spec: 1, id: 'jaw' + k, z: 10 });
    [[38, 7], [36.5, 12], [32.5, 15.5]].forEach(([u, v]) => fang(s, ...A(u, v * k), ...A(u + 3, (v + .4) * k), ...A(u + 6, (v - .6) * k), 1.8, { z: 11 }));
  });
  [-5, 0, 5].forEach(v => { line(s, [A(30, v * .4), A(45 - Math.abs(v) * .4, v)], .8, 'bone', { z: 20 }); flame(s, ...A(45 - Math.abs(v) * .4, v), 6, -Math.PI / 4 + v * .05, 2.2); });
  line(s, [A(24, -5), A(24, 5)], 2, 'steel', { spec: 1, z: 25 });
  gem(s, ...A(30), 2.4, 'orange', { z: 26 });
  curve(s, [[...A(17, 4), 1], [...A(16, 9), 1.2], [...A(21, 8), .8]], 'dark', { spec: 1 });
  return s;
};
/* 測試者之刃：黑刃雙刀，紫色刃光，身邊飄黑紫色粒子 */
HG_W2.testblade = () => {
  const s = cv(), K = Math.SQRT1_2, black = ['#b6a0e0', '#66508c', '#3a2a58', '#251a3c', '#170f28', '#0c0814'];
  [-1, 1].forEach(side => {
    const Q = (u, v = 0) => [23.5 - side * 17 + side * (u + v) * K, 41 + (v - u) * K], b = side < 0 ? -.1 : 0, z = side < 0 ? 1 : 30, id = 'd' + side;
    facet(s, [[13, -3.6], [24, -2.4], [27, -5.4], [31, -2.8], [39, -4], [47, 0], [13, 0]].map(p => Q(...p)), black, .16 + b, id + 'v', { z });
    facet(s, [[13, 0], [47, 0], [38, 3.6], [30, 2.6], [27, 5.2], [24, 2.6], [13, 3.6]].map(p => Q(...p)), black, -.14 + b, id + 'v', { z });
    cord(s, [Q(13, 3.4), Q(24, 2.6), Q(27, 5), Q(30, 2.6), Q(38, 3.4), Q(46.5, 0)], solid('#c9a6ff'), { z: z + 1, id: id + 'e', glow: .9 });
    line(s, [Q(16), Q(38)], .55, solid('#9a5ae8'), { glow: 1, z: z + 1, id: id + 'v' });
    line(s, [Q(3), Q(11)], 2.1, black, { bias: b + .1, z: z + 2 });
    curve(s, [[...Q(16, -7), .5], [...Q(11.5, -3), 1.8], [...Q(11.5, 3), 1.8], [...Q(16, 7), .5]], 'purple', { bias: b, z: z + 3, spec: 1, id: id + 'g' });
    gem(s, ...Q(12), 1.3, 'purple', { z: z + 4, glow: .7, id: id + 'gm' });
    s.ell(...Q(2.5), 2.4, 2.4, { m: 'purple', bias: b - .1, z: z + 5, spec: 1 });
  });
  [[23, 5, 2], [8, 17, 1.6], [40, 19, 1.8], [23, 15, 1.1], [42, 33, 1.2], [5, 31, 1.3]].forEach(([x, y, r]) => s.ell(x, y, r, r, { m: ['#e4ccff', '#c9a6ff', '#9a5ae8', '#64389c', '#3c2064', '#24123c'], glow: .6 }));
  return s;
};

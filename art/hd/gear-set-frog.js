// 泡泡系列：蛙青＋米黃肚皮＋泡泡＋蛙眼與蹼。帽子、手套（背心與靴在 gear-bodies／boots.js）與四把水系武器。
import { R, C, cv, facet, line, curve, gem, solid, axis, uv, pairLR, cord, above, P } from './gear-set-kit.js';
import { TEX } from './core.js';

export const HG_FR = {};
const F = C.frog, WATER = ['#ffffff', '#dff8ff', '#93dcf7', '#4fa9e2', '#3273bd', '#274a8a'];
const bubble = (s, x, y, r, o = {}) => { s.ell(x, y, r, r, { m: WATER, spec: 1, glow: .3, ...o }); s.ell(x + r * .15, y + r * .15, r * .62, r * .62, { m: WATER, bias: -.16, glow: .2, ...o }); s.dot(x - r * .45, y - r * .45, '#ffffff'); };
const eye = (s, x, y, r, o = {}) => { s.ell(x, y, r, r, { m: F, id: 'eye' + x, ...o }); s.ell(x, y + .3, r - 1.3, r - 1.3, { m: 'white', ...o, id: 'ew' + x }); s.ell(x, y + .6, r - 2.8, r - 2.4, { m: 'ink', bias: -.4, ...o, id: 'ep' + x }); s.dot(x - 1.4, y - 1, '#ffffff'); };
/* 三根圓趾連著蹼膜 */
const webbed = (s, x, y, a, len, b, z, id) => {
  const tips = [-.6, 0, .6].map(d => [x + Math.cos(a + d) * len, y + Math.sin(a + d) * len]);
  s.poly([[x - 2, y + 2], tips[0], [x + Math.cos(a - .3) * len * .6, y + Math.sin(a - .3) * len * .6], tips[1], [x + Math.cos(a + .3) * len * .6, y + Math.sin(a + .3) * len * .6], tips[2], [x + 2, y + 2]], { m: C.cream, bias: b - .08, bevel: 2, z, id: id + 'w' });
  tips.forEach((t, i) => { curve(s, [[x, y, 2.4], [(x + t[0]) / 2, (y + t[1]) / 2, 1.8], [...t, 1.5]], F, { bias: b, z: z + 1 + i, id: id + i }); s.ell(t[0], t[1], 2.2, 2.2, { m: F, bias: b + .12, z: z + 5, id: id + 'tp' + i }); });
};

/* 泡泡帽：圓布帽頂著兩顆蛙眼，帽緣米黃，旁邊冒泡泡 */
HG_FR.frog_g_hat = () => {
  const s = cv();
  s.ell(23.5, 33, 17, 7, { m: F, bias: -.55, flat: .7 });
  s.ell(23.5, 29, 18, 18, { m: F, clip: above(32), id: 'd', tex: TEX.cloth(5) });
  eye(s, 12, 14, 8, { z: 20 }); eye(s, 33, 13, 7.6, { z: 20 });
  line(s, [[17, 25], [23.5, 27], [30, 25]], .6, R.dark, { z: 25 });
  [[13.5, 27], [33.5, 27]].forEach(([x, y]) => s.ell(x, y, 2.6, 1.8, { m: 'pink', z: 26 }));
  curve(s, [[5, 32, 2.8], [13, 35.5, 3.2], [23.5, 37, 3.2], [34, 35.5, 3.2], [42, 32, 2.8]], C.cream, { z: 30 });
  curve(s, [[8, 34, 2], [6, 40, 1.8], [8, 43, 1]], F, { z: 5 }); curve(s, [[39, 34, 2], [41, 40, 1.8], [39, 43, 1]], F, { z: 5, bias: -.1 });
  bubble(s, 42, 8, 3.6, { z: 40 }); bubble(s, 23, 6, 2.4, { z: 40 });
  return s;
};
/* 泡泡蹼手套：左右分開的一雙蛙掌，米黃袖口、米黃蹼膜和青色手指分得開 */
HG_FR.frog_g_gloves = () => {
  const s = cv(.9, 0, .5);
  pairLR((X, k, b) => {
    const id = 'g' + k;
    s.poly([[X(6), 29], [X(17), 29], [X(18), 43], [X(5), 43]], { m: F, bias: b - .06, bevel: 4, z: 2 });
    line(s, [[X(5.5), 39], [X(17.5), 39]], 2.4, C.cream, { bias: b, z: 3 });
    const tips = [[3, 14], [11.5, 7], [20, 14]];
    s.poly([[X(6), 28], [X(3), 14], [X(8), 19], [X(11.5), 7], [X(15), 19], [X(20), 14], [X(17), 28]], { m: C.cream, bias: b - .06, bevel: 2, z: 5, id: id + 'w' });
    tips.forEach(([x, y], i) => { curve(s, [[X(11.5), 29, 2.6], [X(x), y, 1.6]], F, { bias: b, z: 8 + i, id: id + i }); s.ell(X(x), y, 2.6, 2.6, { m: F, bias: b + .14, z: 12 + i, id: id + 't' + i }); });
    s.ell(X(11.5), 29, 6.6, 5.6, { m: F, bias: b, z: 15 });
    s.ell(X(11.5), 30, 2.8, 2.4, { m: C.cream, bias: b, z: 16 });
  });
  bubble(s, 23.5, 27, 2.6, { z: 30 });
  return s;
};
/* 潮汐弓：弓臂是兩道捲起來的浪，弦是一條水線 */
HG_FR.frog_bow = () => {
  const s = cv(.9, 0, .5), A = axis();
  cord(s, [A(6, 7), A(27, 10), A(48, 7)], solid('#bff0ff'), { glow: 1 });
  [-1, 1].forEach(k => {
    curve(s, [[...A(27, -8), 3], [...A(27 + 11 * k, -9), 3.6], [...A(27 + 21 * k, -3), 3], [...A(27 + 24 * k, 5), 2.2], [...A(27 + 20 * k, 7), 1.4], [...A(27 + 18 * k, 3), .6]], F, { id: 'bow', spec: .7 });
    curve(s, [[...A(27 + 6 * k, -11.5), .5], [...A(27 + 15 * k, -10), 1], [...A(27 + 23 * k, -3), .9], [...A(27 + 26 * k, 4), .4]], WATER, { glow: .8, id: 'bow' });
  });
  line(s, [A(22, -8), A(32, -8)], 3.4, C.cream, { z: 30 }); [24, 27, 30].forEach(u => line(s, [A(u, -11), A(u + 1.5, -5)], .5, C.cream, { bias: -.4, z: 30 }));
  gem(s, ...A(27, -8), 1.6, 'blue', { z: 31 });
  bubble(s, ...A(42, -13), 3, { z: 40 }); bubble(s, ...A(33, -16), 1.8, { z: 40 });
  return s;
};
/* 泡泡水刀：水波形的藍刀身，兩把交叉 */
HG_FR.frog_dagger = () => {
  const s = cv(), K = Math.SQRT1_2;
  [-1, 1].forEach(side => {
    const Q = (u, v = 0) => [23.5 - side * 17 + side * (u + v) * K, 41 + (v - u) * K], b = side < 0 ? -.16 : 0, z = side < 0 ? 1 : 30, id = 'd' + side;
    const mid = [[13, 0, 3], [20, -1.3, 3.2], [28, 1.3, 2.9], [36, -1.2, 2.4], [42, 1, 1.4], [46, 0, .4]].map(([u, v, r]) => [...Q(u, v), r]);
    curve(s, mid, WATER, { bias: b - .06, z, id: id + 'v', spec: 1 });
    cord(s, mid.map(([x, y]) => [x, y]), solid('#ffffff'), { z: z + 1, id: id + 'v', glow: .9 });
    line(s, [Q(3), Q(11)], 2.1, F, { bias: b, z: z + 2 });
    line(s, [Q(12, -6), Q(12, 6)], 1.7, 'gold', { bias: b, z: z + 3, spec: 1 });
    bubble(s, ...Q(2.5), 2.8, { z: z + 4, bias: b });
  });
  bubble(s, 23.5, 8, 2.6); bubble(s, 29, 14, 1.4);
  return s;
};
/* 泡泡法杖：杖頭金色托座，上面擠著一大兩小的泡泡 */
HG_FR.frog_staff = () => {
  const s = cv(.92, -.5, .5), A = axis(), [x, y] = A(36);
  line(s, [A(0), A(30)], 1.9, F, { id: 'sh' });
  for (let u = 4; u < 26; u += 6) line(s, [A(u, -1.8), A(u + 3, 1.8)], .7, C.cream, { id: 'sh' });
  line(s, [A(8), A(17)], 2.4, C.cream); line(s, [A(-1), A(2)], 2.5, 'gold', { spec: 1 });
  [-1, 1].forEach(k => curve(s, [[...A(29), 2.6], [...A(33, 6 * k), 2], [...A(38, 7 * k), .6]], 'gold', { spec: 1, z: 30 }));
  bubble(s, x + 3, y - 5, 8.2, { z: 10, id: 'big' });
  bubble(s, x - 8, y - 4, 5, { z: 20, id: 'b2' });
  bubble(s, x + 7, y + 6.5, 4.8, { z: 21, id: 'b3' });
  bubble(s, 12, 14, 2.4, { z: 30 }); bubble(s, 24, 6, 1.6, { z: 30 });
  return s;
};
/* 蛙眼連弩：整個弩頭是一顆青蛙頭，兩顆大眼睛，嘴裡含著泡泡箭 */
HG_FR.frog_crossbow = () => {
  const s = cv(.93, -.5, .5), A = axis(), [hx, hy] = A(36);
  cord(s, [A(17, 0), A(28, -14)], R.cream); cord(s, [A(17, 0), A(28, 14)], R.cream);
  s.poly(uv(A, [[1, -1], [16, -3], [32, -3], [32, 3], [16, 3], [3, 7]]), { m: 'wood', bevel: 3, tex: TEX.wood(1) });
  [-1, 1].forEach(k => curve(s, [[...A(36, 4 * k), 3], [...A(34, 12 * k), 2.2], [...A(28, 15 * k), 1.4]], F, { bias: -.08, id: 'arm' + k }));
  s.ell(hx, hy, 9.5, 8, { m: F, rot: 45, spec: .7, z: 10 });
  eye(s, ...A(38, -9), 5.4, { z: 20 }); eye(s, ...A(38, 9), 5.4, { z: 20 });
  line(s, [A(40, -5), A(44, 0), A(40, 5)], .7, R.dark, { z: 25 });
  line(s, [A(44), A(48)], 1, 'bone', { z: 26 });
  bubble(s, ...A(51), 3.6, { z: 30 });
  line(s, [A(17, -1), A(30, -1)], .5, 'wood', { bias: .3, z: 31 });
  curve(s, [[...A(17, 3), 1], [...A(16, 8), 1.1], [...A(21, 7), .8]], 'dark', { spec: 1 });
  line(s, [A(12, -3), A(12, 4)], 1.8, F, { z: 32 });
  return s;
};

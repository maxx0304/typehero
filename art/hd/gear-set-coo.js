// 咕咕系列：草原咕咕套（草綠＋白絨毛＋橘爪＋赭紅尾羽）、森林疾風套（深林綠＋金色風羽）、咕咕羽弓與羽刃。
import { R, C, cv, facet, line, curve, gem, solid, axis, uv, pairLR, cord } from './gear-set-kit.js';
import { TEX, rampOf } from './core.js';

export const HG_COO = {};
/* 羽刃舊圖是淺黃綠，比衣服的咕咕綠亮一階 */
const LEAF = rampOf('#a8d878');
/* 一片羽毛：根→中→尖，中間一條羽軸 */
const quill = (s, p, q, r, w, m, o = {}) => {
  curve(s, [[...p, w * .5], [...q, w], [...r, .4]], m, o);
  line(s, [p, q, [r[0] * .8 + q[0] * .2, r[1] * .8 + q[1] * .2]], .45, m, { ...o, bias: (o.bias || 0) - .36, glow: 0 });
};
const down = (s, pts, o = {}) => pts.forEach(([x, y, r], i) => s.ell(x, y, r, r, { m: 'white', id: 'dn' + (i % 2), ...o }));

/* 咕咕羽衣：羽片一層蓋一層的背心，蓬蓬白領 */
HG_COO.coo_g_vest = () => {
  const s = cv();
  s.poly([[13, 7], [34, 7], [40, 14], [35, 22], [35, 32], [38, 40], [9, 40], [12, 32], [12, 22], [7, 14]], { m: C.coo, bevel: 6, id: 'body' });
  [[38, [11, 17, 23.5, 30, 36], 0], [31, [14, 20.5, 27, 33], 1], [24, [13, 19, 28, 34], 2]].forEach(([y, xs, row]) => xs.forEach((x, i) => curve(s, [[x, y - 5, 2.8], [x + (x - 23.5) * .06, y + 1, 3], [x + (x - 23.5) * .14, y + 6, .5]], C.coo, { bias: (row % 2 ? .1 : -.04) - (i % 2) * .06, z: 10 + row * 4, id: 'f' + row + i })));
  pairLR((X, k, b) => [[20, 12, 4.4], [16, 17, 3.4], [21, 8, 3.2]].forEach(([x, y, r], i) => curve(s, [[X(x - 9), y, r], [X(x - 4), y + 4, r * .7], [X(x - 2), y + 8, .5]], C.coo, { bias: b + .1, z: 30 + i, id: 'sh' + i + k })));
  s.ell(23.5, 8, 6.4, 3.6, { m: C.coo, bias: -.55, flat: .8, z: 40 });
  down(s, [[14, 8, 3.4], [33, 8, 3.4], [16.5, 12, 3.8], [30.5, 12, 3.8], [20, 14.6, 3.8], [27, 14.6, 3.8], [23.5, 17, 4]], { z: 41 });
  gem(s, 23.5, 22, 2.2, 'orange', { z: 50 });
  quill(s, [22, 24], [20, 29], [19, 36], 2.4, 'red', { z: 49, id: 'r1' }); quill(s, [25, 24], [27, 29], [29, 35], 2.2, 'orange', { z: 48, id: 'r2' });
  return s;
};
/* 咕咕爪靴：毛茸茸的靴筒，下面是橘色三趾鳥爪 */
HG_COO.coo_g_boots = () => {
  const s = cv(.93, 0, -.5);
  pairLR((X, k, b) => {
    s.poly([[X(5), 9], [X(16), 9], [X(15), 25], [X(16), 33], [X(5), 33], [X(6), 24]], { m: C.coo, bias: b, bevel: 5, tex: TEX.feather(5), z: 5 });
    down(s, [[X(6), 10, 3], [X(10.5), 9, 3.4], [X(15), 10, 3], [X(8), 12.5, 2.6], [X(13), 12.5, 2.6]], { z: 8, bias: b });
    s.ell(X(10.5), 34, 6.6, 4.4, { m: 'orange', bias: b, z: 10 });
    [[[9, 35], [4, 39], [2, 44]], [[11, 36], [11, 41], [10.5, 45]], [[13, 35], [18, 39], [20, 43.5]]].forEach((t, i) => {
      curve(s, t.map(([x, y], j) => [X(x), y, [3, 2.6, 1.7][j]]), 'orange', { bias: b + (i === 1 ? .08 : -.04), z: 12 + i, id: 't' + i + k });
      curve(s, [[X(t[2][0]), t[2][1] - .5, 1.5], [X(t[2][0] + (i - 1) * 1.6), t[2][1] + 2, .3]], 'dark', { z: 20, bias: b });
    });
    quill(s, [X(15), 24], [X(19.5), 21], [X(21.5), 14], 2.6, 'red', { z: 3, bias: b, id: 'w' + k });
  });
  return s;
};

/* 疾風盔：流線形的盔，兩側大風羽往後翹，額頭金色護片 */
HG_COO.coo_f_hat = () => {
  const s = cv(.85, 0, .5), G = C.gale;
  pairLR((X, k, b) => [[[13, 24], [20, 18], [22, 4], 5, 'gold'], [[14, 29], [21, 26], [22.5, 15], 4, 'white'], [[13, 33], [19, 33], [22.5, 26], 3, 'gold']].forEach(([p, q, r, w, m], i) => quill(s, [X(p[0]), p[1]], [X(q[0]), q[1]], [X(r[0]), r[1]], w, m, { bias: b, z: 30 + i, id: 'w' + i + k })));
  s.poly([[23.5, 5], [34, 10], [39, 22], [38, 36], [33, 41], [30, 30], [23.5, 33], [17, 30], [14, 41], [9, 36], [8, 22], [13, 10]], { m: G, bevel: 9, z: 10, spec: .7 });
  facet(s, [[14, 26], [23.5, 29], [33, 26], [31, 31], [23.5, 34], [16, 31]], R.dark, -.3, 'face', { z: 11 });
  line(s, [[23.5, 6], [23.5, 20]], 1.6, 'gold', { z: 40, spec: 1 });
  s.poly([[9, 24], [23.5, 19], [38, 24], [37, 27], [23.5, 23], [10, 27]], { m: 'gold', bevel: 2, z: 41, spec: 1 });
  gem(s, 23.5, 20, 2.6, 'teal', { z: 50 });
  return s;
};
/* 疾風甲：斜向的羽片甲葉像被風吹過，金色肩翼 */
HG_COO.coo_f_vest = () => {
  const s = cv(.91), G = C.gale;
  s.poly([[14, 7], [33, 7], [37, 16], [33, 30], [35, 43], [12, 43], [14, 30], [10, 16]], { m: G, bevel: 6, id: 'body' });
  [20, 27, 34].forEach((y, i) => { s.poly([[12, y - 2], [36, y - 7], [35, y - 2], [13, y + 4]], { m: G, bevel: 2.5, z: 5 + i, bias: .08 - i * .06 }); line(s, [[13, y + 3.5], [35, y - 2.5]], .8, 'gold', { z: 8 + i }); });
  s.ell(23.5, 7.5, 6, 3.6, { m: G, bias: -.6, flat: .8, z: 20 });
  line(s, [[17, 7], [23.5, 15], [30, 7]], 1.3, 'gold', { z: 21, spec: 1 });
  pairLR((X, k, b) => [[[9, 11], [16, 10], [21.5, 4], 4.6, 'gold'], [[9, 13], [17, 15], [22.5, 13], 4, 'white'], [[9, 15], [15, 19], [20, 22], 3.4, G]].forEach(([p, q, r, w, m], i) => quill(s, [X(p[0]), p[1]], [X(q[0]), q[1]], [X(r[0]), r[1]], w, m, { bias: b, z: 30 - i, id: 'p' + i + k })));
  gem(s, 23.5, 19, 2.6, 'teal', { z: 40 });
  line(s, [[13, 39], [23.5, 41], [34, 39]], 1.6, 'gold', { z: 22 });
  return s;
};
/* 疾風護手：修長的前臂甲，一道金色風紋，手肘一支長風羽 */
HG_COO.coo_f_gloves = () => {
  const s = cv(.89, -1.4, -.5), G = C.gale;
  const arm = (x, y, b, id, z) => {
    const P = (u, v = 0) => [x + u * .6 + v * .8, y - u * .8 + v * .6];
    quill(s, P(5, 5), P(13, 13), P(27, 14), 4, 'white', { z, bias: b, id: id + 'q' });
    quill(s, P(2, 5), P(6, 12), P(17, 16), 3, 'gold', { z: z + 1, bias: b, id: id + 'p' });
    s.poly([P(0, -5), P(18, -4.5), P(20, 4.5), P(0, 6.5)], { m: G, bias: b, bevel: 4, z: z + 2, id: id + 'a' });
    s.ell(...P(23.5, 0), 5.2, 5.2, { m: 'leather', bias: b, z: z + 3 });
    curve(s, [[...P(23, 4), 2], [...P(26, 7), 1.6]], 'leather', { bias: b, z: z + 3 });
    line(s, [P(19, -5), P(20.5, 5)], 1.5, 'gold', { bias: b, spec: 1, z: z + 4 });
    line(s, [P(0, -5), P(0, 6.5)], 1.5, 'gold', { bias: b, spec: 1, z: z + 4 });
    cord(s, [P(3, -1), P(7, 2), P(11, -2), P(15, 1)], solid('#ffe27a'), { z: z + 5, id: id + 'w', glow: .8 });
  };
  arm(23, 32, -.14, 'a', 1); arm(8, 43, 0, 'b', 20);
  return s;
};
/* 疾風靴：高筒尖頭的輕靴，後跟一對大風翼（爪靴是圓胖鳥爪） */
HG_COO.coo_f_boots = () => {
  const s = cv(.88, .3), G = C.gale;
  const boot = (x, y, b, id, z) => {
    [[[x + 20, y + 17], [x + 30, y + 10], [x + 30, y - 2], 4.6, 'white'], [[x + 20, y + 20], [x + 29, y + 17], [x + 33, y + 8], 3.6, 'gold']].forEach(([p, q, r, w, m], i) => quill(s, p, q, r, w, m, { bias: b, z: z + i, id: id + 'q' + i }));
    s.poly([[x + 11, y], [x + 21, y], [x + 20, y + 14], [x + 22, y + 24], [x + 9, y + 25], [x - 2, y + 26], [x + 4, y + 21], [x + 11, y + 17], [x + 12, y + 10]], { m: G, bias: b, bevel: 4.5, z: z + 5, id: id + 'b' });
    line(s, [[x + 11, y + 1], [x + 16, y + 5], [x + 21, y + 1]], 1.4, 'gold', { bias: b, spec: 1, z: z + 6 });
    line(s, [[x - 2, y + 27], [x + 10, y + 27], [x + 22, y + 25]], 1.3, 'gold', { bias: b - .15, z: z + 7 });
    gem(s, x + 17, y + 17, 1.8, 'teal', { bias: b, z: z + 8, id: id + 'g' });
  };
  boot(14, 2, -.14, 'a', 1); boot(2, 18, 0, 'b', 20);
  return s;
};

/* 咕咕羽弓：木弓兩端插著白羽與紅羽，握把纏咕咕綠 */
HG_COO.coo_bow = () => {
  const s = cv(.83, .5, 2.6), A = axis(), W = TEX.wood(1);
  cord(s, [A(5, 5), A(27, 9), A(49, 5)], R.cream);
  [-1, 1].forEach(k => {
    curve(s, [[...A(27, -9), 3], [...A(27 + 11 * k, -8), 2.5], [...A(27 + 20 * k, -1), 1.8], [...A(27 + 23 * k, 5), 1.2]], 'wood', { tex: W, id: 'bow' });
    quill(s, A(27 + 17 * k, -4), A(27 + 21 * k, -12), A(27 + 29 * k, -11), 3.4, 'white', { z: 20, id: 'w' + k });
    quill(s, A(27 + 16 * k, -5), A(27 + 16 * k, -14), A(27 + 21 * k, -18), 2.6, 'red', { z: 19, id: 'r' + k });
  });
  line(s, [A(21, -9), A(33, -9)], 3.6, C.coo, { z: 30 });
  [23, 26, 29, 32].forEach(u => line(s, [A(u - 1, -12), A(u + .6, -6)], .5, C.coo, { bias: -.4, z: 30 }));
  down(s, [[...A(21, -9), 2.6], [...A(33, -9), 2.6]], { z: 31 });
  gem(s, ...A(27, -9), 1.6, 'orange', { z: 32 });
  return s;
};
/* 咕咕羽刃：兩把羽毛形的雙刀，綠羽身、白羽尖 */
HG_COO.coo_dagger = () => {
  const s = cv(), K = Math.SQRT1_2;
  [-1, 1].forEach(side => {
    const Q = (u, v = 0) => [23.5 - side * 17.5 + side * (u + v * .72) * K, 41 + (v * .72 - u) * K], b = side < 0 ? -.14 : 0, z = side < 0 ? 1 : 30, id = 'd' + side;
    s.poly([[13, -2], [20, -6], [27, -5], [28, -7.5], [37, -5.5], [46, 0], [40, 3.5], [33, 4], [31, 6], [20, 5], [13, 2]].map(p => Q(...p)), { m: LEAF, bevel: 3.5, bias: b + .06, z, id: id + 'v' });
    s.poly([[35, -5.5], [46, 0], [39, 3.6], [37, 0]].map(p => Q(...p)), { m: 'white', bevel: 2, bias: b, z: z + 1, id: id + 'v' });
    line(s, [Q(13), Q(30, -.4), Q(42, 0)], .55, 'bone', { bias: b, z: z + 2, id: id + 'r' });
    [18, 24, 30].forEach(u => [-1, 1].forEach(k => line(s, [Q(u, 0), Q(u + 5, 4 * k)], .45, LEAF, { bias: b - .36, z: z + 1, id: id + 'v' })));
    line(s, [Q(3), Q(11)], 2.1, 'leather', { bias: b, z: z + 3 });
    curve(s, [[...Q(14, -5.5), .6], [...Q(11.5, -2), 2], [...Q(11.5, 2), 2], [...Q(14, 5.5), .6]], 'orange', { bias: b, z: z + 4, spec: 1, id: id + 'g' });
    s.ell(...Q(2.5), 2.6, 2.6, { m: 'red', bias: b, z: z + 5, spec: 1 });
  });
  return s;
};

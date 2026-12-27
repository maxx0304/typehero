// 提案：新芽草原、迷霧森林各 4 件。還沒進遊戲。
import { R, P, cv, solid, facet, line, curve, gem, axis, uv, pairLR, cord } from './gear-prop-kit.js';
import { TEX } from './core.js';

export const HGP_L = {};
const A = axis();

/* 風車轉轉杖：草原的風車＋咕咕鳥的羽毛做葉片 */
HGP_L.prop_windmill_staff = () => {
  const s = cv(), c = [31, 16];
  line(s, [A(0), A(33)], 1.9, 'wood', { tex: TEX.wood(1) });
  line(s, [A(8), A(17)], 2.3, 'leather'); [10, 13, 16].forEach(u => line(s, [A(u - 1, -2.2), A(u, 2.2)], .5, 'leather', { bias: -.36 }));
  [0, 1, 2, 3].forEach(i => {
    const a = i * Math.PI / 2 + .35, p = (r, w) => [c[0] + Math.cos(a) * r - Math.sin(a) * w, c[1] + Math.sin(a) * r + Math.cos(a) * w];
    s.poly([p(2, -1), p(9, -2), p(13.5, 1), p(13, 6), p(7, 6.5), p(2, 2)], { m: i % 2 ? 'white' : R.coo, bevel: 2.5, id: 'bl' + i, z: 10 + i });
    cord(s, [p(2, 0), p(12, 3)], i % 2 ? R.iron : R.cream, { id: 'bl' + i, z: 10 + i, glow: 0 });
  });
  gem(s, c[0], c[1], 2.4, 'orange', { z: 40 });
  return s;
};
/* 彈彈菇弓：兩根菇柄當弓臂，兩端各長一朵紅菇 */
HGP_L.prop_puff_bow = () => {
  const s = cv(.91, -1.5, -1);
  cord(s, [A(5, 6), A(27, 9), A(49, 6)], R.cream);
  [-1, 1].forEach(k => curve(s, [[...A(27, -8), 3], [...A(27 + 11 * k, -7), 2.6], [...A(27 + 20 * k, 3), 2.2]], 'bone', { id: 'limb' }));
  [-1, 1].forEach(k => {
    const [x, y] = A(27 + 22 * k, 5), up = k > 0;
    s.ell(x + (up ? -1 : 1), y + (up ? 1 : -1), 6.6, 5.6, { m: 'red', rot: up ? 45 : 225, clip: (px, py) => up ? (px - x) - (py - y) > -3 : (py - y) - (px - x) > -3, spec: .8, z: 20 });
    s.ell(x + (up ? 1 : -1), y + (up ? -2 : 2), 1.7, 1.6, { m: 'bone', z: 21 });
    s.ell(x + (up ? -3 : 3), y + (up ? -1.5 : 1.5), 1.1, 1.1, { m: 'bone', z: 21 });
  });
  line(s, [A(22, -8), A(32, -8)], 3.4, R.coo, { z: 30 }); [24, 27, 30].forEach(u => line(s, [A(u, -11), A(u + 1.6, -5)], .5, R.coo, { bias: -.4, z: 30 }));
  curve(s, [[...A(32, -9), 1], [...A(36, -13), 2.2], [...A(40, -13), .4]], 'leaf', { z: 31 });
  return s;
};
/* 肉球靜音靴：圓圓的貓腳，正面看得到肉球 */
HGP_L.prop_paw_boots = () => {
  const s = cv(), C = R.cat;
  pairLR((X, k, b) => {
    s.poly([[X(4), 8], [X(16), 8], [X(17), 30], [X(3), 30]], { m: C, bias: b - .04, bevel: 5, tex: TEX.fur(1) });
    for (let i = 0; i < 5; i++) curve(s, [[X(4 + i * 3), 9, 2.4], [X(3.6 + i * 3.2), 14, .4]], R.purple, { bias: b + .1, id: 'fr' + (i % 2) + k });
    s.ell(X(10.5), 8.5, 6, 2.2, { m: C, bias: -.62, flat: .9, z: 40 });
    s.ell(X(11.5), 34, 10, 9, { m: C, bias: b, z: 41, id: 'paw' + k });
    [[4.6, 29], [9.5, 27], [14.6, 27.4], [19, 30]].forEach(([x, y], i) => s.ell(X(x), y, 2, 2.3, { m: 'pink', bias: b, z: 42 + i }));
    s.ell(X(11.5), 37, 5.4, 4.2, { m: 'pink', bias: b - .04, z: 46 });
  });
  return s;
};
/* 月牙斗篷：影貓的夜色斗篷，下襬像月牙一彎一彎，領口一枚大月亮扣，後面露一條尾巴 */
HGP_L.prop_moon_cape = () => {
  const s = cv(), M = P.moon;
  curve(s, [[33, 33, 2.6], [42, 32, 2.6], [43, 23, 2.2], [39, 20, .8]], R.cat);
  s.poly([[15, 9], [32, 9], [36, 20], [42, 40], [37, 38], [34, 44], [28, 40], [23.5, 45], [19, 40], [13, 44], [10, 38], [4, 41], [11, 20]], { m: M, bevel: 6, z: 5, id: 'cape' });
  [[[17, 12], [13, 26], [11, 37]], [[23, 13], [22, 28], [23, 42]], [[30, 12], [33, 26], [35, 40]]].forEach(p => curve(s, p.map(([x, y], i) => [x, y, i === 1 ? .9 : .4]), M, { bias: -.34, z: 6, id: 'cape' }));
  [[-1, 0], [1, -.14]].forEach(([k, b]) => s.poly([[23.5, 9], [23.5 + k * 11, 5], [23.5 + k * 13, 13], [23.5 + k * 3, 16]], { m: R.cat, bevel: 3, bias: b, z: 8 }));
  [[20.5, 16.5, 4.6]].forEach(([x, y, r]) => { s.ell(x + 3, y, r, r, { m: 'gold', spec: 1, z: 20, clip: (px, py) => Math.hypot(px - x - 5.6, py - y + 1.6) > r * .86 }); });
  [[14, 30], [29, 25], [20, 35], [33, 33]].forEach(([x, y]) => s.dots([[x, y], [x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]], '#fff6b0'));
  return s;
};

/* 森光鹿角冠：藤葉頭圈＋麒麟的金色分岔角 */
HGP_L.prop_antler_crown = () => {
  const s = cv(), horn = ['#ffffff', '#fff6c0', '#f8d870', '#d8a43c', '#9c6c2c', '#64442c'];
  pairLR((X, k, b) => {
    curve(s, [[X(8), 32, 2.8], [X(14), 24, 2.4], [X(15), 14, 2], [X(20), 4, .4]], horn, { bias: b, id: 'h' + k });
    curve(s, [[X(14), 23, 2], [X(19), 20, 1.4], [X(21.5), 13, .4]], horn, { bias: b, id: 'h' + k });
    curve(s, [[X(15), 15, 1.6], [X(10), 11, 1.2], [X(9), 4, .4]], horn, { bias: b, id: 'h' + k });
    s.dots([[X(20), 4], [X(21), 13], [X(9), 4]], '#ffffff');
  });
  line(s, [[8, 34], [23.5, 29], [39, 34]], 1.6, 'wood', { bias: -.3 });
  curve(s, [[6, 33, 2.4], [14, 39, 2.6], [23.5, 41, 2.6], [33, 39, 2.6], [41, 33, 2.4]], 'wood', { z: 20 });
  [[8, 37, -1], [14, 41, -1], [18, 37, 1], [29, 37, -1], [33, 41, 1], [39, 37, 1]].forEach(([x, y, k], i) => s.poly([[x - 4 * k, y], [x, y - 3], [x + 4 * k, y - 1], [x, y + 2.5]], { m: i % 2 ? 'leaf' : 'green', bevel: 2, z: 30 + i }));
  gem(s, 23.5, 39, 3, 'teal', { z: 50 });
  return s;
};
/* 年輪木拳套：倒木鋸成的拳套，正面看得到年輪，長著青苔和發光小菇 */
HGP_L.prop_log_fists = () => {
  const s = cv();
  const fist = (x, y, b, id, z) => {
    s.poly([[x - 2, y - 8], [x + 13, y - 3], [x + 13, y + 9], [x - 2, y + 10]], { m: 'wood', bias: b - .06, bevel: 4, tex: TEX.wood(2), z, id: id + 'l' });
    s.ell(x - 2, y + 1, 7.5, 9.5, { m: 'wood', bias: b - .14, z: z + 1, flat: .7, id: id + 'r' });
    s.ell(x - 2, y + 1, 6, 8, { m: 'bone', bias: b - .06, z: z + 2, flat: .9, id: id + 'f' });
    [[4.2, 5.8], [2.2, 3.4], [.7, 1.1]].forEach(([a, c]) => { const pts = []; for (let i = 0; i <= 14; i++) { const t = i / 14 * Math.PI * 2; pts.push([x - 2 + Math.cos(t) * a, y + 1 + Math.sin(t) * c]); } line(s, pts, .45, 'wood', { bias: b, z: z + 2, id: id + 'f' }); });
    line(s, [[x + 11.5, y - 3.5], [x + 11.5, y + 9.5]], 2.4, 'leather', { bias: b, z: z + 3 });
    curve(s, [[x - 1, y - 8, 1.6], [x + 5, y - 7, 2.4], [x + 10, y - 3.5, 1.4]], 'green', { bias: b, z: z + 4 });
  };
  fist(28, 14, -.12, 'a', 1); fist(15, 30, 0, 'b', 20);
  [[33, 6, 3], [38.5, 8.5, 2.2]].forEach(([x, y, r]) => { line(s, [[x, y], [x, y + 3]], .9, 'bone', { z: 60 }); s.ell(x, y, r, r * .8, { m: 'teal', glow: .7, z: 61, clip: (px, py) => py <= y + 1 }); });
  return s;
};
/* 螢火蟲樹枝弩：樹枝弩臂，上面裝一瓶螢火蟲當箭匣 */
HGP_L.prop_firefly_crossbow = () => {
  const s = cv(.9, -2.2, 2.6), W = TEX.wood(1);
  cord(s, [A(20, 0), A(30, -14)], R.cream); cord(s, [A(20, 0), A(30, 14)], R.cream);
  s.poly(uv(A, [[1, -1], [16, -3], [40, -2.5], [40, 3], [15, 3], [2, 7]]), { m: 'wood', bevel: 3, tex: W });
  [-1, 1].forEach(k => {
    curve(s, [[...A(39, 2 * k), 2.8], [...A(38, 9 * k), 2], [...A(30, 14.5 * k), 1]], 'wood', { bias: -.1, tex: W, id: 'br' + k });
    curve(s, [[...A(38, 9 * k), 1.2], [...A(43, 13 * k), .8], [...A(46, 12 * k), .4]], 'wood', { bias: -.1, id: 'br' + k });
    s.poly(uv(A, [[46, 11 * k], [50, 14 * k], [45, 16 * k]]), { m: 'leaf', bevel: 1.5 });
  });
  line(s, [A(20, 0), A(47, 0)], .8, 'bone');
  s.poly(uv(A, [[45, -3], [53, 0], [45, 3], [47, 0]]), { m: 'green', bevel: 2 });
  const [x, y] = [19, 17];
  s.ell(x, y, 8, 9, { m: ['#ffffff', '#e8fff0', '#b0e0d0', '#6aa8a8', '#3c6878', '#24404c'], rot: 45, z: 40, spec: 1 });
  s.ell(x + .5, y + .5, 6, 7, { m: ['#f4ffc0', '#c8f060', '#88c840', '#508c34', '#2c5c2c', '#183820'], rot: 45, glow: .25, z: 41 });
  line(s, [[x + 4, y + 9], [x + 9, y + 4]], 1.8, 'wood', { z: 42 });
  [[x - 2, y - 3], [x + 2, y + 1], [x - 3, y + 3], [x + 3, y - 4]].forEach(([a, b]) => { s.dots([[a, b], [a + 1, b], [a, b + 1]], '#fffbb0'); s.dot(a + 1, b + 1, '#ffd94a'); });
  return s;
};
/* 蕨葉蓑衣：森林的蕨葉一層一層編成的雨衣 */
HGP_L.prop_fern_cloak = () => {
  const s = cv();
  const leaf = (x, y, X, Y, m, z, b) => { const dx = X - x, dy = Y - y, L = Math.hypot(dx, dy), nx = -dy / L * 3.2, ny = dx / L * 3.2; s.poly([[x, y], [x + dx * .4 + nx, y + dy * .4 + ny], [X, Y], [x + dx * .4 - nx, y + dy * .4 - ny]], { m, bevel: 2.5, z, bias: b }); line(s, [[x, y], [X, Y]], .45, m, { bias: b - .36, z }); };
  [[34, [-19, -13, -7, 0, 7, 13, 19], P.fern], [23, [-18, -11, -4, 4, 11, 18], 'leaf'], [13, [-17, -9, 0, 9, 17], 'green']].forEach(([y, list, m], row) => list.forEach((dx, i) => leaf(23.5 + dx * .42, y - 5, 23.5 + dx * (row ? 1.02 : 1.05), y + 10 - Math.abs(dx) * .16, m, row * 20 + (i % 2) * 2 + 1, (i % 2) * -.12)));
  curve(s, [[12, 10, 2.8], [23.5, 14, 3], [35, 10, 2.8]], P.rope, { z: 80, tex: TEX.cloth(20) });
  s.ell(23.5, 8, 7, 3.4, { m: 'wood', bias: -.5, flat: .8, z: 79 });
  s.ell(23.5, 15, 3, 3, { m: 'wood', spec: 1, z: 81 }); curve(s, [[22, 16, 1], [20, 22, .8]], P.rope, { z: 82 }); curve(s, [[25, 16, 1], [27, 21, .8]], P.rope, { z: 82 });
  return s;
};

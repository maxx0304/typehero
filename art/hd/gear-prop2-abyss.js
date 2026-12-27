// 提案第二批：深淵裂谷（藍紫殼＋亮紫水晶＋金邊）。還沒進遊戲。
import { R, P, cv, solid, facet, line, curve, gem, uv, cord, pairLR, twin, A, spark, hex, TEX, rampOf } from './gear-prop2-kit.js';

export const HGP2_Y = {};
const SH = ['#dce4ff', '#98a4ec', '#646cc4', '#444090', '#2a2660', '#141236'], CR = ['#ffffff', '#f2d8ff', '#d090f8', '#9a58d0', '#64389c', '#3c2064'];
/* 一根水晶：左右兩個切面 */
const shard = (s, x, y, tx, ty, w, z, id) => {
  const dx = tx - x, dy = ty - y, L = Math.hypot(dx, dy), nx = -dy / L * w, ny = dx / L * w, m = [x + dx * .7, y + dy * .7];
  facet(s, [[x + nx, y + ny], [m[0] + nx, m[1] + ny], [tx, ty], [x, y]], CR, .14, id, { z, glow: .25 });
  facet(s, [[x, y], [tx, ty], [m[0] - nx, m[1] - ny], [x - nx, y - ny]], CR, -.2, id, { z, glow: .15 });
  line(s, [[x, y], [tx, ty]], .5, solid('#ffffff'), { glow: 1, z: z + 1, id });
};

/* 晶角長弓：甲蟲的分叉角當兩端，藍紫弓身鑲金 */
HGP2_Y.prop_horn_bow = () => {
  const s = cv(.82, -.5, .5);
  cord(s, [A(5, 7), A(27, 9), A(49, 7)], solid('#e8b8ff'), { glow: 1 });
  [[[27, -7], [17, -8], [9, -2], [5, 7]], [[27, -7], [37, -8], [45, -2], [49, 7]]].forEach((p, i) => curve(s, p.map(([u, v], j) => [...A(u, v), [3.6, 3.2, 2.4, 1.4][j]]), SH, { spec: 1, id: 'h' + i, z: 5 }));
  [[[14, -7.5], [8, -15]], [[40, -7.5], [46, -15]], [[20, -9], [20, -15]], [[34, -9], [34, -15]]].forEach(([p, q], i) => shard(s, ...A(...p), ...A(...q), i < 2 ? 2.8 : 1.8, 2, 'c' + i));
  line(s, [A(22, -7), A(32, -7)], 3.4, 'gold', { spec: 1, z: 12 });
  gem(s, ...A(27, -7), 2.2, rampOf('#b060f0'), { z: 20 });
  return s;
};
/* 晶簇雙刺：一大兩小的紫水晶長在黑柄上 */
HGP2_Y.prop_crystal_daggers = () => {
  const s = cv(.93);
  twin((Q, k, b, z, id) => {
    shard(s, ...Q(13, -2), ...Q(29, -13), 3, z - 1, id + 'a');
    shard(s, ...Q(13, 2), ...Q(23, 10), 2.6, z - 1, id + 'b');
    shard(s, ...Q(12, 0), ...Q(48, 0), 3.4, z + 1, id + 'm');
    line(s, [Q(2), Q(11)], 2, rampOf('#2a2048'), { bias: b + .1, z: z + 3 });
    curve(s, [[...Q(14, -6), 1], [...Q(11, -2), 2.4], [...Q(11, 2), 2.4], [...Q(14, 6), 1]], 'gold', { bias: b, z: z + 4, spec: 1, id: id + 'g' });
    s.ell(...Q(1.5), 2.4, 2.4, { m: CR, glow: .5, bias: b, z: z + 5 });
  });
  return s;
};
/* 提燈連弩：弩頭掛一盞暖黃提燈，弩臂像小幽靈斗篷的彎鉤 */
HGP2_Y.prop_lantern_crossbow = () => {
  const s = cv(.88, -.5, 1.5), H = rampOf('#7a52b8'), F = ['#ffffff', '#fff6c0', '#ffd860', '#ff9a40', '#c05a50', '#70306a'];
  cord(s, [A(19, -17), A(11, 0), A(19, 17)], solid('#e8b8ff'), { glow: 1 });
  line(s, [A(3), A(36)], 2.8, rampOf('#2a2048'), { bias: .12 });
  line(s, [A(4, 1), A(1, 6)], 2.4, H);
  [-1, 1].forEach(k => { curve(s, [[...A(29, 0), 3], [...A(28, 10 * k), 2.8], [...A(23, 16 * k), 2.2], [...A(18, 17 * k), 1], [...A(17, 13 * k), .5]], H, { id: 'arm', z: 10, spec: 1 }); });
  line(s, [A(29, -4), A(29, 4)], 2.4, 'gold', { z: 14, spec: 1 });
  /* 提燈：提環＋尖屋頂＋直筒燈身，欄杆收在裡面，剪影一看就是燈 */
  const [x, y] = A(42);
  s.poly([[x - 4.5, y - 4], [x + 4.5, y - 4], [x + 4.5, y + 8], [x - 4.5, y + 8]], { m: F, glow: .7, z: 20 });
  [-1.8, 1.8].forEach(k => line(s, [[x + k, y - 4], [x + k, y + 8]], .55, 'dark', { z: 22 }));
  s.poly([[x - 7.5, y - 4], [x, y - 10], [x + 7.5, y - 4]], { m: 'gold', bevel: 2, z: 24, spec: 1 });
  line(s, [[x - 2.2, y - 9], [x - 2.2, y - 12], [x + 2.2, y - 12], [x + 2.2, y - 9]], .55, 'gold', { z: 23 });
  s.poly([[x - 6.5, y + 8], [x + 6.5, y + 8], [x + 5, y + 11], [x - 5, y + 11]], { m: 'gold', bevel: 1, z: 24 });
  [[11, 17], [20, 10], [42, 30]].forEach(([a, c]) => spark(s, a, c, '#e8b8ff'));
  return s;
};
/* 甲蟲殼胸甲：圓鼓鼓的藍紫甲殼、金邊，兩肩各一叢水晶 */
HGP2_Y.prop_beetle_armor = () => {
  const s = cv(.93);
  pairLR((X, k) => { shard(s, X(13), 15, X(20), 2, 3, 2, 's' + k); shard(s, X(15), 17, X(23), 11, 2.2, 3, 't' + k); });
  s.poly([[13, 8], [19, 12], [28, 12], [34, 8], [39, 15], [36, 27], [35, 41], [23.5, 45], [12, 41], [11, 27], [8, 15]], { m: SH, bevel: 9, spec: 1, z: 10, id: 'sh' });
  pairLR((X, k, b) => s.ell(X(14), 16, 7, 6, { m: SH, bias: b + .06, spec: 1, z: 20, id: 'pad' + k }));
  pairLR((X, k) => line(s, [[X(20), 18], [X(14), 22], [X(8), 19]], 1, 'gold', { z: 22, spec: 1 }));
  line(s, [[23.5, 24], [23.5, 44]], .7, SH, { bias: -.55, z: 21, id: 'sh' });
  curve(s, [[13, 12, .8], [19, 14, 1.2], [28, 14, 1.2], [34, 12, .8]], 'gold', { z: 23, spec: 1 });
  [32, 37.5].forEach(y => curve(s, [[13, y - 2, .7], [23.5, y + 1, 1], [34, y - 2, .7]], 'gold', { z: 24 }));
  gem(s, 23.5, 22, 3.2, rampOf('#b060f0'), { z: 30 });
  return s;
};

// 提案：珊瑚海岸、熔岩火山各 4 件。還沒進遊戲。
import { R, P, cv, solid, facet, line, curve, flame, gem, axis, uv, pairLR, cord } from './gear-prop-kit.js';
import { TEX } from './core.js';

export const HGP_S = {};
const A = axis();

/* 大錨弩：弩臂是一支船錨，弦用麻繩 */
HGP_S.prop_anchor_crossbow = () => {
  const s = cv(.93), I = R.iron;
  cord(s, [A(14, 0), A(28, -13)], R.cream); cord(s, [A(14, 0), A(28, 13)], R.cream);
  line(s, [A(3), A(44)], 2.4, 'wood', { tex: TEX.wood(1) });
  line(s, [A(4, 1), A(1, 6)], 2.2, 'wood');
  [-1, 1].forEach(k => {
    curve(s, [[...A(44, 0), 3.4], [...A(41, 9 * k), 2.8], [...A(33, 15 * k), 2.2], [...A(27, 13 * k), 1.6]], I, { id: 'arm', spec: 1, z: 10 });
    s.poly(uv(A, [[33, 17.5 * k], [24, 17 * k], [27, 9 * k]]), { m: I, bevel: 2, z: 11 });
  });
  line(s, [A(36, -6), A(36, 6)], 1.7, I, { spec: 1, z: 12 });
  const ring = []; for (let i = 0; i <= 12; i++) { const t = i / 12 * Math.PI * 2; ring.push([A(49)[0] + Math.cos(t) * 3, A(49)[1] + Math.sin(t) * 3, 1.1]); }
  curve(s, ring, I, { straight: true, spec: 1, z: 13 });
  curve(s, [[...A(12, 3), 1.2], [...A(15, 9), 1.1], [...A(22, 7), 1.1], [...A(20, 2), 1]], P.rope, { z: 14 });
  s.ell(...A(20), 2.4, 2.4, { m: P.coral, z: 15, spec: 1 });
  return s;
};
/* 海螺號角杖：漂流木杖身，頂著大海螺和珊瑚枝 */
HGP_S.prop_conch_staff = () => {
  const s = cv(), C = P.coral;
  curve(s, [[...A(0), 1.6], [...A(12, 1.4), 2], [...A(24, -1), 1.8], [...A(34), 2.6]], R.cream, { tex: TEX.wood(2) });
  [[[34, -2], [38, -9], [45, -11]], [[37, -7], [35, -13], [39, -15]], [[34, 2], [35, 9], [41, 11]]].forEach(p => curve(s, p.map(([u, v], i) => [...A(u, v), [2.2, 1.6, 1][i]]), C, { id: 'coral' }));
  s.poly([[24, 20], [27, 10], [34, 6], [43, 3], [42, 12], [38, 20], [31, 23]], { m: P.shell, bevel: 6, spec: 1, z: 20 });
  [[[28, 10], [33, 13], [34, 21]], [[34, 7], [38, 11], [39, 17]], [[39, 5], [41, 8], [41, 11]]].forEach(p => curve(s, p.map(([x, y], i) => [x, y, i === 1 ? .8 : .4]), P.coral, { z: 21, bias: -.06 }));
  s.ell(29, 19, 4.4, 2.8, { m: 'pink', rot: -35, z: 22, flat: .7 }); s.ell(29.5, 19.4, 2.4, 1.4, { m: 'pink', rot: -35, z: 23, bias: -.4, flat: .9 });
  gem(s, ...A(33), 2, 'teal', { z: 30 });
  [[18, 12, 2], [14, 20, 1.3]].forEach(([x, y, r]) => { s.ell(x, y, r, r, { m: 'blue', bias: .3, glow: .5 }); s.dot(x - 1, y - 1, '#ffffff'); });
  return s;
};
/* 銅殼潛水帽：圓圓的銅頭盔、三個玻璃窗、頂上一支機械蟹鉗 */
HGP_S.prop_diver_helmet = () => {
  const s = cv(.93, 0, .5), K = 'copper';
  curve(s, [[25, 9, 2], [28, 4, 2.4], [33, 3.5, 2]], R.crab); curve(s, [[25, 9, 2], [20, 5, 1.6], [21, 2.8, .5]], R.crab); curve(s, [[32, 3.6, 1.6], [37, 6, .4]], R.crab);
  s.ell(23.5, 23, 17, 16, { m: K, spec: 1, id: 'dome' });
  s.poly([[5, 36], [42, 36], [44, 44], [3, 44]], { m: K, bevel: 4, z: 10 });
  line(s, [[6, 36.5], [41, 36.5]], 2, 'gold', { z: 11, spec: 1 });
  [8, 16, 31, 39].forEach(x => s.ell(x, 41, 1.5, 1.5, { m: 'gold', spec: 1, z: 12 }));
  const glass = ['#ffffff', '#bff4ff', '#5cc8e0', '#2c7ca8', '#1c4c7c', '#122c50'];
  [[20, 23, 9.5], [37, 23, 3.6], [7.5, 23, 2.4]].forEach(([x, y, r], i) => { s.ell(x, y, r, r + .3, { m: 'gold', z: 20 + i * 2, spec: 1 }); s.ell(x, y, r - 2.1 + (i ? .8 : 0), r - 1.8 + (i ? .6 : 0), { m: glass, z: 21 + i * 2, flat: .3 }); });
  line(s, [[20, 16], [20, 30]], .8, 'gold', { z: 30 }); line(s, [[13, 23], [27, 23]], .8, 'gold', { z: 30 });
  curve(s, [[14, 21, .5], [15, 18, .9], [18, 17, .5]], solid('#ffffff'), { glow: 1, z: 31 });
  return s;
};
/* 海星划水鞋：正面一雙大蛙鞋，前端像扇子張開、有骨條，鞋背貼海星（泡泡靴是矮胖雨靴） */
HGP_S.prop_star_fins = () => {
  const s = cv(), S = P.sea;
  pairLR((X, k, b) => {
    s.poly([[X(6), 22], [X(15), 22], [X(22), 40], [X(20.5), 43], [X(17), 42], [X(14), 44.5], [X(11), 43], [X(7), 44.5], [X(4), 42], [X(1), 43], [X(1), 39]], { m: S, bias: b, bevel: 3, z: 5, id: 'f' + k });
    [[3, 40], [8, 42], [14, 42], [19.5, 40]].forEach(([x, y]) => cord(s, [[X(10.5), 28], [X(x), y]], P.ice, { glow: .3, z: 6, id: 'f' + k }));
    s.poly([[X(5), 7], [X(16), 7], [X(17), 18], [X(18), 28], [X(3), 28], [X(4), 18]], { m: R.iron, bias: b, bevel: 5, z: 10 });
    s.ell(X(10.5), 7.5, 5.6, 2.4, { m: R.dark, bias: -.4, flat: .9, z: 11 });
    line(s, [[X(4.5), 11.5], [X(16.5), 11.5]], 1.4, 'orange', { bias: b, z: 12 });
    const star = []; for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 2.8 : 6.6; star.push([X(10.5) + Math.cos(a) * r, 21 + Math.sin(a) * r]); }
    s.poly(star, { m: 'orange', bevel: 2, bias: b + .06, z: 13 });
    s.dots([[X(10.5), 21], [X(10.5), 17], [X(8), 23], [X(13), 23]], '#fff3c0', 0);
  });
  return s;
};

/* 裂岩熔火弓：玄武岩柱一節一節接成的弓，弦是一條火線 */
HGP_S.prop_basalt_bow = () => {
  const s = cv(.94, -1), B = P.basalt;
  cord(s, [A(4, 6), A(27, 10), A(50, 6)], solid('#ff9626'), { glow: 1 });
  cord(s, [A(16, 8), A(27, 10), A(38, 8)], solid('#ffe27a'), { glow: 1 });
  const pts = [[4, 6], [11, -1], [20, -7], [27, -9], [34, -7], [43, -1], [50, 6]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [u0, v0] = pts[i], [u1, v1] = pts[i + 1], du = u1 - u0, dv = v1 - v0, L = Math.hypot(du, dv), nu = -dv / L, nv = du / L, w = i === 0 || i === 5 ? 2.4 : 3.8;
    s.poly(uv(A, [[u0 + nu * w * .7, v0 + nv * w * .7], [u1 + nu * w, v1 + nv * w], [u1 - nu * w, v1 - nv * w], [u0 - nu * w * .7, v0 - nv * w * .7]]), { m: B, bevel: 2, tex: TEX.rock(1.5), bias: i % 2 ? -.08 : .1 });
  }
  pts.slice(1, -1).forEach(([u, v]) => { line(s, [A(u - 1, v - 3), A(u, v), A(u + 1, v + 3)], .55, solid('#ff6a1e'), { glow: 1, z: 30 }); });
  flame(s, ...A(27, -13), 8, -2.3, 2.6); flame(s, ...A(50, 6), 5, -1.2, 2); flame(s, ...A(4, 6), 5, 2.7, 2);
  return s;
};
/* 冒煙小火山帽：戴在頭上的迷你火山，山口冒煙、岩漿往下流 */
HGP_S.prop_volcano_hat = () => {
  const s = cv(.93), B = P.basalt;
  [[27, 8, 4.2], [33, 5.5, 3.4], [21, 5, 2.8]].forEach(([x, y, r], i) => s.ell(x, y, r, r, { m: 'stone', id: 'sm' + i, z: 1 + i, bias: .1 }));
  s.poly([[16, 14], [30, 14], [34, 23], [39, 33], [41, 39], [6, 39], [9, 32], [13, 22]], { m: B, bevel: 7, tex: TEX.rock(1.2), z: 10, id: 'mt' });
  s.ell(23, 14.5, 7.6, 2.8, { m: 'lava', glow: .8, z: 20 });
  [[[18, 15], [17, 22], [14, 26], [14.5, 30]], [[24, 16], [25, 23], [23.5, 27]], [[29, 15], [31, 21], [35, 27], [35.5, 33], [34, 36]]].forEach((p, i) => { curve(s, p.map(([x, y], j) => [x, y, j === p.length - 1 ? 1.9 : 1.6]), solid('#ee4f1e'), { glow: 1, z: 21, id: 'lv' + i }); curve(s, p.map(([x, y]) => [x, y, .6]), solid('#ffc040'), { glow: 1, z: 22, id: 'lv' + i }); });
  curve(s, [[3, 38, 2.6], [12, 42, 2.8], [23.5, 43, 2.8], [35, 42, 2.8], [44, 38, 2.6]], B, { z: 30, tex: TEX.rock(2) });
  [[10, 36, 1.4], [38, 30, 1]].forEach(([x, y]) => s.dots([[x, y], [x + 1, y]], '#ffd94a'));
  return s;
};
/* 黑曜石爪：手腕護套上伸出三片亮亮的黑色長刃 */
HGP_S.prop_obsidian_claws = () => {
  const s = cv(), glass = ['#b59ad6', '#6a5090', '#3e2e5c', '#2a1e40', '#1c142c', '#100a1a'];
  pairLR((X, k, b) => {
    [[[5, 27], [2.5, 14], [4, 3]], [[10, 26], [10, 13], [13, 4]], [[15, 28], [17.5, 18], [21, 11]]].forEach(([p, q, r], i) => {
      s.poly([[X(p[0] - 2), p[1]], [X(q[0] - 2.2), q[1]], [X(r[0]), r[1]], [X(q[0] + 2.4), q[1] + 1], [X(p[0] + 2.4), p[1]]], { m: glass, bevel: 2.4, bias: b, z: 5 + i });
      s.dots([[X(r[0]), r[1] + 1], [X(q[0] - 1), q[1]]], '#e8d8ff');
    });
    s.poly([[X(2), 26], [X(18), 25], [X(19), 33], [X(15), 44], [X(5), 44], [X(2.5), 34]], { m: P.basalt, bevel: 4, bias: b, tex: TEX.rock(1.5), z: 20 });
    line(s, [[X(4), 38], [X(16), 37.5]], 1.8, 'leather', { bias: b, z: 21 });
    s.ell(X(10.5), 31, 2.6, 2.6, { m: 'lava', glow: .8, z: 22 });
  });
  return s;
};
/* 熔岩高高屐：兩齒石頭高屐配紅繩，踩在熱石頭上也不燙 */
HGP_S.prop_lava_geta = () => {
  const s = cv(.93, .5, .5), B = P.basalt;
  const geta = (x, y, b, id, z) => {
    [[3, 0], [21, 0]].forEach(([dx], i) => { s.poly([[x + dx, y + 6], [x + dx + 7, y + 6], [x + dx + 6, y + 19], [x + dx + 1, y + 19]], { m: B, bevel: 2.5, bias: b - .12, tex: TEX.rock(1.6), z, id: id + 't' + i }); line(s, [[x + dx + 3.5, y + 10], [x + dx + 2.5, y + 13], [x + dx + 4, y + 16]], .55, solid('#ff8a2a'), { glow: 1, z: z + 1, id: id + 'l' + i }); });
    s.poly([[x, y], [x + 31, y], [x + 32, y + 6], [x + 29, y + 8], [x + 1, y + 8], [x - 1, y + 5]], { m: 'wood', bevel: 3, bias: b, tex: TEX.wood(1), z: z + 2 });
    curve(s, [[x + 6, y, 1.4], [x + 11, y - 5, 1.6], [x + 17, y - 7, 1.6]], 'red', { bias: b, z: z + 3 });
    curve(s, [[x + 27, y, 1.4], [x + 23, y - 5, 1.6], [x + 17, y - 7, 1.6]], 'red', { bias: b - .1, z: z + 3 });
    s.ell(x + 17, y - 7, 2.2, 2.2, { m: 'red', spec: 1, bias: b, z: z + 4 });
  };
  geta(12, 10, -.14, 'a', 1); geta(4, 25, 0, 'b', 20);
  return s;
};

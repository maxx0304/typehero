// HD-2D 護手 48×48：四件的構造各不相同（連指套／羽毛護腕／貓爪套／蟹鉗），塗黑也分得出來。靴子在 gear-boots.js。
import { R, cv, facet, line, curve, solid } from './gear-kit.js';
import { TEX } from './core.js';

export const HG_L = {};

/* 粗布連指手套：圓圓一整片、拇指分開、手腕纏繩、交叉縫線；後面那隻斜放 */
HG_L.cloth_gloves = () => {
  const s = cv(), C = TEX.cloth(9);
  const mitt = (x, y, tx, ty, k, b) => {
    const dx = tx - x, dy = ty - y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, P = (u, v = 0) => [x + ux * u - uy * v, y + uy * u + ux * v], id = 'm' + x;
    curve(s, [[...P(11, k * 4), 4], [...P(15, k * 9.5), 3.4], [...P(20.5, k * 10.5), 2.8]], R.linen, { bias: b - .04, id: id + 't' });
    curve(s, [[...P(5), 6.5], [...P(14), 8], [...P(22), 7.4], [...P(25), 5]], R.linen, { bias: b, tex: C, id });
    s.poly([P(-1, -7.5), P(8, -6.5), P(8, 6.5), P(-1, 7.5)], { m: R.cloth, bias: b - .08, bevel: 4 });
    line(s, [P(5, -7), P(7, 0), P(5, 7)], 1.1, 'leather', { bias: b });
    line(s, [P(2, -7.4), P(3.5, 0), P(2, 7.4)], 1.1, 'leather', { bias: b - .1 });
    [12, 16, 20].forEach(u => { line(s, [P(u, -2), P(u + 2.4, 1)], .5, 'leather', { bias: b, id }); line(s, [P(u + 2.4, -2), P(u, 1)], .5, 'leather', { bias: b, id }); });
  };
  mitt(36, 37, 31, 8, 1, -.14);
  mitt(17, 42, 16, 12, -1, 0);
  return s;
};

/* 羽毛護手：前臂護腕外側張開三片大羽毛，像一對小翅膀 */
HG_L.coo_gloves = () => {
  const s = cv();
  [-1, 1].forEach(k => {
    const X = x => 23.5 + k * x * .91, b = k > 0 ? -.08 : .02;
    [[[9, 31], [17, 33], [21.5, 41], R.coo], [[10, 25], [18, 23], [21.3, 27], 'white'], [[10, 20], [18, 12], [20.5, 5], R.coo]].forEach(([p, q, r, m], i) => {
      curve(s, [[X(p[0]), p[1], 2.2], [X(q[0]), q[1], 4.4], [X(r[0]), r[1], .4]], m, { bias: b, id: 'f' + i + k });
      line(s, [[X(p[0]), p[1]], [X(q[0]), q[1]], [X(r[0]) - k, r[1] + .5]], .45, m, { bias: b - .36, id: 'f' + i + k });
    });
    s.poly([[X(3), 19], [X(12), 17], [X(10), 43], [X(3.5), 42]], { m: R.coo, bias: b - .04, bevel: 4, tex: TEX.feather(5), z: 60 });
    s.ell(X(8), 13, 5, 5.6, { m: 'leather', bias: b, z: 61 });
    s.ell(X(3.6), 15.5, 2, 3, { m: 'leather', bias: b - .08, z: 62 });
    line(s, [[X(2.8), 20], [X(12.4), 18]], 1.7, 'white', { bias: b, z: 63 });
    line(s, [[X(3.4), 40], [X(10), 41]], 1.4, 'orange', { bias: b, z: 63 });
    s.ell(X(7.2), 29, 2.6, 2.6, { m: 'orange', spec: 1, z: 64 });
  });
  return s;
};

/* 影爪手套：側面的兩隻圓貓掌，長爪往下彎鉤 */
HG_L.cat_gloves = () => {
  const s = cv(), C = R.cat;
  const paw = (x, y, b, id) => {
    curve(s, [[x + 3, y + 1, 7], [x + 12, y + 8, 5.6]], C, { bias: b - .08, id: id + 'c' });
    line(s, [[x + 8, y + 12], [x + 15.5, y + 4]], 2.2, R.dark, { bias: b });
    line(s, [[x + 8.6, y + 12.4], [x + 16, y + 4.6]], .55, R.purple, { bias: b + .1, glow: .5 });
    s.ell(x, y, 9, 8, { m: C, bias: b, tex: TEX.fur(1), id });
    [[-6, -3], [-7, 2.4], [-3.5, 6.4]].forEach(([a, c], i) => {
      s.ell(x + a, y + c, 3.4, 3.2, { m: C, bias: b + .08, id: id + i });
      curve(s, [[x + a - 1.6, y + c, 1.9], [x + a - 6, y + c + .6, 1.3], [x + a - 6.6, y + c + 5.6, .35]], 'bone', { bias: b + .08, id: id + 'w' + i });
    });
    s.ell(x + 2.4, y + 1.6, 3, 2.6, { m: 'pink', bias: b });
    [[-.6, -2.6], [2.8, -3], [5.8, -1.4]].forEach(([a, c]) => s.ell(x + a, y + c, 1.2, 1.2, { m: 'pink', bias: b }));
  };
  paw(28, 12, -.14, 'a');
  paw(20, 30, 0, 'z');
  return s;
};

/* 機械蟹鉗手套：一隻大的。左下是套手的鐵袖口（看得到洞），齒輪關節，右上是紅色鉗子 */
HG_L.crab_gloves = () => {
  const s = cv();
  facet(s, [[3, 33], [13, 23], [27, 35], [17, 45]], R.iron, -.06, 'cuff', { flat: .55 });
  line(s, [[4, 34], [16, 44]], 2.4, R.iron, { spec: 1 });
  s.ell(8.5, 39.5, 6.6, 3.4, { m: R.iron, rot: 42, bias: -.62, flat: .9 });
  line(s, [[10, 30], [21, 40]], 1.2, R.crab);
  /* 下鉗、上鉗分開，中間留一道開口 */
  curve(s, [[24, 29, 5.5], [34, 33, 5], [42, 28, 3], [44, 22, .6]], R.crab, { bias: -.14, id: 'low' });
  curve(s, [[20, 27, 7], [20, 17, 7.4], [28, 10, 6], [37, 8, 3.4], [43, 12, .7]], R.crab, { id: 'up', spec: .8 });
  [[30, 15], [34, 13.5], [38, 13]].forEach(([x, y]) => curve(s, [[x, y - 1, 1.8], [x + .8, y + 3, .4]], 'bone'));
  [[33, 29], [38, 27]].forEach(([x, y]) => curve(s, [[x, y + 1, 1.6], [x - .4, y - 3, .4]], 'bone'));
  /* 齒輪關節 */
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; s.ell(19 + Math.cos(a) * 7, 30 + Math.sin(a) * 7, 1.9, 1.9, { m: 'steel', id: 'gear' }); }
  s.ell(19, 30, 6.4, 6.4, { m: 'steel', spec: 1, id: 'gear' }); s.ell(19, 30, 2.8, 2.8, { m: R.dark, bias: -.2 }); s.ell(19, 30, 1.2, 1.2, { m: 'gold', spec: 1 });
  s.dots([[17, 13], [15, 19], [26, 11]], '#dfe6ec', 0);
  return s;
};


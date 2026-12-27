// HD-2D 護腳 48×48：布鞋是低筒、泡泡靴矮胖寬蹼（正面）、麒麟靴高筒修長蹄形（側面），塗黑也分得出來。
import { R, cv, facet, line, curve, gem } from './gear-kit.js';
import { TEX } from './core.js';

export const HG_F = {};

HG_F.cloth_shoes = () => {
  const s = cv();
  [[28, 19, -.24], [13, 27, 0]].forEach(([x, y, b]) => {
    s.poly([[x, y], [x + 13, y], [x + 16, y + 9], [x + 15, y + 14], [x - 9, y + 14], [x - 10, y + 9], [x - 5, y + 6], [x, y + 5]], { m: R.linen, bias: b, bevel: 6, id: 'b' + x, tex: TEX.cloth(8) });
    s.ell(x + 6.5, y + 1, 6.6, 2.8, { m: R.linen, bias: -.62, flat: .8 });
    line(s, [[x, y], [x + 6, y + 3.5], [x + 13, y]], 1.2, R.cloth, { bias: b });
    s.poly([[x - 10, y + 12], [x + 16, y + 12], [x + 15, y + 16], [x - 9, y + 16]], { m: 'leather', bias: b - .14, bevel: 2 });
    [0, 3].forEach(i => { line(s, [[x - 3 + i, y + 6 - i * .4], [x + 2 + i, y + 9 - i * .4]], .55, 'leather', { bias: b }); });
    for (let i = -6; i < 14; i += 4) line(s, [[x + i, y + 10.5], [x + i + 1.6, y + 10.5]], .45, 'bone', { bias: b - .1 });
  });
  return s;
};
/* 泡泡靴：矮胖的雨靴，寬寬的蛙蹼（三個圓趾連著蹼膜）向兩邊張開 */
HG_F.frog_boots = () => {
  const s = cv();
  [-1, 1].forEach(k => {
    const X = x => 23.5 + k * x * .95, b = k > 0 ? -.08 : .02;
    s.poly([[X(3), 34], [X(14), 32], [X(22), 39], [X(22), 43], [X(18), 42.5], [X(14), 44.5], [X(10), 42.5], [X(6), 44.5], [X(2), 42]], { m: R.frog, bias: b + .06, bevel: 2.5, z: 12, id: 'w' + k });
    [[20, 42], [12.5, 43], [4.5, 42.6]].forEach(([x, y]) => s.ell(X(x), y, 2.3, 2, { m: R.cream, bias: b, z: 13 }));
    s.poly([[X(3), 18], [X(18), 18], [X(17.5), 30], [X(19), 36], [X(12), 40], [X(3), 38], [X(4), 28]], { m: R.frog, bias: b, bevel: 6, z: 10, id: 'b' + k });
    s.ell(X(10.5), 17.5, 9, 3.6, { m: R.cream, bias: b, z: 14 });
    s.ell(X(10.5), 17, 6.4, 2.2, { m: R.frog, bias: -.62, flat: .9, z: 15 });
    [[11, 26, 3], [14, 32.5, 1.6]].forEach(([x, y, r]) => { s.ell(X(x), y, r, r, { m: 'blue', bias: .22 + b, spec: 1, z: 16 }); s.dot(X(x) - r * .45, y - r * .45, '#ffffff'); });
  });
  return s;
};
/* 麒麟步靴：高筒細腳踝、金色分蹄鞋頭、柔順的長鬃往後飄 */
HG_F.qilin_boots = () => {
  const s = cv();
  [[24, 6, -.2], [9, 12, 0]].forEach(([x, y, b], i) => {
    const h = 29, z = i * 20;
    /* 兩束長鬃從筒口往後垂成 S 形；後面那隻的比較長，前面那隻收短才不會蓋住另一隻 */
    const manes = i ? [[[6, 2], [12, -1], [14, 6], [13, 11], [16, 15]]] : [[[6, 2], [14, -1], [17, 6], [15, 15], [20, 23]], [[8, 5], [13, 6], [12, 13], [11, 18], [14, 24]]];
    manes.forEach((p, j) => curve(s, p.map(([px, py], n) => [x + px, y + py, [2.4, 2.8, 2, 1.3, .35][n]]), 'gold', { bias: b + .08 - j * .14, id: 'm' + j + i, spec: 1 }));
    s.poly([[x, y], [x + 10, y], [x + 9, y + 9], [x + 7.5, y + 18], [x + 10, y + h - 2], [x + 1, y + h - 1], [x - 2.5, y + h - 4], [x + 1.5, y + 18], [x + .5, y + 9]], { m: R.jade, bias: b, bevel: 4.5, tex: TEX.scale(6), z: z + 5, id: 'sh' + i });
    s.ell(x + 5, y + .6, 5.2, 2, { m: R.jade, bias: -.62, flat: .9, z: z + 6 });
    line(s, [[x, y + 2.6], [x + 5, y + 5], [x + 10, y + 2.6]], 1.4, 'gold', { bias: b, spec: 1, z: z + 12 });
    facet(s, [[x - 1, y + h - 5], [x + 3.5, y + h - 3], [x + 2, y + h + 4], [x - 7, y + h + 4]], 'gold', .14 + b, 'h1' + i, { z: z + 8 });
    facet(s, [[x + 4.5, y + h - 3], [x + 10, y + h - 4], [x + 12, y + h + 4], [x + 3.5, y + h + 4]], 'gold', -.1 + b, 'h2' + i, { z: z + 8 });
    line(s, [[x - 1.5, y + h - 4.5], [x + 10, y + h - 3.5]], 1, 'gold', { bias: b - .2, z: z + 9 });
    gem(s, x + 5, y + 12, 1.7, 'teal', { bias: b, z: z + 10, id: 'g' + i });
  });
  return s;
};

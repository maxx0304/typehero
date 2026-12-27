// HD-2D 頭盔 48×48：正面微微向左轉。同一套的配色與招牌特徵照那隻魔物（art/monsters.js）。
import { R, cv, facet, line, curve, gem, solid } from './gear-kit.js';
import { TEX } from './core.js';

export const HG_H = {};
/* 只留圓的上半：帽頂 */
const above = y0 => (x, y) => y <= y0;

HG_H.cloth_hat = () => {
  const s = cv(), C = TEX.cloth(7);
  s.ell(24, 30, 16, 8, { m: R.linen, bias: -.42 });
  s.ell(23, 28, 17, 18, { m: R.linen, tex: C, clip: above(30), id: 'd' });
  curve(s, [[30, 14, 6], [37, 12, 4.4], [41, 17, 2.8], [42, 23, 1.4]], R.linen, { bias: -.04, id: 'tip' });
  line(s, [[22, 11], [21, 19], [20, 28]], .5, R.linen, { bias: -.4, id: 'd' });
  line(s, [[31, 13], [34, 19], [35, 27]], .5, R.linen, { bias: -.4, id: 'd' });
  curve(s, [[6.2, 30, 3.4], [13, 33, 3.8], [23, 34, 3.9], [34, 33, 3.7], [42, 29, 3.2]], R.cloth, { tex: TEX.cloth(14) });
  for (let x = 9; x < 40; x += 4) line(s, [[x, x < 12 ? 31 : 33], [x + 1.6, x < 12 ? 31.5 : 33.2]], .5, 'leather', { glow: 0, bias: .1 });
  facet(s, [[10, 17], [17, 15], [18, 23], [11, 24]], R.cream, -.08, 'patch');
  s.dots([[11, 18], [13, 16], [16, 17], [16, 21], [14, 22], [11, 22]], '#6b402c', 0);
  return s;
};

/* 咕咕帽：鳥頭造型的帽子，白絨毛滾邊、赭紅尾羽、橘嘴 */
HG_H.coo_hat = () => {
  const s = cv(), F = TEX.feather(5);
  const tail = (pts, m) => { curve(s, pts, m); line(s, pts.map(p => [p[0], p[1], .45]), .45, m, { bias: -.34 }); };
  tail([[27, 16, 2], [30, 8, 3.6], [36, 3.5, 2], [39, 3, .5]], 'red');
  tail([[24, 15, 2], [23, 8, 3.4], [25, 3.5, 1.6], [28, 3, .5]], 'orange');
  tail([[30, 17, 2], [37, 11, 3.2], [43, 11, 1.6], [45, 13, .5]], 'red');
  s.ell(23, 26, 17, 15, { m: R.coo, tex: F, clip: above(33), id: 'd' });
  [[7, -1], [39, 1]].forEach(([x, k]) => { curve(s, [[x, 28, 5], [x + k, 36, 4], [x + k * 2, 41, 2]], R.coo, { tex: F }); curve(s, [[x + k, 38, 3.4], [x + k * 2.4, 43.5, 1]], 'white'); });
  for (let i = 0; i < 9; i++) s.ell(8 + i * 3.8, 33 + Math.sin(i / 8 * Math.PI) * 3, 3, 3.2, { m: 'white', id: 't' + (i % 2) });
  [14, 30].forEach(x => { s.ell(x, 23, 4.6, 5, { m: 'white' }); s.ell(x - .8, 23.4, 2.4, 3, { m: 'ink', bias: -.3 }); s.dot(x - 2, 21.6, '#ffffff'); });
  line(s, [[9.5, 17], [18, 18.5]], 1, R.coo, { bias: -.3 }); line(s, [[26, 18.5], [34.5, 17]], 1, R.coo, { bias: -.3 });
  facet(s, [[16.5, 27], [22, 24.5], [27.5, 27], [22, 29]], 'orange', .24, 'beak');
  facet(s, [[16.5, 27], [22, 29], [27.5, 27], [22, 35]], 'orange', -.12, 'beak');
  return s;
};

/* 蘑菇帽：寬傘蓋、米色白點、下面看得到帽口與菌褶，兩條帽帶（素材的蘑菇傘沒有帽口和帶子） */
HG_H.shroom_cap = () => {
  const s = cv();
  [[11, -1], [36, 1]].forEach(([x, k]) => { curve(s, [[x, 30, 1.3], [x + k * 2, 37, 1.2], [23 + k * 3, 43, 1.1]], 'leather'); });
  s.ell(23.5, 29, 20, 8, { m: R.cream, id: 'under' });
  for (let i = -5; i <= 5; i++) line(s, [[23 + i * 1.8, 29], [23 + i * 3.8, 36 - Math.abs(i) * .7]], .45, 'bone', { bias: -.3, id: 'under' });
  s.ell(23.5, 32, 12, 4.6, { m: 'leather', bias: -.45, flat: .7 });
  s.ell(23.5, 27, 20.6, 21, { m: 'red', clip: above(28), id: 'cap', spec: .8 });
  curve(s, [[4.2, 27, 2], [12, 30, 2.3], [23, 31, 2.4], [35, 30, 2.3], [44, 27, 2.2]], 'red', { bias: .06, id: 'cap' });
  [[13, 15, 4.6, 3.8], [28, 11, 4, 3], [37, 21, 3.2, 3.6], [22, 23, 3, 2.6], [6.5, 24, 2, 2.4]].forEach(([x, y, a, b]) => s.ell(x, y, a, b, { m: 'bone', bias: .08 }));
  curve(s, [[22, 43, 1.8], [24, 43, 1.8]], 'wood');
  return s;
};

/* 影貓兜帽：尖耳、帽口是暗的、額頭一對黃色貓眼 */
HG_H.cat_hood = () => {
  const s = cv(), C = R.cat;
  [[[7, 22], [8, 3], [21, 13]], [[26, 12], [39, 3], [40, 23]]].forEach((t, i) => { facet(s, t, C, i ? -.16 : .02, 'e' + i); facet(s, i ? [[30, 12], [37, 7], [37, 18]] : [[10, 17], [10.5, 8], [18, 13]], R.purple, .06, 'in' + i); });
  s.ell(23.5, 25, 18, 16, { m: C, id: 'd' });
  s.poly([[8, 30], [39, 30], [45, 44], [34, 41], [24, 45], [13, 41], [3, 44]], { m: C, bias: -.12, id: 'cape', tex: TEX.cloth(9), tilt: [0, .2] });
  /* 帽口做成拱門形，不要像一顆黑洞 */
  s.poly([[11, 39], [11.5, 28], [16, 22.5], [22.5, 24.5], [29, 22.5], [33.5, 28], [34, 39], [28, 42], [17, 42]], { m: C, bias: .06, bevel: 3, id: 'rim' });
  s.poly([[13.5, 39], [14, 29], [17, 25.5], [22.5, 27.5], [28, 25.5], [31, 29], [31.5, 39], [27, 40], [18, 40]], { m: R.dark, bias: -.5, flat: .9, id: 'hole' });
  [15, 27].forEach(x => facet(s, [[x, 25.5], [x + 3.4, 26.5], [x + 1.7, 30.5]], 'bone', .1, 'fang' + x));
  [[16, 1], [29, -1]].forEach(([x, k]) => { facet(s, [[x - 4, 16 - k * .5], [x + 1, 15], [x + 4, 18.5 + k * .5], [x - 1, 20]], solid('#ffe27a'), 0, 'eye' + x, { glow: 1 }); line(s, [[x, 16], [x, 19]], .6, solid('#3a1a40'), { glow: 1 }); s.dot(x - 2, 17, '#ffffff'); });
  s.dots([[22, 20], [23, 20]], '#e8a0c8');
  gem(s, 22.5, 42, 2.2, 'purple');
  return s;
};

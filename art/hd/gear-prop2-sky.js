// 提案第二批：天空遺跡（白石＋金邊＋天藍）。還沒進遊戲。
import { R, P, cv, solid, facet, line, curve, gem, uv, cord, pairLR, A, spark, hex, TEX, rampOf } from './gear-prop2-kit.js';

export const HGP2_K = {};
const sky = rampOf('#5c9ce8'), gold = 'gold';

/* 風鈴願望杖：白石杖身，頂端金彎鉤吊著一顆玻璃鈴和紙籤 */
HGP2_K.prop_chime_staff = () => {
  const s = cv(.94, 0, .5), G = ['#ffffff', '#f4e4ff', '#d0b0f4', '#9c80d4', '#6e58a8', '#443874'];
  line(s, [[9, 45], [19, 10]], 1.8, P.stone);
  curve(s, [[19, 11, 2], [22, 3.5, 2], [31, 2.5, 1.8], [35, 8, 1.2]], gold, { spec: 1, z: 5 });
  s.ell(19, 11, 3, 3, { m: sky, spec: 1, z: 8 });
  line(s, [[35, 8], [35, 12]], .55, gold);
  s.poly([[35, 11], [40, 14], [42, 20], [46, 25], [40, 27], [35, 25], [30, 27], [24, 25], [28, 20], [30, 14]], { m: G, bevel: 7, spec: 1, z: 10 });
  line(s, [[26, 25], [31, 26], [35, 24], [40, 26], [44, 25]], .9, gold, { z: 11 });
  line(s, [[35, 26], [35, 31]], .55, gold, { z: 9 }); s.ell(35, 29, 1.8, 1.8, { m: gold, z: 12 });
  s.poly([[32, 31], [38, 31], [38, 43], [35, 40.5], [32, 43]], { m: 'cloth', bevel: 2, z: 13 }); [34, 37].forEach(y => line(s, [[34, y], [36, y]], .55, 'red', { z: 14 }));
  [[31, 17], [32, 16], [31, 18]].forEach(([x, y]) => s.dot(x, y, '#ffffff'));
  spark(s, 7, 14, '#fff2a8'); spark(s, 24, 38, '#fff2a8');
  return s;
};
/* 彩虹弓：三色弓身，兩端各站一朵小雲 */
HGP2_K.prop_rainbow_bow = () => {
  const s = cv(.82, -2);
  cord(s, [A(5, 7), A(27, 7), A(49, 7)], solid('#fffbe0'), { glow: .9 });
  [['#ee5a54', -12], ['#ffd44a', -8.8], ['#54b4f0', -5.6]].forEach(([c, v], i) => curve(s, [[...A(5, 7), 1.9], [...A(14, v + 6), 1.9], [...A(27, v), 1.9], [...A(40, v + 6), 1.9], [...A(49, 7), 1.9]], rampOf(c), { z: 5 + i, id: 'rb' + i }));
  line(s, [A(23, -8.8), A(31, -8.8)], 4.6, gold, { spec: 1, z: 12 });
  gem(s, ...A(27, -8.8), 2, sky, { z: 20 });
  [A(5, 7), A(49, 7)].forEach(([x, y], i) => [[-3, 1, 3.4], [1, -1.5, 4.2], [4, 1.5, 3]].forEach(([dx, dy, r]) => s.ell(x + dx, y + dy, r, r * .85, { m: 'white', z: 30, id: 'cl' + i })));
  return s;
};
/* 雲鯨連弩：弩身是一隻小藍鯨，兩片尾鰭當弩臂 */
HGP2_K.prop_whale_crossbow = () => {
  const s = cv(.92, 0, .5), W = rampOf('#6c98d8');
  cord(s, [A(19, -18), A(8, 0), A(19, 18)], solid('#fffbe0'), { glow: .9 });
  /* 兩片大胸鰭當弩臂，往後彎、尖端掛弦 */
  [-1, 1].forEach(k => s.poly(uv(A, [[37, 4 * k], [34, 13 * k], [27, 18 * k], [18, 19 * k], [22, 14 * k], [27, 10 * k], [26, 4 * k]]), { m: W, bevel: 3, z: 5, id: 'fin' + k }));
  [-1, 1].forEach(k => s.poly(uv(A, [[5, 2 * k], [0, 9 * k], [-1, 4 * k], [2, 0]]), { m: W, bevel: 2, z: 4, id: 'tail' }));
  line(s, [A(2), A(16)], 2.6, W);
  curve(s, [[...A(10), 2.6], [...A(20), 5], [...A(32), 8.5], [...A(41), 8], [...A(46), 5]], W, { z: 10, spec: 1 });
  curve(s, [[...A(21, 4), 1.4], [...A(32, 6), 3.4], [...A(43, 4), 2]], 'white', { z: 11 });
  const [ex, ey] = A(40, -1); s.ell(ex, ey, 2, 2.4, { m: solid('#1a1438'), glow: 1, z: 20 }); s.dot(ex - 1, ey - 1, '#ffffff'); s.dot(ex + 2, ey + 3, '#f58aa8'); s.dot(ex + 3, ey + 3, '#f58aa8');
  line(s, [A(27, -7), A(31, -8.5)], 2.4, gold, { z: 14, spec: 1 });
  [[...A(36, -12)], [...A(42, -11)], [...A(33, -14)]].forEach(([x, y], i) => s.ell(x, y, 2.6 - i * .5, 2.4 - i * .5, { m: 'white', z: 3 }));
  return s;
};
/* 天羽手甲：金邊白石護腕，外側展開一片白羽翼 */
HGP2_K.prop_wing_gauntlets = () => {
  const s = cv(.93);
  pairLR((X, k, b) => {
    [[[11, 28], [19, 18], [22, 5]], [[11, 32], [19, 27], [23, 17]], [[11, 36], [18, 35], [22.5, 29]]].forEach(([p, q, r], i) => curve(s, [[X(p[0]), p[1], 2], [X(q[0]), q[1], 3.2], [X(r[0]), r[1], .4]], 'white', { bias: b - i * .05, z: 3 + i, id: 'w' + i + k }));
    s.poly([[X(3), 26], [X(14), 26], [X(12), 43], [X(5), 43]], { m: P.stone, bevel: 4, bias: b, z: 12, id: 'br' + k });
    line(s, [[X(3), 26.5], [X(14), 26.5]], 1.6, gold, { bias: b, z: 14, spec: 1 }); line(s, [[X(5), 42], [X(12), 42]], 1.6, gold, { bias: b, z: 14, spec: 1 });
    s.ell(X(8.5), 33, 2.6, 3.4, { m: sky, spec: 1, z: 15, glow: .4 });
    s.poly([[X(2), 25], [X(1), 17], [X(4), 13], [X(12), 13], [X(15), 18], [X(14), 25]], { m: sky, bevel: 4, bias: b, z: 16, id: 'gl' + k });
    [5, 8.5, 12].forEach(x => line(s, [[X(x), 14], [X(x), 19]], .55, sky, { bias: -.45, z: 17, id: 'gl' + k }));
  }, .98);
  return s;
};

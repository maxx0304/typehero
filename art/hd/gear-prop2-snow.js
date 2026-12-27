// 提案第二批：冰封雪原（冰藍＋雪白毛＋青色毛線）。還沒進遊戲。
import { R, P, cv, solid, facet, line, curve, gem, uv, cord, pairLR, twin, A, spark, hex, TEX, rampOf } from './gear-prop2-kit.js';

export const HGP2_N = {};
const ICE = ['#ffffff', '#e2fbff', '#a8e4fa', '#60a8dc', '#3c6ca8', '#283c70'], knit = rampOf('#2fa89c');

/* 冰牙長弓：兩根往外捲的冰晶象牙接在毛皮握把上 */
HGP2_N.prop_tusk_bow = () => {
  const s = cv(.84);
  cord(s, [A(1, 8), A(27, 6), A(53, 8)], solid('#e2fbff'), { glow: .8 });
  [[[27, -5], [17, -9], [7, -7], [1, -1], [1, 8]], [[27, -5], [37, -9], [47, -7], [53, -1], [53, 8]]].forEach((p, i) => curve(s, p.map(([u, v], j) => [...A(u, v), [4.4, 3.8, 3, 2, .6][j]]), ICE, { spec: 1, id: 't' + i, z: 5 }));
  [[13, -8.3], [41, -8.3]].forEach(([u, v]) => line(s, [A(u, v - 3), A(u, v + 3)], 1.2, 'gold', { z: 10 }));
  line(s, [A(22, -5.5), A(32, -5.5)], 3.6, 'leather', { z: 15, tex: TEX.cloth(3) });
  [21, 33].forEach(u => s.ell(...A(u, -5.5), 3.6, 3.6, { m: 'white', z: 16, tex: TEX.fur(1.4) }));
  spark(s, 9, 9); spark(s, 38, 40);
  return s;
};
/* 冰柱雙刀：兩支雪藍色大冰柱，毛皮護手 */
HGP2_N.prop_icicle_daggers = () => {
  const s = cv(.93);
  twin((Q, k, b, z, id) => {
    facet(s, [Q(13, -4.5), Q(30, -4), Q(49, 0), Q(13, 0)], ICE, .18 + b, id + 'x', { z, glow: .2 });
    facet(s, [Q(13, 0), Q(49, 0), Q(29, 3.5), Q(13, 4.5)], ICE, -.16 + b, id + 'x', { z, glow: .1 });
    [[20, -4.2, 24, -9], [31, -3.8, 36, -8], [26, 3.8, 30, 8]].forEach(([u, v, U, V]) => facet(s, [Q(u - 3, v * .7), Q(U, V), Q(u + 3, v * .7)], ICE, .06 + b, id + 'n' + u, { z: z - 1 }));
    line(s, [Q(15, 0), Q(44, 0)], .5, solid('#ffffff'), { glow: 1, z: z + 1 });
    line(s, [Q(2), Q(11)], 2, knit, { bias: b, z: z + 2, tex: TEX.cloth(3) });
    curve(s, [[...Q(12, -5), 2.2], [...Q(12, 0), 3], [...Q(12, 5), 2.2]], 'white', { bias: b, z: z + 3, tex: TEX.fur(1.4) });
    s.ell(...Q(1.5), 2.6, 2.6, { m: 'white', bias: b, z: z + 4, tex: TEX.fur(1.4) });
  });
  return s;
};
/* 雪球投射弩：弩身上一個大勺子裝著雪球 */
HGP2_N.prop_snowball_crossbow = () => {
  const s = cv(.92, 0, .5);
  cord(s, [A(18, -15), A(14, 0), A(18, 15)], R.cream);
  line(s, [A(3), A(34)], 3, R.iron, { spec: 1 });
  line(s, [A(4, 1), A(1, 6)], 2.4, knit, { tex: TEX.cloth(3) });
  [-1, 1].forEach(k => { curve(s, [[...A(31, 0), 3], [...A(30, 9 * k), 2.6], [...A(24, 14 * k), 2], [...A(18, 15 * k), 1.2]], knit, { id: 'arm', z: 10 }); s.ell(...A(18, 15 * k), 2.8, 2.8, { m: 'white', z: 11, tex: TEX.fur(1.4) }); });
  s.ell(...A(41), 10, 10, { m: ICE, z: 16 });
  [[39, -3, 2.4], [45, 3, 1.8], [37, 4, 1.4]].forEach(([u, v, r]) => s.ell(...A(u, v), r, r, { m: ICE, z: 17, bias: -.2 }));
  curve(s, [[...A(37, -11), 1.6], [...A(31, -7), 2.4], [...A(30, 0), 2.6], [...A(31, 7), 2.4], [...A(37, 11), 1.6]], 'gold', { z: 20, spec: 1 });
  spark(s, 20, 9); spark(s, 41, 27);
  return s;
};
/* 企鵝連指手套：青色毛線手套，白毛袖口，手背織一片雪花 */
HGP2_N.prop_knit_mittens = () => {
  const s = cv(.88);
  pairLR((X, k, b) => {
    s.poly([[X(5), 38], [X(3), 27], [X(3), 17], [X(6), 9], [X(11), 7], [X(16), 10], [X(18), 18], [X(18), 30], [X(16), 38]], { m: knit, bevel: 6, bias: b, z: 5, id: 'm' + k, tex: TEX.cloth(3) });
    curve(s, [[X(16), 31, 2.6], [X(20), 27, 3], [X(21), 21, 2.4]], knit, { bias: b + .08, z: 8, id: 't' + k });
    [0, 1, 2].forEach(i => { const a = i * Math.PI / 3; line(s, [[X(11.5) - Math.cos(a) * 5.5, 20 - Math.sin(a) * 5.5], [X(11.5) + Math.cos(a) * 5.5, 20 + Math.sin(a) * 5.5]], .55, solid('#ffffff'), { glow: 1, z: 10 }); });
    s.poly([[X(4), 36], [X(17), 36], [X(19), 44], [X(2.5), 44]], { m: 'white', bevel: 3, bias: b, z: 12, tex: TEX.fur(1.4), id: 'c' + k });
    line(s, [[X(5), 34.5], [X(16), 34.5]], 1.2, 'red', { bias: b, z: 11 });
  }, 1);
  return s;
};

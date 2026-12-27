// 提案第二批：珊瑚海岸（海藍＋珊瑚紅＋貝殼粉）。還沒進遊戲。
import { R, P, cv, solid, line, curve, gem, uv, cord, A, TEX } from './gear-prop2-kit.js';

export const HGP2_C = {};

/* 海馬捲尾弓：兩端像海馬尾巴捲起來的海藍弓身 */
HGP2_C.prop_seahorse_bow = () => {
  const s = cv(.87, -.5), S = P.sea;
  cord(s, [A(7, 8), A(27, 12), A(47, 8)], R.cream);
  curve(s, [[...A(10, 12), 1], [...A(5, 11), 1.6], [...A(4, 6), 2], [...A(9, 2), 2.2], [...A(17, -6), 3], [...A(27, -8), 3.4], [...A(37, -6), 3], [...A(45, 2), 2.2], [...A(50, 6), 2], [...A(49, 11), 1.6], [...A(44, 12), 1]], S, { spec: 1, z: 10 });
  [[13, -5.5], [19, -10], [35, -10], [41, -5.5]].forEach(([u, v]) => s.poly(uv(A, [[u - 3, v + 1], [u, v - 4], [u + 3, v + 1]]), { m: 'orange', bevel: 1, z: 5 }));
  line(s, [A(22, -8), A(32, -8)], 3, P.coral, { z: 20, tex: TEX.cloth(3) });
  gem(s, ...A(27, -8), 2, 'teal', { z: 30 });
  return s;
};
/* 扇貝雙刃：刀柄在下面交叉，兩把貝扇往左上、右上張開，扇形才看得完整 */
HGP2_C.prop_scallop_daggers = () => {
  const s = cv(.93);
  [1, -1].forEach(k => {
    const X = x => 23.5 + k * x, b = k > 0 ? -.08 : .03, id = 'd' + k, z = k > 0 ? 5 : 20;
    line(s, [[X(8), 30], [X(-8), 43]], 2.2, P.coral, { bias: b, z, tex: TEX.cloth(3) });
    s.ell(X(-8.5), 43.5, 2.2, 2.2, { m: 'white', spec: 1, bias: b, z: z + 1 });
    s.poly([[X(7), 30], [X(2.5), 20], [X(3), 14], [X(6), 14.5], [X(6.5), 9], [X(10.5), 10], [X(13.5), 6], [X(16.5), 9.5], [X(20.5), 9], [X(20), 14], [X(23), 16], [X(19.5), 22], [X(10), 31]], { m: P.shell, bevel: 4, bias: b, z: z + 2, id: id + 'sh', spec: 1 });
    [[4.5, 15.5], [8, 11], [13.5, 8.5], [18.5, 11], [21, 16.5]].forEach(([x, y]) => line(s, [[X(8.5), 29], [X(x), y]], .55, P.coral, { z: z + 3, id: id + 'sh', bias: b }));
    s.ell(X(8.5), 30, 3.4, 3.4, { m: P.sea, spec: 1, bias: b, z: z + 4 });
  });
  return s;
};

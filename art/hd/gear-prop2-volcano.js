// 提案第二批：熔岩火山（玄武黑＋岩漿橘＋黑曜紫）。還沒進遊戲。
import { R, P, cv, solid, line, curve, flame, gem, uv, cord, twin, A, hex, TEX, rampOf } from './gear-prop2-kit.js';

export const HGP2_V = {};
const jelly = ['#fff8b0', '#ffd04a', '#ff8a28', '#e24c1e', '#9a2420', '#54162a'], B = P.basalt;
const crack = (s, pts, z = 30) => line(s, pts, .55, solid('#ff9626'), { glow: 1, z });

/* 布丁火燈杖：玄武岩杖身，頂著一顆會笑的岩漿果凍和火苗 */
HGP2_V.prop_pudding_staff = () => {
  const s = cv(.89, 0, 1.2);
  curve(s, [[...A(0), 1.6], [...A(14, 1), 2], [...A(28), 2.4]], B, { tex: TEX.rock(2) });
  crack(s, [A(6, -.5), A(10, .8), A(14, 0)]); crack(s, [A(18, .5), A(23, -.5)]);
  s.poly([[23, 18], [25, 11], [29, 6], [34, 5], [39, 8], [41, 14], [43, 19], [33, 22]], { m: jelly, bevel: 6, spec: 1, z: 20 });
  flame(s, 34, 6, 7, -1.45, 3);
  [[29.5, 13], [36.5, 13]].forEach(([x, y]) => { s.ell(x, y, 1.6, 2.2, { m: solid('#3a0c1c'), glow: 1, z: 25 }); s.dot(x - .6, y - 1, '#ffffff'); });
  curve(s, [[20, 21, 1.6], [27, 24, 2.6], [37, 25, 2.6], [45, 22, 1.6]], B, { z: 30, tex: TEX.rock(1.5) });
  [[20, 16], [45, 16], [19, 6]].forEach(([x, y]) => curve(s, [[x, y, 1.6], [x + .5, y - 3, .4]], solid('#ff9626'), { glow: 1 }));
  return s;
};
/* 火舌彎刀：黑曜石刀背，刃口是一整排燒紅的火舌 */
HGP2_V.prop_flame_cleavers = () => {
  const s = cv(.93);
  twin((Q, k, b, z, id) => {
    s.poly([[13, -2], [22, -4], [40, -6], [48, -9], [47, 2], [42, 8], [38, 5], [34, 11], [29, 6], [24, 11], [19, 4], [13, 3]].map(p => Q(...p)), { m: jelly, bevel: 2, bias: b, z, id: id + 'f', glow: .5 });
    s.poly([[13, -2.5], [22, -4.5], [40, -6.5], [48, -9], [44, 0], [34, 2.5], [13, 1]].map(p => Q(...p)), { m: P.obsidian, bevel: 3, bias: b + .08, z: z + 1, id: id + 'o', spec: 1 });
    line(s, [Q(2), Q(11)], 2, 'leather', { bias: b, z: z + 2, tex: TEX.cloth(3) });
    curve(s, [[...Q(14, -6), 1], [...Q(12, -2), 2.4], [...Q(12, 2), 2.4], [...Q(14, 6), 1]], B, { bias: b, z: z + 3, id: id + 'g' });
    s.ell(...Q(1.5), 2.4, 2.4, { m: 'orange', glow: .6, bias: b, z: z + 4 });
  });
  return s;
};
/* 石拳發射弩：弩頭是一顆石拳頭，弩臂是燒紅的鐵條 */
HGP2_V.prop_fist_crossbow = () => {
  const s = cv(.92, 0, .5), I = rampOf('#c8502c');
  cord(s, [A(20, -16), A(12, 0), A(20, 16)], solid('#ffe27a'), { glow: 1 });
  line(s, [A(3), A(34)], 3, 'wood', { tex: TEX.wood(1) });
  line(s, [A(4, 1), A(1, 6)], 2.4, 'wood');
  [-1, 1].forEach(k => { curve(s, [[...A(32, 0), 2.8], [...A(30, 9 * k), 2.4], [...A(25, 15 * k), 1.8], [...A(20, 16 * k), 1.2]], I, { id: 'arm', z: 10, spec: 1 }); s.ell(...A(20, 16 * k), 2, 2, { m: B, z: 12 }); });
  line(s, [A(30, -5), A(30, 5)], 2.4, B, { z: 14 });
  /* 拳頭：前緣四個分開的圓指節、側邊一根大拇指，不貼岩紋 */
  s.poly(uv(A, [[31, -7], [40, -9], [44, -8], [44, 8], [40, 9], [31, 7]]), { m: B, bevel: 5, z: 20, id: 'palm' });
  [-7.5, -2.5, 2.5, 7.5].forEach((v, i) => { curve(s, [[...A(41, v), 2.6], [...A(49 - Math.abs(v) * .25, v), 2.6]], B, { z: 22 + i, id: 'kn' + i, bias: i % 2 ? 0 : .14 }); s.dot(...A(49 - Math.abs(v) * .25, v - .8), '#d8ccd4'); });
  curve(s, [[...A(34, 6), 3.2], [...A(37, 12), 3], [...A(43, 12.5), 2.2]], B, { z: 30, id: 'thumb', bias: .16 });
  crack(s, [A(33, -5), A(37, -2), A(36, 2), A(40, 5)], 31);
  return s;
};

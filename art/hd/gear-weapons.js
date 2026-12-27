// HD-2D 武器圖 48×48：握把在左下、前端朝右上。外型照 art/weapons.js 與 art/hd-blade.js。
import { R, cv, axis, uv, facet, line, curve, flame, gem, solid } from './gear-kit.js';
import { TEX } from './core.js';

const A = axis();
const bar = (s, u0, u1, r, m, o) => line(s, [A(u0), A(u1)], r, m, o);
/* 皮革纏繞：一段底色加幾道斜紋 */
const grip = (s, u0, u1, r, m = 'leather') => { bar(s, u0, u1, r, m, { id: 'grip' }); for (let u = u0 + 1.5; u < u1; u += 3) line(s, [A(u, -r), A(u + 1.6, r)], .55, m, { bias: -.34, id: 'grip' }); };
const string = (s, a, b) => line(s, [a, b], .45, R.cream, { glow: .6, id: 'str' });

export const HG_W = {};

HG_W.w_staff = () => {
  const s = cv(), W = TEX.wood(1);
  curve(s, [[...A(0), 1.8], [...A(14, .8), 1.9], [...A(28, -.6), 2], [...A(36), 2.6]], 'wood', { tex: W });
  grip(s, 9, 20, 2.3);
  bar(s, -1, 2, 2.4, 'gold', { spec: 1 });
  /* 杖頭：樹枝分岔抱住寶珠 */
  curve(s, [[...A(35, -1), 2.6], [...A(39, -7), 2], [...A(47, -7), 1.6], [...A(50, -2), .8]], 'wood', { tex: W });
  s.ell(...A(43), 6.6, 6.6, { m: 'purple', spec: 1, glow: .3 });
  s.ell(A(43)[0] - 1.6, A(43)[1] - 1.6, 3.2, 3, { m: ['#ffffff', '#f4d8ff', '#d9a8ff', '#b47ae8', '#9a62d8', '#8450c0'], glow: .55, id: 'core' });
  s.dots([[A(43)[0] - 3, A(43)[1] - 3], [A(43)[0] - 2, A(43)[1] - 3], [A(43)[0] - 3, A(43)[1] - 2]], '#ffffff');
  curve(s, [[...A(35, 1), 2.6], [...A(37, 7), 1.9], [...A(44, 8), 1.3], [...A(47, 5), .6]], 'wood', { tex: W });
  bar(s, 33, 36.5, 3, 'gold', { spec: 1 });
  curve(s, [[...A(33, -2), 1], [...A(31, -6), 2.2], [...A(27, -8), .4]], 'leaf', { id: 'leaf' });
  return s;
};

HG_W.w_bow = () => {
  const A = axis(3.7, 40.8), s = cv(), W = TEX.wood(1);
  const limb = k => curve(s, [[...A(27, -9), 3], [...A(27 + 11 * k, -8), 2.5], [...A(27 + 20 * k, -1), 1.7], [...A(27 + 24 * k, 5), 1.2], [...A(27 + 27 * k, 4), .9]], 'wood', { tex: W, id: 'bow' });
  string(s, A(4, 5), A(27, 9)); string(s, A(27, 9), A(50, 5));
  limb(1); limb(-1);
  [-1, 1].forEach(k => { line(s, [A(27 + 23.5 * k, 4.5), A(27 + 27 * k, 4)], 1.5, 'bone'); line(s, [A(27 + 12 * k, -10), A(27 + 13 * k, -5.5)], 1.2, 'gold'); });
  /* 搭好的箭：往左上指，一眼看出是弓 */
  line(s, [A(27, 9), A(27, -15)], .75, 'bone', { id: 'arrow' });
  facet(s, uv(A, [[27, -19.5], [30.5, -13.5], [27, -14.5], [23.5, -13.5]]), R.steel, .2, 'head');
  [-1, 1].forEach(k => facet(s, uv(A, [[27, 3.5], [27 + 4.5 * k, 7], [27 + 4.5 * k, 12.5], [27, 9]]), R.red, k < 0 ? .12 : -.14, 'fl'));
  line(s, [A(22, -9), A(32, -9)], 3.4, 'leather', { id: 'grip' });
  [24, 27, 30].forEach(u => line(s, [A(u, -12), A(u + 1.4, -6)], .5, 'leather', { bias: -.36, id: 'grip' }));
  return s;
};

HG_W.w_dagger = () => {
  const s = cv();
  facet(s, uv(A, [[19, -5.4], [42, -5], [53, 0], [19, 0]]), R.steel, .14, 'bl', { z: 1 });
  facet(s, uv(A, [[19, 0], [53, 0], [42, 5], [19, 5.4]]), R.steel, -.2, 'bl', { z: 1 });
  line(s, [A(21, -.6), A(42, -.6)], .7, R.steel, { bias: -.45, id: 'bl', z: 1 });
  line(s, [A(22, -4.2), A(41, -3.9), A(49, -.8)], .55, solid('#ffffff'), { glow: 1, id: 'bl', z: 1 });
  grip(s, 6, 16, 2.6);
  curve(s, [[...A(21, -9), 1.3], [...A(17, -5), 2.4], [...A(17, 0), 2.8], [...A(17, 5), 2.4], [...A(21, 9), 1.3]], 'dark', { spec: 1 });
  s.ell(...A(17), 2, 2, { m: 'steel', spec: 1 });
  s.ell(...A(3), 3.4, 3.4, { m: 'dark', spec: 1 }); s.ell(...A(3), 1.3, 1.3, { m: 'steel', spec: 1 });
  return s;
};

/* 炎牙刀：刀刃像獠牙往前彎，刃口燒著火、刀背鋸齒，金護手紅寶石（照 hd-blade.js） */
HG_W.flame_dagger = () => {
  const s = cv(), A = axis(8, 43), B = (u, v = 0) => A(18 + (u - 18) * .92, v * .96), U = pts => pts.map(([u, v]) => B(u, v));
  flame(s, ...B(27, -5), 9, -1.85, 2.8); flame(s, ...B(37, -6.5), 10, -1.65, 3); flame(s, ...B(46, -8), 4.5, -1.3, 2.2);
  facet(s, U([[18, -3.5], [24, -5.5], [25, -3.5], [31, -7], [32, -5], [39, -8.5], [40, -6.5], [47, -10], [54, -7], [46, -3], [32, .5], [18, .5]]), R.steel, -.06, 'bl', { z: 3 });
  facet(s, U([[18, .5], [32, .5], [46, -3], [54, -7], [49, 0], [40, 4.5], [28, 6], [18, 4]]), R.orange, -.02, 'bl', { z: 3, glow: .5 });
  line(s, [B(19, 3.4), B(28, 5), B(39, 3.6), B(48, -.6), B(53, -6)], .7, solid('#ffe27a'), { glow: 1, id: 'bl', z: 3 });
  line(s, [B(20, .2), B(32, .2), B(45, -3.6)], .6, R.steel, { bias: .45, id: 'bl', z: 3 });
  line(s, [A(6), A(15)], 2.4, 'leather', { id: 'grip' });
  for (let u = 7.5; u < 15; u += 3) line(s, [A(u, -2.4), A(u + 1.6, 2.4)], .55, 'leather', { bias: -.34, id: 'grip' });
  curve(s, [[...A(21, -8), .8], [...A(17, -6), 2], [...A(16.5, 0), 3], [...A(16.5, 6), 2], [...A(21, 9), .8]], 'gold', { spec: 1 });
  gem(s, ...A(16.5), 2, 'red');
  gem(s, ...A(3.5), 2, 'red');
  return s;
};

/* 影爪短刀：三道爪尖的黑刃、紫色刃口，柄頭是貓耳 */
HG_W.cat_dagger = () => {
  const s = cv(), A = axis(7.4, 41), P = R.purple, B = (u, v = 0) => A(19 + (u - 19) * .9, v * .95), U = pts => pts.map(([u, v]) => B(u, v));
  facet(s, U([[19, -4], [30, -6.5], [30, -12], [36, -7], [40, -8], [41, -13], [46, -7], [54, -5], [45, -1], [33, 1], [19, 0]]), R.dark, -.1, 'bl', { z: 2 });
  facet(s, U([[19, 0], [33, 1], [45, -1], [54, -5], [49, 2], [40, 5], [29, 6], [19, 4.5]]), R.dark, -.36, 'bl', { z: 2 });
  line(s, [B(20, 3.8), B(29, 5.2), B(40, 4.2), B(48, 1.4), B(53, -4)], .75, P, { glow: .85, id: 'bl', z: 2 });
  line(s, [B(30, -11), B(33, -7)], .5, P, { glow: .8, id: 'bl', z: 2 }); line(s, [B(41, -12), B(43, -8)], .5, P, { glow: .8, id: 'bl', z: 2 });
  line(s, [B(22, -.5), B(34, .2), B(46, -3)], .55, R.cat, { bias: .3, id: 'bl', z: 2 });
  grip(s, 6, 16, 2.5, R.cat);
  curve(s, [[...A(22, -8), .5], [...A(18, -5), 2.2], [...A(17, 0), 3], [...A(18, 5), 2.2], [...A(22, 8), .5]], R.cat, { spec: 1 });
  s.ell(...A(17), 2.2, 2.2, { m: solid('#ffe27a'), glow: 1 }); line(s, [A(18.6, -.0), A(15.4, 0)], .45, solid('#2a1a30'), { glow: 1 });
  /* 柄頭是一顆貓掌鈴鐺 */
  s.ell(...A(3.6), 3.6, 3.6, { m: 'gold', spec: 1 }); line(s, [A(2, -2.4), A(2, 2.4)], .55, 'gold', { bias: -.45 }); s.ell(...A(1), 1.1, 1.1, { m: R.dark, bias: -.3 });
  return s;
};

/* 森光麒麟杖：灰玉杖身纏金，杖頭是一支螺旋獨角，兩側金鬃 */
HG_W.qilin_staff = () => {
  const s = cv();
  bar(s, 0, 32, 1.9, R.jade, { id: 'sh' });
  for (let u = 3; u < 32; u += 6) line(s, [A(u, -1.8), A(u + 3, 1.8)], .7, 'gold', { id: 'sh' });
  bar(s, -1.5, 2, 2.5, 'gold', { spec: 1 });
  [-1, 1].forEach(k => { curve(s, [[...A(31, 2 * k), 2.6], [...A(31, 8 * k), 2.8], [...A(37, 10 * k), 1.8], [...A(43, 9 * k), .4]], 'gold', { id: 'mane' + k, spec: 1 }); curve(s, [[...A(30, 3 * k), 1.8], [...A(26, 8 * k), 1.5], [...A(27, 12 * k), .4]], 'gold', { id: 'm2' + k }); });
  const horn = ['#ffffff', '#fffbe0', '#ffeea0', '#f8cc5a', '#d29a38', '#a86c2c'];
  curve(s, [[...A(36), 4.4], [...A(43, -.4), 3.2], [...A(50, -1.6), 1.6], [...A(53, -3.6), .4]], horn, { glow: .5, id: 'horn' });
  for (let u = 38, w = 3.8; u < 51; u += 3.6, w -= .7) line(s, [A(u, -w), A(u + 2.2, w - .6)], .55, 'gold', { id: 'horn' });
  s.dots([A(45, -1.6), A(46, -1.6), A(50, -2.4)], '#ffffff');
  gem(s, ...A(33), 3, 'teal', { glow: .55 });
  s.dots([[29, 5], [30, 5], [31, 5], [30, 4], [30, 6], [44, 19], [44, 18], [44, 17], [43, 18], [45, 18]], '#fff6b8');
  return s;
};

HG_W.w_crossbow = () => {
  const s = cv(), W = TEX.wood(1);
  string(s, A(19, 0), A(28, -15.5)); string(s, A(19, 0), A(28, 15.5));
  facet(s, uv(A, [[1, -1], [8, -2], [16, -3], [38, -3], [38, 3], [16, 3], [9, 5.5], [1, 7]]), R.wood, -.02, 'st', { tex: W, flat: .5 });
  line(s, [A(1.5, -.4), A(1.5, 6)], 1.3, 'dark', { spec: 1 });
  line(s, [A(17, -1.6), A(37, -1.6)], .5, 'wood', { bias: .34, id: 'st' });
  curve(s, [[...A(19, 3), 1], [...A(18, 8), 1.1], [...A(23, 7), .8]], 'dark', { spec: 1 });
  [-1, 1].forEach(k => { curve(s, [[...A(37, 2 * k), 3], [...A(36, 9 * k), 2.3], [...A(32, 14 * k), 1.6], [...A(27.5, 16 * k), 1.2]], 'wood', { tex: W, bias: -.05, id: 'prod' + k }); line(s, [A(30, 15 * k), A(27.5, 16 * k)], 1.4, 'steel', { spec: 1 }); line(s, [A(36, 7 * k), A(34, 11 * k)], 2.6, 'dark', { spec: 1 }); });
  line(s, [A(35, -3.6), A(35, 3.6)], 2.2, 'steel', { spec: 1 });
  line(s, [A(19, 0), A(48, 0)], .9, 'bone', { id: 'bolt' });
  facet(s, uv(A, [[46, -3.6], [55, 0], [46, 3.6], [48, 0]]), R.steel, .18, 'tip');
  [-1, 1].forEach(k => line(s, [A(24, 0), A(20, 3.4 * k)], 1.1, 'red', { id: 'fl' }));
  return s;
};

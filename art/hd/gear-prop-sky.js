// 提案：冰封雪原、天空遺跡、深淵裂谷各 4 件。還沒進遊戲。
import { R, P, cv, solid, facet, line, curve, gem, axis, uv, pairLR, cord } from './gear-prop-kit.js';
import { TEX } from './core.js';

export const HGP_H = {};
const A = axis();
const ICE = ['#ffffff', '#dff6ff', '#9fd8f4', '#5a9cd0', '#3a6098', '#243860'];

/* 六角雪花杖 */
HGP_H.prop_snow_staff = () => {
  const s = cv(), c = [30, 17];
  line(s, [A(0), A(30)], 1.8, ICE); for (let u = 4; u < 26; u += 6) line(s, [A(u, -2), A(u + 3, 2)], .9, 'white');
  s.poly(uv(A, [[-2, 0], [1, -3], [4, 0], [1, 3]]), { m: ICE, bevel: 2 });
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3 - Math.PI / 2, p = (r, w = 0) => [c[0] + Math.cos(a) * r - Math.sin(a) * w, c[1] + Math.sin(a) * r + Math.cos(a) * w];
    line(s, [p(2), p(14)], 1.3, ICE, { glow: .35, id: 'r' + i, z: 20 });
    [-1, 1].forEach(k => line(s, [p(8), p(12, 4 * k)], .9, ICE, { glow: .45, id: 'r' + i, z: 20 }));
    s.dot(...p(14), '#ffffff');
  }
  s.ell(c[0], c[1], 4.2, 4.2, { m: ICE, spec: 1, z: 30 }); s.ell(c[0], c[1], 2, 2, { m: 'blue', glow: .6, z: 31 }); s.dot(c[0] - 1, c[1] - 1, '#ffffff');
  return s;
};
/* 雪絨球耳罩：兩顆大毛球耳罩＋頭頂小毛球 */
HGP_H.prop_earmuffs = () => {
  const s = cv(.92), F = R.crane;
  const puff = (x, y, r, id, z, b) => { for (let k = 0; k < 14; k++) { const a = k / 14 * Math.PI * 2; s.ell(x + Math.cos(a) * r * .86, y + Math.sin(a) * r * .86, r * .28, r * .28, { m: F, id, z, bias: b }); } s.ell(x, y, r * .92, r * .92, { m: F, id, z, bias: b + .04, tex: TEX.fur(1) }); };
  curve(s, [[9, 28, 2.6], [11, 15, 2.6], [23.5, 9, 2.6], [36, 15, 2.6], [38, 28, 2.6]], 'blue');
  cord(s, [[11, 18], [23.5, 9], [36, 18]], R.ink, { glow: 0 });
  puff(23.5, 7.5, 5, 't', 10, .02);
  [[10.5, 32, 9, 0], [36.5, 32, 9, -.12]].forEach(([x, y, r, b], i) => { puff(x, y, r, 'e' + i, 20 + i, b); s.ell(x, y, 4.2, 4.6, { m: 'blue', z: 30, bias: b }); line(s, [[x, y - 3], [x, y + 3]], .55, solid('#ffffff'), { glow: 1, z: 31 }); line(s, [[x - 2.6, y - 1.6], [x + 2.6, y + 1.6]], .55, solid('#ffffff'), { glow: 1, z: 31 }); line(s, [[x - 2.6, y + 1.6], [x + 2.6, y - 1.6]], .55, solid('#ffffff'), { glow: 1, z: 31 }); });
  return s;
};
/* 冰柱毛披肩：麒麟白鬃編的厚披肩，下襬結成一排冰藍色冰柱 */
HGP_H.prop_icicle_cape = () => {
  const s = cv(.88), F = R.crane;
  pairLR((X, k, b) => {
    [[[20, 6], [21.5, 24]], [[18, 14], [20, 33]], [[14, 19], [16, 40]], [[9, 22], [10, 44]], [[4, 22], [4, 45]]].forEach(([p, q], i) => {
      const dx = q[0] - p[0], dy = q[1] - p[1];
      curve(s, [[X(3), 13 + i, 2], [X(p[0]), p[1] + 3, 4], [X(q[0]), q[1] - 2, .5]], F, { bias: b - (i % 2) * .08, z: 10 + i, id: 'f' + i + k });
      curve(s, [[X(p[0] + dx * .55), p[1] + 3 + (dy - 3) * .55, 2.2], [X(q[0]), q[1] - 2, .5]], 'blue', { bias: b, z: 10 + i, id: 'f' + i + k });
    });
  });
  s.poly([[15, 8], [32, 8], [35, 17], [23.5, 25], [12, 17]], { m: F, bevel: 4, z: 30 });
  s.ell(23.5, 8, 6.4, 3, { m: R.iron, bias: -.4, flat: .8, z: 31 });
  gem(s, 23.5, 16, 3, 'teal', { z: 40 });
  return s;
};
/* 亮晶晶冰刀鞋：白色高筒鞋，下面一支銀色冰刀、刀尖往上捲 */
HGP_H.prop_ice_skates = () => {
  const s = cv(.93, 0, .5);
  const skate = (x, y, b, id, z) => {
    s.poly([[x + 12, y], [x + 24, y], [x + 25, y + 20], [x + 3, y + 21], [x + 2, y + 15], [x + 12, y + 11]], { m: 'white', bevel: 5, bias: b, z, id: id + 'b' });
    s.ell(x + 18, y + .5, 6, 2.2, { m: 'blue', bias: -.4, flat: .8, z: z + 1 });
    line(s, [[x + 12, y + 2], [x + 24, y + 2]], 1.6, 'blue', { bias: b, z: z + 2 });
    [[13, 6], [12.5, 9.5], [9, 13]].forEach(([a, c]) => line(s, [[x + a, y + c], [x + a + 5, y + c + 1.5]], .65, 'blue', { bias: b - .1, z: z + 3 }));
    [6, 20].forEach(a => line(s, [[x + a, y + 21], [x + a, y + 25]], 1.5, R.iron, { bias: b, z: z + 4 }));
    curve(s, [[x + 27, y + 26, 1.2], [x + 8, y + 26.5, 1.4], [x, y + 25, 1.2], [x - 1.5, y + 20, .8], [x + 1.5, y + 18.5, .5]], R.steel, { bias: b, z: z + 5, spec: 1 });
  };
  skate(17, 3, -.14, 'a', 1); skate(5, 17, 0, 'b', 20);
  return s;
};

/* 晨光羽刃：兩片金邊白羽做成的雙刀 */
HGP_H.prop_dawn_daggers = () => {
  const s = cv(), K = Math.SQRT1_2;
  [-1, 1].forEach(side => {
    const Q = (u, v = 0) => [23.5 - side * 18 + side * (u + v * .6) * K, 41 + (v * .6 - u) * K], b = side < 0 ? -.14 : 0, z = side < 0 ? 1 : 30, id = 'd' + side;
    s.poly([[13, 1], [18, -6], [23, -3.5], [26, -8], [31, -4], [36, -8.5], [39, -4], [49, -4], [42, 3], [30, 4.5], [18, 4]].map(p => Q(...p)), { m: 'white', bevel: 3, bias: b, z, id: id + 'v' });
    curve(s, [[...Q(13, 2.6), 1.3], [...Q(28, 4.6), 1.3], [...Q(41, 2.2), .9], [...Q(48, -4), .4]], 'gold', { bias: b, z: z + 1, spec: 1 });
    cord(s, [Q(13, 0), Q(30, 0), Q(44, -3)], solid('#ffc35c'), { z: z + 1, id: id + 'r', glow: .7 });
    line(s, [Q(3), Q(11)], 2, 'blue', { bias: b, z: z + 2 });
    curve(s, [[...Q(15, -7), .5], [...Q(12, -3), 1.8], [...Q(12, 3), 1.8], [...Q(15, 7), .5]], 'gold', { bias: b, z: z + 3, spec: 1, id: id + 'g' });
    s.ell(...Q(2.5), 2.4, 2.4, { m: 'gold', spec: 1, bias: b, z: z + 4 });
  });
  return s;
};
/* 飛飛光環：飄在頭上的金色光環，兩邊小翅膀 */
HGP_H.prop_halo_circlet = () => {
  const s = cv(.92), gl = ['#ffffff', '#fffbd0', '#ffe884', '#f4c044', '#c8862c', '#8c5828'];
  const ring = []; for (let i = 0; i <= 24; i++) { const a = i / 24 * Math.PI * 2; ring.push([23.5 + Math.cos(a) * 14, 10 + Math.sin(a) * 5.4, 1.7]); }
  curve(s, ring, gl, { straight: true, glow: .65 });
  [[23.5, 2], [6, 4], [41, 4]].forEach(([x, y]) => s.dots([[x, y], [x - 1, y + 1], [x + 1, y + 1], [x, y + 2], [x, y + 1]], '#fffbe0'));
  pairLR((X, k, b) => {
    [[[9, 33], [17, 26], [21.5, 20]], [[10, 35], [18, 32], [21.5, 28]], [[10, 37], [17, 38], [20, 36]]].forEach(([p, q, r], i) => curve(s, [[X(p[0]), p[1], 1.6], [X(q[0]), q[1], 3], [X(r[0]), r[1], .4]], 'white', { bias: b, z: 10 + i, id: 'w' + i + k }));
  });
  curve(s, [[11, 34, 2], [16, 39, 2.2], [23.5, 41, 2.2], [31, 39, 2.2], [36, 34, 2]], gl, { z: 30, spec: 1 });
  s.poly([[23.5, 30], [28, 39], [23.5, 45], [19, 39]], { m: 'gold', bevel: 2, z: 31, spec: 1 });
  s.ell(23.5, 38.5, 2.4, 3.4, { m: 'blue', glow: .6, z: 32 }); s.dot(22.5, 36.5, '#ffffff');
  return s;
};
/* 雲朵彈跳靴：靴底是兩團雲，側邊有小翅膀 */
HGP_H.prop_cloud_boots = () => {
  const s = cv(.93);
  pairLR((X, k, b) => {
    [[[15, 20], [19, 15], [22, 9]], [[15, 23], [20, 21], [22, 17]]].forEach((p, i) => curve(s, p.map(([x, y], j) => [X(x), y, [1.4, 2.4, .4][j]]), 'white', { bias: b, z: 1 + i, id: 'w' + i + k }));
    s.poly([[X(4), 10], [X(15), 10], [X(16), 33], [X(4), 33]], { m: 'blue', bevel: 5, bias: b, z: 5 });
    s.ell(X(9.5), 10.5, 5.6, 2.2, { m: R.ink, bias: -.4, flat: .9, z: 6 });
    line(s, [[X(4), 14], [X(10), 16], [X(15.5), 14]], 1.5, 'gold', { bias: b, spec: 1, z: 7 });
    gem(s, X(10), 23, 1.8, 'orange', { z: 8 });
    [[5, 37, 4.6], [17, 37, 4.4], [11.5, 34.5, 6], [8, 40.5, 4], [15, 40.5, 4]].forEach(([x, y, r]) => s.ell(X(x), y, r, r * .85, { m: 'white', bias: b + .08, z: 10, id: 'c' + k }));
  });
  return s;
};
/* 白石柱胸甲：天空遺跡石柱做的鎧甲，肩膀是柱頭的捲紋，胸口有金色法陣 */
HGP_H.prop_pillar_armor = () => {
  const s = cv(.93), S = P.stone;
  s.poly([[10, 14], [37, 14], [31, 31], [34, 39], [13, 39], [16, 31]], { m: S, bevel: 4, tex: TEX.rock(1) });
  [18, 21.5, 25.5, 29].forEach(x => cord(s, [[x, 32], [x, 38]], S, { glow: 0, bias: -.34 }));
  s.poly([[11, 39], [36, 39], [38, 44], [9, 44]], { m: S, bevel: 2, z: 5 });
  line(s, [[12, 39], [35, 39]], 1.4, 'gold', { z: 6, spec: 1 });
  s.poly([[9, 9], [18, 7], [29, 7], [38, 9], [36, 16], [11, 16]], { m: S, bevel: 3, z: 10, bias: .08 });
  s.ell(23.5, 7.5, 6.4, 3.8, { m: R.dark, bias: -.35, flat: .9, z: 25 });
  cord(s, [[16.5, 8], [18.5, 11.5], [23.5, 13], [28.5, 11.5], [30.5, 8]], solid('#ffd860'), { glow: 1, z: 26, id: 'neck' });
  pairLR((X, k, b) => {
    s.ell(X(16), 17, 6.4, 6.4, { m: S, bias: b, z: 20 });
    const sp = []; for (let i = 0; i <= 26; i++) { const t = i / 26 * Math.PI * 3.4, r = 5 - i * .17; sp.push([X(16 + Math.cos(t) * r), 17 + Math.sin(t) * r]); }
    cord(s, sp, S, { glow: 0, bias: -.36, z: 21, id: 'sp' + k });
  });
  const c = []; for (let i = 0; i <= 18; i++) { const a = i / 18 * Math.PI * 2; c.push([23.5 + Math.cos(a) * 6.4, 23 + Math.sin(a) * 6.4]); }
  line(s, c, .8, solid('#ffd860'), { glow: 1, z: 30 });
  line(s, [[23.5, 17], [28.5, 26], [18.5, 26], [23.5, 17]], .55, solid('#ffd860'), { glow: 1, z: 30 });
  s.ell(23.5, 23, 2, 2, { m: 'blue', glow: .6, z: 31 }); s.dot(23, 22, '#ffffff');
  return s;
};

/* 星夜大毛筆：龍鬃做的大楷筆，吸飽裂谷的夜色，甩出紫色墨點 */
HGP_H.prop_night_brush = () => {
  const s = cv(.91, 0, -.5);
  line(s, [A(4), A(31)], 2.2, R.rock, { spec: .8 });
  line(s, [A(8, -1), A(27, -1)], .5, R.rock, { bias: .4 });
  s.ell(...A(3), 2.8, 2.8, { m: 'gold', spec: 1 });
  curve(s, [[...A(2, 1), .7], [...A(-2, 7), .7], [...A(3, 9), .7], [...A(5, 2), .6]], 'purple');
  line(s, [A(31), A(36)], 3.6, 'gold', { spec: 1 }); line(s, [A(31, -3.6), A(31, 3.6)], .7, 'gold', { bias: -.4 });
  curve(s, [[...A(36), 4], [...A(41, -.6), 6], [...A(47, -1), 3.4], [...A(54, -4), .4]], R.dragon, { id: 'br' });
  curve(s, [[...A(42, -.6), 5], [...A(47, -1), 3.6], [...A(54, -4), .5]], P.moon, { id: 'br', bias: -.2, z: 20, spec: 1 });
  cord(s, [A(39, -3), A(47, -3.5), A(52, -4)], solid('#d9a8ff'), { id: 'br', z: 21 });
  [[40, 18, 2.2], [43, 24, 1.4], [27, 5, 1.2]].forEach(([x, y, r]) => s.ell(x, y, r, r * 1.2, { m: P.void, spec: 1, bias: -.1 }));
  return s;
};
/* 混沌龍王面具：紫色龍臉、金角、桃紅長鬚 */
HGP_H.prop_chaos_mask = () => {
  const s = cv(.93, 0, .5), B = R.dragon;
  pairLR((X, k, b) => {
    curve(s, [[X(8), 14, 2.6], [X(13), 7, 2], [X(12), 3, .4]], 'gold', { bias: b, id: 'h' + k }); curve(s, [[X(12), 8, 1.4], [X(19), 4, .4]], 'gold', { bias: b, id: 'h' + k });
    [[[11, 18], [20, 14], [21.5, 8]], [[12, 24], [20, 24], [21.5, 19]]].forEach((p, i) => curve(s, p.map(([x, y], j) => [X(x), y, [3.4, 2.2, .4][j]]), 'pink', { bias: b - .08 * i, id: 'm' + i + k }));
  });
  s.poly([[12, 13], [19, 10], [23.5, 13], [28, 10], [35, 13], [37, 23], [31, 31], [33, 38], [23.5, 43], [14, 38], [16, 31], [10, 23]], { m: B, bevel: 6, z: 10, spec: .8 });
  pairLR((X, k, b) => {
    s.poly([[X(3), 21], [X(11), 17.5], [X(10), 24], [X(4), 25]], { m: solid('#ffe27a'), flat: 1, glow: 1, z: 20 }); line(s, [[X(6.5), 20.5], [X(6.5), 23.5]], .6, solid('#2a1020'), { glow: 1, z: 21 });
    line(s, [[X(2), 18.5], [X(12), 15]], 1.3, B, { bias: -.4, z: 22 });
    s.ell(X(3), 33, 1.3, 1.3, { m: B, bias: -.6, z: 23 });
    curve(s, [[X(5), 32, 1.2], [X(13), 34, 1], [X(17), 41, .8], [X(21), 43, .35]], 'pink', { bias: b, z: 30, id: 'wh' + k, glow: .3 });
    curve(s, [[X(6), 37, 1.5], [X(5), 41.5, .35]], 'bone', { bias: b + .1, z: 31 });
  });
  line(s, [[17, 36.5], [23.5, 38], [30, 36.5]], .7, solid('#1c0c34'), { glow: 0, z: 24 });
  s.poly([[23.5, 9], [26, 14], [23.5, 19], [21, 14]], { m: 'gold', bevel: 1.5, z: 25 });
  return s;
};
/* 浮石符文掌：碎開的石塊飄在一起組成手掌，紫色符文發光 */
HGP_H.prop_rune_hands = () => {
  const s = cv(), B = P.basalt, rune = solid('#d9a8ff');
  pairLR((X, k, b) => {
    const st = (pts, z) => s.poly(pts.map(([x, y]) => [X(x), y]), { m: B, bevel: 2.5, bias: b, tex: TEX.rock(1.5), z });
    st([[3, 7], [7, 5], [8, 12], [4, 13]], 1); st([[10, 3], [14, 3], [14, 11], [10, 11]], 2); st([[16, 6], [20, 8], [18.5, 14], [15, 12]], 3);
    st([[17, 17], [22, 18], [20, 25], [17, 24]], 4);
    st([[3, 16], [15, 15], [17, 27], [13, 32], [4, 30], [2, 22]], 10);
    st([[4, 35], [14, 35], [15, 42], [5, 44]], 11);
    cord(s, [[X(9.5), 17], [X(14), 22.5], [X(9.5), 28], [X(5), 22.5], [X(9.5), 17]], rune, { glow: 1, z: 20, id: 'ru' + k }); s.ell(X(9.5), 22.5, 1.6, 1.6, { m: rune, glow: 1, z: 21 });
    s.dots([[X(8), 33], [X(11), 33], [X(10), 39], [X(19), 29]], '#d9a8ff');
  });
  return s;
};
/* 影步翹尖靴：夜影貓的翹尖長靴，腳下拖著一道影子 */
HGP_H.prop_shadow_boots = () => {
  const s = cv(.93, .5), I = P.void;
  const boot = (x, y, b, id, z) => {
    s.poly([[x + 14, y], [x + 25, y], [x + 24, y + 14], [x + 26, y + 24], [x + 10, y + 25], [x + 4, y + 22], [x + 12, y + 17], [x + 15, y + 12]], { m: P.moon, bevel: 5, bias: b, z, id: id + 'b' });
    curve(s, [[x + 11, y + 22, 3.6], [x + 4, y + 22, 2.8], [x, y + 18, 1.8], [x + 2, y + 13, 1.2], [x + 5, y + 14.5, .5]], P.moon, { bias: b, z: z + 1, id: id + 'b' });
    s.ell(x + 19.5, y + .5, 5.4, 2, { m: P.moon, bias: -.62, flat: .9, z: z + 2 });
    line(s, [[x + 14, y + 3], [x + 25, y + 3]], 1.6, 'gold', { bias: b, spec: 1, z: z + 3 });
    curve(s, [[x + 3, y + 25, .6], [x + 14, y + 27, 2.2], [x + 24, y + 26, 2], [x + 29, y + 22, .4]], I, { bias: b - .1, z: z + 4, spec: 1 });
    curve(s, [[x + 16, y + 9, .5], [x + 21, y + 11, 1], [x + 19, y + 15, .9], [x + 22, y + 19, .5]], solid('#ffd860'), { glow: .7, z: z + 5 });
  };
  boot(14, 3, -.14, 'a', 1); boot(4, 16, 0, 'b', 20);
  return s;
};

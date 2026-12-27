// HD-2D 素材 32×32：影貓、麒麟、機械蟹、章魚、熔岩龜、雪鶴、天空龍、墨鱗龍。同類素材（羽、鱗、角、殼、珠）刻意用不同輪廓。
import { R, cv, star, solid, line, curve, facet } from './mats-kit.js';
import { TEX } from './core.js';

export const HT_C = {};

/* 影貓毛：像尾巴一樣捲成一圈的毛束（狼毛是綁起來的直束） */
HT_C.cat_fur = () => {
  const s = cv(), C = R.cat;
  curve(s, [[5, 27, .5], [9, 25, 3.2], [17, 25.5, 4.6], [23.5, 21, 5.4], [23.5, 11.5, 5], [17, 7, 4], [10.5, 10.5, 3.4], [11, 17, 2.5], [17, 17, .6]], C, { tex: TEX.fur(1), id: 't' });
  [[23, 23, 29, 24], [23, 24, 25, 29], [27, 17, 29, 12], [26, 10, 28, 6], [21, 6, 21, 2], [14, 7, 11, 3], [9, 10, 4, 8], [8, 14, 3, 15], [15, 28, 12, 29], [20, 27, 19, 29]].forEach(([a, b, c, d]) => curve(s, [[a, b, 2], [c, d, .4]], C, { id: 't' }));
  curve(s, [[14, 26, .6], [23, 21, 1.3], [24, 12, 1], [18, 8, .5]], R.purple, { id: 't', bias: -.06 });
  s.dots([[26, 17], [27, 16], [14, 9]], '#f9dcff');
  return s;
};
/* 影爪：一支大彎鉤爪，紫色刃口，根部一圈毛 */
HT_C.cat_claw = () => {
  const s = cv();
  curve(s, [[11, 9, 6], [19, 8, 5], [25, 13, 3.6], [27, 21, 2], [24, 29, .35]], R.dark, { spec: 1, id: 'c' });
  curve(s, [[13, 4.2, .6], [21, 4.5, .9], [27, 10, .9], [29, 18, .7], [27, 24, .4]], R.purple, { glow: .8, id: 'c' });
  s.ell(9, 11, 6.5, 7.5, { m: R.cat, rot: -20, tex: TEX.fur(1) });
  [[6, 17, 4, 23], [10, 18, 11, 24], [4, 13, 2, 17], [14, 15, 17, 19]].forEach(([a, b, c, d]) => curve(s, [[a, b, 2.4], [c, d, .4]], R.cat, { id: 'h' }));
  return s;
};
/* 麒麟鱗：2-3-2 疊瓦的米金色鱗片。小圖上打光會糊成珠子，所以一格一格指定：上排蓋下排，每片下緣是金邊加深縫 */
HT_C.qilin_scale = () => {
  const s = cv(), at = [[12, 9], [20, 9], [8, 15], [16, 15], [23.5, 15], [12, 21], [20, 21]];
  for (let y = 1; y < 31; y++) for (let x = 1; x < 31; x++) {
    const c = at.find(([cx, cy]) => Math.hypot(x - cx, y - cy) <= 5.7); if (!c) continue;
    const dx = x - c[0], dy = y - c[1], d = Math.hypot(dx, dy);
    const col = d > 4.7 && dy > -2 ? '#6a4424' : d > 3.3 && dy > -1 ? (dx < 0 ? '#ffd860' : '#d8982c') : dx + dy < -4 ? '#ffffff' : dx + dy < 0 ? '#fff6d0' : dx + dy < 4 ? '#ecd898' : '#c4a466';
    s.dot(x, y, col, 0);
  }
  return s;
};
/* 光角碎片：斷成兩截的金角，斷口是鋸齒 */
HT_C.qilin_horn = () => {
  const s = cv(), h = ['#ffffff', '#fffbe0', '#ffea90', '#f4c450', '#cc9234', '#94602c'];
  s.poly([[28, 2], [24, 12], [21, 20], [18, 17], [16, 20], [13, 16], [19, 9]], { m: h, bevel: 3, glow: .35 });
  line(s, [[19, 10], [23.5, 12]], .6, 'gold'); line(s, [[22.5, 7], [26, 8]], .6, 'gold');
  s.poly([[4, 29], [4, 22], [7, 24], [9, 19], [11, 22], [14, 21], [11, 27]], { m: h, bevel: 3, glow: .25 });
  line(s, [[5, 25], [11, 25]], .6, 'gold');
  star(s, 8, 9, '#fff6b0'); star(s, 24, 24, '#fff6b0');
  s.dots([[24, 7], [23, 9]], '#ffffff');
  return s;
};
/* 機械蟹殼：寬扁弧形背甲、兩側小刺、上緣兩個眼柄斷口、下緣鐵邊鉚釘（是拆下來的殼，不能像活螃蟹） */
HT_C.crab_shell = () => {
  const s = cv(), C = R.crab;
  [11, 21].forEach((x, i) => { curve(s, [[x + (i ? -1 : 1), 14, 2], [x, 10, 1.7]], C, { id: 'st' + i }); s.ell(x, 9.5, 2, 1.1, { m: R.dark, bias: -.2, flat: .9 }); });
  [[[5, 17], [3, 14]], [[5, 21], [3, 22]], [[7, 14], [5, 10]], [[27, 17], [29, 14]], [[27, 21], [29, 22]], [[25, 14], [27, 10]]].forEach(([a, b]) => curve(s, [[...a, 2.2], [...b, .35]], C));
  s.ell(16, 21, 13, 10, { m: C, spec: 1, id: 'top', z: 10, clip: (x, y) => y <= 23 });
  curve(s, [[4.5, 22, 1.8], [9, 25, 2.4], [16, 26, 2.5], [23, 25, 2.4], [27.5, 22, 1.8]], R.iron, { z: 12, spec: 1 });
  [[7, 23], [12, 25], [16, 25], [20, 25], [25, 23]].forEach(([x, y]) => { s.dot(x, y, '#ffffff', 0); s.dot(x, y + 1, '#333a48', 0); });
  /* 兩道跟著殼緣走的同心弧溝 */
  [[5, 6], [8.5, 8.5]].forEach(([ry, rx]) => { const p = []; for (let i = 0; i <= 10; i++) { const a = Math.PI + i / 10 * Math.PI; p.push([16 + Math.cos(a) * rx * (ry > 6 ? 1.2 : 1), 22 + Math.sin(a) * ry, .45]); } curve(s, p, C, { bias: -.4, id: 'top', z: 10 }); });
  curve(s, [[6, 19, .5], [9, 14.5, 1], [15, 12.5, 1]], C, { bias: .4, id: 'top', z: 10 });
  return s;
};
/* 蟹齒輪：八齒的鋼齒輪，中間是洞 */
HT_C.crab_gear = () => {
  const s = cv();
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4 + .2, c = Math.cos(a), d = Math.sin(a), P = (r, w) => [16 + c * r - d * w, 16 + d * r + c * w]; s.poly([P(8, -3.6), P(13.6, -2.2), P(13.6, 2.2), P(8, 3.6)], { m: R.iron, bevel: 1.6, id: 'g' }); }
  s.ell(16, 16, 10.5, 10.5, { m: R.iron, id: 'g', spec: 1, flat: .45 });
  s.ell(16, 16, 6, 6, { m: R.crab, spec: 1 });
  s.ell(16, 16, 2.6, 2.6, { m: R.dark, bias: -.5, flat: 1 });
  s.dots([[10, 10], [11, 9], [9, 11]], '#ffffff');
  return s;
};
/* 章魚墨：軟木塞小玻璃瓶裝的墨 */
HT_C.octo_ink = () => {
  const s = cv(), glass = ['#ffffff', '#dff0ff', '#a8c4e4', '#7690b8', '#4c6090', '#2e3a64'];
  s.poly([[13, 3], [19, 3], [18.5, 9], [13.5, 9]], { m: 'wood', bevel: 2 });
  s.poly([[12.5, 8], [19.5, 8], [19, 13], [13, 13]], { m: glass, bevel: 2 });
  s.ell(16, 20, 11, 9.5, { m: glass, spec: 1, id: 'b' });
  s.ell(16, 21, 9, 7.5, { m: R.octo, id: 'ink', clip: (x, y) => y >= 17, spec: 1 });
  line(s, [[8, 17.5], [16, 18.5], [24, 17.5]], .6, R.purple, { glow: .5 });
  curve(s, [[9, 21, 1], [8.6, 17, .9], [11, 13.5, .5]], solid('#ffffff'), { glow: 1 });
  line(s, [[11.5, 9], [20.5, 9]], 1.2, 'leather');
  s.ell(19, 23, 1.6, 1.6, { m: R.purple, bias: .2 }); s.dot(22, 21, '#f9dcff');
  return s;
};
/* 吸盤：一段捲起的觸手，內側一排圓吸盤 */
HT_C.octo_sucker = () => {
  const s = cv();
  curve(s, [[7.5, 25, 5.4], [14, 22.6, 5.5], [21, 20, 4.8], [25, 13, 3.6], [21, 6.5, 2.8], [14.5, 7, 2], [15, 12, .8]], R.tentacle, { id: 't', spec: .7 });
  /* 吸盤排在內側，淡粉圈加深洞才看得出是吸盤 */
  [[9.5, 23, 3.2], [15.5, 20, 3], [20.5, 16, 2.6], [22, 11, 2.1], [19, 8, 1.6]].forEach(([x, y, r], i) => { s.ell(x, y, r, r, { m: solid('#ffd0e4'), glow: .9, id: 's' + i, z: 30 + i }); s.ell(x, y, r * .5, r * .5, { m: solid('#a83c78'), glow: 1, id: 's' + i, z: 30 + i }); });
  s.ell(7, 26.5, 2.8, 1.4, { m: R.sucker, rot: -30, bias: -.2, flat: .9 });
  return s;
};
/* 熔岩殼：六角形的龜甲片，裂縫透出岩漿（蟹殼是圓背甲） */
HT_C.lava_shell = () => {
  const s = cv(), K = TEX.rock(1.6);
  s.poly([[9, 3], [23, 3], [30, 16], [23, 29], [9, 29], [2, 16]], { m: R.rock, bevel: 4, tex: K });
  const lv = p => { line(s, p, 1.1, solid('#e0481c'), { glow: 1, id: 'lv' }); line(s, p, .5, solid('#ffc040'), { glow: 1, id: 'lv' }); };
  lv([[11.5, 9], [20.5, 9], [24, 16], [20.5, 23], [11.5, 23], [8, 16], [11.5, 9]]);
  s.poly([[12.5, 11], [19.5, 11], [22, 16], [19.5, 21], [12.5, 21], [10, 16]], { m: R.rock, bevel: 4, tex: K, bias: .1 });
  lv([[11.5, 9], [9.5, 5]]); lv([[20.5, 9], [23, 5]]); lv([[24, 16], [28, 16]]); lv([[20.5, 23], [23, 27]]); lv([[11.5, 23], [9, 27]]); lv([[8, 16], [4, 16]]);
  return s;
};
/* 熔岩核：裂開的黑岩裡包著一顆發亮的岩漿球 */
HT_C.lava_core = () => {
  const s = cv();
  s.ell(16, 17, 8.5, 8.5, { m: 'lava', glow: .55, id: 'core' });
  s.ell(15, 16, 5, 5, { m: solid('#ffd94a'), glow: 1, id: 'core' }); s.ell(14, 15, 2.4, 2.4, { m: solid('#fffbd0'), glow: 1, id: 'core' });
  [[[3, 12], [7, 4], [13, 6], [10, 11], [8, 16]], [[20, 4], [27, 8], [29, 17], [23, 14], [21, 9]], [[3, 19], [9, 21], [13, 25], [14, 29], [6, 27]], [[19, 27], [23, 22], [29, 21], [26, 28], [21, 30]]].forEach((p, i) => s.poly(p, { m: R.rock, bevel: 3, tex: TEX.rock(1.5), id: 'r' + i }));
  s.dots([[16, 3], [2, 16]], '#ffb02a');
  return s;
};
/* 雪羽：細長彎彎的鶴羽，黑色羽尖（咕咕羽毛是寬圓的） */
HT_C.crane_feather = () => {
  const s = cv();
  s.poly([[5, 24], [8, 15], [13, 9], [20, 5], [29, 3], [26, 9], [21, 11], [23, 12], [17, 18], [10, 23]], { m: R.crane, bevel: 3 });
  s.poly([[19, 5.5], [29, 2.5], [26, 9], [21, 11], [23, 8]], { m: 'ink', bevel: 2, z: 3 });
  curve(s, [[3, 29, 1], [8, 20, .9], [15, 12, .7], [24, 6, .4]], R.iron, { z: 6 });
  line(s, [[10, 18], [14, 17]], .45, R.crane, { bias: -.34 }); line(s, [[14, 13], [18, 13]], .45, R.crane, { bias: -.34 });
  star(s, 25, 22, '#bfe8ff'); star(s, 16, 27, '#bfe8ff');
  return s;
};
/* 雪絨：從中心往外散開的冰藍絨絲，像雪花（咕咕絨毛是圓球） */
HT_C.crane_down = () => {
  const s = cv();
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4 + .25, c = Math.cos(a), d = Math.sin(a), L = i % 2 ? 11 : 13.5, P = (r, w = 0) => [16 + c * r - d * w, 16 + d * r + c * w];
    curve(s, [[...P(2), 2], [...P(L * .6), 1.2], [...P(L), .4]], R.crane, { id: 'r' + i });
    [-1, 1].forEach(k => curve(s, [[...P(L * .5), 1], [...P(L * .78, 3.4 * k), .35]], R.crane, { id: 'r' + i }));
  }
  s.ell(16, 16, 5, 5, { m: R.crane, bias: .14, tex: TEX.fur(1) });
  s.ell(16, 16, 2, 2, { m: 'blue', bias: .3, glow: .4 }); s.dot(15, 15, '#ffffff');
  return s;
};
/* 龍鱗：三片菱形厚鱗上下疊著，左面受光、右面暗、金色稜線與亮點 */
HT_C.dragon_scale = () => {
  const s = cv(), D = R.dragon;
  [[2, -.04], [1, 0], [0, .06]].forEach(([i, b]) => {
    const Y = 2.5 + i * 6.5, id = 'd' + i, z = 10 - i * 3, w = 12 - i * .6;
    facet(s, [[16, Y], [16, Y + 14], [16 - w, Y + 6]], D, .14 + b, id, { z });
    facet(s, [[16, Y], [16 + w, Y + 6], [16, Y + 14]], D, -.2 + b, id, { z });
    line(s, [[16 - w, Y + 6], [16, Y + 14], [16 + w, Y + 6]], .7, 'gold', { id, z, spec: 1 });
    line(s, [[16, Y + 3], [16, Y + 13]], .5, D, { bias: .42, id, z });
    s.dots([[16 - w * .5, Y + 5], [16 - w * .5 + 1, Y + 4]], '#ffffff');
  });
  return s;
};
/* 龍角：完整的一整支長角，一節一節的環紋、金色底座 */
HT_C.dragon_horn = () => {
  const s = cv();
  curve(s, [[9, 23, 6], [10, 14, 5], [15, 7, 3.6], [22, 4, 2], [29, 5, .35]], 'bone', { id: 'h', spec: .8 });
  [[4.5, 17, 15, 19], [5.5, 11.5, 14, 15.5], [10, 6.5, 16.5, 11.5], [16.5, 3.5, 19, 9]].forEach(([a, b, c, d]) => curve(s, [[a, b, .5], [(a + c) / 2 - .6, (b + d) / 2 + 1, .7], [c, d, .5]], 'bone', { bias: -.36, id: 'h' }));
  s.ell(9, 25, 7.5, 4.8, { m: 'gold', spec: 1 }); s.ell(9, 27.6, 6, 2.2, { m: R.dragon, bias: -.1 });
  s.ell(9, 24.5, 2, 2, { m: 'purple', glow: .5, spec: 1 }); s.dot(8, 24, '#ffffff');
  return s;
};
/* 墨鱗：三片大魚鱗交疊，墨色面、青光邊。一格一格指定，縮小後邊緣光才不會散掉 */
HT_C.ink_scale = () => {
  const s = cv(), at = [[10.5, 11], [21.5, 11], [16, 20]];
  for (let y = 1; y < 31; y++) for (let x = 1; x < 31; x++) {
    /* 下面那片蓋在上面兩片之上；下緣拉尖一點，才是鱗不是圓球 */
    const inside = ([cx, cy]) => { const u = (x - cx) / 8.4, v = (y - cy) / (y > cy ? 9.6 : 7.6); return u * u + v * v + (v > 0 ? Math.abs(u) * v * .55 : 0); };
    const c = [at[2], at[0], at[1]].find(p => inside(p) <= 1); if (!c) continue;
    const q = inside(c), dx = x - c[0], dy = y - c[1];
    const col = q > .74 && dy > -3 ? (q > .88 ? '#2a8fb0' : '#7af0ff') : q > .8 ? '#1b1b41' : dx + dy < -7 ? '#e2fbff' : dx + dy < -3 ? '#5c70b8' : dx + dy < 3 ? '#3a4588' : '#282c60';
    s.dot(x, y, col, q > .74 && dy > -3 ? 1 : 0);
    if (Math.abs(q - .3) < .07 && dy > 1) s.dot(x, y, '#5c70b8', 0);
  }
  return s;
};
/* 墨珠：墨色大珍珠浮在墨漩上，青紫兩道反光 */
HT_C.ink_pearl = () => {
  const s = cv();
  curve(s, [[3, 20, .5], [6, 26, 2.2], [16, 27.5, 2.8], [25, 25, 2.2], [28, 18, .5]], R.ink, { id: 'sw' });
  curve(s, [[23, 26, 2], [28, 27, .4]], R.ink, { id: 'sw' });
  s.ell(16, 14.5, 11, 11, { m: ['#e8f4ff', '#8ea0e0', '#4c4c94', '#2e2a64', '#201a48', '#141030'], spec: 1 });
  curve(s, [[9, 17, .5], [10, 21, 1.1], [16, 23, 1.2], [22, 20, .5]], R.cyan, { glow: .75 });
  s.ell(11.5, 9.5, 2.8, 2.2, { m: solid('#f4f8ff'), rot: -35, glow: 1 }); s.dots([[20, 9], [21, 10]], '#d39af5');
  return s;
};

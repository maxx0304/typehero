// HD-2D 魔物（咕咕鳥、泡泡蛙、跳跳菇、影爪貓、森光麒麟）：96×80，面向左。由 monsters-a.js 併進 HM_A；規範在 docs/ART-HD2D.md。
import { sprite, TEX, noise } from './core.js';

export const HM_A2 = {};
/* core 只有球、管、板；葉子、羽毛、毛束都是「中間鼓、兩頭尖」，在這裡統一做 */
const leaf = (s, x0, y0, x1, y1, w, o, bend = 0) => {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
  return s.tube([[x0, y0, w * .55], [x0 + dx * .45 - dy / l * bend, y0 + dy * .45 + dx / l * bend, w], [x1, y1, .4]], o);
};
/* 懸空的光點不能用 dot（外框是死黑），要用自己帶顏色的小球 */
const mote = (s, x, y, r, c, edge) => s.ell(x, y, r, r, { m: [c, c, c, c, c, edge], glow: 1 });
const flatc = c => [c, c, c, c, c, c];

/* 咕咕鳥：挺胸的梨形、三片葉冠、上翹的尾羽、收在身側的三層翅膀 */
HM_A2.coo = () => {
  const s = sprite(96, 80), F = TEX.fur(.45);
  const body = ['#f4ffc0', '#c2e670', '#85bf4c', '#4f9048', '#2f6046', '#1c3b39'], orange = 'orange';
  leaf(s, 66, 50, 86, 30, 5.5, { m: 'leaf', bias: -.12 }, -3); leaf(s, 68, 54, 89, 42, 5.5, { m: body, bias: -.14 }, -2); leaf(s, 66, 58, 85, 54, 5, { m: 'leaf', bias: -.2 }, -1);
  leaf(s, 30, 46, 17, 60, 5, { m: body, bias: -.26 }, 3);
  s.tube([[38, 63, 2.6], [37, 72, 2]], { m: orange, bias: -.25 }); [[31, 75], [36, 76]].forEach(([x, y]) => s.tube([[37, 73, 1.8], [x, y, .8]], { m: orange, bias: -.25 }));
  s.ell(52, 52, 21, 17, { m: body, tex: F, id: 'b', rot: -8 }); s.ell(42, 37, 17, 17, { m: body, tex: F, id: 'b' });
  s.tube([[40, 40, 14], [49, 52, 14]], { m: body, tex: F, id: 'b' });
  // 肚子上緣用一排小羽尖接到綠毛
  s.ell(39, 57, 14, 11.5, { m: 'bone', id: 'belly', bias: .04, rot: 12 });
  for (let i = 0; i < 6; i++) leaf(s, 27 + i * 4.6, 46 + Math.abs(i - 2) * .8, 26 + i * 4.8, 52 + (i % 2) * 2, 2.6, { m: 'bone', id: 'belly', bias: .08 });
  [[34, 56], [41, 59], [48, 55], [37, 63], [45, 64]].forEach(([x, y]) => s.tube([[x - 2, y, .8], [x, y + 1.8, .8], [x + 2, y, .8]], { m: 'bone', id: 'belly', bias: -.22 }));
  leaf(s, 52, 26, 61, 31, 3, { m: body, id: 'b' }); leaf(s, 55, 33, 65, 39, 3, { m: body, id: 'b' });
  // 翅膀：飛羽 → 次級 → 肩覆羽，一層壓一層
  [[60, 62, 80, 62], [57, 57, 79, 55], [54, 52, 76, 49]].forEach(([a, b, c, d]) => leaf(s, a - 6, b, c, d + 3, 4.6, { m: 'leaf' }, -2));
  [[50, 58, 69, 62], [49, 52, 68, 54], [50, 47, 66, 47]].forEach(([a, b, c, d]) => leaf(s, a, b, c, d, 4.2, { m: body, bias: -.1 }, -1.5));
  s.ell(53, 48, 9, 8, { m: body, tex: F, rot: 25, bias: .02 });
  [[48, 52, 58, 58], [53, 50, 62, 54], [55, 45, 63, 47]].forEach(([a, b, c, d]) => leaf(s, a, b, c, d, 2.6, { m: body, bias: .06 }));
  s.tube([[52, 66, 3.2], [50, 73, 2.4]], { m: orange }); [[42, 75], [47, 76.5], [55, 75.5]].forEach(([x, y]) => s.tube([[50, 73, 2.1], [x, y, .9]], { m: orange, id: 'ft' }));
  s.tube([[42, 22, 2], [43, 16, 1.4]], { m: 'leaf' });
  leaf(s, 43, 18, 29, 8, 4.6, { m: 'green', id: 'l1' }, 3); leaf(s, 43, 18, 62, 9, 4.8, { m: 'green', id: 'l2', bias: -.08 }, -3); leaf(s, 43, 19, 46, 2, 5, { m: 'green', id: 'l3', bias: .06 }, -2);
  [[43, 17, 32, 10], [44, 17, 58, 11], [43, 17, 46, 5]].forEach(([a, b, c, d]) => s.tube([[a, b, .6], [c, d, .5]], { m: 'leaf', id: 'vein' }));
  // 嘴
  s.poly([[30, 39], [19, 41], [27, 45], [32, 43]], { m: orange, bias: -.16, bevel: 3 });
  s.poly([[32, 32], [24, 33], [14, 39], [17, 41.5], [31, 40], [34, 36]], { m: orange, bevel: 4, bias: .08, spec: .6, id: 'beak' });
  s.tube([[17, 41, .5], [30, 40, .7]], { m: flatc('#833329') });
  s.dots([[23, 35], [24, 35]], '#833329');
  // 眼睛
  const eye = (x, y, rx, ry) => { s.ell(x, y, rx + 1, ry + 1, { m: 'leaf', bias: -.3 }); s.ell(x, y, rx, ry, { m: 'white', flat: .6, bias: .2 }); s.ell(x - .8, y + .5, rx * .62, ry * .72, { m: 'ink', bias: -.35 }); };
  eye(39, 30, 4.8, 5.6); eye(25.5, 29, 2.4, 4.4);
  s.dots([[36, 28], [37, 28], [36, 29], [25, 27]], '#ffffff'); s.dots([[39, 33]], '#9fb4e8');
  s.tube([[32, 24, 1], [38, 22.5, 1.7], [46, 21, .9]], { m: 'leaf', bias: -.12, id: 'brow' });
  s.tube([[23, 24.5, .9], [28, 23.5, .9]], { m: 'leaf', bias: -.12, id: 'brow' });
  s.ell(45, 39, 3.2, 1.8, { m: 'pink', flat: .7, bias: .05 });
  return s;
};

/* 泡泡蛙：蹲姿、頭頂凸眼、鼓出輪廓的喉囊、Z 形後腿 */
HM_A2.frog = () => {
  const s = sprite(96, 80), skin = 'blue', belly = ['#ffffff', '#e2f7ff', '#b6def0', '#80abd0', '#52709f', '#323f6c'];
  const wet = (u, v, x, y) => noise(x * .18, y * .22) > .66 ? .5 : 0;
  const pad = (x, y, m, b = 0) => s.ell(x, y, 2.6, 2, { m, bias: b, spec: .7, id: 'pad' + x });
  const toes = (x, y, list, m, b) => list.forEach(([a, c]) => { s.tube([[x, y, 2.2], [a, c, 1.1]], { m, bias: b, id: 't' }); pad(a, c, m, b); });
  s.ell(75, 56, 9, 10, { m: skin, bias: -.28 }); toes(77, 67, [[89, 70], [86, 73]], skin, -.28);
  toes(24, 68, [[13, 71], [17, 73]], skin, -.28); s.tube([[32, 56, 4.5], [24, 70, 2.8]], { m: skin, bias: -.28 });
  s.ell(59, 52, 22, 15, { m: skin, tex: wet, rot: 20, id: 'b', spec: .55 }); s.ell(42, 43, 19, 13.5, { m: skin, tex: wet, id: 'b', spec: .55 });
  s.ell(51, 62, 16, 7, { m: belly, rot: 8, id: 'belly' });
  s.ell(52, 28, 8, 8, { m: skin, bias: -.12, id: 'b2' });
  s.ell(32, 30, 10, 9.5, { m: skin, id: 'b', spec: .6 });
  [[58, 40, 4.5, 3], [69, 46, 3.5, 2.6], [50, 37, 2.6, 2], [63, 51, 2.4, 1.8], [75, 53, 2, 1.6]].forEach(([x, y, a, b]) => s.ell(x, y, a, b, { m: 'blue', flat: .5, bias: -.3, rot: 20, id: 'b' }));
  // 喉囊：薄而亮，凸到嘴巴外面
  s.ell(29, 58, 15, 11.5, { m: ['#ffffff', '#f2feff', '#c4ecf6', '#8cc4e0', '#5c8cbc', '#3a5890'], spec: .75, id: 'sac', bias: .08 });
  [[20, 61, 26, 67, 34, 68], [27, 55, 33, 62, 40, 62], [17, 56, 19, 61, 22, 63]].forEach(([a, b, c, d, e, f]) => s.tube([[a, b, .6], [c, d, .7], [e, f, .5]], { m: belly, id: 'sac', bias: -.2 }));
  s.tube([[21, 42, .5], [25, 45.5, .9], [33, 47, 1], [42, 45.5, .9], [47, 42.5, .8], [47.5, 40, .4]], { m: flatc('#1d2c59'), id: 'mouth' });
  s.dots([[25, 39], [26, 39], [31, 39]], '#1d2c59');
  const eye = (x, y, r) => {
    s.ell(x, y, r, r, { m: 'gold', glow: .35, id: 'e' + x }); s.ell(x - 1, y + .3, r * .55, r * .72, { m: 'ink', flat: 1, bias: -.5 });
    s.dots([[x - 3, y - 3], [x - 2, y - 3], [x - 3, y - 2], [x + 1, y + 2]], '#ffffff');
    s.tube([[x - r - 1, y - r * .45, 1.2], [x, y - r - .6, 2], [x + r + 1, y - r * .35, 1.2]], { m: skin, id: 'lid' + x, spec: .6 });
  };
  eye(52.5, 29, 5.6); eye(30.5, 31, 6.8);
  s.ell(41, 42, 3.4, 1.8, { m: 'pink', flat: .7 });
  s.tube([[47, 54, 6], [50, 63, 4], [44, 71, 3]], { m: skin, spec: .5, id: 'arm' }); toes(44, 70, [[35, 73], [41, 74], [49, 73.5]], skin, 0);
  // 近側後腿：大腿往前上折、小腿往後、腳掌再往前，疊成 Z
  s.tube([[75, 58, 8], [68, 52, 8], [59, 62, 5.5]], { m: skin, spec: .55, id: 'thigh' });
  s.tube([[60, 63, 4.5], [72, 67, 4], [79, 70, 3]], { m: skin, id: 'shin', bias: -.06 });
  toes(78, 71, [[63, 73.5], [69, 74], [86, 73.5]], skin, 0); s.tube([[78, 70, 3], [69, 73, 2]], { m: skin, id: 't' });
  [[69, 55, 3.4, 2.4], [63, 59, 1.8, 1.4]].forEach(([x, y, a, b]) => s.ell(x, y, a, b, { m: skin, flat: .5, bias: -.28, id: 'thigh' }));
  // 泡泡只有圈，中間透空
  const bubble = (cx, cy, r) => {
    const c = ['#f0fdff', '#f0fdff', '#bfeaff', '#86c4f0', '#86c4f0', '#86c4f0'];
    s.part(cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= r && d > r - 1.25 ? { n: [0, 0, 1], u: 0, v: 0 } : null; }, { m: c, glow: .9, id: 'bub' + cx });
    s.dots([[cx - r * .5, cy - r * .2], [cx - r * .45, cy - r * .5], [cx - r * .15, cy - r * .55]], '#ffffff');
    if (r > 4) s.dot(cx + r * .4, cy + r * .4, '#e7c8ff');
  };
  bubble(11, 24, 7); bubble(19, 9, 4); bubble(75, 22, 6); bubble(85, 36, 3.5); bubble(65, 10, 3);
  return s;
};

/* 跳跳菇：歪戴的厚傘帽、放射傘褶、彎著像要起跳的菇柄 */
HM_A2.shroom = () => {
  const s = sprite(96, 80), stem = 'bone';
  s.ell(61, 70, 7, 4.6, { m: stem, bias: -.24, id: 'fr' });
  s.tube([[51, 40, 10], [50, 52, 10.5], [48, 60, 13]], { m: stem, id: 'st' }); s.ell(48, 60, 15, 11.5, { m: stem, id: 'st' });
  s.ell(37, 71, 7.5, 4.6, { m: stem, bias: -.08, id: 'fl' });
  s.tube([[37, 58, 3.2], [29, 57, 2.4], [25, 52, 2]], { m: stem, id: 'hl', bias: -.08 }); s.ell(24.5, 50.5, 3.4, 3.4, { m: stem, id: 'hl' });
  s.tube([[60, 58, 3.2], [68, 61, 2.4], [72, 65, 2]], { m: stem, id: 'hr', bias: -.2 }); s.ell(73, 66, 3.2, 3.2, { m: stem, id: 'hr', bias: -.14 });
  s.tube([[40, 42, 2], [52, 46, 2.6], [64, 48, 2]], { m: 'cloth', id: 'skirt0' });
  for (let i = 0; i < 6; i++) leaf(s, 41 + i * 4.6, 42 + i * 1.2, 39 + i * 5.6, 48 + i * 1.3 + (i % 2) * 2.5, 3.2, { m: 'cloth', id: 'skirt' + (i % 2), bias: -.05 });
  const gx = 49, gy = 37;
  s.ell(gx, gy, 35, 9.5, { m: 'pink', flat: .75, bias: -.34, rot: 9, id: 'gill', tex: (u, v) => Math.sin(Math.atan2(v + .55, u) * 15) > .35 ? 1.5 : -.8 });
  // 傘帽自己算法線才有圓頂的體積
  const a = 9 * Math.PI / 180, ca = Math.cos(a), sa = Math.sin(a);
  const local = (x, y) => [(x - gx) * ca + (y - gy) * sa, -(x - gx) * sa + (y - gy) * ca];
  const unlocal = (u, v) => [gx + u * ca - v * sa, gy + u * sa + v * ca];
  s.part(8, 0, 92, 52, (x, y) => {
    const [dx, dy] = local(x, y), u = dx / 37; if (Math.abs(u) > 1) return null;
    const top = -30 * Math.sqrt(1 - Math.abs(u) ** 2.3), bot = 3.5 * Math.sqrt(1 - u * u) - 2; if (dy < top || dy > bot) return null;
    const v = (dy - bot) / (bot - top + 1e-6), nz = Math.sqrt(Math.max(0, 1 - u * u * .85 - v * v * .6));
    return { n: [u * ca * .95, v * .75 + u * sa + .12, nz], u, v };
  }, { m: 'red', id: 'cap', spec: .45, tex: (u, v, x, y) => noise(x * .3, y * .3) > .7 ? .35 : 0 });
  const rim = []; for (let i = -5; i <= 5; i++) { const u = i / 5.15, [x, y] = unlocal(u * 37, 3.5 * Math.sqrt(1 - u * u) - 2); rim.push([x, y, 2.3 - Math.abs(u) * .9]); }
  s.tube(rim, { m: ['#ffe0c4', '#ff9a72', '#e8503f', '#c43a40', '#8a2440', '#5a1834'], id: 'rim' });
  // 亮斑越靠邊越扁，貼著弧面
  [[-4, -22, 8, 5.5, 0], [-24, -12, 4, 6, 25], [18, -17, 6.5, 4.5, 30], [30, -5, 2.6, 4, 40], [-31, -2, 1.8, 2.6, 30], [6, -9, 3, 2.4, 0], [-13, -7, 2.2, 1.8, 0]].forEach(([u, v, rx, ry, r]) => {
    const [x, y] = unlocal(u, v); s.ell(x, y, rx, ry, { m: ['#ffffff', '#fffbe4', '#ffe9b8', '#e0b088', '#b4706c', '#7c3c50'], rot: r + 9, flat: .35, glow: .25, id: 'spot' + u });
  });
  const eye = (x, y) => { s.ell(x, y, 3, 4.2, { m: 'ink', flat: 1, bias: -.45 }); s.dots([[x - 1.5, y - 2.5], [x - .5, y - 2.5], [x - 1.5, y - 1.5], [x + .5, y + 1.5]], '#ffffff'); };
  eye(42, 52); eye(54, 54);
  s.ell(47.5, 60, 3, 2.6, { m: ['#d85a5a', '#b03048', '#7c1c3c', '#56142e', '#3a0c22', '#2a0818'], flat: 1 });
  s.poly([[44, 57], [52, 58], [51, 59.5], [45, 59]], { m: stem, bias: -.04, id: 'st' });
  s.ell(36.5, 58, 3, 1.8, { m: 'pink', flat: .7 }); s.ell(59, 61, 3, 1.8, { m: 'pink', flat: .7 });
  [[9, 16, 2.2], [15, 27, 1.2], [6, 55, 1.6], [14, 64, 1], [84, 14, 1.8], [90, 27, 1.1], [83, 50, 2], [89, 62, 1.2], [23, 4, 1.2]].forEach(([x, y, r], i) => {
    const c = i % 2 ? ['#f0dcff', '#9f63d6'] : ['#eaffc0', '#6ab04a']; mote(s, x, y, r, c[0], c[1]);
  });
  return s;
};

/* 影爪貓：低頭弓背的剪影、散成煙的長尾、發光的爪 */
HM_A2.cat = () => {
  const s = sprite(96, 80), fur = ['#e2ceff', '#a888e6', '#7454b4', '#503686', '#352260', '#211440'], F = null;
  const flame = ['#f0e0ff', '#c896ff', '#9a5ce0', '#6a34a8', '#4a2080', '#3a1868'];
  const claw = (x, y) => s.tube([[x, y, .8], [x - 1.4, y + .3, .6], [x - 2, y + 1.6, .35]], { m: ['#e8ffff', '#8ef4ff', '#8ef4ff', '#44b8e0', '#44b8e0', '#2a6aa8'], glow: 1 });
  const paw = (x, y, b = 0) => { s.ell(x, y, 4.6, 2.8, { m: fur, bias: b, id: 'p' + x }); [-3, .5].forEach(d => claw(x + d, y + .8)); };
  s.tube([[72, 44, 6], [83, 40, 4.6], [88, 28, 4], [83, 18, 3.6], [74, 16, 2.6]], { m: fur, tex: F, id: 'tail' });
  [[83, 18, 66, 14, 3.2], [82, 17, 70, 5, 3], [86, 21, 85, 5, 2.6], [76, 17, 67, 23, 2]].forEach(([a, b, c, d, w], i) => leaf(s, a, b, c, d, w, { m: flame, glow: .55, id: 'wisp' }, i % 2 ? 2.5 : -2.5));
  [[62, 9, 1.4], [91, 9, 1.1], [63, 28, 1]].forEach(([x, y, r]) => mote(s, x, y, r, '#c896ff', '#6a34a8'));
  s.tube([[68, 46, 5], [77, 58, 3], [73, 65, 2.2], [72, 71, 2]], { m: fur, bias: -.3 }); paw(70, 72.5, -.3);
  s.tube([[43, 45, 4.5], [39, 57, 2.6], [30, 68, 2.2]], { m: fur, bias: -.3 }); paw(28, 70, -.3);
  s.poly([[36, 36], [45, 21], [45, 40]], { m: fur, bias: -.2 });
  // 背用一條粗細變化的管子拱起來
  s.tube([[36, 49, 8], [45, 40, 9], [56, 33, 9.5], [66, 37, 9], [72, 47, 9]], { m: fur, tex: F, id: 'b' });
  s.tube([[38, 52, 6], [48, 46, 4.5], [60, 43, 3], [68, 49, 4]], { m: fur, id: 'b', bias: -.1 });
  [[45, 33, 48, 22], [52, 27, 57, 17], [60, 27, 67, 19], [68, 32, 75, 26]].forEach(([a, b, c, d]) => leaf(s, a, b, c, d, 2.8, { m: flame, glow: .3, id: 'spine' }, -1.5));
  s.ell(70, 49, 8.5, 11.5, { m: fur, tex: F, rot: -22, id: 'haunch' });
  s.tube([[70, 55, 5], [64, 63, 3.4], [69, 68, 2.4], [65, 73, 2.3]], { m: fur, id: 'haunch' }); paw(62, 74);
  s.ell(43, 51, 7, 9, { m: fur, tex: F, rot: 30, id: 'sh' });
  s.tube([[43, 54, 5], [44, 64, 3.2], [37, 73, 2.6]], { m: fur, id: 'sh' }); paw(34, 74);
  for (let i = 0; i < 4; i++) leaf(s, 34 + i * 2.5, 52 + i, 31 + i * 3.4, 62 + (i % 2) * 2, 3, { m: fur, id: 'chest' + (i % 2), bias: .02 });
  s.ell(27, 47, 13, 11, { m: fur, tex: F, id: 'h' });
  [[34, 50, 44, 53], [33, 54, 40, 61], [19, 53, 13, 59]].forEach(([a, b, c, d]) => leaf(s, a, b, c, d, 3.6, { m: fur, id: 'h' }));
  s.poly([[14, 42], [10, 22], [25, 37]], { m: fur, id: 'earL', bevel: 3 }); s.poly([[28, 37], [43, 24], [39, 45]], { m: fur, id: 'earR', bevel: 3 });
  s.poly([[15, 38], [13, 28], [21, 36]], { m: flame, bias: -.05 }); s.poly([[31, 37], [40, 29], [37, 40]], { m: flame, bias: -.05 });
  s.ell(19, 52.5, 6.5, 3.6, { m: fur, bias: .24, id: 'muz' });
  const eye = (pts, px, py) => {
    s.poly(pts, { m: ['#fffce0', '#fff06a', '#ffd22a', '#f59a18', '#b85414', '#6a2a14'], glow: .75, bevel: 2 });
    s.dots([[px, py - 1], [px, py], [px, py + 1], [px, py + 2]], '#2a0c30'); s.dot(px - 2, py - 1, '#ffffff');
  };
  s.poly([[13, 43], [25, 44], [39, 40], [37, 51], [28, 52], [23, 48], [15, 50]], { m: fur, bias: -.34, flat: .8, id: 'h' });
  eye([[27, 46], [37, 42], [36, 47], [33, 50], [29, 49]], 32, 46); eye([[14, 45], [23, 47], [21, 50], [16, 49]], 18, 47);
  s.poly([[16, 52], [20, 52], [18, 54.5]], { m: 'pink', bevel: 1.5 });
  s.tube([[15.5, 54.5, .4], [18, 55.5, .5], [20.5, 54.5, .4]], { m: flatc('#211440') });
  s.dots([[16, 56], [20, 56]], '#fffdf0');
  [[13, 54, 4, 52], [25, 54, 35, 57]].forEach(([a, b, c, d]) => s.tube([[a, b, .4], [(a + c) / 2, (b + d) / 2 - 1, .4], [c, d, .3]], { m: fur, bias: .5, id: 'wh' }));
  return s;
};

/* 森光麒麟：昂首抬蹄的馬科比例、灰石色鱗身、金鬃金尾、發光獨角 */
HM_A2.qilin = () => {
  const s = sprite(96, 80), body = ['#ffffff', '#dcdde4', '#a9abba', '#777890', '#4e4e6c', '#302e4a'], gold = 'gold', belly = 'bone';
  const mane = (a, b, c, d, w, bend, o = {}) => {
    leaf(s, a, b, c, d, w, { m: gold, id: 'm' + c, ...o }, bend);
    const l = Math.hypot(c - a, d - b);
    s.tube([[a, b, .6], [(a + c) / 2 - (d - b) / l * bend, (b + d) / 2 + (c - a) / l * bend, .8], [c, d, .3]], { m: gold, id: 'm' + c, bias: .28, glow: .15 });
  };
  const hoof = (x, y, b = 0) => { s.poly([[x - 2.5, y - 3], [x + 2, y - 3], [x + 2.5, y + 2], [x - 4, y + 2]], { m: gold, bias: b, bevel: 2, spec: .7, id: 'hf' + x }); leaf(s, x, y - 5, x + 4.5, y - 2, 1.8, { m: gold, bias: b - .05, id: 'tuft' + x }); };
  // 腿：上臂粗 → 關節鼓 → 管骨細 → 球節鼓，四段才看得出是腳
  const leg = (pts, o) => { s.tube(pts, { m: body, straight: true, ...o }); const [kx, ky] = pts[1]; s.ell(kx, ky, pts[1][2] + .4, pts[1][2] + .4, { m: body, ...o }); const f = pts[2]; s.ell(f[0], f[1], f[2] + .5, f[2] + .3, { m: body, ...o }); };
  s.tube([[73, 42, 4.5], [81, 40, 5], [86, 46, 4], [89, 55, 2]], { m: 'gold', id: 'tbase', bias: -.14 });
  mane(73, 40, 93, 30, 4.5, -6, { bias: -.08 }); mane(74, 43, 91, 62, 5, -7); mane(73, 42, 92, 48, 3.4, -4, { bias: .05 });
  leg([[70, 46, 4.5], [79, 55, 2.2], [77, 67, 1.5], [78, 72, 1.4]], { bias: -.3, id: 'fl2' }); hoof(78, 72.5, -.25);
  leg([[50, 48, 4], [51, 60, 2], [49, 69, 1.4], [49, 72, 1.4]], { bias: -.3, id: 'ff2' }); hoof(49, 72.5, -.25);
  s.ell(66, 43, 11, 10, { m: body, id: 'b' }); s.tube([[65, 43, 9], [56, 45, 8], [48, 45, 10]], { m: body, id: 'b' });
  // 拱起的頸：上緣往後凸，才像馬
  s.tube([[48, 45, 9.5], [42, 35, 7], [39, 26, 5.4], [33, 22, 5]], { m: body, id: 'b' });
  s.tube([[52, 52, 2.4], [44, 52, 3], [38, 43, 2.6], [34, 32, 1.6], [31, 28, 1.2]], { m: belly, id: 'belly' });
  [[35, 34], [37.5, 40], [41, 46]].forEach(([x, y]) => s.tube([[x - 2.5, y + 1, .5], [x + 2, y - 1.5, .5]], { m: belly, id: 'belly', bias: -.3 }));
  // 鱗片只放肩、背、臀
  const scales = (cx, cy, rx, ry) => { let row = 0; for (let y = cy - ry; y <= cy + ry; y += 3.4, row++) for (let x = cx - rx + (row % 2) * 2.5; x <= cx + rx; x += 5) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) s.ell(x, y, 2.8, 2.5, { m: body, id: 'sc' + row + (Math.round(x) % 2), bias: -.02 + (cy - y) * .012, flat: .25 }); };
  scales(57, 41, 9, 6);
  s.ell(68, 44, 8.5, 10, { m: body, rot: -20, id: 'haunch' }); scales(69, 40, 6, 6);
  leg([[68, 49, 5.5], [61, 58, 2.8], [65, 68, 1.7], [61, 72, 1.6]], { id: 'haunch' }); hoof(60.5, 73.5);
  s.ell(48, 45, 6.5, 8, { m: body, rot: 30, id: 'sh' }); scales(49, 43, 4, 4);
  leg([[46, 48, 4.5], [34, 54, 2.5], [37, 64, 1.6], [39, 67, 1.5]], { id: 'sh' }); hoof(40, 68);
  [[50, 41], [56, 38], [68, 40]].forEach(([x, y]) => s.poly([[x, y - 3], [x + 3, y], [x, y + 3], [x - 3, y]], { m: 'gold', bevel: 2, spec: .7, glow: .25, id: 'gsc' + x }));
  // 鬃毛只長在頸背，不蓋到臉。先鋪一條連續的鬃底，毛束才不會一根根分開
  s.tube([[34, 16, 2], [40, 20, 4], [44, 28, 4.6], [46, 36, 4], [54, 39, 1.5]], { m: 'gold', id: 'mbase', bias: -.14 });
  mane(46, 31, 63, 36, 3.6, -4, { bias: -.06 }); mane(43, 25, 61, 24, 3.8, -5, { bias: .04 }); mane(40, 20, 55, 13, 3.6, -5); mane(36, 17, 46, 7, 2.8, -3, { bias: .06 });
  // 頭：大額、窄吻、小下巴
  leaf(s, 34, 18, 41, 9, 3, { m: body, id: 'earF', bias: -.04 }, 1.5); s.tube([[35, 16.5, .9], [39, 11.5, .4]], { m: 'pink', id: 'earF', bias: -.2 });
  s.ell(29, 23, 8.5, 8, { m: body, id: 'h' }); s.tube([[29, 24, 6.5], [21, 29, 4.6], [16, 32, 3.6]], { m: body, id: 'h', bias: .02 });
  s.tube([[31, 29.5, 2.4], [23, 33.5, 2], [17, 35, 1.4]], { m: belly, id: 'jaw' });
  s.tube([[13.5, 33.5, .4], [19, 33, .6], [22, 31.5, .4]], { m: flatc('#302e4a'), id: 'mo' });
  s.dots([[14, 30], [15, 30]], '#302e4a', 0);
  leaf(s, 27, 32, 29, 37, 1.3, { m: gold, id: 'beard' }, 1);
  // 眼睛：小、上眼線、一格高光
  s.tube([[23, 22.5, .7], [26.5, 20.5, 1.1], [31, 21, .7]], { m: flatc('#302e4a'), id: 'lash' });
  s.dots([[25, 23], [26, 23], [25, 24], [26, 24]], '#1f8a80', .8); s.dots([[27, 23], [27, 24], [28, 23]], '#8affd8'); s.dot(25, 23, '#ffffff');
  s.tube([[30, 17, .6], [34, 18, 1.2]], { m: gold, id: 'brow' });
  // 獨角往前上方指，跟鬃毛分開
  s.tube([[25, 17, 2.8], [19, 10, 2], [12, 2, .5]], { m: flatc('#f0b03a'), glow: 1, id: 'horn' });
  s.tube([[24, 15, 1.3], [19, 9.5, 1], [13, 3, .4]], { m: flatc('#fff8c8'), glow: 1, id: 'horn' });
  [[22, 13], [18.5, 9], [15.5, 5.5]].forEach(([x, y]) => s.tube([[x - 1.8, y + 1.4, .45], [x + 1.6, y - 1.2, .45]], { m: flatc('#d68a28'), glow: 1, id: 'horn' }));
  [[6, 9, 1.3], [17, 17, .9], [59, 4, 1.2], [81, 13, 1.6], [13, 63, 1.1], [86, 74, 1]].forEach(([x, y, r]) => mote(s, x, y, r, '#fff6c0', '#d69a30'));
  return s;
};

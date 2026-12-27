// HD-2D 魔物（咕咕鳥、泡泡蛙、跳跳菇、影爪貓、森光麒麟）：96×80，面向左。由 monsters-a.js 併進 HM_A；規範在 docs/ART-HD2D.md。
import { TEX, noise } from './core.js';
import { rig } from './rig.js';
import { G, shutEye, turn, frown } from './monsters-b-util.js';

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
HM_A2.coo = pose => {
  const s = rig(pose), open = pose?.open, shut = pose?.shut, F = TEX.fur(.45);
  const B = fn => G(s, 'body', fn), body = ['#f4ffc0', '#c2e670', '#85bf4c', '#4f9048', '#2f6046', '#1c3b39'], orange = 'orange';
  B(() => G(s, 'tail', () => {
  leaf(s, 66, 50, 86, 30, 5.5, { m: 'leaf', bias: -.12 }, -3); leaf(s, 68, 54, 89, 42, 5.5, { m: body, bias: -.14 }, -2); leaf(s, 66, 58, 85, 54, 5, { m: 'leaf', bias: -.2 }, -1);
  }));
  B(() => G(s, 'fwing', () => {
  leaf(s, 30, 46, 17, 60, 5, { m: body, bias: -.26 }, 3);
  }));
  s.tube([[38, 63, 2.6], [37, 72, 2]], { m: orange, bias: -.25, from: 'body' }); [[31, 75], [36, 76]].forEach(([x, y]) => s.tube([[37, 73, 1.8], [x, y, .8]], { m: orange, bias: -.25 }));
  B(() => {
  s.ell(52, 52, 21, 17, { m: body, tex: F, id: 'b', rot: -8 }); s.ell(42, 37, 17, 17, { m: body, tex: F, id: 'b' });
  s.tube([[40, 40, 14], [49, 52, 14]], { m: body, tex: F, id: 'b' });
  // 肚子上緣用一排小羽尖接到綠毛
  s.ell(39, 57, 14, 11.5, { m: 'bone', id: 'belly', bias: .04, rot: 12 });
  for (let i = 0; i < 6; i++) leaf(s, 27 + i * 4.6, 46 + Math.abs(i - 2) * .8, 26 + i * 4.8, 52 + (i % 2) * 2, 2.6, { m: 'bone', id: 'belly', bias: .08 });
  [[34, 56], [41, 59], [48, 55], [37, 63], [45, 64]].forEach(([x, y]) => s.tube([[x - 2, y, .8], [x, y + 1.8, .8], [x + 2, y, .8]], { m: 'bone', id: 'belly', bias: -.22 }));
  leaf(s, 52, 26, 61, 31, 3, { m: body, id: 'b' }); leaf(s, 55, 33, 65, 39, 3, { m: body, id: 'b' });
  });
  B(() => G(s, 'wing', () => {
  // 翅膀：飛羽 → 次級 → 肩覆羽，一層壓一層
  [[60, 62, 80, 62], [57, 57, 79, 55], [54, 52, 76, 49]].forEach(([a, b, c, d]) => leaf(s, a - 6, b, c, d + 3, 4.6, { m: 'leaf' }, -2));
  [[50, 58, 69, 62], [49, 52, 68, 54], [50, 47, 66, 47]].forEach(([a, b, c, d]) => leaf(s, a, b, c, d, 4.2, { m: body, bias: -.1 }, -1.5));
  s.ell(53, 48, 9, 8, { m: body, tex: F, rot: 25, bias: .02 });
  [[48, 52, 58, 58], [53, 50, 62, 54], [55, 45, 63, 47]].forEach(([a, b, c, d]) => leaf(s, a, b, c, d, 2.6, { m: body, bias: .06 }));
  }));
  s.tube([[52, 66, 3.2], [50, 73, 2.4]], { m: orange, from: 'body' }); [[42, 75], [47, 76.5], [55, 75.5]].forEach(([x, y]) => s.tube([[50, 73, 2.1], [x, y, .9]], { m: orange, id: 'ft' }));
  B(() => G(s, 'face', () => G(s, 'crest', () => {
  s.tube([[42, 22, 2], [43, 16, 1.4]], { m: 'leaf' });
  leaf(s, 43, 18, 29, 8, 4.6, { m: 'green', id: 'l1' }, 3); leaf(s, 43, 18, 62, 9, 4.8, { m: 'green', id: 'l2', bias: -.08 }, -3); leaf(s, 43, 19, 46, 2, 5, { m: 'green', id: 'l3', bias: .06 }, -2);
  [[43, 17, 32, 10], [44, 17, 58, 11], [43, 17, 46, 5]].forEach(([a, b, c, d]) => s.tube([[a, b, .6], [c, d, .5]], { m: 'leaf', id: 'vein' }));
  })));
  // 嘴
  B(() => G(s, 'face', () => {
  if (open) s.poly([[19, 40], [31, 38], turn(s, 'jaw', [31, 41]), turn(s, 'jaw', [20, 42])], { m: flatc('#8e1f34'), flat: 1, glow: 1, id: 'cavity' });
  G(s, 'jaw', () => s.poly([[30, 39], [19, 41], [27, 45], [32, 43]], { m: orange, bias: -.16, bevel: 3 }));
  s.poly([[32, 32], [24, 33], [14, 39], [17, 41.5], [31, 40], [34, 36]], { m: orange, bevel: 4, bias: .08, spec: .6, id: 'beak' });
  if (!open) s.tube([[17, 41, .5], [30, 40, .7]], { m: flatc('#833329') });
  s.dots([[23, 35], [24, 35]], '#833329');
  // 眼睛
  const eye = (x, y, rx, ry) => { s.ell(x, y, rx + 1, ry + 1, { m: 'leaf', bias: -.3 }); s.ell(x, y, rx, ry, { m: 'white', flat: .6, bias: .2 }); s.ell(x - .8, y + .5, rx * .62, ry * .72, { m: 'ink', bias: -.35 }); };
  if (shut) { shutEye(s, 39, 30, 4, '#1c3b39'); shutEye(s, 28, 30, 2, '#1c3b39'); }
  else {
    eye(39, 30, 4.8, 5.6); eye(28, 30, 1.8, 3.4);
    s.dots([[36, 28], [37, 28], [36, 29], [28, 29]], '#ffffff'); s.dots([[39, 33]], '#9fb4e8');
  }
  frown(s, [[33, 27, 45, 22], [26, 24, 31, 28]], '#14302a');
  s.tube([[32, 24, 1], [38, 22.5, 1.7], [46, 21, .9]], { m: 'leaf', bias: -.12, id: 'brow' });
  s.tube([[27, 25, .6], [31, 24, .8]], { m: 'leaf', bias: -.12, id: 'brow' });
  s.ell(45, 39, 3.2, 1.8, { m: 'pink', flat: .7, bias: .05 });
  }));
  return s;
};

/* 泡泡蛙：蹲姿、頭頂凸眼、鼓出輪廓的喉囊、Z 形後腿 */
HM_A2.frog = pose => {
  const s = rig(pose), open = pose?.open, shut = pose?.shut, B = fn => G(s, 'body', fn), puff = pose?.puff || 0, skin = 'blue', belly = ['#ffffff', '#e2f7ff', '#b6def0', '#80abd0', '#52709f', '#323f6c'];
  const wet = (u, v, x, y) => noise(x * .18, y * .22) > .66 ? .5 : 0;
  const pad = (x, y, m, b = 0) => s.ell(x, y, 2.6, 2, { m, bias: b, spec: .7, id: 'pad' + x });
  const toes = (x, y, list, m, b) => list.forEach(([a, c]) => { s.tube([[x, y, 2.2], [a, c, 1.1]], { m, bias: b, id: 't' }); pad(a, c, m, b); });
  s.ell(75, 56, 9, 10, { m: skin, bias: -.28 }); toes(77, 67, [[89, 70], [86, 73]], skin, -.28);
  toes(24, 68, [[13, 71], [17, 73]], skin, -.28); s.tube([[32, 56, 4.5], [24, 70, 2.8]], { m: skin, bias: -.28, from: 'body' });
  B(() => {
  s.ell(59, 52, 22, 15, { m: skin, tex: wet, rot: 20, id: 'b', spec: .55 }); s.ell(42, 43, 19, 13.5, { m: skin, tex: wet, id: 'b', spec: .55 });
  s.ell(51, 62, 16, 7, { m: belly, rot: 8, id: 'belly' });
  s.ell(52, 28, 8, 8, { m: skin, bias: -.12, id: 'b2' });
  s.ell(32, 30, 10, 9.5, { m: skin, id: 'b', spec: .6 });
  [[58, 40, 4.5, 3], [69, 46, 3.5, 2.6], [50, 37, 2.6, 2], [63, 51, 2.4, 1.8], [75, 53, 2, 1.6]].forEach(([x, y, a, b]) => s.ell(x, y, a, b, { m: 'blue', flat: .5, bias: -.3, rot: 20, id: 'b' }));
  });
  // 喉囊：薄而亮，凸到嘴巴外面
  B(() => G(s, 'sac', () => {
  s.ell(29, 58, 15 + puff, 11.5 + puff, { m: ['#ffffff', '#f2feff', '#c4ecf6', '#8cc4e0', '#5c8cbc', '#3a5890'], spec: .75, id: 'sac', bias: .08 });
  [[20, 61, 26, 67, 34, 68], [27, 55, 33, 62, 40, 62], [17, 56, 19, 61, 22, 63]].forEach(([a, b, c, d, e, f]) => s.tube([[a, b, .6], [c, d, .7], [e, f, .5]], { m: belly, id: 'sac', bias: -.2 }));
  if (!open) {
  s.tube([[21, 42, .5], [25, 45.5, .9], [33, 47, 1], [42, 45.5, .9], [47, 42.5, .8], [47.5, 40, .4]], { m: flatc('#1d2c59'), id: 'mouth' });
  s.dots([[25, 39], [26, 39], [31, 39]], '#1d2c59');
  } else {
    // 大嘴：平塗口腔加舌頭，上緣兩顆小牙，蛙也看得出在叫
    s.poly([[21, 42], [33, 44], [47, 41], [43, 50], [33, 54], [24, 49]], { m: flatc('#8e1f34'), flat: 1, glow: 1, id: 'mouth' });
    s.ell(33, 50, 6, 2.6, { m: flatc('#e8707c'), flat: 1, glow: 1, id: 'mouth' });
    s.dots([[25, 39], [26, 39], [31, 39]], '#1d2c59');
  }
  }));
  const eye = (x, y, r) => {
    s.ell(x, y, r, r, { m: 'gold', glow: .35, id: 'e' + x }); s.ell(x - 1, y + .3, r * .55, r * .72, { m: 'ink', flat: 1, bias: -.5 });
    s.dots([[x - 3, y - 3], [x - 2, y - 3], [x - 3, y - 2], [x + 1, y + 2]], '#ffffff');
    s.tube([[x - r - 1, y - r * .45, 1.2], [x, y - r - .6, 2], [x + r + 1, y - r * .35, 1.2]], { m: skin, id: 'lid' + x, spec: .6 });
  };
  B(() => G(s, 'eyes', () => {
  if (shut) [[52.5, 29, 5.6], [30.5, 31, 6.8]].forEach(([x, y, r]) => { s.ell(x, y, r, r, { m: skin, id: 'e' + x, spec: .6 }); shutEye(s, Math.round(x), Math.round(y), Math.round(r) - 1, '#1d2c59'); });
  else { eye(52.5, 29, 5.6); eye(30.5, 31, 6.8); }
  frown(s, [[23, 22, 37, 28], [47, 27, 58, 21]], '#16224a', 1.5);
  }));
  B(() => s.ell(41, 42, 3.4, 1.8, { m: 'pink', flat: .7 }));
  s.tube([[47, 54, 6], [50, 63, 4], [44, 71, 3]], { m: skin, spec: .5, id: 'arm', from: 'body' }); toes(44, 70, [[35, 73], [41, 74], [49, 73.5]], skin, 0);
  // 近側後腿：大腿往前上折、小腿往後、腳掌再往前，疊成 Z
  s.tube([[75, 58, 8], [68, 52, 8], [59, 62, 5.5]], { m: skin, spec: .55, id: 'thigh', from: 'body' });
  s.tube([[60, 63, 4.5], [72, 67, 4], [79, 70, 3]], { m: skin, id: 'shin', bias: -.06 });
  toes(78, 71, [[63, 73.5], [69, 74], [86, 73.5]], skin, 0); s.tube([[78, 70, 3], [69, 73, 2]], { m: skin, id: 't' });
  [[69, 55, 3.4, 2.4], [63, 59, 1.8, 1.4]].forEach(([x, y, a, b]) => s.ell(x, y, a, b, { m: skin, flat: .5, bias: -.28, id: 'thigh' }));
  // 泡泡只有圈，中間透空
  const bubble = (cx, cy, r) => {
    const c = ['#f0fdff', '#f0fdff', '#bfeaff', '#86c4f0', '#86c4f0', '#86c4f0'];
    s.part(cx - r - 1, cy - r - 1, cx + r + 1, cy + r + 1, (x, y) => { const d = Math.hypot(x - cx, y - cy); return d <= r && d > r - 1.25 ? { n: [0, 0, 1], u: 0, v: 0 } : null; }, { m: c, glow: .9, id: 'bub' + cx });
    // 透空處不能用 dot（外框會變近黑雜點），高光用自帶藍邊的短弧
    if (r > 4) s.tube([[cx - r * .5, cy - r * .1, .5], [cx - r * .4, cy - r * .45, .8], [cx - r * .1, cy - r * .55, .5]], { m: c, glow: 1, id: 'bub' + cx });
  };
  G(s, 'bub1', () => { bubble(11, 24, 7); bubble(85, 36, 3.5); bubble(65, 10, 3); });
  G(s, 'bub2', () => { bubble(19, 9, 4); bubble(75, 22, 6); });
  // 出手：舌頭彈出去
  if (pose?.tongue) B(() => { s.tube([[30, 48, 2.4], [18, 52, 1.8], [3, 50, 1.6]], { m: 'pink', id: 'tongue' }); s.ell(3, 50, 3, 2.6, { m: 'pink', id: 'tongue' }); });
  return s;
};

/* 跳跳菇：歪戴的厚傘帽、放射傘褶、彎著像要起跳的菇柄 */
HM_A2.shroom = pose => {
  const s = rig(pose), open = pose?.open, shut = pose?.shut, B = fn => G(s, 'body', fn), stem = ['#ffffff', '#fff6dc', '#f3e6c4', '#d6c496', '#9a8468', '#5c4a48'];
  s.ell(61, 70, 7, 4.6, { m: stem, bias: -.24, id: 'fr' });
  B(() => { s.tube([[51, 40, 10], [50, 52, 10.5], [48, 60, 13]], { m: stem, id: 'st' }); s.ell(48, 60, 15, 11.5, { m: stem, id: 'st' }); });
  s.ell(37, 71, 7.5, 4.6, { m: stem, bias: -.08, id: 'fl' });
  B(() => G(s, 'hl', () => {
  s.tube([[37, 58, 3.2], [29, 57, 2.4], [25, 52, 2]], { m: stem, id: 'hl', bias: -.08 }); s.ell(24.5, 50.5, 3.4, 3.4, { m: stem, id: 'hl' });
  }));
  B(() => G(s, 'hr', () => {
  s.tube([[60, 58, 3.2], [68, 61, 2.4], [72, 65, 2]], { m: stem, id: 'hr', bias: -.2 }); s.ell(73, 66, 3.2, 3.2, { m: stem, id: 'hr', bias: -.14 });
  }));
  const top = () => {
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
  };
  B(() => G(s, 'cap', top));
  const eye = (x, y) => { s.ell(x, y, 3, 4.2, { m: 'ink', flat: 1, bias: -.45 }); s.dots([[x - 1.5, y - 2.5], [x - .5, y - 2.5], [x - 1.5, y - 1.5], [x + .5, y + 1.5]], '#ffffff'); };
  B(() => G(s, 'face', () => {
  if (shut) { shutEye(s, 42, 53, 3, '#3a2030'); shutEye(s, 54, 55, 3, '#3a2030'); }
  else { eye(42, 52); eye(54, 54); }
  frown(s, [[38, 46, 46, 50], [50, 52, 58, 49]], '#3a2030');
  if (open) {
    // 上平下圓的大口、兩顆門牙、寬舌頭；做成正圓會像含著一顆櫻桃
    s.poly([[42, 59], [53, 60], [51, 65], [47.5, 67], [44, 65]], { m: flatc('#5a1024'), flat: 1, glow: 1, id: 'mouth' });
    s.dots([[44, 59], [45, 59], [44, 60], [45, 60], [49, 60], [50, 60], [49, 61], [50, 61]], '#fffdf0', 0);
    s.dots([[45, 64], [46, 64], [47, 64], [48, 64], [49, 64], [50, 64], [46, 65], [47, 65], [48, 65], [49, 65]], '#f08890', 0);
  }
  else s.ell(47.5, 60, 3, 2.6, { m: ['#d85a5a', '#b03048', '#7c1c3c', '#56142e', '#3a0c22', '#2a0818'], flat: 1 });
  if (!open) s.poly([[44, 57], [52, 58], [51, 59.5], [45, 59]], { m: stem, bias: -.04, id: 'st' });
  s.ell(36.5, 58, 3, 1.8, { m: 'pink', flat: .7 }); s.ell(59, 61, 3, 1.8, { m: 'pink', flat: .7 });
  }));
  G(s, 'motes', () => [[9, 16, 2.2], [6, 30, 1.2], [6, 55, 1.6], [14, 64, 1], [84, 14, 1.8], [90, 27, 1.1], [83, 50, 2], [89, 62, 1.2], [23, 4, 1.2]].forEach(([x, y, r], i) => {
    const c = i % 2 ? ['#f0dcff', '#9f63d6'] : ['#eaffc0', '#6ab04a']; mote(s, x, y, r, c[0], c[1]);
  }));
  return s;
};

/* 影爪貓：低頭弓背的剪影、散成煙的長尾、發光的爪 */
HM_A2.cat = pose => {
  const s = rig(pose), open = pose?.open, shut = pose?.shut, B = fn => G(s, 'body', fn), fur = ['#e2ceff', '#a888e6', '#7454b4', '#503686', '#352260', '#211440'], F = null;
  const flame = ['#f0e0ff', '#c896ff', '#9a5ce0', '#6a34a8', '#4a2080', '#3a1868'];
  const claw = (x, y) => s.tube([[x, y, .8], [x - 1.4, y + .3, .6], [x - 2, y + 1.6, .35]], { m: ['#e8ffff', '#8ef4ff', '#8ef4ff', '#44b8e0', '#44b8e0', '#2a6aa8'], glow: 1 });
  const paw = (x, y, b = 0) => { s.ell(x, y, 4.6, 2.8, { m: fur, bias: b, id: 'p' + x }); [-3, .5].forEach(d => claw(x + d, y + .8)); };
  B(() => G(s, 'tail', () => {
  s.tube([[72, 44, 6], [83, 40, 4.6], [88, 28, 4], [83, 18, 3.6], [74, 16, 2.6]], { m: fur, tex: F, id: 'tail' });
  [[83, 18, 66, 14, 3.2], [82, 17, 70, 5, 3], [86, 21, 85, 5, 2.6], [76, 17, 67, 23, 2]].forEach(([a, b, c, d, w], i) => leaf(s, a, b, c, d, w, { m: flame, glow: .55, id: 'wisp' }, i % 2 ? 2.5 : -2.5));
  [[62, 9, 1.4], [91, 9, 1.1], [63, 28, 1]].forEach(([x, y, r]) => mote(s, x, y, r, '#c896ff', '#6a34a8'));
  }));
  s.tube([[68, 46, 5], [77, 58, 3], [73, 65, 2.2], [72, 71, 2]], { m: fur, bias: -.3, from: 'body' }); paw(70, 72.5, -.3);
  s.tube([[43, 45, 4.5], [39, 57, 2.6], [30, 68, 2.2]], { m: fur, bias: -.3, from: 'body' }); paw(28, 70, -.3);
  B(() => G(s, 'head', () => s.poly([[36, 36], [45, 21], [45, 40]], { m: fur, bias: -.2 })));
  B(() => {
  // 背用一條粗細變化的管子拱起來
  s.tube([[36, 49, 8], [45, 40, 9], [56, 33, 9.5], [66, 37, 9], [72, 47, 9]], { m: fur, tex: F, id: 'b' });
  s.tube([[38, 52, 6], [48, 46, 4.5], [60, 43, 3], [68, 49, 4]], { m: fur, id: 'b', bias: -.1 });
  [[45, 33, 48, 22], [52, 27, 57, 17], [60, 27, 67, 19], [68, 32, 75, 26]].forEach(([a, b, c, d]) => leaf(s, a, b, c, d, 2.8, { m: flame, glow: .3, id: 'spine' }, -1.5));
  s.ell(70, 49, 8.5, 11.5, { m: fur, tex: F, rot: -22, id: 'haunch' });
  });
  s.tube([[70, 55, 5], [64, 63, 3.4], [69, 68, 2.4], [65, 73, 2.3]], { m: fur, id: 'haunch', from: 'body' }); paw(62, 74);
  B(() => s.ell(43, 51, 7, 9, { m: fur, tex: F, rot: 30, id: 'sh' }));
  G(s, 'paw', () => { s.tube([[43, 54, 5], [44, 64, 3.2], [37, 73, 2.6]], { m: fur, id: 'sh', from: 'body' }); paw(34, 74); });
  B(() => {
  for (let i = 0; i < 4; i++) leaf(s, 34 + i * 2.5, 52 + i, 31 + i * 3.4, 62 + (i % 2) * 2, 3, { m: fur, id: 'chest' + (i % 2), bias: .02 });
  G(s, 'head', () => {
  s.ell(28, 48, 14, 11.5, { m: fur, id: 'h' });
  [[34, 50, 44, 53], [33, 54, 40, 61]].forEach(([a, b, c, d]) => leaf(s, a, b, c, d, 3.6, { m: fur, id: 'h' }));
  s.poly([[14, 42], [10, 22], [25, 37]], { m: fur, id: 'earL', bevel: 3 }); s.poly([[28, 37], [43, 24], [39, 45]], { m: fur, id: 'earR', bevel: 3 });
  s.poly([[15, 38], [13, 28], [21, 36]], { m: flame, bias: -.05 }); s.poly([[31, 37], [40, 29], [37, 40]], { m: flame, bias: -.05 });
  // 臉頰留白：只有兩顆一樣大的眼睛和一個小鼻口
  const eye = (cx, cy, dir) => {
    s.poly([[-5, -1], [-1, -3], [5 , -3.5], [4, 1], [1, 3], [-3, 2.5]].map(([x, y]) => [cx + x * dir, cy + y]), { m: ['#fffce0', '#fff06a', '#ffd22a', '#f59a18', '#b85414', '#6a2a14'], glow: .75, bevel: 2 });
    s.dots([[cx, cy - 2], [cx, cy - 1], [cx, cy], [cx, cy + 1]], '#2a0c30'); s.dot(cx - 2, cy - 1, '#ffffff');
  };
  // 額頭墊亮，兩邊眉線才都看得到
  s.ell(28, 43.5, 11, 4.5, { m: fur, flat: .5, bias: .08, id: 'h' });
  if (shut) { shutEye(s, 34, 47, 4, '#100830'); shutEye(s, 22, 47, 4, '#100830'); }
  else { eye(34, 47, 1); eye(22, 47, -1); }
  s.dots([[37, 42], [36, 43], [35, 43], [34, 43], [33, 44], [32, 44], [31, 45], [19, 42], [20, 43], [21, 43], [22, 43], [23, 44], [24, 44], [25, 45]], '#100830', 1);
  s.ell(27.5, 54.5, 5, 3.4, { m: ['#ffffff', '#e8dcff', '#c4a8f4', '#a888e6', '#7454b4', '#503686'], flat: .8, bias: .12, id: 'muz' });
  s.dots([[27, 53], [28, 53]], '#f38ba8', .9);
  if (!open) s.dots([[27, 55], [28, 55], [26, 56], [25, 56], [29, 56], [30, 56]], '#2a0c30', 1);
  else {
    // 正臉的貓：嘴往下開，上下各兩顆尖牙
    s.poly([[22, 56], [33, 56], [31, 62], [27.5, 64], [24, 62]], { m: flatc('#8e1f34'), flat: 1, glow: 1, id: 'mouth' });
    s.dots([[23, 56], [23, 57], [24, 56], [31, 56], [32, 56], [32, 57], [25, 62], [30, 62], [25, 61], [30, 61]], '#fffdf0', 0);
    s.dots([[27, 61], [28, 61], [27, 62], [28, 62]], '#e8707c', 0);
  }
  });
  });
  return s;
};

/* 森光麒麟：昂首抬蹄的馬科比例、灰石色鱗身、金鬃金尾、發光獨角 */
HM_A2.qilin = pose => {
  const s = rig(pose), open = pose?.open, shut = pose?.shut, B = fn => G(s, 'body', fn), body = ['#ffffff', '#dcdde4', '#a9abba', '#777890', '#4e4e6c', '#302e4a'], gold = 'gold', belly = 'bone';
  const hoof = (x, y, b = 0) => s.poly([[x - 1.8, y - 2], [x + 1.8, y - 2], [x + 2, y + 2], [x - 3, y + 2]], { m: gold, bias: b, bevel: 1.5, spec: .6, id: 'hf' + x });
  // 馬腿是一條連續的管：上粗下細，只在膝與球節微微鼓一點
  const leg = (pts, o) => s.tube(pts, { m: body, straight: true, ...o });
  /* 鬃與尾是一整片往後飄的大塊，裡面用幾道亮絲表示流向 */
  const sheet = (pts, id, o = {}) => s.poly(pts, { m: gold, bevel: 4, id, ...o });
  const strand = (pts, id, o = {}) => s.tube(pts, { m: gold, id, bias: .24, glow: .15, ...o });
  B(() => G(s, 'tail', () => {
  [[72, 40, 94, 28, 6, -6], [73, 42, 94, 49, 6.5, -6], [73, 43, 87, 66, 5.5, -5]].forEach(([a, c, d, e, w, bd]) => leaf(s, a, c, d, e, w, { m: gold, id: 'tail' }, bd));
  strand([[75, 40, .5], [83, 36, 1.3], [91, 29, .3]], 'tail'); strand([[76, 43, .5], [86, 44, 1.3], [92, 49, .3]], 'tail'); strand([[76, 45, .5], [84, 52, 1.1], [87, 63, .3]], 'tail');
  }));
  leg([[69, 45, 4.5], [76, 55, 3], [78, 58, 2.4], [76, 66, 1.8], [77, 69, 2.2], [78, 72, 1.7]], { bias: -.3, id: 'fl2', from: 'body' }); hoof(78, 73, -.25);
  leg([[51, 47, 4.5], [50, 56, 2.8], [50, 61, 2.3], [49, 67, 1.8], [49, 69, 2.2], [48.5, 72, 1.7]], { bias: -.3, id: 'ff2', from: 'body' }); hoof(48.5, 73, -.25);
  B(() => {
  s.ell(66, 43, 11, 10, { m: body, id: 'b' }); s.tube([[65, 43, 9], [56, 45, 8], [48, 45, 10]], { m: body, id: 'b' });

  // 拱起的頸：上緣往後凸，才像馬
  s.tube([[48, 45, 9.5], [42, 35, 7], [39, 26, 5.4], [33, 22, 5]], { m: body, id: 'b', to: 'head' });
  s.tube([[52, 52, 2.4], [44, 52, 3], [38, 43, 2.6], [34, 32, 1.6], [31, 28, 1.2]], { m: belly, id: 'belly', to: 'head' });
  // 頸紋跟著脖子彎：越靠頭跟得越多
  [[35, 34, .8], [37.5, 40, .55], [41, 46, .3]].forEach(([x, y, k]) => G(s, 'head', () => s.tube([[x - 2.5, y + 1, .5], [x + 2, y - 1.5, .5]], { m: belly, id: 'belly', bias: -.3 }), k));
  });
  leg([[68, 45, 7], [65, 54, 4.2], [63, 59, 2.8], [65, 66, 1.9], [65, 69, 2.3], [62, 72, 1.8]], { id: 'haunch', from: 'body' }); B(() => s.ell(68, 45, 8, 9.5, { m: body, rot: -20, id: 'haunch' })); hoof(61.5, 73);
  B(() => {
  G(s, 'paw', () => { leg([[49, 46, 6], [42, 52, 3.8], [36, 55, 2.8], [37, 62, 1.9], [38, 64, 2.3], [39.5, 67, 1.8]], { id: 'sh' }); hoof(40, 68); });
  s.ell(49, 46, 6.5, 7.5, { m: body, rot: 30, id: 'sh' });
  [[69, 37]].forEach(([x, y]) => s.poly([[x, y - 3], [x + 3, y], [x, y + 3], [x - 3, y]], { m: 'gold', bevel: 2, spec: .7, glow: .25, id: 'gsc' + x }));
  // 少量鱗片：臀上兩排整齊的小弧
  [[64, 42], [69, 42], [74, 42], [66.5, 46], [71.5, 46]].forEach(([x, y]) => s.tube([[x - 2, y, .5], [x, y + 1.6, .6], [x + 2, y, .5]], { m: body, id: 'haunch', bias: -.42 }));
  });
  // 鬃毛只長在頸背，不蓋到臉
  // 幾束胖長鬃共用一個 id：併成一整片、邊緣是往後飄的長弧，不是蝠翼也不是一根根分開
  [[34, 17, 58, 8, 5.5, -4], [37, 21, 68, 19, 7, -5], [40, 26, 66, 31, 6.5, -4], [42, 30, 60, 41, 4.5, -2]].forEach(([a, c, d, e, w, bd]) => leaf(s, a, c, d, e, w, { m: gold, id: 'mane', from: 'head', to: 'body' }, bd));
  strand([[36, 16, .5], [45, 12, 1.3], [56, 8, .3]], 'mane', { from: 'head', to: 'body' }); strand([[39, 20, .5], [52, 18, 1.5], [66, 19, .3]], 'mane', { from: 'head', to: 'body' }); strand([[41, 26, .5], [52, 28, 1.5], [64, 31, .3]], 'mane', { from: 'head', to: 'body' }); strand([[43, 32, .5], [50, 37, 1.1], [58, 40, .3]], 'mane', { from: 'head', to: 'body' });
  G(s, 'head', () => {
  // 頭：大額、窄吻、小下巴
  if (open) s.poly([[15, 33], [28, 30], ...[[28, 30], [22, 33], [17, 35]].map(p => turn(s, 'jaw', p))], { m: flatc('#8e1f34'), flat: 1, glow: 1, id: 'cavity' });
  leaf(s, 34, 18, 41, 9, 3, { m: body, id: 'earF', bias: -.04 }, 1.5); s.tube([[35, 16.5, .9], [39, 11.5, .4]], { m: 'pink', id: 'earF', bias: -.2 });
  s.ell(29, 23, 8.5, 8, { m: body, id: 'h' }); s.tube([[29, 24, 6.5], [21, 29, 4.6], [16, 32, 3.6]], { m: body, id: 'h', bias: .02 });
  G(s, 'jaw', () => {
    s.tube([[31, 29.5, 2.4], [23, 33.5, 2], [17, 35, 1.4]], { m: belly, id: 'jaw' });
    if (open) s.dots([[18, 33], [18, 32], [22, 32], [22, 31]], '#ffffff', 0);
  });
  if (!open) s.tube([[13.5, 33.5, .4], [19, 33, .6], [22, 31.5, .4]], { m: flatc('#302e4a'), id: 'mo' });
  else s.dots([[16, 34], [16, 35], [21, 33], [21, 34]], '#ffffff', 0);
  s.dots([[14, 30], [15, 30]], '#302e4a', 0);
  leaf(s, 27, 32, 29, 37, 1.3, { m: gold, id: 'beard' }, 1);

  // 眼睛：圓而大、上眼線柔和下彎，兩格高光
  if (shut) shutEye(s, 27, 22, 3, '#302e4a');
  else {
  s.dots([[24, 22], [25, 21], [26, 20], [27, 20], [28, 20], [29, 21], [30, 22], [31, 21]], '#302e4a', 0);
  s.dots([[25, 22], [25, 23], [26, 24], [27, 24], [28, 24], [29, 23], [29, 22]], '#34d0b0', .8);
  s.dots([[27, 22], [28, 22], [27, 23], [28, 23], [28, 21], [27, 21]], '#10303a'); s.dots([[26, 21], [26, 22]], '#ffffff'); s.dots([[26, 23]], '#8affd8');
  }
  s.tube([[30, 17, .6], [34, 18, 1.2]], { m: gold, id: 'brow' });
  // 獨角往前上方指，跟鬃毛分開
  s.tube([[25, 17, 2.8], [19, 10, 2], [12, 2, .5]], { m: flatc('#f0b03a'), glow: 1, id: 'horn' });
  s.tube([[24, 15, 1.3], [19, 9.5, 1], [13, 3, .4]], { m: flatc('#fff8c8'), glow: 1, id: 'horn' });
  [[22, 13], [18.5, 9], [15.5, 5.5]].forEach(([x, y]) => s.tube([[x - 1.8, y + 1.4, .45], [x + 1.6, y - 1.2, .45]], { m: flatc('#d68a28'), glow: 1, id: 'horn' }));
  });
  G(s, 'motes', () => [[6, 9, 1.3], [17, 17, .9], [66, 6, 1.2], [81, 13, 1.6], [13, 63, 1.1], [86, 74, 1]].forEach(([x, y, r]) => mote(s, x, y, r, '#fff6c0', '#d69a30')));
  return s;
};

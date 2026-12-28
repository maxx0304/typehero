// 武器：正面立繪、背面戰鬥、每個動作格都用這一支，前後才會是同一把。(x,y)＝握把位置，a＝武器朝向（度，-90 朝上）。
import { skinOf, PAL } from './hero-weapon-skin.js';

const local = (x, y, a, z = 1) => { const c = Math.cos(a * Math.PI / 180), n = Math.sin(a * Math.PI / 180); return (f, side = 0) => [x + (c * f - n * side) * z, y + (n * f + c * side) * z]; };
const T = (s, P, pts, o) => s.tube(pts.map(([f, side, r]) => [...P(f, side), r]), o);
const poly = (s, P, pts, o) => s.poly(pts.map(([f, side]) => P(f, side)), o);
const E = (s, P, f, side, rx, ry, o) => s.ell(...P(f, side), rx, ry, o);
const flat = (m, id, bias = 0) => ({ m, id, bias, flat: 1 });
const flame = (s, P, f, side, len, w) => T(s, P, [[f, side, w], [f + len * .55, side - w * .5, w * .6], [f + len, side + w * .1, .35]], { m: PAL.FIRE, glow: .9, id: 'fl' + f + '_' + side });

/* 杖頭一律以 f=30 為中心，攻擊光點才對得到 */
const HEAD = {
  orb(s, P, k) {
    [-1, 1].forEach(j => T(s, P, [[22, 0, 1.6], [26, j * 6.5, 1.6], [33, j * 6, 1], [36, j * 2.5, .5]], { m: k.shaft, id: 'st' }));
    const [ox, oy] = P(30, 0);
    s.ell(ox, oy, 5, 5.2, { m: k.orb, spec: 1, glow: .45, id: 'orb' }); s.dots([[ox - 2, oy - 2], [ox - 1, oy - 3], [ox - 2, oy - 3]].map(p => p.map(Math.round)), '#ffffff');
    T(s, P, [[22.5, -2.2, 1.5], [22.5, 2.2, 1.5]], { m: 'gold', spec: .8, id: 'col' });
    if (k.leaf) T(s, P, [[21, -2, .6], [21, -5, 2], [18, -8, .4]], { m: PAL.LEAF, id: 'leaf' });
  },
  horn(s, P) {
    [-1, 1].forEach(j => T(s, P, [[23, j * 1.5, 1.8], [24, j * 6, 2], [29, j * 7.5, 1.3], [34, j * 6, .4]], { m: 'gold', spec: 1, id: 'mane' + j }));
    T(s, P, [[25, 0, 3.6], [31, -.6, 2.6], [37, -1.6, 1.3], [40, -3, .4]], { m: PAL.HORN, glow: .5, id: 'horn' });
    [[28, 3], [32, 2.3], [35.5, 1.7]].forEach(([f, w]) => T(s, P, [[f, -w, .5], [f + 1.8, w - .8, .5]], { m: 'gold', id: 'horn' }));
    E(s, P, 24, 0, 2.6, 2.6, { m: PAL.TEAL, spec: 1, glow: .4, id: 'gem' });
  },
  shroom(s, P) {
    T(s, P, [[22, 0, 2.6], [28, 0, 3]], { m: PAL.IVORY, id: 'neck' });
    poly(s, P, [[27, -9.5], [30, -9], [34, -6], [36.5, 0], [34, 6], [30, 9], [27, 9.5]], { m: PAL.CAP, bevel: 4, id: 'cap' });
    T(s, P, [[27, -8.5, .8], [27, 8.5, .8]], { m: PAL.IVORY, bias: -.16, id: 'rim' });
    [[31.5, -4.5, 1.7], [33, 2.5, 1.5], [29, 5.5, 1.1]].forEach(([f, j, r]) => E(s, P, f, j, r, r, { m: PAL.IVORY, bias: .1, id: 'dot' + f }));
    E(s, P, 38, -6, 1.3, 1.3, { m: 'gold', glow: .7, id: 'sp' });
  },
  bubble(s, P, k) {
    [-1, 1].forEach(j => T(s, P, [[22, 0, 1.7], [26, j * 5, 1.4], [29, j * 5.5, .5]], { m: 'gold', spec: 1, id: 'cr' }));
    [[32, -1, 6], [27, -6, 3.2], [28, 6, 3]].forEach(([f, j, r], i) => { const [x, y] = P(f, j); s.ell(x, y, r, r, { m: PAL.WATER, spec: 1, glow: .4, id: 'bub' + i }); s.dots([[x - r * .45, y - r * .45], [x - r * .45 + 1, y - r * .45]].map(p => p.map(Math.round)), '#ffffff'); });
  },
  ember(s, P) {
    flame(s, P, 31, 0, 12, 4.2);
    E(s, P, 30, 0, 5, 5, { m: 'lava', glow: .85, id: 'orb' }); E(s, P, 30, 0, 2.6, 2.6, { m: PAL.solid('#ffd94a'), glow: 1, id: 'core' });
    [-1, 1].forEach(j => T(s, P, [[22, j * 1.5, 1.9], [26, j * 7, 1.8], [33, j * 7.5, 1], [37, j * 4.5, .35]], { m: PAL.IVORY, spec: .6, id: 'fang' + j }));
    T(s, P, [[21, -2.2, 1.5], [21, 2.2, 1.5]], { m: 'gold', spec: .8, id: 'col' });
  }
};

function staff(s, C, P, k) {
  T(s, P, [[-24, 0, 1.3], [0, 0, 1.6], [22, 0, 1.8]], { m: k.shaft, id: 'st', straight: true });
  if (k.band) [-14, 8, 16].forEach(f => T(s, P, [[f, -1.4, .7], [f + 2, 1.4, .7]], { m: k.band, id: 'st' }));
  if (k.head === 'ember') [-12, 9, 15].forEach(f => T(s, P, [[f, -.8, .6], [f + 2, .8, .6]], { m: PAL.solid('#ff7a22'), glow: 1, id: 'st' }));
  if (k.head !== 'orb') E(s, P, -24, 0, 1.9, 1.9, { m: 'gold', spec: 1, id: 'foot' });
  HEAD[k.head](s, P, k);
}

/* 短刀、長劍、測試者之刃。刃形：leaf 羽葉、wave 水波、fang 獠牙彎刀、hook 貓爪鐮刀、jag 缺口黑刃 */
const BLADE = {
  straight: (L, w) => [[[3, -w], [L - 4, -w * .9], [L + 1, 0], [3, 0]], [[3, 0], [L + 1, 0], [L - 4, w * .9], [3, w]]],
  leaf: (L, w) => [[[3, -w * .5], [7, -w], [L - 6, -w * 1.1], [L + 1, 0], [3, 0]], [[3, 0], [L + 1, 0], [L - 5, w], [8, w * 1.1], [3, w * .5]]],
  wave: (L, w) => [[[3, -w], [7, -w - 1], [11, -w + 1], [L - 2, -w - .6], [L + 2, 0], [3, 0]], [[3, 0], [L + 2, 0], [L - 2, w - 1], [11, w + 1], [7, w - 1], [3, w]]],
  fang: (L, w) => [[[3, -w * .7], [9, -w], [L - 3, -w - 1], [L + 1, -w * 1.9], [L - 2, 0], [3, 0]], [[3, 0], [L - 2, 0], [L + 1, -w * 1.9], [L - 2, w * .7], [L - 7, w * 1.4], [3, w * .8]]],
  hook: (L, w) => [[[3, -w * .7], [L - 4, -w], [L + 1, -w * .2], [L - 2, 0], [3, 0]], [[3, 0], [L - 2, 0], [L + 1, -w * .2], [L + 1, w * 2], [L - 3, w * 2.9], [L - 2, w], [L - 5, w * .7], [3, w * .7]]],
  jag: (L, w) => [[[3, -w], [L - 4, -w * 1.2], [L + 1, 0], [3, 0]], [[3, 0], [L + 1, 0], [L - 4, w * .9], [L - 8, w * .5], [L - 10, w * 1.4], [3, w]]]
};
function blade(s, C, P, kind, k, id, z) {
  const len = kind === 'sword' ? 24 : k.len, w = kind === 'sword' ? 2.9 : k.w, [a, b] = BLADE[k.shape || 'straight'](len, w);
  /* 火舌只留刀背一小撮，才看得到彎尖和灰橘兩色 */
  if (k.flame) flame(s, P, 8, -3, 4, 1.3);
  poly(s, P, a, { ...flat(k.back || 'steel', id, .14), z });
  poly(s, P, b, { ...flat(k.edge || 'steel', id, k.shape === 'wave' ? -.06 : -.18), z, glow: k.flame ? .5 : 0 });
  if (k.tipc) poly(s, P, [[len - 5, -w], [len + 1, 0], [len - 5, w * .8], [len - 3, 0]], { ...flat(k.tipc, id, 0), z });
  if (k.shape === 'wave') T(s, P, [[4, 0, .5], [8, -.8, .5], [12, .8, .5], [len - 2, 0, .5]], { m: PAL.solid('#ffffff'), glow: 1, id });
  if (k.shape === 'leaf') T(s, P, [[4, 0, .5], [len - 3, 0, .5]], { m: PAL.IVORY, id });
  if (k.glow) { T(s, P, [[4, 0, .5], [len - 4, 0, .5]], { m: PAL.solid(k.glow), glow: 1, id }); [[len - 2, -6], [8, 6]].forEach(([f, j]) => E(s, P, f, j, 1.1, 1.1, { m: PAL.solid(k.glow), glow: 1, id: 'sp' + id + f })); }
  const g = kind === 'sword' ? 5.5 : 4.2;
  T(s, P, k.shape === 'fang' ? [[4.5, -g, .7], [2, -g * .5, 1.5], [2, g * .5, 1.5], [4.5, g, .7]] : [[2.5, -g, 1.3], [2.5, g, 1.3]], { m: k.guard || 'gold', id: id + 'g', z, glow: k.glow ? .6 : 0 });
  T(s, P, [[-4.5, 0, 1.5], [1, 0, 1.5]], { m: k.grip || 'leather', id: id + 'k', z });
  if (k.ring) T(s, P, [[-5, 0, 1], [-7, -2.4, 1], [-9.6, 0, 1], [-7, 2.4, 1], [-5, 0, 1]], { m: k.pommel, id: id + 'p', z, spec: 1 });
  else E(s, P, -5.5, 0, 1.8, 1.8, { m: k.pommel || 'gold', id: id + 'p', z });
}

/* 弓：握把在原點，a＝射出方向；pull 是弦被拉到的點（沒給就是沒拉） */
function bow(s, C, P, k, { pull, arrow, noStr } = {}) {
  const tipA = P(-7, -21), tipB = P(-7, 21), str = { m: PAL.solid(k.str), glow: 1, id: 'str', straight: true };
  const mid = pull || P(-7, 0);
  if (!noStr) { s.tube([[...tipA, .5], [...mid, .5]], str); s.tube([[...mid, .5], [...tipB, .5]], str); }
  if (k.flame) flame(s, P, 1, -4, 8, 2.4);
  T(s, P, [[-7, -22, .7], [-3, -20, 1.3], [1, -14, 1.8], [0, 0, 2.4], [1, 14, 1.8], [-3, 20, 1.3], [-7, 22, .7]], { m: k.limb, id: 'bow' });
  [-1, 1].forEach(j => {
    if (k.ends === 'feather') { T(s, P, [[-2, j * 17, .8], [3, j * 19, 2.4], [6, j * 23, .5]], { m: 'white', id: 'fe' + j }); T(s, P, [[-4, j * 19, .8], [0, j * 23, 2], [1, j * 27, .4]], { m: 'red', id: 'fr' + j }); }
    if (k.ends === 'curl') T(s, P, [[-3, j * 19, 1.4], [-7, j * 22, 1.6], [-4, j * 25, 1.3], [-1, j * 22, .8], [-3, j * 21, .5]], { m: k.limb, id: 'bow' });
    if (k.ends === 'fang') T(s, P, [[0, j * 12, 1.8], [5, j * 14, 1], [8, j * 18, .35]], { m: PAL.IVORY, id: 'fg' + j });
    if (k.ends === 'bone') T(s, P, [[-5, j * 21, 1.2], [-8, j * 23, 1]], { m: PAL.IVORY, id: 'end' + j });
    T(s, P, [[-1.5, j * 9, 1.2], [3, j * 9, 1.2]], { m: k.grip, spec: .8, id: 'bw' + j });
  });
  if (k.grip !== 'gold') T(s, P, [[0, -5, 2.7], [0, 5, 2.7]], { m: k.grip, id: 'grip' });
  if (k.ends === 'curl') [[5, -13, 2.4], [6, -18, 1.4]].forEach(([f, j, r]) => E(s, P, f, j, r, r, { m: PAL.WATER, spec: 1, glow: .4, id: 'bub' + f }));
  if (arrow) {
    const tip = P(9, 0);
    s.tube([[...mid, .6], [...tip, .6]], { m: PAL.IVORY, id: 'arrow', straight: true });
    s.poly([P(13, 0), P(7, -3), P(8, 0), P(7, 3)], { ...flat(k.tip, 'ahead', .14), glow: k.tip === 'orange' ? .8 : 0 });
  }
}

/* 連弩：a＝射出方向。弩臂短、直、粗，弦拉回扳機成三角形——跟弓的大弧分開 */
function crossbow(s, C, P, k, { arrow = true, wide = 1, butt = 11 } = {}) {
  /* wide：正面斜端時弩臂要張得比身體外緣寬，輪廓才認得出是弩 */
  const W = (f, side) => P(f, side * wide), str = { m: PAL.solid(k.str), glow: 1, id: 'str', straight: true };
  /* 射出去以後弦彈回直線，弩臂上也不能有箭 */
  s.tube([[...W(11, -9), .5], [...P(arrow ? 3 : 11, 0), .5], [...W(11, 9), .5]], str);
  poly(s, P, [[-butt, -2], [-6, -2.2], [-1, -1.8], [15, -1.8], [15, 1.8], [1, 2], [-6, butt > 8 ? 4.6 : 3.6], [-butt, butt > 8 ? 4.6 : 3.6]], { m: k.stock, bevel: 3, id: 'xs' });
  T(s, P, [[0, 2.5, .9], [-1, 6, .9], [3, 5.5, .7]], { m: 'leather', id: 'trig' });
  T(s, W, [[11, -10, 1.1], [13.5, -6, 2], [13.5, 6, 2], [11, 10, 1.1]], { m: k.limb, spec: .6, id: 'xl', straight: true });
  [-1, 1].forEach(j => {
    if (k.ends === 'shroom') { E(s, W, 11.5, j * 10, 2.8, 2.6, { m: PAL.CAP, spec: .8, id: 'end' + j }); s.dot(...W(12, j * 10).map(Math.round), '#f6ecc0'); }
    else if (k.ends === 'teeth') [4, 8].forEach(f => T(s, W, [[14, j * f, 1.2], [17.5, j * (f + .5), .35]], { m: PAL.IVORY, id: 'tooth' + j + f }));
    else E(s, W, 11.3, j * 10, 1.5, 1.5, { m: k.ends === 'knob' ? k.limb : 'steel', spec: 1, id: 'end' + j });
  });
  if (k.head === 'frog') {
    E(s, P, 13, 0, 5.2, 5.2, { m: PAL.TEAL, spec: .7, id: 'frog' });
    [-1, 1].forEach(j => { const [x, y] = P(14.5, j * 4.5).map(Math.round); s.ell(x, y, 2.6, 2.6, { m: 'white', id: 'eye' + j, flat: .8 }); s.dots([[x, y], [x - 1, y], [x, y - 1], [x - 1, y - 1]], '#1c1430'); });
  }
  if (k.head === 'fire') [-3.5, 3.5].forEach(j => flame(s, P, 15, j, 6, 1.8));
  if (arrow) {
    T(s, P, [[4, 0, .6], [18, 0, .6]], { m: PAL.IVORY, id: 'arrow', straight: true });
    if (k.head === 'spore' || k.head === 'frog') E(s, P, 20, 0, 2.8, 2.8, { m: k.head === 'spore' ? 'gold' : PAL.WATER, spec: 1, glow: .5, id: 'ahead' });
    else poly(s, P, [[22, 0], [16, -3], [16, 3]], flat(k.tip, 'ahead', .14));
  }
  if (!k.head) { T(s, P, [[9, -1.8, 1.2], [9, 1.8, 1.2]], { m: 'gold', id: 'xg' }); E(s, P, 2, 0, 1.8, 1.8, { m: 'steel', id: 'xm' }); }
}

export function shield(s, C, x, y) {
  const o = (m, id, bias = 0) => ({ m, id, bias, flat: .5 });
  s.poly([[x - 8, y - 8], [x + 8, y - 8], [x + 8, y + 2], [x + 4, y + 8], [x, y + 11], [x - 4, y + 8], [x - 8, y + 2]], { ...o('steel', 'sh'), bevel: 3 });
  s.poly([[x - 6, y - 6], [x + 6, y - 6], [x + 6, y + 1], [x, y + 8], [x - 6, y + 1]], { ...o('blue', 'shf'), bevel: 3 });
  s.tube([[x, y - 5, 1.1], [x, y + 5, 1.1]], o('white', 'shc')); s.tube([[x - 4, y - 1, 1.1], [x + 4, y - 1, 1.1]], o('white', 'shc'));
}

export function weapon(s, C, kind, x, y, a, opt = {}) {
  const P = local(x, y, a, opt.sc), k = skinOf(C.L, kind);
  if (kind === 'staff') staff(s, C, P, k);
  else if (kind === 'bow') bow(s, C, P, k, opt);
  else if (kind === 'crossbow') crossbow(s, C, P, k, opt);
  else blade(s, C, P, kind, k, opt.id || 'bl', opt.z);
}

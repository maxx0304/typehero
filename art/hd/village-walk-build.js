// 可走路村莊的建築、道具、樹（village-walk）。不碰 DOM，Worker 與 node 都能算。
// WALL～BUILD 是從 scenes-village.js 複製的（那個檔沒有匯出、也不是我能改的）；之後它匯出 BUILD 就改成 import，免得兩份走鐘。
// 全景是 1 倍，走路版一格 48 像素，用 scaled() 把座標放大 2.5 倍重畫（不是放大點陣圖，紋路才會是細的）。
import { TEX, sprite as coreSprite, light } from './core.js';
import { noise } from './scene.js';
import { sprite, lit, foliage, spr, crystal } from './scenes-props.js';
import { DEFS } from './scenes-village.js';
import { iconImage } from './icons-a.js';

export const LOOK = DEFS.village.look, K = 2.5;

/* 放大代理：座標、半徑、bevel 乘 k；單點變成整格方塊，免得放大後破洞；tex 照實際像素走 */
export function scaled(S, k) {
  const P = pts => pts.map(([x, y, r]) => (r === undefined ? [x * k, y * k] : [x * k, y * k, r * k]));
  const O = (o = {}) => (o.bevel === undefined ? o : { ...o, bevel: o.bevel * k });
  const dot = (x, y, c, g) => { for (let j = Math.round(y * k); j < Math.round((y + 1) * k); j++) for (let i = Math.round(x * k); i < Math.round((x + 1) * k); i++) S.dot(i, j, c, g); };
  const T = {
    w: S.w / k, h: S.h / k,
    poly: (p, o) => (S.poly(P(p), O(o)), T), tube: (p, o) => (S.tube(P(p), o), T), ell: (x, y, rx, ry, o) => (S.ell(x * k, y * k, rx * k, ry * k, O(o)), T),
    part: (a, b, c, d, f, o) => (S.part(Math.floor(a * k), Math.floor(b * k), Math.ceil(c * k), Math.ceil(d * k), (x, y) => f(x / k, y / k), o), T),
    dot: (x, y, c, g) => (dot(x, y, c, g), T), dots: (l, c, g) => { l.forEach(([x, y]) => dot(x, y, c, g)); return T; }
  };
  return T;
}
/** w×h 是全景座標的大小；畫布放大 k 倍，四周各留 2 格給外框 */
function big(w, h, k, draw, look = LOOK) {
  const S = sprite(Math.ceil((w + 2) * k), Math.ceil((h + 2) * k));
  draw(scaled(S, k), w, h + 1);
  return light(S, look);
}

const WALL = ['#fff0cc', '#eccb98', '#c49a78', '#94707a', '#64507a', '#3c3260'];
const STONE = ['#e8dcd4', '#b8a8ac', '#8c7c92', '#645878', '#443c60', '#28244a'];
const LAMP = ['#ffffff', '#fff2a8', '#ffc850', '#f08a30', '#a04828', '#4c2030'];
const shingle = (u, v, x, y) => (y % 4 === 0 ? -1.1 : (x + (y >> 2) * 3) % 6 === 0 ? -.8 : y % 4 === 1 ? .7 : 0);
const brick = (u, v, x, y) => (y % 5 === 0 || (x + (y / 5 | 0) * 4) % 8 === 0 ? -.9 : noise(x * .4, y * .4) > .66 ? .6 : 0);

const box = (s, x0, y0, x1, y1, m, o = {}) => s.poly([[x0, y1], [x0, y0], [x1, y0], [x1, y1]], { m, bevel: 2, ...o });
function win(s, x, y, w = 7, h = 8) {
  box(s, x - 1, y - 1, x + w + 1, y + h + 1, 'wood', { bevel: 1 }); box(s, x, y, x + w, y + h, LAMP, { glow: .95, bevel: 1 });
  s.dots(Array.from({ length: h }, (_, i) => [x + (w >> 1), y + i]), '#8a4a28', .6); s.dots(Array.from({ length: w }, (_, i) => [x + i, y + (h >> 1)]), '#8a4a28', .6);
}
function door(s, cx, base, w0 = 10, h0 = 15) {
  /* 全景裡的村民很小；走路版主角 66 像素高，門要放大人才像走得進去 */
  const w = w0 * 1.12, h = h0 * 1.25;
  s.poly([[cx - w / 2 - 1, base], [cx - w / 2 - 1, base - h + 3], [cx, base - h - 2], [cx + w / 2 + 1, base - h + 3], [cx + w / 2 + 1, base]], { m: STONE, bevel: 2 });
  s.poly([[cx - w / 2 + 1, base], [cx - w / 2 + 1, base - h + 4], [cx, base - h], [cx + w / 2 - 1, base - h + 4], [cx + w / 2 - 1, base]], { m: 'wood', bevel: 2, tex: (u, v, x) => (x % 3 === 0 ? -1 : 0), bias: -.1 });
  s.dot(cx + w / 2 - 3, base - 6, '#ffd860');
}
/* 一般房子：正面＋右側面＋斜屋頂。回傳屋簷高度 */
function house(s, w, h, { wall = WALL, roof = 'red', body = .5, tex } = {}) {
  const base = h - 1, eave = Math.round(h * (1 - body)), side = w - 12;
  box(s, 6, eave, side, base, wall, { tex }); s.poly([[side, base], [side, eave], [w - 4, eave - 3], [w - 4, base - 3]], { m: wall, bevel: 1, bias: -.26, tex });
  s.poly([[1, eave + 3], [w * .24, eave - h * .26], [side - w * .1, eave - h * .26], [side + 3, eave + 3]], { m: roof, bevel: 3, tex: shingle, tilt: [-.15, -.3] });
  s.poly([[side + 3, eave + 3], [side - w * .1, eave - h * .26], [w - 9, eave - h * .28], [w - 1, eave]], { m: roof, bevel: 2, tex: shingle, bias: -.24 });
  box(s, 2, eave + 1, side + 3, eave + 4, 'wood', { bevel: 1 });
  for (const x of [6, side - 3]) box(s, x, eave + 3, x + 3, base, 'wood', { bevel: 1 });
  box(s, 4, base - 3, side + 1, base, STONE, { bevel: 1, tex: brick });
  return eave;
}
const sign = (s, x, y, m, draw) => { box(s, x, y, x + 15, y + 13, 'wood', { bevel: 2 }); box(s, x + 2, y + 2, x + 13, y + 11, m, { bevel: 1, glow: .35 }); draw(x + 7, y + 6); };

const BUILD = {
  academy(s, w, h) {
    const e = house(s, w, h, { roof: 'blue', body: .46 });
    box(s, w * .34, e - 34, w * .56, e - 8, WALL); s.poly([[w * .3, e - 33], [w * .45, e - 46], [w * .6, e - 33]], { m: 'blue', bevel: 3, tex: shingle });
    s.ell(w * .45, e - 24, 6, 6, { m: 'white', glow: .7 }); s.dots([[36, e - 24], [36, e - 25], [36, e - 26], [36, e - 27], [37, e - 24], [38, e - 24]], '#2a2050');
    box(s, w - 15, 4, w - 13, e - 8, STONE, { bevel: 1 }); s.poly([[w - 13, 5], [w - 2, 9], [w - 13, 14]], { m: 'red', bevel: 2 });
    for (const x of [12, 24, 46, 58]) win(s, x, e + 9, 7, 9);
    door(s, 37, h - 1, 13, 19);
  },
  shop(s, w, h) {
    const e = house(s, w, h, { roof: 'orange', body: .52 });
    win(s, 11, e + 16, 12, 9); door(s, 37, h - 1, 11, 17);
    for (let i = 0; i < 9; i++) s.poly([[3 + i * 5.6, e + 14], [6 + i * 5.2, e + 6], [11 + i * 5.2, e + 6], [8.6 + i * 5.6, e + 14]], { m: i % 2 ? 'white' : 'red', bevel: 1.5, glow: .15 });
    sign(s, w / 2 - 12, e - 15, 'blue', (x, y) => { s.ell(x + .5, y + .5, 5, 5, { m: 'gold', glow: .8, spec: 1 }); s.dots([[x, y - 2], [x, y - 1], [x, y], [x, y + 1], [x, y + 2]], '#8a5418'); });
    for (const [x, m] of [[9, 'red'], [15, 'gold'], [21, 'green']]) s.ell(x, h - 5, 3.4, 3.4, { m, spec: .7 });
  },
  armor(s, w, h) {
    const e = house(s, w, h, { wall: STONE, roof: 'teal', body: .54, tex: brick });
    door(s, 33, h - 1, 11, 17); win(s, 11, e + 10, 8, 8);
    s.poly([[15, e - 16], [33, e - 16], [33, e - 6], [24, e + 4], [15, e - 6]], { m: 'gold', bevel: 3 }); s.poly([[18, e - 13], [30, e - 13], [30, e - 6], [24, e], [18, e - 6]], { m: 'blue', bevel: 4, glow: .25, spec: 1 });
    box(s, 23, e - 13, 25, e - 1, 'white', { bevel: 1, glow: .4 }); box(s, 19, e - 9, 29, e - 7, 'white', { bevel: 1, glow: .4 });
    box(s, w - 9, h - 16, w - 7, h - 2, 'wood'); s.ell(w - 8, h - 15, 6, 5.4, { m: 'steel', spec: 1 }); s.ell(w - 8, h - 22, 3.6, 3.8, { m: 'steel', spec: 1 }); s.dots([[w - 9, h - 22], [w - 8, h - 22], [w - 7, h - 22]], '#2a2040');
  },
  forge(s, w, h) {
    box(s, w - 22, 4, w - 11, h * .5, STONE, { tex: brick }); box(s, w - 24, 1, w - 9, 6, 'dark');
    const e = house(s, w, h, { wall: ['#c8b0a4', '#947c80', '#6c5868', '#4c3e54', '#322a42', '#1e1a30'], roof: 'dark', body: .5, tex: brick });
    s.poly([[9, h - 1], [9, e + 14], [18, e + 7], [28, e + 14], [28, h - 1]], { m: STONE, bevel: 3, tex: brick });
    s.poly([[12, h - 3], [12, e + 16], [18, e + 11], [25, e + 16], [25, h - 3]], { m: 'dark', bevel: 2, bias: -.3 });
    for (const [x, y, c] of [[15, 0, '#ff9626'], [18, 1, '#ffd94a'], [22, 0, '#ee4f1e']]) { s.poly([[x - 3, h - 4], [x, h - 13 - y * 4], [x + 3, h - 4]], { m: [c, c, c, c, c, c], glow: 1 }); s.dot(x, h - 6, '#fff6b0'); }
    s.dots([13, 15, 17, 19, 21, 23].map((x, i) => [x, h - 4 - (i % 2)]), '#ffd94a');
    door(s, 38, h - 1, 10, 16);
    s.poly([[w - 17, h - 10], [w - 2, h - 10], [w - 6, h - 6], [w - 7, h - 3], [w - 4, h - 1], [w - 16, h - 1], [w - 12, h - 3], [w - 12, h - 6]], { m: 'steel', bevel: 2, bias: -.15, spec: 1 });
    sign(s, 25, e - 14, 'red', (x, y) => { box(s, x - 4, y - 3, x + 4, y + 1, 'steel', { bevel: 1, glow: .7 }); box(s, x - 1, y, x + 1, y + 5, 'gold', { bevel: 1, glow: .7 }); });
  },
  storage(s, w, h) {
    const base = h - 1, e = h * .44, m = ['#ffc8a0', '#d8805c', '#a85448', '#7a3a44', '#522840', '#301a36'];
    box(s, 5, e, w - 12, base, m, { tex: (u, v, x) => (x % 5 === 0 ? -1 : 0) }); s.poly([[w - 12, base], [w - 12, e], [w - 4, e - 3], [w - 4, base - 3]], { m, bias: -.28, bevel: 1 });
    s.poly([[1, e + 3], [8, e - 14], [w * .42, e - 24], [w - 20, e - 14], [w - 9, e + 3]], { m: 'wood', bevel: 4, tex: shingle });
    s.poly([[w - 9, e + 3], [w - 20, e - 14], [w * .42, e - 24], [w - 12, e - 19], [w - 1, e - 1]], { m: 'wood', bevel: 2, bias: -.25, tex: shingle });
    box(s, 16, e + 8, 38, base, 'wood', { tex: (u, v, x) => (x % 4 === 0 ? -1 : 0) }); for (const [a, b] of [[17, 26], [28, 37]]) { s.tube([[a, e + 9, 1], [b, base - 1, 1]], { m: 'cloth' }); s.tube([[b, e + 9, 1], [a, base - 1, 1]], { m: 'cloth' }); }
    win(s, w * .42 - 4, e - 12, 8, 7);
    for (const [x, y] of [[w - 15, h - 11], [w - 5, h - 11], [w - 10, h - 21]]) { box(s, x - 5, y, x + 5, y + 10, 'gold', { bevel: 2, bias: -.2 }); s.tube([[x - 4, y + 1, .7], [x + 4, y + 9, .7]], { m: 'leather' }); }
  },
  board(s, w, h) {
    for (const x of [7, w - 10]) box(s, x, 14, x + 4, h - 1, 'wood', { bevel: 2 });
    box(s, 4, 15, w - 4, h - 10, 'wood', { bevel: 3 }); box(s, 7, 18, w - 7, h - 13, ['#fff0c8', '#e0c088', '#b89064', '#8a6450', '#60443c', '#3c2a2c'], { bevel: 1 });
    for (const [x, y] of [[9, 20], [19, 19], [29, 21]]) { box(s, x, y, x + 8, y + 11, 'white', { bevel: 1, glow: .3 }); s.ell(x + 4, y + 5, 2.6, 2.4, { m: 'red', glow: .4 }); s.dots([[x + 2, y + 9], [x + 3, y + 9], [x + 4, y + 9], [x + 5, y + 9]], '#5a4050'); }
    s.poly([[1, 16], [10, 6], [w - 10, 6], [w - 1, 16]], { m: 'red', bevel: 3, tex: shingle });
    for (const q of [-1, 1]) { s.tube([[w / 2 - q * 8, 14, 1.2], [w / 2 + q * 8, 1, 1]], { m: 'steel', straight: true, glow: .3, spec: 1 }); s.tube([[w / 2 - q * 8, 14, 1.8], [w / 2 - q * 5, 11, 1.8]], { m: 'gold', glow: .3 }); }
  },
  notice(s, w, h) {
    for (const x of [8, w - 12]) box(s, x, 16, x + 4, h - 1, 'wood', { bevel: 2 });
    box(s, 2, 13, w - 2, h - 9, 'leather', { bevel: 4 });
    for (const [x, y, m, hh] of [[6, 18, 'red', 16], [19, 16, 'gold', 20], [33, 19, 'green', 15]]) { box(s, x, y, x + 10, y + hh, m, { bevel: 1, glow: .45 }); for (let k = 5; k < hh - 2; k += 3) s.dots([2, 3, 4, 5, 6, 7].map(i => [x + i, y + k]), '#5a3448'); s.ell(x + 5, y + 2, 1.8, 1.8, { m: 'steel', spec: 1 }); }
    s.poly([[1, 14], [11, 4], [w - 11, 4], [w - 1, 14]], { m: 'gold', bevel: 3, tex: shingle });
    s.ell(w / 2, 4, 3.6, 3.6, { m: 'red', glow: .7 }); s.dots([[w / 2, 2], [w / 2, 3], [w / 2, 4], [w / 2, 6]], '#ffffff');
  },
  star(s, w, h) {
    box(s, 13, 32, w - 13, h - 1, STONE, { bevel: 9, tex: brick }); box(s, 8, h - 10, w - 8, h - 1, STONE, { bevel: 2, tex: brick });
    s.part(9, 12, w - 9, 33, (x, y) => { const u = (x - w / 2) / (w / 2 - 9), v = (y - 33) / 21, d = u * u + v * v; return d > 1 || v > 0 ? null : { n: [u, v, Math.sqrt(1 - d)], u, v }; }, { m: 'blue', spec: 1, tex: (u, v, x) => (x % 7 === 0 ? -1 : 0) });
    box(s, 9, 31, w - 9, 36, 'gold', { bevel: 2 });
    s.tube([[30, 24, 3.6], [44, 11, 4.6]], { m: 'gold', straight: true, spec: 1 }); s.ell(45, 10, 3.6, 3.6, { m: 'teal', glow: .9 });
    const star = Array.from({ length: 10 }, (_, i) => { const a = -1.5708 + i * .6283, r = i % 2 ? 3.4 : 8; return [17 + Math.cos(a) * r, 9 + Math.sin(a) * r]; });
    s.poly(star, { m: LAMP, glow: 1, bevel: 2 });
    win(s, 20, 42, 6, 8); win(s, 31, 42, 6, 8); door(s, 28, h - 1, 10, 15);
  },
  rank(s, w, h) {
    for (const [a, y] of [[2, h - 6], [7, h - 12]]) box(s, a, y, w - a, y + 6, STONE, { bevel: 2, tex: brick });
    s.poly([[13, h - 12], [16, 30], [30, 30], [33, h - 12]], { m: STONE, bevel: 7 });
    for (let y = 38; y < h - 16; y += 6) s.dots([18, 19, 20, 21, 22, 23, 24, 25, 26, 27].map(x => [x, y]), '#ffd860', .8);
    box(s, 14, 27, 32, 31, 'gold', { bevel: 1 }); box(s, 20, 21, 26, 28, 'gold', { bevel: 2 });
    s.part(13, 6, 33, 22, (x, y) => { const u = (x - 23) / 9.5, v = (y - 7) / 15, d = u * u + v * v; return d > 1 || v < 0 ? null : { n: [u, v * .4, Math.sqrt(1 - d)], u, v }; }, { m: 'gold', glow: .45, spec: 1 });
    for (const q of [-1, 1]) s.tube([[23 + q * 9, 9, 1.3], [23 + q * 14, 11, 1.3], [23 + q * 8, 17, 1.3]], { m: 'gold', glow: .45 });
    s.dots([[19, 10], [19, 11], [20, 9]], '#ffffff');
  }
};


export const SIZE = { star: [56, 72], rank: [46, 70], academy: [80, 76], board: [46, 46], notice: [48, 46], shop: [62, 60], armor: [58, 58], forge: [62, 64], storage: [62, 58] };
/* 光暈位置（全景座標，相對底邊中央）：[dx, dy, 半寬, 半高, 顏色] */
export const HALO = { academy: [[0, -22]], shop: [[-14, -14]], armor: [[-12, -20]], forge: [[-13, -14, 30, 24, '#ff7020']], storage: [[-5, -38]], star: [[-11, -63]], rank: [[0, -56]], board: [[0, -20]], notice: [[0, -20]] };
/* 佔地 3 格＝144 像素：太寬的（教學大樓）縮一點才不壓到鄰居；看板類原本窄，放大才蓋得住它擋路的範圍 */
const kOf = id => (id === 'academy' ? 2.3 : id === 'board' || id === 'notice' ? 2.9 : K);

const over = (dst, src, x0, y0, s = 1) => { for (let j = 0; j < src.h * s; j++) for (let i = 0; i < src.w * s; i++) { const q = ((j / s | 0) * src.w + (i / s | 0)) * 4, x = x0 + i, y = y0 + j; if (src.data[q + 3] > 127 && x >= 0 && y >= 0 && x < dst.w && y < dst.h) dst.data.set([src.data[q], src.data[q + 1], src.data[q + 2], 255], (y * dst.w + x) * 4); } return dst; };

/* 施工中：整棟變灰（窗不亮），外面搭鷹架，跟「等級不夠」（顏色正常、掛鎖）一眼分得開 */
function scaffold(img) {
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) * .55 + 16; d[i] = l; d[i + 1] = l; d[i + 2] = l * 1.12; }
  const { w, h } = img, S = coreSprite(w, h), top = h * .34, base = h - 5;
  const bar = (a, b, r = 3) => S.tube([[...a, r], [...b, r]], { m: 'wood', straight: true });
  const xs = [9, w * .5, w - 10];
  xs.forEach(x => bar([x, base], [x, top]));
  [top + 6, (top + base) / 2].forEach(y => { S.poly([[3, y], [w - 3, y], [w - 3, y + 7], [3, y + 7]], { m: 'gold', bevel: 2, bias: -.15, tex: TEX.wood(1) }); });
  bar([xs[0], base - 4], [xs[1], (top + base) / 2 + 8], 2); bar([xs[2], base - 4], [xs[1], (top + base) / 2 + 8], 2);
  return over(img, light(S, LOOK), 0, 0);
}

export function building(id, state) {
  const [w, h] = SIZE[id], k = kOf(id), img = big(w, h, k, (s, a, b) => BUILD[id](s, a, b));
  if (state === 'wip') return scaffold(img);
  if (state === 'locked') { const ic = iconImage('lock'); over(img, ic, Math.round(img.w / 2 - 24), img.h - 66, 1.5); }
  return img;
}
export const haloOf = id => (HALO[id] || []).map(([dx, dy, rx = 22, ry = 18, c = '#ffb850']) => { const k = kOf(id); return { dx: dx * k, dy: dy * k, rx: rx * k, ry: ry * k, c }; });

/* 樹：三種顏色各兩個大小。葉色沿用全景 */
const LEAF = [['#ffe488', '#c8b448', '#7c8c44', '#48664c', '#2c4450', '#1c2a44'], ['#ffc87c', '#e88c4c', '#b05848', '#74384c', '#4c2848', '#2c1a3c'], ['#d8e888', '#8cb058', '#548054', '#345c54', '#213c4c', '#162640']];
export function tree(i, low = false) {
  /* low＝地圖最下面兩排：矮一截，才不會把水池和傳送門蓋住 */
  const w = low ? 64 + (i % 3) * 6 : 86 + (i % 3) * 8, h = low ? 66 : 112 + (i % 2) * 14, s = sprite(w, h), k = low ? .62 : 1;
  s.tube([[w / 2, h - 3, 8 * k], [w / 2 - 1, h * .72, 6 * k], [w / 2, h * .5, 4.5 * k]], { m: 'wood', tex: TEX.wood(1.4) });
  foliage(s, w / 2, h * .4, w * .36, h * .3, LEAF[i % 3], 60 + i, { r: low ? 7 : 10 });
  return lit(s, LOOK);
}

const PROP = {
  barrel: [12, 14, s => { s.ell(6, 8, 5, 6, { m: 'wood', tex: TEX.wood(1) }); box(s, 1, 4, 11, 6, 'dark'); box(s, 1, 10, 11, 12, 'dark'); }],
  crate: [13, 13, s => { box(s, 1, 1, 12, 12, 'wood', { bevel: 3 }); s.tube([[2, 2, .8], [11, 11, .8]], { m: 'leather' }); }],
  hay: [18, 13, s => { s.ell(9, 7, 8, 5.6, { m: 'gold', tex: TEX.fur(2) }); }],
  scarecrow: [18, 26, s => { box(s, 8, 8, 10, 25, 'wood'); s.tube([[1, 13, 1.2], [17, 13, 1.2]], { m: 'wood' }); box(s, 5, 12, 13, 20, 'blue'); s.ell(9, 8, 4, 4, { m: 'gold', tex: TEX.fur(2) }); s.poly([[3, 6], [9, 0], [15, 6]], { m: 'purple', bevel: 2 }); s.dots([[7, 8], [10, 8]], '#2a1830'); }],
  bench: [20, 12, s => { box(s, 1, 2, 19, 5, 'wood'); box(s, 1, 6, 19, 9, 'wood'); box(s, 3, 9, 5, 11, 'dark'); box(s, 15, 9, 17, 11, 'dark'); }],
  sign: [14, 16, s => { box(s, 6, 6, 8, 15, 'wood'); box(s, 1, 1, 13, 8, 'wood', { bevel: 2 }); s.tube([[3, 3.5, .5], [11, 3.5, .5]], { m: 'leather' }); s.tube([[3, 6, .5], [9, 6, .5]], { m: 'leather' }); }],
  mailbox: [16, 22, s => { box(s, 7, 12, 9, 21, 'wood'); s.ell(8, 8, 6.4, 6, { m: 'blue' }); box(s, 2, 8, 14, 14, 'blue'); box(s, 5, 8, 11, 10, 'dark'); box(s, 13, 2, 15, 9, 'red', { glow: .4 }); }]
};
export const PROP_KEYS = [...Object.keys(PROP), 'lamp'];
export function prop(k) {
  if (k === 'lamp') {
    /* 路燈要比人高，不能照全景放大（放大後燈柱太粗） */
    const s = sprite(30, 96);
    box(s, 12, 26, 18, 90, 'dark'); box(s, 7, 88, 23, 94, 'dark', { bevel: 3 }); box(s, 10, 80, 20, 88, 'dark');
    box(s, 7, 10, 23, 28, LAMP, { glow: 1, bevel: 4 }); box(s, 14, 10, 16, 28, 'dark', { bevel: 1 }); box(s, 6, 27, 24, 31, 'dark');
    s.poly([[3, 12], [15, 1], [27, 12]], { m: 'dark', bevel: 4 });
    return light(s, LOOK);
  }
  const [w, h, draw] = PROP[k];
  return big(w, h, 2.4, s => draw(s));
}

export function fountain() {
  return big(48, 40, 2.4, s => { s.ell(24, 31, 23, 8, { m: STONE }); s.ell(24, 29, 19, 5.6, { m: ['#ffffff', '#c8ecff', '#80b8f0', '#5878c8', '#404890', '#2c2c68'], flat: .7, glow: .3, tex: (u, v) => Math.sin(Math.hypot(u, v) * 16) * .8 }); box(s, 21, 14, 27, 29, STONE); s.ell(24, 14, 9, 3.4, { m: STONE }); s.ell(24, 8, 2.6, 5, { m: 'blue', glow: .8 }); for (const q of [-1, 1]) s.tube([[24, 6, 1], [24 + q * 7, 9, 1], [24 + q * 10, 20, .6], [24 + q * 11, 27, .5]], { m: ['#ffffff', '#e0f8ff', '#a8dcff', '#80b0f0', '#6078c0', '#405090'], glow: .7 }); });
}
export function gate() {
  return big(48, 46, 2.7, s => { s.tube([[7, 45, 5], [8, 22, 4.6], [15, 9, 4.4], [24, 5, 4.4], [33, 9, 4.4], [40, 22, 4.6], [41, 45, 5]], { m: STONE, tex: TEX.rock(.7) }); s.part(12, 9, 36, 45, (px, py) => (Math.hypot(px - 24, Math.min(0, py - 24)) < 12.5 && Math.abs(px - 24) < 12.5 ? { n: [0, 0, 1], u: (px - 24) / 13, v: (py - 26) / 18 } : null), { m: ['#f4e8ff', '#c49cff', '#8c58ec', '#5c30bc', '#381880', '#200c50'], glow: .62, tex: (u, v) => Math.sin(Math.hypot(u, v) * 9 - Math.atan2(v, u) * 2) * 1.8 }); crystal(s, 24, 9, 9, 3, 0, ['#ffffff', '#f0d8ff', '#c890ff', '#9050e0', '#5828a8', '#341870'], 1); });
}

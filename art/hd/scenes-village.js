// HD-2D 村莊全景（黃昏）：建築種類與相對位置照 data/village.js，匯出 HOTS（各建築在 480×270 畫面上的點擊範圍）。
import { rng, TEX } from './core.js';
import { noise, W, H, hex, mix, clamp, layer, put, paint, over, blur, haze, blit, glow, rays, pick, grad, render } from './scene.js';
import { sprite, lit, foliage, rock, tuft, flower, ridge, shade, P, cloud, spr, crystal } from './scenes-props.js';
import { VILLAGE as V } from '../../data/village.js';

/* 地圖格 → 畫面：越下面（越近）一格越寬，像斜著看一座模型 */
const TOP = 64, TH = 9.2, kx = ty => 12.4 + ty * .115;
export const toScreen = (tx, ty) => [Math.round(240 + (tx - 16) * kx(ty)), Math.round(TOP + ty * TH)];
const anchor = b => toScreen(b.x + 1.5, b.y + 3);
/* 每棟畫多大（寬、高），點擊範圍也用這張表 */
const SIZE = { star: [56, 72], rank: [46, 70], academy: [80, 76], board: [46, 46], notice: [48, 46], shop: [62, 60], armor: [58, 58], forge: [62, 64], storage: [62, 58] };
const hot = (id, name, x, y, w, h) => ({ id, name, x: Math.max(0, x), y: Math.max(0, y), w: Math.min(w, W - x), h: Math.min(h, H - y) });
/* 郵筒照地圖資料會被委託板擋住下半身，樣品裡往左下挪（data/village.js 不動） */
const mail = { k: 'mailbox', x: 8.6, y: 14.6 };
export const HOTS = [
  ...V.buildings.map(b => { const [x, y] = anchor(b), [w, h] = SIZE[b.id] || [48, 48]; return hot(b.id, b.name, Math.round(x - w / 2), y - h + 2, w, h); }),
  hot('mail', '郵筒', toScreen(mail.x + .5, mail.y + 1)[0] - 9, toScreen(mail.x, mail.y + 1)[1] - 22, 18, 24),
  hot('gate', '傳送門', toScreen(16, 22)[0] - 24, 220, 48, 50)
];
/* 重疊時前面（底邊比較低）的房子優先：由後往前排，後加的按鈕疊在上層。被蓋住下緣的房子把名字標在上面 */
HOTS.sort((a, b) => a.y + a.h - b.y - b.h);
HOTS.forEach((a, i) => { a.top = HOTS.slice(i + 1).some(b => Math.abs(a.x + a.w / 2 - b.x - b.w / 2) < (a.w + b.w) / 2 - 8 && b.y < a.y + a.h - 6); });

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
function door(s, cx, base, w = 10, h = 15) {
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

const village = {
  name: '獵人村', shade: '#2c2466', vignette: .42,
  look: { dir: [-.74, -.42, .5], amb: .4, dif: .7, rim: '#ffc870', rimDir: [-.7, -.6], tint: '#ffb878', shadow: '#302470' },
  fx: [{ type: 'fly', n: 16, c: ['#ffe27a', '#ffd0a0'], box: [20, 130, 440, 120], seed: 31 }, { type: 'twinkle', n: 26, c: ['#ffffff'], box: [0, 0, 480, 34], seed: 6 },
    { type: 'rise', n: 12, c: ['#c8b8d0'], box: [387, 140, 8, 34], seed: 9 }, { type: 'rise', n: 16, c: ['#bfe8ff', '#ffffff'], box: [231, 160, 18, 22], seed: 2 }],
  build({ back, add, front }) {
    const look = village.look, R = rng(12);
    /* 黃昏天空與遠山 */
    const SKY = P(['#2a2868', '#584090', '#b05888', '#f08868', '#ffd084']);
    paint(back, (x, y) => mix(grad(SKY, y / 62), hex('#ffe8a8'), clamp(1 - Math.hypot(x - 74, (y - 52) * 2) / 150) ** 1.5), 0, TOP + 4);
    for (const [x, y, rx, ry, i] of [[150, 16, 52, 8, 1], [330, 26, 64, 9, 2], [430, 9, 36, 7, 3], [40, 30, 30, 5, 4]]) cloud(back, x, y, rx, ry, ['#ffe0a8', '#f8a080', '#b8689c', '#70509c'], .95, i);
    glow(add, 74, 50, 90, 46, '#ffc870', .8); glow(add, 74, 50, 12, 12, '#fff4c0', 1.3);
    const m1 = layer(); ridge(m1, x => 36 + Math.sin(x * .023 + 1) * 11 + Math.sin(x * .061) * 6, TOP + 6, ['#584a94', '#6c58a0', '#9470ac', '#c890ac'], { lightK: 1.3, rim: '#ffc8a0' }); haze(m1, '#e89088', (x, y) => clamp((y - 36) / 36) * .6); over(back, blur(m1, 1));
    const m2 = layer(); ridge(m2, x => 54 + Math.sin(x * .037) * 6 + Math.sin(x * .093 + 2) * 3, TOP + 6, ['#302c68', '#3c3874', '#50487c', '#7c5c84'], { lightK: 1.3, rim: '#f0a080' }); over(back, m2);
    /* 地面：分區、小路、廣場、石牆、小溪與水池 */
    const seg = V.roads.flatMap(p => p.slice(1).map((b, i) => [...p[i], ...b]));
    const roadD = (tx, ty) => seg.reduce((m, [ax, ay, bx, by]) => { const vx = bx - ax, vy = by - ay, t = clamp(((tx - ax - .5) * vx + (ty - ay - .5) * vy) / (vx * vx + vy * vy || 1)); return Math.min(m, Math.hypot(tx - ax - .5 - vx * t, ty - ay - .5 - vy * t)); }, 9);
    const G = P(['#1c3c4c', '#2c5448', '#447044', '#668c44', '#96a84c', '#ccc466']), ST = P(['#3c3464', '#5c4c74', '#806878', '#a8887c', '#d0ac84', '#f4d498']), SA = P(['#5c3c5c', '#885860', '#b47c60', '#d8a468', '#f0c87c']), WA = P(['#1c2c6c', '#284c94', '#3c74b0', '#70a4c8', '#f0b8a0']);
    const cobble = (tx, ty, sun, x, y, k = 2.4) => { const row = Math.floor(ty * k), u = tx * k * .8 + (row % 2) * .5 + noise(tx * 3, ty * 3) * .2, id = noise(Math.floor(u) * 5.3, row * 7.7), gap = u % 1 < .12 || (ty * k) % 1 < .14; return pick(ST, .42 + sun * .34 + (id - .5) * .5 - (gap ? .3 : 0), x, y); };
    paint(back, (x, y) => {
      const ty = (y - TOP) / TH, tx = 16 + (x - 240) / kx(ty), sun = clamp(1.1 - Math.hypot((x - 60) / 420, (y - 90) / 190));
      const n = noise(tx * .7, ty * .9) - .5, fine = noise(x * .7, y * .8) - .5;
      if (ty >= 7 && ty < 8.3) {
        if (tx >= 15 && tx < 18) { const step = ((ty - 7) * 3) % 1; return pick(ST, step < .35 ? .85 : .5 - step * .2, x, y); }
        return ty < 7.2 ? pick(ST, .92, x, y) : pick(ST, .26 + sun * .2 + fine * .3 - (ty - 7.2) * .12 - ((y % 4 === 0 || (x + (y >> 2) * 5) % 11 === 0) ? .24 : 0), x, y);
      }
      if (ty >= 8.3 && ty < 8.9 && !(tx >= 15 && tx < 18)) return mix(pick(G, .2 + n * .3, x, y), hex('#181438'), .35);
      const pond = Math.hypot((tx - 2.4) / 2.9, (ty - 19.2) / 2) + n * .25, creek = ty >= 8 && tx > 22.1 + Math.sin(ty * .5) * .18 && tx < 23.5 + Math.sin(ty * .5) * .18, bridge = ty >= 13.1 && ty < 15 && tx > 21.6 && tx < 24;
      if (bridge) return pick(P(['#3c2444', '#64384c', '#8c5450', '#b87c58', '#e0a868']), (ty < 13.4 || ty > 14.7 ? .9 : .55) - (x % 5 === 0 ? .4 : 0) + fine * .2, x, y);
      if (creek || pond < 1) { if (!creek && pond > .86) return pick(ST, .7 + fine, x, y); const flow = noise(x * .22 + (creek ? y * .06 : 0), y * .34); return flow > .76 ? hex('#cce8f0') : pick(WA, .34 + (flow - .5) * .9 + sun * .16, x, y); }
      if (ty >= 8 && (Math.abs(tx - 21.95) < .25 || Math.abs(tx - 23.65) < .25)) return pick(ST, .34 + fine, x, y);
      const pd = Math.hypot(tx - 16, (ty - 13) * 1.12);
      if (ty >= 8 && pd < 3.9) { const ring = Math.floor(pd * 2.2), ang = Math.floor(Math.atan2(ty - 13, tx - 16) * (4 + ring * 1.6)); return pick(ST, .56 + sun * .24 + (noise(ring * 4.1, ang * 2.3) - .5) * .4 - ((pd * 2.2) % 1 < .14 || pd > 3.65 ? .3 : 0), x, y); }
      /* 高台分三塊：小路（暖色圓石）、中間整片石板廣場（大方磚）、外圈草地，邊界一條石緣 */
      if (ty < 7) {
        if (roadD(tx, ty) < .6) return cobble(tx, ty, sun + .2, x, y, 2);
        const out = Math.max(3.2 - tx, tx - 28.8, 2 - ty);
        if (out > .18) return pick(G, .38 + sun * .35 + n * .28 + fine * .3, x, y);
        if (out > -.14) return pick(ST, .9, x, y);
        const row = Math.floor(ty * 1.25), u = tx * .6 + (row % 2) * .5, seam = u % 1 < .06 || (ty * 1.25) % 1 < .1;
        return pick(P(['#383868', '#4c4878', '#665c84', '#84708c', '#a88c94']), .55 + sun * .32 + (noise(Math.floor(u) * 4.1, row * 6.3) - .5) * .12 - (seam ? .3 : 0), x, y);
      }
      if (roadD(tx, ty) < .7 + n * .3) return cobble(tx, ty, sun, x, y);
      if (tx >= 24) return pick(SA, .5 + sun * .3 + n * .4 + fine * .3, x, y);
      return pick(G, .34 + sun * .4 + n * .55 + fine * .34, x, y);
    }, TOP, H);
    scatter2(back, look);
    /* 樹：後緣一排、左右邊與三片樹林 */
    const leaf = [['#ffe488', '#c8b448', '#7c8c44', '#48664c', '#2c4450', '#1c2a44'], ['#ffc87c', '#e88c4c', '#b05848', '#74384c', '#4c2848', '#2c1a3c'], ['#d8e888', '#8cb058', '#548054', '#345c54', '#213c4c', '#162640']];
    const trees = [0, 1, 2, 3, 4, 5].map(i => spr(30 + (i % 3) * 4, 40 + (i % 3) * 5, look, s => { const w = s.w, h = s.h; s.tube([[w / 2, h - 1, 2.6], [w / 2, h * .55, 1.8]], { m: 'wood' }); foliage(s, w / 2, h * .42, w * .4, h * .34, leaf[i % 3], 60 + i, { r: 4.4 }); }));
    const spots = [];
    /* 後緣用小一號的樹（遠），中間留缺口看得到夕陽和遠山 */
    const far = [0, 1, 2].map(i => spr(20, 26, look, s => { s.tube([[10, 25, 1.6], [10, 16, 1.2]], { m: 'wood' }); foliage(s, 10, 11, 8, 8, leaf[i], 80 + i, { r: 3 }); }));
    for (let i = 0; i < 26; i++) { const tx = -2.4 + i * 1.45, y = TOP + 1 + Math.round(R() * 6); if ((tx > 2 && tx < 7.5) || Math.abs(tx - 16.5) < 4.5 || Math.abs(tx - 26.5) < 2.2 || (tx > 20 && tx < 23)) continue; blit(back, far[i % 3], toScreen(tx, 0)[0], y); }
    for (const f of V.forests) for (let ty = f.y0; ty <= f.y1; ty += 1.3) for (let tx = f.x0; tx <= f.x1; tx += 1.5) if (R() < f.p) spots.push([tx + R() * .5, ty + .8]);
    spots.push([-1, 6], [1, 4.4], [-1, 10], [32.6, 6.4], [33, 9], [33, 21], [9, 3.6], [21.4, 3]);
    /* 樹不能擋住任何一棟房子 */
    const clear = spots.filter(([tx, ty]) => { const [x, y] = toScreen(tx, ty); return !HOTS.some(h => x > h.x - 11 && x < h.x + h.w + 11 && y > h.y + 8 && y - 34 < h.y + h.h - 6 && y > h.y + h.h - 4); });
    /* 左下前景只留幾棵小樹，才不會搶掉房子 */
    const things = clear.filter(([tx, ty], i) => !(tx < 11 && ty > 15.5 && i % 3)).map(([tx, ty], i) => ({ ty, f: () => { const [x, y] = toScreen(tx, ty), small = tx < 11 && ty > 15.5; shade(back, x + (small ? 5 : 9), y, small ? 9 : 16, small ? 2 : 3, [20, 16, 60], .42); blit(back, small ? far[i % 3] : trees[i % 6], x, y + 2); } }));
    /* 小東西：燈、稻草人、木桶、箱子、乾草、長椅、花 */
    const lamp = spr(12, 28, look, s => { box(s, 5, 8, 7, 27, 'dark'); box(s, 2, 3, 10, 11, LAMP, { glow: 1, bevel: 2 }); s.poly([[1, 4], [6, 0], [11, 4]], { m: 'dark', bevel: 2 }); box(s, 3, 25, 9, 27, 'dark'); });
    const prop = { lamp, barrel: spr(12, 14, look, s => { s.ell(6, 8, 5, 6, { m: 'wood', tex: TEX.wood(1) }); box(s, 1, 4, 11, 6, 'dark'); box(s, 1, 10, 11, 12, 'dark'); }),
      crate: spr(13, 13, look, s => { box(s, 1, 1, 12, 12, 'wood', { bevel: 3 }); s.tube([[2, 2, .8], [11, 11, .8]], { m: 'leather' }); }),
      hay: spr(18, 13, look, s => { s.ell(9, 7, 8, 5.6, { m: 'gold', tex: TEX.fur(2) }); }),
      scarecrow: spr(18, 26, look, s => { box(s, 8, 8, 10, 25, 'wood'); s.tube([[1, 13, 1.2], [17, 13, 1.2]], { m: 'wood' }); box(s, 5, 12, 13, 20, 'blue'); s.ell(9, 8, 4, 4, { m: 'gold', tex: TEX.fur(2) }); s.poly([[3, 6], [9, 0], [15, 6]], { m: 'purple', bevel: 2 }); s.dots([[7, 8], [10, 8]], '#2a1830'); }),
      bench: spr(20, 12, look, s => { box(s, 1, 2, 19, 5, 'wood'); box(s, 1, 6, 19, 9, 'wood'); box(s, 3, 9, 5, 11, 'dark'); box(s, 15, 9, 17, 11, 'dark'); }),
      sign: spr(14, 16, look, s => { box(s, 6, 6, 8, 15, 'wood'); box(s, 1, 1, 13, 8, 'wood', { bevel: 2 }); }),
      mailbox: spr(16, 22, look, s => { box(s, 7, 12, 9, 21, 'wood'); s.ell(8, 8, 6.4, 6, { m: 'blue' }); box(s, 2, 8, 14, 14, 'blue'); box(s, 5, 8, 11, 10, 'dark'); box(s, 13, 2, 15, 9, 'red', { glow: .4 }); }) };
    for (const d of V.decor.map(d => (d.k === 'mailbox' ? mail : d))) if (d.k !== 'flowers') things.push({ ty: d.y + 1, f: () => { const [x, y] = toScreen(d.x + .5, d.y + 1); shade(back, x + 4, y, 7, 2, [20, 16, 60], .4); blit(back, prop[d.k], x, y + 1); if (d.k === 'lamp') { glow(add, x, y - 21, 22, 20, '#ffb850', .75); glow(add, x, y, 28, 9, '#ffa040', .35); } } });
    for (const d of V.decor) if (d.k === 'flowers') { const [x, y] = toScreen(d.x + .5, d.y + .8); for (let i = 0; i < 22; i++) flower(back, x - 10 + R() * 20, y - 3 + R() * 6, .9, ['#ff9ec4', '#ffe27a', '#ffffff', '#ff7a8a'][i % 4]); }
    /* 高台邊的矮欄杆 */
    const rail = spr(9, 11, look, s => { box(s, 2, 2, 7, 10, STONE); box(s, 1, 1, 8, 4, STONE, { bevel: 1 }); });
    for (let tx = -.5; tx < 32; tx += 1.9) if (tx < 14.2 || tx > 18.4) things.push({ ty: 7, f: () => { const [x, y] = toScreen(tx, 7); blit(back, rail, x, y + 1); } });
    /* 噴泉 */
    things.push({ ty: V.plaza.y + 1, f: () => {
      const [x, y] = toScreen(V.plaza.x, V.plaza.y);
      shade(back, x + 8, y + 3, 30, 8, [20, 16, 60], .45);
      blit(back, spr(48, 40, look, s => { s.ell(24, 31, 23, 8, { m: STONE }); s.ell(24, 29, 19, 5.6, { m: ['#ffffff', '#c8ecff', '#80b8f0', '#5878c8', '#404890', '#2c2c68'], flat: .7, glow: .3, tex: (u, v) => Math.sin(Math.hypot(u, v) * 16) * .8 }); box(s, 21, 14, 27, 29, STONE); s.ell(24, 14, 9, 3.4, { m: STONE }); s.ell(24, 8, 2.6, 5, { m: 'blue', glow: .8 }); for (const q of [-1, 1]) s.tube([[24, 6, 1], [24 + q * 7, 9, 1], [24 + q * 10, 20, .6], [24 + q * 11, 27, .5]], { m: ['#ffffff', '#e0f8ff', '#a8dcff', '#80b0f0', '#6078c0', '#405090'], glow: .7 }); }), x, y + 10);
      glow(add, x, y - 16, 24, 18, '#a8d8ff', .3);
    } });
    /* 村民（村長、小朋友、鐵匠）：讓村子有人住 */
    for (const n of V.npcs) things.push({ ty: n.y + 1, f: () => {
      const [x, y] = toScreen(n.x + .5, n.y + 1), L = n.look, hair = hex(L.hair), body = hex(L.armor), tone = c => [c, c, c, c, c, c].map((v, i) => '#' + v.map(a => Math.round(clamp((a * [1.45, 1.22, 1, .78, .6, .42][i]) / 255) * 255).toString(16).padStart(2, '0')).join(''));
      shade(back, x + 3, y, 9, 2, [20, 16, 60], .45);
      blit(back, spr(16, 22, look, s => { for (const q of [5, 10]) box(s, q - 1, 17, q + 1, 21, 'leather', { bevel: 1 }); s.poly([[3, 18], [5, 10], [11, 10], [13, 18]], { m: tone(body), bevel: 3 }); s.ell(8, 7, 5, 5, { m: 'skin' }); s.ell(8, 4.4, 5.4, 3.4, { m: tone(hair) }); s.dots([[6, 8], [10, 8]], '#2a1830', 0); }), x, y + 1);
    } });
    /* 建築 */
    for (const b of V.buildings) things.push({ ty: b.y + 3, f: () => {
      const [x, y] = anchor(b), [w, h] = SIZE[b.id];
      shade(back, x + w * .22, y - 1, w * .62, 7, [20, 16, 60], .55);
      blit(back, spr(w, h, look, s => BUILD[b.id](s, w, h)), x, y + 1);
      const gl = { academy: [0, -22], shop: [-14, -14], armor: [-12, -20], forge: [-13, -14], storage: [-5, -38], star: [-11, -63], rank: [0, -56], board: [0, -20], notice: [0, -20] }[b.id];
      glow(add, x + gl[0], y + gl[1], b.id === 'forge' ? 30 : 22, b.id === 'forge' ? 24 : 18, b.id === 'forge' ? '#ff7020' : '#ffb850', .42); glow(add, x, y, w * .55, 8, '#ffa850', .22);
    } });
    /* 傳送門 */
    things.push({ ty: 22, f: () => {
      const x = toScreen(16, 22)[0];
      shade(back, x, 266, 32, 6, [20, 16, 60], .5);
      blit(back, spr(48, 46, look, s => { s.tube([[7, 45, 5], [8, 22, 4.6], [15, 9, 4.4], [24, 5, 4.4], [33, 9, 4.4], [40, 22, 4.6], [41, 45, 5]], { m: STONE, tex: TEX.rock(1.6) }); s.part(12, 9, 36, 45, (px, py) => (Math.hypot(px - 24, Math.min(0, py - 24)) < 12.5 && Math.abs(px - 24) < 12.5 ? { n: [0, 0, 1], u: (px - 24) / 13, v: (py - 26) / 18 } : null), { m: ['#f4e8ff', '#c49cff', '#8c58ec', '#5c30bc', '#381880', '#200c50'], glow: .62, tex: (u, v) => Math.sin(Math.hypot(u, v) * 9 - Math.atan2(v, u) * 2) * 1.8 }); crystal(s, 24, 9, 9, 3, 0, ['#ffffff', '#f0d8ff', '#c890ff', '#9050e0', '#5828a8', '#341870'], 1); }), x, 268);
      glow(add, x, 248, 34, 30, '#9050ff', .4);
    } });
    things.sort((a, b) => a.ty - b.ty).forEach(t => t.f());
    paint(back, (x, y) => [255, 160, 120, .26 * clamp(1 - Math.abs(y - 66) / 12) * (.5 + noise(x * .02, y * .1))], 54, 80);
    rays(add, 30, 20, [[18, 4, .16], [31, 3, .12], [46, 5, .12]], '#ffc070', 440);
    for (const [x, y, rx] of [[-4, 290, 60], [486, 292, 56]]) { const s = sprite(130, 60); foliage(s, 65, 38, 56, 20, leaf[2], x + 90, { r: 8, bias: -.2 }); blit(front, lit(s, look), x, y); }
    blur(front, 2);
  }
};
function scatter2(L, look) {
  const R = rng(44), st = rock(look, STONE, 5, 10, 7);
  for (let i = 0; i < 420; i++) { const tx = R() * 32, ty = 8.6 + R() * 13.4; if ((tx > 10 && tx < 22 && ty < 17) || tx >= 21.6) continue; const [x, y] = toScreen(tx, ty); if (i % 9 === 0) flower(L, x, y, .8, ['#ffffff', '#ffb8d0', '#ffe27a'][i % 3]); else tuft(L, x, y, 4, ['#2c5448', '#668c44', '#c0bc60'], R, 3); }
  for (const [tx, ty] of [[5.4, 19.4], [1, 16.8], [21, 19], [24.6, 8.8], [21.4, 10]]) { const [x, y] = toScreen(tx, ty); blit(L, st, x, y); }
}

export const DEFS = { village };
export const HS = { village: () => render(village) };

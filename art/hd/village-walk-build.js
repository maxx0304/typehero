// 可走路村莊的建築、道具、樹（village-walk）。不碰 DOM，Worker 與 node 都能算。
// WALL～BUILD 是從 scenes-village.js 複製的（那個檔沒有匯出、也不是我能改的）；之後它匯出 BUILD 就改成 import，免得兩份走鐘。
// 全景是 1 倍，走路版一格 48 像素，用 scaled() 把座標放大 2.5 倍重畫（不是放大點陣圖，紋路才會是細的）。
import { TEX, sprite as coreSprite, light } from './core.js';
import { noise } from './scene.js';
import { sprite, tree as pineLike } from './scenes-props.js';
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
/* 打光，順便記下哪些像素是「自己會亮的」（窗、燈、爐火）：夜晚要讓它們亮、白天要變成暗玻璃 */
export function shine(S, look = LOOK, min = .9) {
  const img = light(S, look), glow = new Uint8Array(S.w * S.h);
  S.px.forEach((p, i) => { if (p && p.glow >= min) glow[i] = 1; });
  return Object.assign(img, { glow });
}
/** w×h 是全景座標的大小；畫布放大 k 倍，四周各留 2 格給外框 */
function canvasFor(w, h, k, draw) {
  const S = sprite(Math.ceil((w + 2) * k), Math.ceil((h + 2) * k));
  draw(scaled(S, k), w, h + 1);
  return S;
}
const big = (w, h, k, draw, min) => shine(canvasFor(w, h, k, draw), LOOK, min);

/* 色階刻意降彩度、拉大明暗：新楓之谷式的前哨，不要糖果色 */
const WALL = ['#d0bc92', '#a8906c', '#846c56', '#625048', '#40343a', '#261f2c'];
const TIMBER = ['#b48c5c', '#8c643e', '#68462f', '#4a3027', '#2f2026', '#1b141e'];
const STONE = ['#bcb4a6', '#948c86', '#726a6c', '#524a54', '#36303e', '#201b28'];
const LAMP = ['#fff6d0', '#ffdc80', '#f0a840', '#c06a28', '#783420', '#3a1a22'];
const IRON = ['#d8d8dc', '#9c9ca8', '#6a6a78', '#464654', '#2c2c3a', '#181824'];
const SLATE = ['#90a8ac', '#687e88', '#4c5e6c', '#374452', '#252e3c', '#161c28'];
const RUST = ['#cc8a58', '#a4623a', '#80452c', '#5e3026', '#3e1f22', '#24121a'];
const TEAL = ['#80a090', '#5a7a70', '#415a56', '#2e4042', '#1e2a30', '#131a22'];
const CHAR = ['#807878', '#5e575e', '#454048', '#312c35', '#201c25', '#131019'];
const THATCH = ['#c0a460', '#9a8046', '#766038', '#54422e', '#382a25', '#211a1c'];
const CRIMSON = ['#b85848', '#923c36', '#6e2a2e', '#501d27', '#35131d', '#200b15'];
const HIDE = ['#d0ac7c', '#a88058', '#825c42', '#5e4034', '#3e2a2a', '#241820'];
const PAPER = ['#f4e4bc', '#d8c090', '#b09870', '#846c54', '#5a4840', '#362a2c'];
const shingle = (u, v, x, y) => (y % 5 === 0 ? -1.3 : (x + (y / 5 | 0) * 3) % 7 === 0 ? -1 : y % 5 === 1 ? .8 : noise(x * .5, y * .5) > .7 ? -.6 : 0);
const brick = (u, v, x, y) => (y % 5 === 0 || (x + (y / 5 | 0) * 4) % 9 === 0 ? -1.1 : noise(x * .4, y * .4) > .66 ? .6 : 0);
const grain = (u, v, x, y) => (noise(x * 1.3, y * .25) > .66 ? -1 : noise(x * .9, y * .2) < .3 ? .6 : 0);

const box = (s, x0, y0, x1, y1, m, o = {}) => s.poly([[x0, y1], [x0, y0], [x1, y0], [x1, y1]], { m, bevel: 2, ...o });
const nail = (s, x, y) => { s.dot(x, y, '#d8d4cc', 0); s.dot(x, y + 1, '#2a2430', 0); };
const beam = (s, x0, y0, x1, y1, m = TIMBER) => box(s, x0, y0, x1, y1, m, { bevel: 1.5, tex: grain });
/* 粗梁：兩端包鐵、打釘 */
function strut(s, x0, y0, x1, y1) { beam(s, x0, y0, x1, y1); const tall = y1 - y0 > x1 - x0; if (tall) for (const y of [y0 + 2, y1 - 4]) { box(s, x0 - .5, y, x1 + .5, y + 2.5, IRON, { bevel: 1 }); nail(s, x0 + 1, y); } else { nail(s, x0 + 1, y0 + 1); nail(s, x1 - 2, y0 + 1); } }
/* 破損補丁：另一塊料釘上去，看得出這裡挨過打 */
function patch(s, x, y, w, h, m = HIDE) { s.poly([[x, y + 1], [x + w * .6, y], [x + w, y + 2], [x + w - 1, y + h], [x + w * .3, y + h - 1], [x, y + h - 2]], { m, bevel: 1, tex: grain }); [[x + 1, y + 1], [x + w - 2, y + 2], [x + 1, y + h - 3], [x + w - 2, y + h - 2]].forEach(([a, b]) => nail(s, a, b)); }
/* 魔物頭骨：只有兩道斜的空眼窩，沒有瞳孔 */
export function skull(s, x, y, k = 1) {
  for (const q of [-1, 1]) s.tube([[x + q * 3 * k, y - 2 * k, 1.8 * k], [x + q * 8 * k, y - 3 * k, 1.4 * k], [x + q * 9 * k, y - 8 * k, .4]], { m: 'bone', bias: q > 0 ? -.12 : 0 });
  s.poly([[x - 4 * k, y - 3 * k], [x, y - 5 * k], [x + 4 * k, y - 3 * k], [x + 3 * k, y + 2 * k], [x + 1.5 * k, y + 6 * k], [x - 1.5 * k, y + 6 * k], [x - 3 * k, y + 2 * k]], { m: 'bone', bevel: 2 * k });
  for (const q of [-1, 1]) s.tube([[x + q * 2.8 * k, y - 1.2 * k, .7 * k], [x + q * 1 * k, y + .6 * k, .9 * k]], { m: ['#201418', '#201418', '#201418', '#201418', '#201418', '#201418'] });
}
function win(s, x, y, w = 7, h = 8) {
  beam(s, x - 2, y - 2, x + w + 2, y + h + 2); box(s, x, y, x + w, y + h, LAMP, { glow: .95, bevel: 1 });
  s.dots(Array.from({ length: h }, (_, i) => [x + (w >> 1), y + i]), '#3a2420', .6); s.dots(Array.from({ length: w }, (_, i) => [x + i, y + (h >> 1)]), '#3a2420', .6);
  beam(s, x - 3, y + h + 1, x + w + 3, y + h + 3);
}
function door(s, cx, base, w0 = 10, h0 = 15) {
  /* 走路版主角 66 像素高，門要放大人才像走得進去 */
  const w = w0 * 1.12, h = h0 * 1.25;
  s.poly([[cx - w / 2 - 2, base], [cx - w / 2 - 2, base - h + 3], [cx, base - h - 3], [cx + w / 2 + 2, base - h + 3], [cx + w / 2 + 2, base]], { m: TIMBER, bevel: 2 });
  s.poly([[cx - w / 2 + 1, base], [cx - w / 2 + 1, base - h + 4], [cx, base - h], [cx + w / 2 - 1, base - h + 4], [cx + w / 2 - 1, base]], { m: HIDE, bevel: 1, tex: (u, v, x) => (x % 4 === 0 ? -1.4 : 0), bias: -.3 });
  for (const y of [base - h + 7, base - 6]) { box(s, cx - w / 2 + 1, y, cx + w / 2 - 1, y + 2, IRON, { bevel: 1 }); nail(s, cx - w / 2 + 2, y); nail(s, cx + w / 2 - 3, y); }
  s.dot(cx + w / 2 - 3, base - h / 2, '#f0c860', .4);
}
/* 一般房子：粗角柱、橫梁、屋脊木、右側斜撐、屋頂補丁。回傳屋簷高度 */
function house(s, w, h, { wall = WALL, roof = RUST, body = .5, tex } = {}) {
  const base = h - 1, eave = Math.round(h * (1 - body)), side = w - 12, ridge = eave - h * .26;
  box(s, 6, eave, side, base, wall, { tex }); s.poly([[side, base], [side, eave], [w - 4, eave - 3], [w - 4, base - 3]], { m: wall, bevel: 1, bias: -.3, tex });
  s.tube([[side + 2, base - 4, 1.4], [w - 6, eave + 3, 1.4]], { m: TIMBER, bias: -.2 });
  s.poly([[1, eave + 4], [w * .24, ridge], [side - w * .1, ridge], [side + 3, eave + 4]], { m: roof, bevel: 3, tex: shingle, tilt: [-.15, -.3] });
  s.poly([[side + 3, eave + 4], [side - w * .1, ridge], [w - 9, ridge - 2], [w - 1, eave + 1]], { m: roof, bevel: 2, tex: shingle, bias: -.3 });
  s.tube([[w * .2, ridge, 1.8], [w - 7, ridge - 2, 1.8]], { m: TIMBER, straight: true });
  s.tube([[w * .24, ridge, 1.6], [w * .17, ridge - 7, .6]], { m: 'bone' }); s.tube([[w - 10, ridge - 2, 1.6], [w - 4, ridge - 9, .6]], { m: 'bone' });
  patch(s, w * .5, eave - h * .14, w * .14, h * .1);
  beam(s, 1, eave + 2, side + 3, eave + 6);
  for (const x of [5, side - 4]) strut(s, x, eave + 5, x + 5, base);
  box(s, 4, base - 4, side + 1, base, STONE, { bevel: 1, tex: brick });
  return eave;
}
const sign = (s, x, y, m, draw) => { beam(s, x, y, x + 15, y + 13); box(s, x + 2, y + 2, x + 13, y + 11, m, { bevel: 1, glow: .25 }); for (const [a, b] of [[x + 1, y + 1], [x + 13, y + 1], [x + 1, y + 11], [x + 13, y + 11]]) nail(s, a, b); draw(x + 7, y + 6); };
/* 立著的長兵器：kind 0 矛、1 斧、2 大劍 */
function weapon(s, x, base, kind, tall = 22) {
  const top = base - tall;
  if (kind === 2) { s.poly([[x - 1.5, base - 6], [x - 1.5, top + 4], [x, top], [x + 1.5, top + 4], [x + 1.5, base - 6]], { m: 'steel', bevel: 1.2, spec: .8 }); box(s, x - 4, base - 7, x + 4, base - 5, IRON); beam(s, x - 1, base - 5, x + 1, base); return; }
  s.tube([[x, base, 1], [x, top + 2, 1]], { m: TIMBER, straight: true });
  if (kind === 0) s.poly([[x - 2.5, top + 4], [x, top - 4], [x + 2.5, top + 4], [x, top + 6]], { m: 'steel', bevel: 1.5, spec: .8 });
  else s.poly([[x, top], [x + 7, top - 2], [x + 8, top + 6], [x + 3, top + 7], [x, top + 5]], { m: 'steel', bevel: 2, spec: .7 });
}
function rack(s, x, base, n = 3) { for (let i = 0; i < n; i++) weapon(s, x + 3 + i * 5, base - 1, i % 3, 20 + (i % 2) * 4); beam(s, x, base - 9, x + n * 5 + 2, base - 7); for (const a of [x, x + n * 5]) beam(s, a, base - 13, a + 2, base); }
/* 撐開晾乾的獸皮 */
function hide(s, x, y, w, h) { s.poly([[x, y], [x + w * .3, y + 3], [x + w * .7, y + 2], [x + w, y], [x + w - 3, y + h * .5], [x + w, y + h], [x + w * .55, y + h - 3], [x, y + h], [x + 3, y + h * .5]], { m: HIDE, bevel: 2, tex: (u, v, a, b) => (noise(a * .5, b * .5) > .6 ? -1 : 0) }); for (const [a, b] of [[x, y], [x + w, y], [x, y + h], [x + w, y + h]]) s.ell(a, b, 1.4, 1.4, { m: 'bone' }); }
/* 破邊戰旗，上面是爪痕 */
function flag(s, x, y, w, h, m = CRIMSON) {
  s.poly([[x, y], [x + w, y + 1], [x + w - 2, y + h * .5], [x + w, y + h], [x + w * .6, y + h - 5], [x + w * .35, y + h - 1], [x, y + h - 4]], { m, bevel: 2, tex: (u, v, a) => (a % 6 < 2 ? -.8 : 0) });
  for (let k = 0; k < 3; k++) s.tube([[x + 2 + k * 3, y + 3, .5], [x + 4 + k * 3, y + h - 8, .5]], { m: PAPER, bias: -.1 });
}

const BUILD = {
  academy(s, w, h) {
    const e = house(s, w, h, { roof: SLATE, body: .46 });
    box(s, w * .34, e - 34, w * .56, e - 8, STONE, { tex: brick }); strut(s, w * .34 - 2, e - 34, w * .34 + 1, e - 8); strut(s, w * .56 - 1, e - 34, w * .56 + 2, e - 8);
    s.poly([[w * .29, e - 33], [w * .45, e - 47], [w * .61, e - 33]], { m: SLATE, bevel: 3, tex: shingle });
    s.ell(w * .45, e - 22, 7, 7, { m: IRON }); s.ell(w * .45, e - 22, 5.4, 5.4, { m: PAPER, glow: .6 }); s.dots([[36, e - 22], [36, e - 23], [36, e - 24], [36, e - 25], [37, e - 22], [38, e - 22]], '#2a1c20');
    s.tube([[w - 14, e - 6, 1.2], [w - 14, 3, 1]], { m: TIMBER, straight: true }); flag(s, w - 13, 5, 12, 18);
    for (const x of [10, 19, 49, 58]) win(s, x, e + 11, 6, 8);
    door(s, 37, h - 1, 13, 19);
    for (const q of [-1, 1]) s.tube([[37 - q * 9, e + 11, .8], [37 + q * 9, e - 3, .8]], { m: TIMBER, straight: true }); skull(s, 37, e + 3, .8);
  },
  shop(s, w, h) {
    const e = house(s, w, h, { roof: RUST, body: .52 });
    win(s, 11, e + 17, 11, 9); door(s, 37, h - 1, 11, 17);
    /* 獸皮遮棚：一片片長短不一，不是條紋布 */
    beam(s, 2, e + 6, 54, e + 9);
    for (let i = 0; i < 7; i++) { const x = 3 + i * 7.3, d = 13 + (i * 5) % 4; s.poly([[x, e + 8], [x + 7, e + 8], [x + 6.4, e + d], [x + 3.4, e + d + 2], [x + .6, e + d - 1]], { m: i % 2 ? HIDE : RUST, bevel: 1.5, tex: grain }); }
    for (const x of [3, 52]) strut(s, x, e + 8, x + 3, h - 1);
    sign(s, w / 2 - 12, e - 15, CHAR, (x, y) => { s.ell(x + .5, y + .5, 5, 5, { m: 'gold', glow: .5, spec: 1 }); s.dots([[x, y - 2], [x, y - 1], [x, y], [x, y + 1], [x, y + 2]], '#5a3414'); });
    s.ell(11, h - 6, 5, 6, { m: PAPER, tex: grain }); beam(s, 9, h - 13, 13, h - 11);
    box(s, 18, h - 10, 27, h - 1, TIMBER, { bevel: 2, tex: grain }); box(s, 18, h - 8, 27, h - 7, IRON); box(s, 18, h - 4, 27, h - 3, IRON);
    skull(s, 48, e + 22, .6);
  },
  armor(s, w, h) {
    const e = house(s, w, h, { wall: STONE, roof: TEAL, body: .54, tex: brick });
    door(s, 33, h - 1, 11, 17); win(s, 11, e + 11, 8, 8);
    s.poly([[14, e - 17], [34, e - 17], [34, e - 6], [24, e + 5], [14, e - 6]], { m: IRON, bevel: 3 }); s.poly([[18, e - 13], [30, e - 13], [30, e - 6], [24, e], [18, e - 6]], { m: SLATE, bevel: 4, glow: .15, spec: 1 });
    s.tube([[19, e - 12, .7], [29, e - 2, .7]], { m: PAPER }); s.tube([[29, e - 12, .7], [19, e - 2, .7]], { m: PAPER });
    for (const [a, b] of [[16, e - 15], [31, e - 15], [23, e + 1]]) nail(s, a, b);
    beam(s, w - 10, h - 19, w - 6, h - 1); beam(s, w - 14, h - 3, w - 2, h - 1);
    s.poly([[w - 15, h - 18], [w - 8, h - 21], [w - 1, h - 18], [w - 3, h - 8], [w - 13, h - 8]], { m: 'steel', bevel: 3, spec: 1 }); s.ell(w - 8, h - 24, 4, 4, { m: 'steel', spec: 1 }); box(s, w - 12, h - 25, w - 4, h - 23, IRON); s.tube([[w - 11, h - 26, 1.2], [w - 14, h - 31, .4]], { m: 'bone' }); s.tube([[w - 5, h - 26, 1.2], [w - 2, h - 31, .4]], { m: 'bone' });
  },
  forge(s, w, h) {
    box(s, w - 22, 4, w - 11, h * .5, STONE, { tex: brick }); box(s, w - 24, 1, w - 9, 6, IRON); for (const y of [12, 22]) box(s, w - 23, y, w - 10, y + 2, IRON, { bevel: 1 });
    const e = house(s, w, h, { wall: ['#a8988c', '#7c6a68', '#5c4c54', '#423440', '#2a2232', '#181424'], roof: CHAR, body: .5, tex: brick });
    s.poly([[9, h - 1], [9, e + 14], [18, e + 7], [28, e + 14], [28, h - 1]], { m: STONE, bevel: 3, tex: brick });
    s.poly([[12, h - 3], [12, e + 16], [18, e + 11], [25, e + 16], [25, h - 3]], { m: 'dark', bevel: 2, bias: -.3 });
    for (const [x, y, c] of [[15, 0, '#f07820'], [18, 1, '#ffc848'], [22, 0, '#d8401c']]) { s.poly([[x - 3, h - 4], [x, h - 13 - y * 4], [x + 3, h - 4]], { m: [c, c, c, c, c, c], glow: 1 }); s.dot(x, h - 6, '#fff0a0'); }
    s.dots([13, 15, 17, 19, 21, 23].map((x, i) => [x, h - 4 - (i % 2)]), '#ffc848');
    door(s, 38, h - 1, 10, 16);
    s.poly([[w - 17, h - 10], [w - 2, h - 10], [w - 6, h - 6], [w - 7, h - 3], [w - 4, h - 1], [w - 16, h - 1], [w - 12, h - 3], [w - 12, h - 6]], { m: IRON, bevel: 2, spec: 1 });
    rack(s, w - 19, h - 11, 3);
    sign(s, 25, e - 14, CRIMSON, (x, y) => { box(s, x - 4, y - 3, x + 4, y + 1, 'steel', { bevel: 1, glow: .5 }); box(s, x - 1, y, x + 1, y + 5, 'gold', { bevel: 1, glow: .5 }); });
  },
  storage(s, w, h) {
    const base = h - 1, e = h * .44, m = ['#c09070', '#9a6a52', '#744a40', '#543434', '#38222c', '#211622'];
    box(s, 5, e, w - 12, base, m, { tex: (u, v, x) => (x % 5 === 0 ? -1.3 : 0) }); s.poly([[w - 12, base], [w - 12, e], [w - 4, e - 3], [w - 4, base - 3]], { m, bias: -.28, bevel: 1 });
    s.poly([[1, e + 3], [8, e - 14], [w * .42, e - 24], [w - 20, e - 14], [w - 9, e + 3]], { m: THATCH, bevel: 4, tex: (u, v, x, y) => (x % 3 === 0 ? -1 : y % 7 === 0 ? -1.2 : 0) });
    s.poly([[w - 9, e + 3], [w - 20, e - 14], [w * .42, e - 24], [w - 12, e - 19], [w - 1, e - 1]], { m: THATCH, bevel: 2, bias: -.28, tex: (u, v, x) => (x % 3 === 0 ? -1 : 0) });
    patch(s, 12, e - 12, 9, 8, CHAR);
    beam(s, 2, e + 1, w - 9, e + 5); for (const x of [4, w - 14]) strut(s, x, e + 4, x + 4, base);
    box(s, 16, e + 8, 38, base, TIMBER, { tex: (u, v, x) => (x % 4 === 0 ? -1.3 : 0) }); for (const [a, b] of [[17, 26], [28, 37]]) { s.tube([[a, e + 9, 1], [b, base - 1, 1]], { m: IRON }); s.tube([[b, e + 9, 1], [a, base - 1, 1]], { m: IRON }); }
    win(s, w * .42 - 4, e - 12, 8, 7);
    for (const [x, y] of [[w - 15, h - 11], [w - 5, h - 11], [w - 10, h - 21]]) { box(s, x - 5, y, x + 5, y + 10, THATCH, { bevel: 2, bias: -.2, tex: grain }); box(s, x - 5, y, x - 3, y + 10, IRON, { bevel: 1 }); box(s, x + 3, y, x + 5, y + 10, IRON, { bevel: 1 }); }
  },
  board(s, w, h) {
    for (const x of [5, w - 10]) strut(s, x, 12, x + 5, h - 1);
    beam(s, 4, 15, w - 4, h - 10); box(s, 7, 18, w - 7, h - 13, HIDE, { bevel: 1, bias: -.2, tex: grain });
    for (const [x, y, d] of [[9, 20, 0], [19, 19, 1], [29, 21, 0]]) { s.poly([[x, y], [x + 8, y + d], [x + 8, y + 11], [x + 5, y + 9], [x + 3, y + 12], [x, y + 10]], { m: PAPER, bevel: 1, glow: .2 }); skull(s, x + 4, y + 4, .34); s.ell(x + 4, y + 9, 1.6, 1.4, { m: 'red', glow: .3 }); nail(s, x + 4, y); }
    s.poly([[1, 16], [10, 6], [w - 10, 6], [w - 1, 16]], { m: CRIMSON, bevel: 3, tex: shingle });
    for (const q of [-1, 1]) { s.tube([[w / 2 - q * 8, 14, 1.3], [w / 2 + q * 8, 1, 1]], { m: 'steel', straight: true, glow: .2, spec: 1 }); s.tube([[w / 2 - q * 8, 14, 1.8], [w / 2 - q * 5, 11, 1.8]], { m: 'gold', glow: .2 }); }
    patch(s, 30, 8, 8, 6, CHAR);
  },
  notice(s, w, h) {
    for (const x of [7, w - 12]) strut(s, x, 14, x + 5, h - 1);
    beam(s, 2, 13, w - 2, h - 9); box(s, 5, 16, w - 5, h - 12, CHAR, { bevel: 1, tex: grain });
    for (const [x, y, hh, seal] of [[7, 18, 16, 'red'], [19, 17, 19, 'gold'], [32, 19, 15, 'red']]) { s.poly([[x, y], [x + 10, y + 1], [x + 10, y + hh], [x + 6, y + hh - 2], [x, y + hh]], { m: PAPER, bevel: 1, glow: .3 }); for (let k = 5; k < hh - 3; k += 3) s.dots([2, 3, 4, 5, 6, 7].map(i => [x + i, y + k]), '#5a3c34'); s.ell(x + 5, y + 2, 1.8, 1.8, { m: seal, glow: .3 }); }
    for (const x of [4, w - 6]) for (const y of [15, h - 12]) nail(s, x, y);
    s.poly([[1, 14], [11, 4], [w - 11, 4], [w - 1, 14]], { m: THATCH, bevel: 3, tex: shingle });
    s.tube([[10, 4, 1.6], [w - 10, 4, 1.6]], { m: TIMBER, straight: true });
    skull(s, w / 2, 8, .75);
  },
  star(s, w, h) {
    box(s, 13, 32, w - 13, h - 1, STONE, { bevel: 9, tex: brick }); box(s, 8, h - 10, w - 8, h - 1, STONE, { bevel: 2, tex: brick });
    for (const x of [13, w - 17]) strut(s, x, 36, x + 4, h - 10);
    s.part(9, 12, w - 9, 33, (x, y) => { const u = (x - w / 2) / (w / 2 - 9), v = (y - 33) / 21, d = u * u + v * v; return d > 1 || v > 0 ? null : { n: [u, v, Math.sqrt(1 - d)], u, v }; }, { m: SLATE, spec: 1, tex: (u, v, x) => (x % 7 === 0 ? -1.4 : x % 7 === 1 ? .8 : 0) });
    patch(s, 16, 18, 8, 7, IRON);
    box(s, 9, 31, w - 9, 36, IRON, { bevel: 2 }); for (let x = 12; x < w - 10; x += 6) nail(s, x, 32);
    s.tube([[30, 24, 3.6], [44, 11, 4.6]], { m: 'copper', straight: true, spec: 1 }); s.ell(45, 10, 3.6, 3.6, { m: 'teal', glow: .9 });
    const star = Array.from({ length: 10 }, (_, i) => { const a = -1.5708 + i * .6283, r = i % 2 ? 2.8 : 8; return [17 + Math.cos(a) * r, 9 + Math.sin(a) * r]; });
    s.poly(star, { m: 'gold', glow: .6, bevel: 2 });
    win(s, 19, 43, 6, 8); win(s, 31, 43, 6, 8); door(s, 28, h - 1, 10, 15);
  },
  rank(s, w, h) {
    for (const [a, y] of [[2, h - 6], [7, h - 12]]) box(s, a, y, w - a, y + 6, STONE, { bevel: 2, tex: brick });
    s.poly([[13, h - 12], [16, 30], [30, 30], [33, h - 12]], { m: STONE, bevel: 7, tex: (u, v, x, y) => (noise(x * .3, y * .3) > .68 ? -1 : 0) });
    for (let y = 38; y < h - 16; y += 6) s.dots([18, 19, 20, 21, 22, 23, 24, 25, 26, 27].filter(x => (x + y) % 4).map(x => [x, y]), '#e8b850', .6);
    for (const q of [-1, 1]) weapon(s, 23 + q * 17, h - 8, q > 0 ? 2 : 1, 30);
    box(s, 14, 27, 32, 31, IRON, { bevel: 1 }); box(s, 20, 21, 26, 28, 'copper', { bevel: 2 });
    s.part(13, 6, 33, 22, (x, y) => { const u = (x - 23) / 9.5, v = (y - 7) / 15, d = u * u + v * v; return d > 1 || v < 0 ? null : { n: [u, v * .4, Math.sqrt(1 - d)], u, v }; }, { m: 'gold', glow: .25, spec: 1 });
    for (const q of [-1, 1]) s.tube([[23 + q * 9, 9, 1.8], [23 + q * 15, 8, 1.4], [23 + q * 16, 1, .4]], { m: 'bone' });
    s.dots([[19, 10], [19, 11], [20, 9]], '#fff8d8');
  }
};


export const SIZE = { star: [56, 72], rank: [46, 70], academy: [80, 76], board: [46, 46], notice: [48, 46], shop: [62, 60], armor: [58, 58], forge: [62, 64], storage: [62, 58] };
/* 光暈位置（全景座標，相對底邊中央）：[dx, dy, 半寬, 半高, 顏色] */
export const HALO = { academy: [[0, -22]], shop: [[-14, -14]], armor: [[-12, -20]], forge: [[-13, -14, 30, 24, '#ff7020']], storage: [[-5, -38]], star: [[-11, -63]], rank: [[0, -56]], board: [[0, -20]], notice: [[0, -20]] };
/* 佔地 3 格＝144 像素：太寬的（教學大樓）縮一點才不壓到鄰居；看板類原本窄，放大才蓋得住它擋路的範圍 */
export const kOf = id => (id === 'academy' ? 2.3 : id === 'board' || id === 'notice' ? 2.9 : K);

const over = (dst, src, x0, y0, s = 1) => {
  const a = dst.data, b = src.data;
  for (let j = 0; j < src.h * s; j++) for (let i = 0; i < src.w * s; i++) {
    const q = ((j / s | 0) * src.w + (i / s | 0)) * 4, x = x0 + i, y = y0 + j;
    if (b[q + 3] <= 127 || x < 0 || y < 0 || x >= dst.w || y >= dst.h) continue;
    const n = (y * dst.w + x) * 4; a[n] = b[q]; a[n + 1] = b[q + 1]; a[n + 2] = b[q + 2]; a[n + 3] = 255;
    if (dst.glow) dst.glow[y * dst.w + x] = 0;
  }
  return dst;
};

/* 施工中：整棟變灰（窗不亮），外面搭鷹架，跟「等級不夠」（顏色正常、掛鎖）一眼分得開 */
function* scaffold(img) {
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) { const l = (d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11) * .55 + 16; d[i] = l; d[i + 1] = l; d[i + 2] = l * 1.12; }
  img.glow.fill(0);
  const { w, h } = img, S = coreSprite(w, h), top = h * .34, base = h - 5;
  const bar = (a, b, r = 3) => S.tube([[...a, r], [...b, r]], { m: 'wood', straight: true });
  const xs = [9, w * .5, w - 10];
  xs.forEach(x => bar([x, base], [x, top]));
  yield;
  [top + 6, (top + base) / 2].forEach(y => { S.poly([[3, y], [w - 3, y], [w - 3, y + 7], [3, y + 7]], { m: 'gold', bevel: 2, bias: -.15, tex: TEX.wood(1) }); });
  bar([xs[0], base - 4], [xs[1], (top + base) / 2 + 8], 2); bar([xs[2], base - 4], [xs[1], (top + base) / 2 + 8], 2);
  yield;
  const lit = light(S, LOOK);
  yield;
  return over(img, lit, 0, 0);
}

export function* building(id, state) {
  const [w, h] = SIZE[id], k = kOf(id), S = canvasFor(w, h, k, (s, a, b) => BUILD[id](s, a, b));
  yield;
  const img = shine(S);
  if (state === 'wip') { yield; return yield* scaffold(img); }
  if (state === 'locked') { const ic = iconImage('lock'); over(img, ic, Math.round(img.w / 2 - 24), img.h - 66, 1.5); }
  return img;
}
export const haloOf = id => (HALO[id] || []).map(([dx, dy, rx = 22, ry = 18, c = '#ffb850']) => { const k = kOf(id); return { dx: dx * k, dy: dy * k, rx: rx * k, ry: ry * k, c }; });

/* 樹：扭曲的粗幹＋分層尖葉（跟戰鬥場景同一套畫法），顏色壓低 */
const BARK = ['#a8906c', '#86684c', '#664a3a', '#48322e', '#2e2028', '#1c1420'];
const LEAF = [['#a8b070', '#7e8c50', '#586c42', '#3c5038', '#28382e', '#182226'], ['#c89860', '#a06c42', '#784a34', '#56322c', '#382026', '#22141e'], ['#90a888', '#68846a', '#4a6456', '#324644', '#213034', '#141e26']];
/* 樹根前幾叢枯草，樹才像長在地上 */
function tufts(img, seed) {
  const G = [[148, 138, 82], [108, 106, 66], [35, 46, 42]], mid = img.w >> 1;
  for (let n = 0; n < 14; n++) {
    const x = mid - 20 + ((n * 13 + seed * 7) % 41), tall = 3 + ((n * 5 + seed) % 5), lean = (n % 3) - 1;
    for (let k = 0; k < tall; k++) { const px = x + (k > tall / 2 ? lean : 0), py = img.h - 2 - k; if (px >= 0 && px < img.w && py >= 0) img.data.set([...G[k > tall - 3 ? 0 : k > 1 ? 1 : 2], 255], (py * img.w + px) * 4); }
  }
  return img;
}
export function tree(i, low = false) {
  /* low＝地圖最下面兩排與上下外圈：矮一截，才不會把水池和傳送門蓋住 */
  const img = pineLike(LOOK, { bark: BARK, leaf: LEAF[i % 3] }, 60 + i * 7, low ? .44 : .66 + (i % 2) * .07);
  return tufts(img, i);
}

const PROP = {
  barrel: [12, 14, s => { s.ell(6, 8, 5, 6, { m: 'wood', tex: grain, bias: -.1 }); box(s, 1, 4, 11, 6, IRON); box(s, 1, 10, 11, 12, IRON); nail(s, 3, 4); nail(s, 8, 10); }],
  crate: [13, 13, s => { box(s, 1, 1, 12, 12, TIMBER, { bevel: 3, tex: grain }); s.tube([[2, 2, .9], [11, 11, .9]], { m: IRON }); for (const [a, b] of [[2, 2], [10, 2], [2, 10], [10, 10]]) nail(s, a, b); }],
  /* 原本是草堆：換成疊起來的魔物骨 */
  hay: [18, 13, s => { for (const [a, b, c, d] of [[2, 10, 14, 6], [3, 6, 16, 11], [5, 11, 17, 9]]) { s.tube([[a, b, 1.3], [c, d, 1.3]], { m: 'bone' }); s.ell(a, b, 2, 1.8, { m: 'bone' }); s.ell(c, d, 2, 1.8, { m: 'bone' }); } skull(s, 9, 6, .6); }],
  /* 原本是稻草人：換成滿是刀痕的訓練木樁 */
  scarecrow: [18, 26, s => {
    box(s, 4, 23, 14, 25, STONE, { bevel: 1 }); s.poly([[6, 24], [6, 5], [8, 3], [10, 3], [12, 5], [12, 24]], { m: TIMBER, bevel: 3, tex: grain });
    s.tube([[2, 10, 1.4], [16, 10, 1.4]], { m: TIMBER, straight: true });
    for (const y of [8, 17]) { box(s, 5, y, 13, y + 2, THATCH, { bevel: 1, tex: (u, v, x) => (x % 2 ? -1 : 0) }); }
    box(s, 6, 3, 12, 5, IRON); for (const [a, b, c, d] of [[7, 12, 11, 15], [11, 12, 8, 16], [7, 19, 11, 21]]) s.tube([[a, b, .45], [c, d, .45]], { m: PAPER, straight: true });
    s.ell(3, 12, 2.8, 3.2, { m: IRON, spec: .6 }); nail(s, 3, 12);
  }],
  bench: [20, 12, s => { s.tube([[2, 6, 3], [18, 6, 3]], { m: TIMBER, straight: true, tex: grain }); s.ell(18, 6, 2, 3, { m: HIDE }); box(s, 3, 8, 6, 11, STONE); box(s, 14, 8, 17, 11, STONE); patch(s, 7, 3, 6, 4); }],
  sign: [14, 16, s => { strut(s, 6, 6, 9, 15); s.poly([[1, 3], [11, 2], [14, 5], [11, 9], [1, 8]], { m: TIMBER, bevel: 2, tex: grain }); s.tube([[3, 4.5, .5], [10, 4.5, .5]], { m: PAPER }); s.tube([[3, 6.5, .5], [8, 6.5, .5]], { m: PAPER }); skull(s, 7.5, 1.5, .4); }],
  /* 信箱維持「藍箱紅旗」好認，改成包鐵的 */
  mailbox: [16, 22, s => { strut(s, 6, 12, 10, 21); const m = ['#b0c4cc', '#7c98a8', '#587486', '#3c5266', '#263446', '#161e2e']; s.ell(8, 8, 6.4, 6, { m }); box(s, 2, 8, 14, 14, m); box(s, 2, 8, 14, 9.5, IRON, { bevel: 1 }); box(s, 5, 10, 11, 12, 'dark'); for (const [a, b] of [[3, 12], [12, 12]]) nail(s, a, b); box(s, 13, 1, 14.5, 10, IRON); s.poly([[14.5, 1], [16, 2], [15, 4], [16, 6], [14.5, 6]], { m: CRIMSON, glow: .3 }); }]
};
/* 只當背景的布置（木樁柵欄、骨柱、戰旗、武器架），放在地圖外圈，不影響走路 */
const SCENERY = {
  fence: [24, 22, s => { for (let i = 0; i < 4; i++) { const x = 1 + i * 6, t = 2 + (i * 7) % 4; s.poly([[x, 22], [x, t + 4], [x + 2.5, t], [x + 5, t + 4], [x + 5, 22]], { m: TIMBER, bevel: 2, tex: grain, bias: i % 2 ? -.08 : 0 }); } for (const y of [10, 17]) { s.tube([[0, y, 1], [24, y + 1, 1]], { m: THATCH, straight: true }); } }],
  /* 左右兩側的柵欄一根一根疊，看起來才是往後延伸的木樁牆，不是梯子 */
  stake: [8, 24, s => { s.poly([[1, 24], [1, 7], [4, 1], [7, 7], [7, 24]], { m: TIMBER, bevel: 2.5, tex: grain }); }],
  totem: [22, 36, s => { strut(s, 9, 10, 13, 35); s.tube([[4, 17, 1], [18, 17, 1]], { m: TIMBER, straight: true }); flag(s, 4, 17, 5, 10); skull(s, 11, 9, 1); skull(s, 11, 23, .55); }],
  warflag: [20, 40, s => { s.tube([[3, 39, 1.3], [3, 3, 1.1]], { m: TIMBER, straight: true }); s.poly([[1, 4], [3, 0], [5, 4]], { m: 'steel', bevel: 1 }); flag(s, 4, 5, 15, 22); skull(s, 11, 14, .5); }],
  arms: [20, 28, s => rack(s, 1, 27, 3)],
  drying: [24, 24, s => { strut(s, 1, 2, 4, 23); strut(s, 20, 2, 23, 23); beam(s, 0, 3, 24, 5); hide(s, 5, 7, 14, 13); }]
};
export const SCENERY_KEYS = Object.keys(SCENERY);
export const PROP_KEYS = [...Object.keys(PROP), 'lamp'];
export function prop(k) {
  if (k === 'lamp') {
    /* 鐵柱吊燈籠；要比人高，不能照全景放大（放大後燈柱太粗） */
    const s = sprite(30, 96);
    box(s, 13, 14, 17, 90, IRON); box(s, 7, 88, 23, 94, STONE, { bevel: 3 }); box(s, 11, 82, 19, 88, IRON);
    s.tube([[15, 12, 1.6], [15, 5, 1.6], [6, 4, 1.2]], { m: IRON }); s.tube([[15, 24, 1], [6, 5, .8]], { m: IRON });
    box(s, 8, 14, 22, 30, LAMP, { glow: 1, bevel: 4 }); for (const x of [8, 14.5, 21]) box(s, x, 13, x + 1.5, 31, IRON, { bevel: 1 }); box(s, 6, 30, 24, 34, IRON);
    s.poly([[5, 14], [15, 5], [25, 14]], { m: IRON, bevel: 4 });
    flag(s, 16, 40, 9, 20);
    return shine(s);
  }
  const [w, h, draw] = PROP[k];
  return big(w, h, 2.4, s => draw(s));
}
export function scenery(k) { const [w, h, draw] = SCENERY[k]; return big(w, h, 2.3, s => draw(s)); }

export function fountain() {
  /* 粗石水池，中間是一塊插著兩支巨牙的岩石 */
  return big(48, 40, 2.4, s => {
    s.ell(24, 31, 23, 8, { m: STONE, tex: brick }); s.ell(24, 29, 19, 5.6, { m: ['#c8e0e0', '#88b4bc', '#5c8494', '#3c586c', '#283c54', '#182438'], flat: .7, glow: .3, tex: (u, v) => Math.sin(Math.hypot(u, v) * 16) * .8 });
    s.poly([[17, 30], [20, 17], [24, 13], [29, 18], [31, 30]], { m: STONE, bevel: 3, tex: (u, v, x, y) => (noise(x * .2, y * .2) > .62 ? -1 : 0) });
    for (const q of [-1, 1]) s.tube([[24 + q * 4, 22, 2.6], [24 + q * 13, 14, 2], [24 + q * 12, 4, .4]], { m: 'bone', bias: q > 0 ? -.12 : 0 });
    skull(s, 24, 18, 1);
    for (const q of [-1, 1]) s.tube([[24 + q * 3, 23, .8], [24 + q * 8, 25, .7], [24 + q * 9, 29, .5]], { m: ['#e8f8f8', '#c0e0e4', '#90c0cc', '#6090a8', '#406484', '#283c60'], glow: .6 });
  });
}
export function gate() {
  return big(48, 46, 2.7, s => {
    s.tube([[7, 45, 5.4], [8, 22, 5], [15, 9, 4.6], [24, 5, 4.6], [33, 9, 4.6], [40, 22, 5], [41, 45, 5.4]], { m: STONE, tex: TEX.rock(.7) });
    s.part(12, 9, 36, 45, (px, py) => (Math.hypot(px - 24, Math.min(0, py - 24)) < 12.5 && Math.abs(px - 24) < 12.5 ? { n: [0, 0, 1], u: (px - 24) / 13, v: (py - 26) / 18 } : null), { m: ['#d8c8f0', '#9c78d0', '#6c4ca8', '#48307c', '#2c1c54', '#180e34'], glow: .62, tex: (u, v) => Math.sin(Math.hypot(u, v) * 9 - Math.atan2(v, u) * 2) * 1.8 });
    for (const [x, y] of [[8, 34], [9, 22], [15, 10], [33, 10], [39, 22], [40, 34]]) { box(s, x - 3, y, x + 3, y + 2.5, IRON, { bevel: 1 }); s.dot(x, y + 4, '#b490f0', 1); }
    for (const q of [-1, 1]) { s.tube([[24 + q * 9, 6, 2.6], [24 + q * 18, 3, 1.8], [24 + q * 20, -0, .5]], { m: 'bone' }); }
    skull(s, 24, 7, 1.15);
  }, .6);
}

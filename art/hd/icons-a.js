// HD-2D 道具與介面圖示（32×32）：取代介面上的 emoji 與 art/icons.js 的小圖。樣品，還沒接進遊戲。
// 縮到 0.75 倍（24px）還要認得出來，所以每個圖示只放一個大形狀，線條至少 2 格寬，不放小裝飾。
import { sprite, light, rampOf } from './core.js';

const flat = c => [c, c, c, c, c, c];
const INK = '#2a1626';
const P = (s, pts, m, o = {}) => s.poly(pts, { m, bevel: 2.5, ...o });
const T = (s, pts, m, o = {}) => s.tube(pts, { m, ...o });
const E = (s, x, y, rx, ry, m, o = {}) => s.ell(x, y, rx, ry, { m, ...o });
const line = (s, pts, c, w = 1.1, id = 'ln') => s.tube(pts.map(([x, y]) => [x, y, w]), { m: flat(c), flat: 1, glow: 1, straight: true, id });
const star = (cx, cy, R, r) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r : R; return [cx + Math.cos(a) * k, cy + Math.sin(a) * k]; });
const heartPts = (x, y, k) => [[0, -5], [3, -9], [8, -10], [12, -6], [12, 0], [7, 6], [0, 12], [-7, 6], [-12, 0], [-12, -6], [-8, -10], [-3, -9]].map(([a, b]) => [x + a * k, y + b * k]);
const shieldPts = [[16, 3], [27, 7], [26, 19], [22, 25], [16, 29], [10, 25], [6, 19], [5, 7]];
const flame = s => { P(s, [[16, 2], [22, 10], [23, 7], [27, 16], [26, 24], [21, 29], [11, 29], [6, 24], [5, 17], [9, 10], [11, 15], [13, 8]], 'lava', { glow: .75, id: 'f1' }); P(s, [[16, 13], [21, 20], [20, 26], [16, 28], [12, 26], [11, 21]], flat('#ffe27a'), { glow: 1, id: 'f2' }); E(s, 16, 25, 2.4, 2.8, flat('#fffbe0'), { glow: 1, id: 'f3' }); };
const paper = (s, x0, y0, x1, y1, id = 'paper') => P(s, [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], 'bone', { bevel: 1.5, id });
const envelope = s => { P(s, [[3, 8], [29, 8], [29, 26], [3, 26]], 'bone', { bevel: 1.5, id: 'env' }); line(s, [[4, 10], [16, 19], [28, 10]], '#a98f78', 1); };
const lockBody = (s, m) => { P(s, [[7, 14], [25, 14], [26, 16], [26, 27], [24, 29], [8, 29], [6, 27], [6, 16]], m, { bevel: 4, spec: .7, id: 'lb' }); E(s, 16, 20, 2.6, 2.6, flat(INK), { glow: 1, id: 'kh' }); line(s, [[16, 21], [16, 25]], INK, 1.3, 'kh'); };
const bottle = (s, liquid) => {
  P(s, [[12, 4], [20, 4], [20, 8], [19, 8], [19, 13], [25, 19], [26, 24], [22, 29], [10, 29], [6, 24], [7, 19], [13, 13], [13, 8], [12, 8]], 'white', { bevel: 3, id: 'glass', spec: .8 });
  P(s, [[9, 20], [23, 20], [24, 24], [21, 27], [11, 27], [8, 24]], liquid, { bevel: 4, id: 'liq', glow: .35 });
  P(s, [[12, 2], [20, 2], [20, 6], [12, 6]], 'wood', { bevel: 1.5, id: 'cork' });
  line(s, [[11, 21], [11, 23]], '#ffffff', 1, 'hl');
};
const stone = (s, m) => { P(s, [[9, 5], [21, 4], [28, 13], [25, 25], [14, 29], [5, 22], [4, 12]], m, { bevel: 6, spec: .8, id: 'st' }); P(s, [[11, 10], [19, 8], [23, 14], [16, 19], [9, 16]], m, { bevel: 2, bias: .2, id: 'face' }); line(s, [[11, 9], [14, 8]], '#ffffff', 1.1, 'hl'); };
const bubble = (s, x, y, r, m) => E(s, x, y, r, r, m, { spec: .9, id: 'b' + x });

/* 三種名次靠顏色分，沿用舊版 art/icons.js 的金銀銅 */
const medal = (s, m) => { [-1, 1].forEach(k => P(s, [[16 + k * 2, 14], [16 + k * 10, 2], [16 + k * 3, 2], [16 - k * 3, 11]], k < 0 ? 'red' : 'blue', { bevel: 1, id: 'r' + k })); E(s, 16, 21, 9.5, 9.5, m, { id: 'm', spec: .8, flat: .4 }); P(s, star(16, 21.5, 6, 2.8), m, { bevel: 1, bias: .3, id: 's' }); };

export const ICON = {
  /* 貨幣與成長 */
  coin: s => { E(s, 16, 16, 13, 13, 'gold', { spec: .7, id: 'c', flat: .5 }); E(s, 16, 16, 9, 9, 'gold', { bias: -.22, id: 'in', flat: .7 }); P(s, [[10, 10], [22, 10], [22, 14], [18, 14], [18, 24], [14, 24], [14, 14], [10, 14]], 'gold', { bevel: 1.5, bias: .25, id: 'A' }); },
  exp: s => P(s, star(16, 17, 14, 6.5), 'gold', { bevel: 5, spec: .8, id: 's', glow: .2 }),
  /* 道具（data/shop.js ITEM_DEFS、data/ust.js） */
  potion: s => bottle(s, 'red'),
  renameCard: s => { paper(s, 3, 7, 29, 25); P(s, [[3, 7], [29, 7], [29, 11], [3, 11]], 'purple', { bevel: 1, id: 'top' }); E(s, 10, 17, 3.2, 3.2, 'blue', { id: 'head' }); P(s, [[5, 24], [7, 20], [13, 20], [15, 24]], 'blue', { id: 'bd' }); line(s, [[18, 16], [26, 16]], '#6e41a6', 1.2); line(s, [[18, 21], [24, 21]], '#6e41a6', 1.2, 'l2'); },
  protectStone: s => { P(s, [[9, 3], [23, 3], [29, 11], [29, 22], [22, 29], [10, 29], [3, 22], [3, 11]], 'teal', { bevel: 6, spec: .9, id: 'st' }); P(s, [[10, 9], [22, 9], [21, 18], [16, 24], [11, 18]], flat('#fff6c8'), { glow: 1, bevel: 1, id: 'em' }); line(s, [[16, 12], [16, 19]], '#2a7f86', 1.4, 'c1'); line(s, [[13, 15], [19, 15]], '#2a7f86', 1.4, 'c1'); },
  voucher: s => { P(s, [[2, 8], [30, 8], [30, 13], [27, 16], [30, 19], [30, 24], [2, 24], [2, 19], [5, 16], [2, 13]], 'blue', { bevel: 2, id: 't' }); P(s, [[16, 9], [19, 13], [18, 19], [14, 19], [13, 13]], 'steel', { bevel: 1.5, spec: .8, id: 'bl' }); T(s, [[11, 20, 1.3], [21, 20, 1.3]], 'gold', { id: 'gd', straight: true }); T(s, [[16, 21, 1.4], [16, 23, 1.4]], 'leather', { id: 'gp' }); },
  ustGray: s => stone(s, 'stone'),
  ustGreen: s => stone(s, 'green'),
  ustBlue: s => stone(s, 'blue'),
  blueprint: s => { P(s, [[6, 6], [27, 6], [27, 26], [6, 26]], 'blue', { bevel: 1.5, id: 'p', bias: -.08 }); T(s, [[5, 6, 3], [28, 6, 3]], 'bone', { id: 'r1', straight: true }); T(s, [[5, 26, 3], [28, 26, 3]], 'bone', { id: 'r2', straight: true }); line(s, [[11, 21], [20, 12]], '#e2fbff', 1.2); line(s, [[17, 11], [22, 16]], '#e2fbff', 1.2, 'l2'); },
  material: s => { P(s, [[9, 6], [23, 6], [29, 13], [16, 29], [3, 13]], 'teal', { bevel: 3, spec: 1, id: 'g' }); line(s, [[5, 13], [27, 13]], '#dbfff0', .8); line(s, [[12, 7], [10, 13], [16, 27]], '#dbfff0', .7, 'l2'); },
  /* 信件與禮物 */
  mail: s => { envelope(s); E(s, 16, 19, 4, 4, 'red', { id: 'seal', spec: .6 }); },
  mailOpen: s => { P(s, [[3, 14], [16, 3], [29, 14]], 'bone', { bevel: 1.5, id: 'flap', bias: -.2 }); paper(s, 8, 7, 24, 22, 'letter'); line(s, [[11, 11], [21, 11]], '#8c7a6c', 1); line(s, [[11, 15], [19, 15]], '#8c7a6c', 1, 'l2'); P(s, [[3, 14], [16, 22], [29, 14], [29, 28], [3, 28]], 'bone', { bevel: 1.5, id: 'env' }); line(s, [[4, 27], [14, 21]], '#a98f78', .8, 'e1'); line(s, [[28, 27], [18, 21]], '#a98f78', .8, 'e2'); },
  gift: s => { P(s, [[5, 15], [27, 15], [27, 29], [5, 29]], 'red', { bevel: 2, id: 'box' }); P(s, [[3, 10], [29, 10], [29, 16], [3, 16]], 'red', { bevel: 2, id: 'lid', bias: .08 }); P(s, [[13.5, 10], [18.5, 10], [18.5, 29], [13.5, 29]], 'gold', { bevel: 1, id: 'rb' }); [-1, 1].forEach(k => T(s, [[16, 9, 1.6], [16 + k * 6, 3, 2.6], [16 + k * 9, 7, 2], [16 + k * 2, 10, 1.6]], 'gold', { id: 'bow' + k })); },
  /* 戰鬥 */
  heart: s => { P(s, heartPts(16, 15, 1.12), 'red', { bevel: 7, spec: .8, id: 'h' }); E(s, 10, 11, 2.4, 2, flat('#ffe0c4'), { glow: 1, id: 'hl' }); },
  heal: s => { P(s, heartPts(16, 15, 1.12), 'pink', { bevel: 6, id: 'h' }); P(s, [[13, 8], [19, 8], [19, 12], [23, 12], [23, 18], [19, 18], [19, 22], [13, 22], [13, 18], [9, 18], [9, 12], [13, 12]], flat('#ffffff'), { glow: 1, bevel: 1, id: 'x' }); },
  combo: s => { const burst = (r, k) => Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, d = i % 2 ? k : r; return [16 + Math.cos(a) * d, 16 + Math.sin(a) * d]; }); P(s, burst(15.5, 9), 'orange', { bevel: 2, glow: .5, id: 'o' }); P(s, burst(10, 6), flat('#ffe27a'), { glow: 1, bevel: 1, id: 'm' }); line(s, [[11, 18], [16, 13], [21, 18]], '#c8402a', 1.6, 'v1'); line(s, [[11, 23], [16, 18], [21, 23]], '#c8402a', 1.6, 'v2'); },
  shield: s => { P(s, shieldPts, 'steel', { bevel: 3, spec: .7, id: 'r' }); P(s, [[16, 7], [23, 9.5], [22, 18], [16, 25], [10, 18], [9, 9.5]], 'blue', { bevel: 4, id: 'g' }); P(s, star(16, 15, 6, 2.8), 'gold', { bevel: 1.5, id: 's' }); },
  dodge: s => { [[7, 14, 'blue'], [16, 24, 'blue'], [25, 14, 'blue']].forEach(([y, len], i) => T(s, [[2 + i * 2, y + 2, .6], [2 + len, y + 2, 1.8]], flat('#93dcf7'), { glow: 1, id: 'w' + i, straight: true })); P(s, [[13, 4], [30, 16], [13, 28], [17, 16]], 'blue', { bevel: 3, spec: .6, id: 'a' }); },
  sword: s => { P(s, [[27, 2], [30, 5], [15, 22], [10, 17]], 'steel', { bevel: 2, spec: 1, id: 'b' }); T(s, [[7, 15, 2], [17, 25, 2]], 'gold', { id: 'g', straight: true }); T(s, [[10, 22, 2], [4, 28, 2]], 'leather', { id: 'h', straight: true }); E(s, 4, 28, 3, 3, 'gold', { id: 'p' }); },
  target: s => { E(s, 16, 16, 13.5, 13.5, 'red', { flat: .8, id: 'a' }); E(s, 16, 16, 9.5, 9.5, 'white', { flat: .8, id: 'b' }); E(s, 16, 16, 5.5, 5.5, 'red', { flat: .8, id: 'c' }); E(s, 16, 16, 2, 2, flat('#ffe07a'), { glow: 1, id: 'd' }); },
  down: s => { E(s, 14, 19, 11, 11, 'blue', { id: 'm', flat: .3 }); [[18, 5, 6], [25, 14, 4]].forEach(([x, y, w], i) => line(s, [[x, y], [x + w, y], [x, y + w], [x + w, y + w]], '#fffbe0', 1.3, 'z' + i)); line(s, [[8, 19], [12, 19]], INK, 1, 'e1'); line(s, [[16, 19], [20, 19]], INK, 1, 'e2'); },
  burn: s => { flame(s); E(s, 12, 22, 1.8, 2.4, flat(INK), { glow: 1, id: 'e1' }); E(s, 20, 22, 1.8, 2.4, flat(INK), { glow: 1, id: 'e2' }); },
  /* 中毒畫成冒泡的紫水滴，不用骷髏：對象是小學生 */
  poison: s => { P(s, [[14, 5], [20, 14], [23, 20], [21, 26], [14, 29], [7, 26], [5, 20], [8, 14]], 'purple', { bevel: 7, spec: .8, id: 'd' }); bubble(s, 25, 9, 4, 'green'); bubble(s, 27, 20, 2.5, 'green'); line(s, [[10, 19], [10, 22]], '#f9dcff', 1.2); },
  ice: s => { [0, 60, 120].forEach(d => { const a = (d - 90) * Math.PI / 180, x = Math.cos(a), y = Math.sin(a); line(s, [[16 - x * 13, 16 - y * 13], [16 + x * 13, 16 + y * 13]], '#93dcf7', 1.5, 'i'); [-1, 1].forEach(k => { const cx = 16 + x * 8 * k, cy = 16 + y * 8 * k; [-1, 1].forEach(j => { const b = a + j * .8; line(s, [[cx, cy], [cx + Math.cos(b) * 5 * k, cy + Math.sin(b) * 5 * k]], '#93dcf7', 1, 'i'); }); }); }); E(s, 16, 16, 3, 3, flat('#e2fbff'), { glow: 1, id: 'c' }); },
  fast: s => P(s, [[18, 2], [6, 18], [13, 18], [10, 30], [26, 12], [18, 12], [23, 2]], 'gold', { bevel: 2.5, spec: .8, glow: .3, id: 'z' }),
  soundOn: s => { P(s, [[4, 11], [10, 11], [18, 4], [18, 28], [10, 21], [4, 21]], 'steel', { bevel: 2, id: 'sp' }); [[22, 6], [26, 10]].forEach(([x, h], i) => T(s, [[x - 1, 16 - h, 1.3], [x + 2, 16, 1.3], [x - 1, 16 + h, 1.3]], flat('#93dcf7'), { glow: 1, id: 'w' + i })); },
  soundOff: s => { P(s, [[4, 11], [10, 11], [18, 4], [18, 28], [10, 21], [4, 21]], 'steel', { bevel: 2, id: 'sp' }); line(s, [[21, 11], [30, 21]], '#e8503f', 2); line(s, [[30, 11], [21, 21]], '#e8503f', 2, 'l2'); },
  /* 屬性（data/monsters.js elem） */
  elemFire: s => { E(s, 16, 16, 14, 14, 'red', { id: 'o' }); P(s, [[16, 5], [21, 12], [23, 19], [20, 25], [12, 25], [9, 19], [11, 13], [14, 16]], flat('#ffd94a'), { glow: 1, id: 'f', bevel: 1 }); },
  elemWater: s => { E(s, 16, 16, 14, 14, 'blue', { id: 'o' }); P(s, [[16, 5], [21, 13], [23, 19], [20, 25], [16, 26], [12, 25], [9, 19], [11, 13]], flat('#e2fbff'), { glow: 1, id: 'd', bevel: 1 }); },
  elemWood: s => { E(s, 16, 16, 14, 14, 'green', { id: 'o' }); P(s, [[25, 6], [24, 18], [17, 24], [9, 23], [8, 15], [14, 9]], flat('#f1ffb4'), { glow: 1, id: 'l', bevel: 1 }); line(s, [[7, 26], [20, 12]], '#2a5e44', 1.2); },
  elemLight: s => { E(s, 16, 16, 14, 14, 'gold', { id: 'o' }); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; line(s, [[16 + Math.cos(a) * 7.5, 16 + Math.sin(a) * 7.5], [16 + Math.cos(a) * 11, 16 + Math.sin(a) * 11]], '#fffbe0', 1.3, 'r'); } E(s, 16, 16, 5, 5, flat('#fffbe0'), { glow: 1, id: 'c' }); },
  elemDark: s => { E(s, 16, 16, 14, 14, 'purple', { id: 'o', bias: -.15 }); P(s, [[19, 5], [13, 9], [11, 16], [14, 22], [20, 24], [25, 21], [21, 27], [13, 27], [7, 21], [6, 14], [10, 7]], flat('#f9dcff'), { glow: 1, id: 'm', bevel: 1 }); },
  /* 介面與選單 */
  lock: s => { T(s, [[10, 15, 2.2], [10, 7, 2.2], [16, 3, 2.2], [22, 7, 2.2], [22, 15, 2.2]], 'steel', { id: 'sh', spec: .6 }); lockBody(s, 'gold'); },
  unlock: s => { T(s, [[20, 15, 2.2], [20, 6, 2.2], [24, 3, 2.2], [28.5, 7, 2.2], [28.5, 11, 2.2]], 'steel', { id: 'sh', spec: .6 }); lockBody(s, 'green'); },
  quest: s => { T(s, [[14, 18, .5], [6, 29, 1.4]], 'steel', { id: 'n', straight: true }); P(s, [[17, 3], [29, 15], [25, 16], [21, 20], [20, 25], [7, 12], [12, 11], [16, 7]], 'red', { bevel: 4, spec: .7, id: 'p' }); },
  weekly: s => { paper(s, 4, 6, 28, 29); P(s, [[4, 5], [28, 5], [28, 13], [4, 13]], 'red', { bevel: 1, id: 'h' }); [9, 23].forEach(x => T(s, [[x, 3, 1.6], [x, 8, 1.6]], 'steel', { id: 'r' + x, straight: true })); [10, 16, 22].forEach(x => [18, 24].forEach(y => E(s, x, y, 2, 2, flat(x === 16 && y === 24 ? '#e8503f' : '#8c7a6c'), { glow: 1, id: 'd' + x + y }))); },
  side: s => { P(s, [[9, 3], [28, 3], [28, 23], [9, 23]], 'cloth', { bevel: 1, id: 'b', bias: -.15 }); P(s, [[3, 9], [12, 9], [15, 13], [25, 13], [25, 29], [3, 29]], 'orange', { bevel: 2, id: 'f' }); line(s, [[8, 19], [20, 19]], '#fff3c0', 1); line(s, [[8, 24], [17, 24]], '#fff3c0', 1, 'l2'); },
  done: s => { E(s, 16, 16, 14, 14, 'green', { id: 'o', flat: .3 }); line(s, [[8, 16], [14, 22], [24, 10]], '#ffffff', 2.4); },
  close: s => { E(s, 16, 16, 14, 14, 'red', { id: 'o', flat: .3 }); line(s, [[10, 10], [22, 22]], '#ffffff', 2.4); line(s, [[22, 10], [10, 22]], '#ffffff', 2.4, 'l2'); },
  forge: s => { P(s, [[3, 17], [8, 15], [29, 15], [28, 19], [22, 21], [21, 25], [26, 29], [8, 29], [13, 25], [12, 21], [6, 20]], 'dark', { bevel: 2.5, spec: .6, id: 'an' }); T(s, [[14, 13, 1.6], [25, 3, 1.6]], 'wood', { id: 'h', straight: true }); P(s, [[8, 6], [13, 2], [20, 10], [15, 14]], 'steel', { bevel: 2, spec: .9, id: 'hd' }); },
  salvage: s => { [0, 1, 2].forEach(i => { const a = i * 2.094 - 1.571, p = d => [16 + Math.cos(a + d) * 10.5, 16 + Math.sin(a + d) * 10.5]; T(s, [[...p(0), 2.4], [...p(.7), 2.4], [...p(1.35), 2.4]], 'green', { id: 'a' + i }); const e = p(1.45), t = a + 1.45 + 1.571, c = Math.cos(t), n = Math.sin(t); P(s, [[e[0] - n * 5, e[1] + c * 5], [e[0] + c * 6, e[1] + n * 6], [e[0] + n * 5, e[1] - c * 5]], 'green', { bevel: 1.5, id: 'h' + i }); }); },
  shop: s => { P(s, [[6, 8], [29, 8], [26, 20], [10, 20]], 'steel', { bevel: 2, id: 'cart' }); T(s, [[2, 4, 1.4], [6, 5, 1.4], [10, 22, 1.4], [26, 23, 1.4]], 'dark', { id: 'fr', straight: true }); [[12, 27], [24, 27]].forEach(([x, y]) => E(s, x, y, 3.2, 3.2, 'dark', { id: 'w' + x })); [14, 20].forEach(x => line(s, [[x, 10], [x + 1, 18]], '#4a5270', .8, 'g' + x)); },
  storage: s => { P(s, [[4, 9], [28, 9], [28, 29], [4, 29]], 'wood', { bevel: 2.5, id: 'box' }); P(s, [[4, 9], [9, 3], [23, 3], [28, 9]], 'wood', { bevel: 1.5, id: 'top', bias: .15 }); P(s, [[13, 3], [19, 3], [19, 18], [13, 18]], 'bone', { bevel: 1, id: 'tape' }); line(s, [[6, 24], [26, 24]], '#4a2f2a', .9); },
  bag: s => { T(s, [[11, 9, 1.8], [11, 3, 1.8], [21, 3, 1.8], [21, 9, 1.8]], 'leather', { id: 'st' }); P(s, [[8, 7], [24, 7], [28, 14], [28, 27], [25, 30], [7, 30], [4, 27], [4, 14]], 'orange', { bevel: 6, id: 'b' }); P(s, [[9, 19], [23, 19], [23, 27], [9, 27]], 'leather', { bevel: 2, id: 'pk' }); P(s, [[6, 10], [26, 10], [24, 16], [8, 16]], 'leather', { bevel: 2, id: 'fl' }); E(s, 16, 16, 2.4, 2.4, 'gold', { id: 'bk', spec: .8 }); },
  trophy: s => { [-1, 1].forEach(k => T(s, [[16 + k * 8, 7, 1.6], [16 + k * 14, 8, 1.6], [16 + k * 12, 15, 1.6], [16 + k * 6, 17, 1.6]], 'gold', { id: 'h' + k })); P(s, [[7, 3], [25, 3], [23, 15], [19, 20], [13, 20], [9, 15]], 'gold', { bevel: 5, spec: .9, id: 'cup' }); T(s, [[16, 19, 2], [16, 25, 2]], 'gold', { id: 'stem', straight: true }); P(s, [[8, 25], [24, 25], [25, 30], [7, 30]], 'wood', { bevel: 1.5, id: 'base' }); },
  crown: s => { P(s, [[3, 7], [10, 15], [16, 4], [22, 15], [29, 7], [26, 26], [6, 26]], 'gold', { bevel: 3, spec: .8, id: 'c' }); [[4, 7], [16, 5], [28, 7]].forEach(([x, y]) => E(s, x, y, 2.6, 2.6, 'gold', { id: 't' + x })); E(s, 16, 20, 3, 3, 'red', { id: 'g', spec: 1 }); },
  medal: s => medal(s, 'gold'),
  medalSilver: s => medal(s, 'steel'),
  medalBronze: s => medal(s, 'copper'),
  notice: s => { P(s, [[5, 12], [12, 12], [25, 4], [25, 26], [12, 19], [5, 19]], 'orange', { bevel: 3, spec: .6, id: 'm' }); P(s, [[25, 3], [29, 3], [29, 27], [25, 27]], 'gold', { bevel: 1.5, id: 'r' }); T(s, [[9, 19, 2.2], [11, 28, 2.2]], 'dark', { id: 'h', straight: true }); },
  book: s => { P(s, [[2, 8], [9, 5], [16, 8], [23, 5], [30, 8], [30, 28], [23, 25], [16, 28], [9, 25], [2, 28]], 'red', { bevel: 1.5, id: 'cv' }); [-1, 1].forEach(k => { P(s, [[16, 8], [16 + k * 7, 5], [16 + k * 12, 7], [16 + k * 12, 23], [16 + k * 7, 22], [16, 25]], 'bone', { bevel: 2, id: 'pg' + k }); [11, 15, 19].forEach(y => line(s, [[16 + k * 4, y], [16 + k * 9, y - 1]], '#8c7a6c', .7, 'tx' + k + y)); }); },
  map: s => { [[3, 'bone', 0], [11.7, 'cloth', -.05], [20.4, 'bone', 0]].forEach(([x, m, b], i) => { const d = i % 2 ? -3 : 0; P(s, [[x, 6 + (i % 2 ? 0 : 3) + d], [x + 8.7, 6 + (i % 2 ? 3 : 0) + d], [x + 8.7, 26 + (i % 2 ? 3 : 0) + d], [x, 26 + (i % 2 ? 0 : 3) + d]], m, { bevel: 1, bias: b, id: 'm' + i }); }); [[7, 22], [11, 19], [15, 20], [19, 17]].forEach(([x, y]) => E(s, x, y, 1.2, 1.2, flat('#8c7a6c'), { glow: 1, id: 'dt' + x })); line(s, [[21, 9], [27, 15]], '#e8503f', 1.5); line(s, [[27, 9], [21, 15]], '#e8503f', 1.5, 'x2'); },
  monster: s => { [-1, 1].forEach(k => T(s, [[16 + k * 8, 11, 3], [16 + k * 12, 6, 2], [16 + k * 10, 2, .5]], 'bone', { id: 'h' + k })); E(s, 16, 18, 13, 11.5, 'purple', { id: 'b' }); [-1, 1].forEach(k => { E(s, 16 + k * 5, 17, 3.4, 4, flat('#ffffff'), { glow: 1, id: 'w' + k }); E(s, 16 + k * 4.6, 18, 1.8, 2.4, flat(INK), { glow: 1, id: 'p' + k }); }); line(s, [[12, 25], [16, 26], [20, 25]], INK, .9); },
  keyboard: s => { P(s, [[2, 8], [30, 8], [30, 25], [2, 25]], 'dark', { bevel: 2, id: 'k' }); [[5, 11], [11.5, 11], [18, 11], [24.5, 11], [7, 16], [13.5, 16], [20, 16]].forEach(([x, y]) => P(s, [[x, y], [x + 3.6, y], [x + 3.6, y + 3], [x, y + 3]], 'white', { bevel: .8, id: 'c' + x + y })); P(s, [[9, 20.5], [23, 20.5], [23, 23], [9, 23]], 'white', { bevel: .8, id: 'sp' }); },
  rooms: s => { T(s, [[21, 13, 2], [28, 13, 2], [28, 22, 2], [21, 23, 2]], 'wood', { id: 'h' }); P(s, [[6, 8], [23, 8], [22, 29], [7, 29]], 'wood', { bevel: 3, id: 'm' }); [13, 25].forEach(y => T(s, [[7, y, 1.2], [22, y, 1.2]], 'steel', { id: 'b' + y, straight: true })); [[9, 7], [15, 5], [20, 7]].forEach(([x, y]) => E(s, x, y, 4, 3.2, 'bone', { id: 'foam' })); },
  /* 零散用到的提示與選單 */
  warning: s => { P(s, [[16, 2], [30, 27], [28, 29], [4, 29], [2, 27]], 'gold', { bevel: 3, id: 't' }); line(s, [[16, 11], [16, 18]], INK, 2.3); E(s, 16, 25, 2.2, 2.2, flat(INK), { glow: 1, id: 'd' }); },
  door: s => { P(s, [[6, 30], [6, 10], [10, 4], [16, 2], [22, 4], [26, 10], [26, 30]], 'stone', { bevel: 2, id: 'f' }); P(s, [[9, 30], [9, 11], [12, 7], [16, 6], [20, 7], [23, 11], [23, 30]], 'wood', { bevel: 2, id: 'd' }); [13, 19].forEach(x => line(s, [[x, 9], [x, 29]], '#4a2f2a', .7, 'l' + x)); E(s, 20, 19, 2, 2, 'gold', { id: 'k', spec: 1 }); },
  school: s => { P(s, [[4, 15], [28, 15], [28, 29], [4, 29]], 'bone', { bevel: 1.5, id: 'b' }); P(s, [[1, 16], [16, 6], [31, 16]], 'red', { bevel: 2, id: 'r' }); P(s, [[12, 29], [12, 20], [20, 20], [20, 29]], 'wood', { bevel: 1, id: 'd' }); [6, 23].forEach(x => P(s, [[x, 19], [x + 3.5, 19], [x + 3.5, 24], [x, 24]], 'blue', { bevel: 1, id: 'w' + x })); E(s, 16, 12, 2.6, 2.6, flat('#fffbe0'), { glow: 1, id: 'c' }); },
  vote: s => { paper(s, 10, 3, 22, 18, 'slip'); line(s, [[12, 9], [15, 12], [20, 6]], '#2f7d4f', 1.4, 'ok'); P(s, [[3, 16], [29, 16], [29, 29], [3, 29]], 'blue', { bevel: 2, id: 'box' }); line(s, [[9, 18], [23, 18]], INK, 1.4, 'slot'); },
  like: s => { P(s, [[3, 15], [9, 15], [9, 29], [3, 29]], 'blue', { bevel: 1.5, id: 'cuff' }); P(s, [[11, 15], [16, 3], [20, 4], [19, 13], [28, 13], [29, 17], [27, 27], [24, 29], [11, 27]], 'gold', { bevel: 4, id: 'h' }); [18, 23].forEach(y => line(s, [[21, y], [27, y]], '#a86a28', .7, 'f' + y)); },
  bug: s => { [-1, 1].forEach(k => { [[14, 9], [19, 19], [24, 28]].forEach(([y, ty]) => T(s, [[16 + k * 7, y + 2, 1.3], [16 + k * 14, ty + (ty < 19 ? 3 : 0), 1.1]], 'dark', { id: 'l' + k + y, straight: true })); T(s, [[16 + k * 3, 8, 1], [16 + k * 8, 2, 1]], 'dark', { id: 'a' + k }); }); E(s, 16, 9, 5.5, 4.5, 'dark', { id: 'hd' }); E(s, 16, 20, 9.5, 10, 'red', { id: 'b', spec: .7 }); line(s, [[16, 12], [16, 29]], INK, .8, 'mid'); [[12, 17], [20, 23], [12, 25], [20, 17]].forEach(([x, y]) => E(s, x, y, 1.6, 1.6, flat(INK), { glow: 1, id: 'd' + x + y })); },
  hammer: s => { T(s, [[5, 28, 2.4], [19, 14, 2.4]], 'wood', { id: 'h', straight: true }); P(s, [[13, 7], [19, 2], [30, 13], [24, 19]], 'steel', { bevel: 3, spec: .9, id: 'hd' }); },
  sparkle: s => { [[13, 18, 12, 'gold'], [25, 7, 6, 'gold'], [26, 24, 4.5, 'gold']].forEach(([x, y, r, m], i) => P(s, [[x, y - r], [x + r * .28, y - r * .28], [x + r, y], [x + r * .28, y + r * .28], [x, y + r], [x - r * .28, y + r * .28], [x - r, y], [x - r * .28, y - r * .28]], m, { bevel: 2, glow: .5, id: 's' + i })); },
  location: s => { P(s, [[16, 30], [7, 17], [6, 11], [9, 5], [16, 2], [23, 5], [26, 11], [25, 17]], 'red', { bevel: 5, spec: .7, id: 'p' }); E(s, 16, 12, 4.2, 4.2, flat('#fff6e0'), { glow: 1, id: 'c' }); },
  refresh: s => { [0, 1].forEach(i => { const a = i * Math.PI, p = d => [16 + Math.cos(a + d) * 10.5, 16 + Math.sin(a + d) * 10.5]; T(s, [-2.9, -2.3, -1.6, -.9, -.4].map(d => [...p(d), 2.4]), 'blue', { id: 'a' + i }); const e = p(-.2), t = a - .2 + 1.571, c = Math.cos(t), n = Math.sin(t); P(s, [[e[0] - n * 6, e[1] + c * 6], [e[0] + c * 7, e[1] + n * 7], [e[0] + n * 6, e[1] - c * 6]], 'blue', { bevel: 1.5, id: 'h' + i }); }); },
  event: s => { T(s, [[16, 9, .9], [16, 2, .9]], 'wood', { id: 'p', straight: true }); P(s, [[16, 2], [24, 4], [16, 7]], 'gold', { bevel: 1, id: 'fl' }); P(s, [[16, 7], [30, 17], [2, 17]], 'red', { bevel: 2, id: 'roof' }); P(s, [[4, 17], [28, 17], [28, 29], [4, 29]], 'bone', { bevel: 1.5, id: 'w' }); [[4, 9], [13.5, 18.5], [23, 28]].forEach(([a, b]) => P(s, [[a, 17], [b, 17], [b, 29], [a, 29]], 'red', { bevel: .8, id: 's' + a })); P(s, [[12, 29], [16, 19], [20, 29]], flat(INK), { glow: 1, bevel: 1, id: 'd' }); },
  home: s => { P(s, [[21, 4], [25, 4], [25, 13], [21, 13]], 'stone', { bevel: 1, id: 'ch' }); P(s, [[6, 15], [26, 15], [26, 29], [6, 29]], 'bone', { bevel: 1.5, id: 'b' }); P(s, [[1, 17], [16, 3], [31, 17], [27, 18], [16, 9], [5, 18]], 'red', { bevel: 1.5, id: 'r' }); P(s, [[13, 29], [13, 20], [19, 20], [19, 29]], 'wood', { bevel: 1, id: 'd' }); },
  party: s => { P(s, [[2, 30], [9, 12], [20, 23]], 'purple', { bevel: 3, id: 'c' }); line(s, [[6, 21], [12, 27]], '#ffd94a', 1.2); [[[14, 13], [17, 5], 'red'], [[18, 16], [27, 9], 'gold'], [[20, 20], [29, 22], 'blue']].forEach(([a, b, m], i) => T(s, [[...a, 1], [(a[0] + b[0]) / 2 + 2, (a[1] + b[1]) / 2 + 1, 1.2], [...b, 1.4]], m, { id: 'r' + i })); [[9, 6, 'blue'], [24, 3, 'green'], [28, 15, 'pink'], [23, 28, 'green']].forEach(([x, y, m]) => E(s, x, y, 2, 2, m, { id: 'd' + x })); },
  hourglass: s => { P(s, [[7, 5], [25, 5], [23, 11], [18, 16], [23, 21], [25, 27], [7, 27], [9, 21], [14, 16], [9, 11]], 'white', { bevel: 2, id: 'g' }); P(s, [[11, 10], [21, 10], [16, 15]], 'gold', { bevel: 1, id: 't' }); P(s, [[10, 26], [13, 21], [16, 19], [19, 21], [22, 26]], 'gold', { bevel: 1, id: 'b' }); [3, 28].forEach(y => T(s, [[5, y + 1, 2], [27, y + 1, 2]], 'wood', { id: 'p' + y, straight: true })); }
};
export const ICON_NAMES = Object.keys(ICON);
export const ICON_SIZE = 32;

const cache = {};
/** {w,h,data}；同一個名字只算一次 */
export function iconImage(name) {
  if (cache[name]) return cache[name];
  const s = sprite(ICON_SIZE, ICON_SIZE); ICON[name](s);
  return (cache[name] = light(s, { rim: null }));
}
export const ICON_SHEET = Object.fromEntries(ICON_NAMES.map(n => [n, () => iconImage(n)]));

/* 介面現在用的 emoji → 圖示名；接線時照這張表換 */
export const EMOJI_ICON = {
  '🪙': 'coin', '⭐': 'exp', '🧪': 'potion', '🛡': 'shield', '⚔': 'sword', '✉': 'mail', '📭': 'mailOpen', '🎁': 'gift', '📦': 'storage', '💎': 'material', '📜': 'blueprint',
  '📖': 'book', '📓': 'book', '🏅': 'medal', '🥇': 'medal', '🥈': 'medalSilver', '🥉': 'medalBronze', '👑': 'crown', '🔒': 'lock', '🔓': 'unlock', '📌': 'quest', '📅': 'weekly', '🗂': 'side',
  '✅': 'done', '🔥': 'burn', '☠': 'poison', '❄': 'ice', '❤': 'heart', '💗': 'heal', '💤': 'down', '⚡': 'fast', '🔨': 'hammer', '🛠': 'hammer', '💨': 'dodge', '🎯': 'target', '🔫': 'target',
  '⚒': 'forge', '♻': 'salvage', '🛒': 'shop', '🏆': 'trophy', '🍻': 'rooms', '🗺': 'map', '🎒': 'bag', '📢': 'notice', '✨': 'sparkle', '🔊': 'soundOn', '🔇': 'soundOff',
  '📍': 'location', '⚠': 'warning', '🚪': 'door', '🏫': 'school', '🗳': 'vote', '👍': 'like', '🐛': 'bug', '👾': 'monster',
  '❌': 'close', '🗡': 'sword', '⌨': 'keyboard', '💧': 'elemWater', '🌿': 'elemWood', '🔄': 'refresh', '🎪': 'event', '🏠': 'home', '🎉': 'party', '⏳': 'hourglass', '⏱': 'hourglass', '⏰': 'hourglass'
};

/* 給老師看清單、也可當滑鼠提示文字 */
export const ICON_LABEL = {
  coin: '字元', exp: '獵人經驗', potion: '回復藥', renameCard: '改名卡', protectStone: '保護石', voucher: '武器兌換券', ustGray: '灰通用材料', ustGreen: '綠通用材料',
  ustBlue: '藍通用材料', blueprint: '圖紙', material: '材料', mail: '信件', mailOpen: '讀過的信', gift: '禮物', heart: '生命', heal: '回血',
  combo: '連擊', shield: '防禦', dodge: '閃避', sword: '武器', target: '專注', down: '倒下', burn: '燃燒', poison: '中毒',
  ice: '寒冰', fast: '快', soundOn: '聲音開', soundOff: '聲音關', elemFire: '火屬性', elemWater: '水屬性', elemWood: '木屬性', elemLight: '光屬性',
  elemDark: '暗屬性', lock: '鎖住', unlock: '解鎖', quest: '主線任務', weekly: '每週任務', side: '支線任務', done: '完成', close: '關閉',
  forge: '鐵匠鋪', salvage: '分解', shop: '商店', storage: '倉庫', bag: '背包', trophy: '榮譽榜', crown: '菁英', medal: '金牌',
  medalSilver: '銀牌', medalBronze: '銅牌', notice: '公告', book: '圖鑑', map: '地圖', monster: '魔物', keyboard: '打字', rooms: '組隊酒館',
  warning: '注意', door: '離開', school: '教學大樓', vote: '投票', like: '讚', bug: '回報問題', hammer: '打造', sparkle: '特效',
  location: '目前位置', refresh: '重新整理', event: '活動', home: '回村', party: '慶祝', hourglass: '等待時間'
};

/* 隨機裝備箱的箱子圖（56×48，半開、箱蓋掀起、箱內露出東西）。程式畫，不放圖檔，風格跟 art/ 其他像素圖一致（有輪廓、左上光源）。
   質感參考老師給的金邊華麗寶箱：品質色的箱身、金色外框與翅膀紋、中間寶石、小星芒。
   kind＝箱內露出什麼：'any'＝各種裝備混合、'weapon'＝只有武器、'armor'＝只有防具；color＝品質 green／blue／purple／orange。
   之後新箱子直接 chestGrid(kind, color)；畫面用 screens/box-icon.js 的 boxIcon（加外光暈與光柱）。 */
import { mk, put, rect, line, ell, disc, outline, poly, OL, lt, dk, mix } from './core.js'; import { giftBig, giftSmall } from './giftbox.js';

export const CHEST_COLORS = { green: '#2fae5c', blue: '#3f86e0', purple: '#8f4fd8', orange: '#f0851a' };
export const CHEST_KINDS = ['any', 'weapon', 'armor'];
const STEEL = '#c9d3df', GOLD = '#f2c94c', LEATHER = '#8a5a34';

/* 箱內露出的東西：各畫在自己的小圖上、加輪廓，再蓋到箱子上（只露出上半，下半被箱身擋住） */
const ITEMS = {
  helm: (s, c) => { ell(s, 5, 6, 4, 4, STEEL); rect(s, 1, 6, 9, 3, dk(STEEL, .15)); rect(s, 3, 6, 5, 2, '#26324a'); rect(s, 5, 0, 1, 3, c); put(s, 3, 4, '#ffffff'); put(s, 4, 3, lt(STEEL, .5)); },
  sword: (s, c) => { rect(s, 3, 0, 2, 8, '#e6edf5'); rect(s, 4, 0, 1, 8, '#aeb9c7'); put(s, 3, 1, '#ffffff'); rect(s, 0, 8, 8, 2, GOLD); rect(s, 3, 10, 2, 4, LEATHER); put(s, 3, 14, GOLD); put(s, 4, 14, GOLD); },
  boot: (s, c) => { rect(s, 1, 0, 4, 6, LEATHER); rect(s, 1, 6, 9, 3, LEATHER); rect(s, 1, 8, 9, 1, dk(LEATHER, .35)); rect(s, 1, 1, 4, 1, c); put(s, 2, 2, lt(LEATHER, .35)); put(s, 8, 6, lt(LEATHER, .35)); },
  vest: (s, c) => { poly(s, [[0, 4], [3, 0], [11, 0], [14, 4], [14, 9], [0, 9]], mix('#7d8a9c', c, .25)); rect(s, 5, 0, 4, 2, dk('#7d8a9c', .5)); rect(s, 1, 4, 12, 1, lt('#7d8a9c', .3)); put(s, 3, 1, lt(c, .5)); put(s, 10, 6, dk(c, .3)); },
  glove: (s, c) => { rect(s, 1, 3, 7, 6, LEATHER); rect(s, 1, 0, 1, 4, LEATHER); rect(s, 3, 0, 1, 4, LEATHER); rect(s, 5, 0, 1, 4, LEATHER); rect(s, 7, 1, 1, 3, LEATHER); rect(s, 0, 7, 9, 2, c); put(s, 2, 4, lt(LEATHER, .35)); },
  bow: (s, c) => { for (let y = 0; y < 12; y++) { const x = Math.round(5 - 4 * Math.sin(Math.PI * y / 11)); put(s, x, y, LEATHER); put(s, x + 1, y, dk(LEATHER, .3)); } line(s, 5, 0, 5, 11, '#e8e0cc'); put(s, 3, 3, lt(LEATHER, .4)); put(s, 2, 5, lt(LEATHER, .4)); },
  staff: (s, c) => { rect(s, 3, 5, 2, 9, LEATHER); put(s, 3, 6, lt(LEATHER, .35)); disc(s, 4, 3, 3, dk(c, .25)); disc(s, 4, 3, 2, c); put(s, 3, 2, '#ffffff'); put(s, 2, 1, lt(c, .6)); },
  xbow: (s, c) => { rect(s, 0, 2, 12, 2, LEATHER); rect(s, 5, 0, 2, 9, dk(LEATHER, .2)); line(s, 0, 2, 5, 0, STEEL); line(s, 11, 2, 6, 0, STEEL); put(s, 5, 1, c); line(s, 1, 3, 10, 3, '#e8e0cc'); }
};
const SETS = {   // 箱內露出的東西［名稱, x, y］：底部落在箱口（y≈25）
  any: [['helm', 14, 11], ['sword', 25, 7], ['boot', 34, 12]],
  weapon: [['bow', 13, 8], ['sword', 25, 7], ['staff', 35, 6]],
  armor: [['helm', 13, 11], ['glove', 24, 10], ['boot', 34, 12]]
};
const CW = 56, CH = 48;
/* 寶石跟著品質換色：［暗面, 本色, 高光］ */
const GEMS = { green: ['#1f8a5c', '#35d27a', '#c4ffe0'], blue: ['#2a6ab8', '#3fb4e8', '#a8f2ff'], purple: ['#6a2cb0', '#c06aff', '#f4d2ff'], orange: ['#a81e2a', '#ee4a3a', '#ffc0b0'] };

/** 把 s 外圈補一圈黑外框（只補空格） */
function rim(s) { const o = mk(s.w, s.h); o.d = s.d.slice(); outline(o, OL); o.d.forEach((v, i) => { if (v && !s.d[i]) s.d[i] = v; }); }

/* 視角：3/4 斜視（看得到正面、右側面、箱口與掀起的箱蓋內側）；光源固定在左上：正面＝基準、箱口頂面最亮、右側面比正面暗一階。 */
function baseChest(kind, color) {
  const q = CHEST_COLORS[color] || CHEST_COLORS.blue, s = mk(CW, CH), gem = GEMS[color] || GEMS.blue;
  const q0 = lt(q, .42), q1 = lt(q, .16), q3 = dk(q, .28), q4 = dk(q, .5), q5 = dk(q, .65);
  const g0 = lt(GOLD, .6), g1 = lt(GOLD, .25), g3 = dk(GOLD, .25), g4 = dk(GOLD, .5);
  const inner = dk(mix('#2a1a10', q, .3), .1);
  /* 1. 箱蓋（掀起，看到的是內側）：深色內面、下緣被箱內的光照亮、粗金框；右邊露出一條厚度 */
  const lid = mk(CW, CH);
  poly(lid, [[12, 21], [47, 21], [50, 3], [16, 3]], inner);
  for (let y = 8; y <= 21; y++) for (let x = 11; x < 51; x++) if (lid.d[y * CW + x] && (y > 16 || (x + y) % 2 === 0)) lid.d[y * CW + x] = y > 18 ? mix(inner, q, .7) : y > 16 ? mix(inner, q, .5) : mix(inner, q, .25);
  rect(lid, 16, 3, 35, 2, GOLD); rect(lid, 16, 3, 35, 1, g0); rect(lid, 16, 5, 35, 1, g3);
  line(lid, 16, 4, 12, 21, GOLD); line(lid, 17, 5, 13, 21, g3); line(lid, 50, 4, 47, 21, g3); line(lid, 49, 5, 46, 21, g4); line(lid, 51, 3, 48, 21, g4);
  rect(lid, 31, 3, 5, 3, g1); put(lid, 32, 4, g0);
  outline(lid, OL);
  lid.d.forEach((v, i) => { if (v) s.d[i] = v; });
  /* 2. 箱口（頂面，最亮的面）：裡面的光從這裡透出來 */
  poly(s, [[3, 26], [38, 26], [47, 21], [12, 21]], dk(q4, .3));
  for (let y = 21; y <= 26; y++) for (let x = 3; x < 48; x++) if (s.d[y * CW + x] === dk(q4, .3) && (x + y) % 2 === 0) s.d[y * CW + x] = mix(inner, q, .35 + (y - 21) * .08);
  /* 3. 箱內露出的東西 */
  for (const [name, ox, oy] of (SETS[kind] || SETS.any)) {
    const it = mk(16, 16); ITEMS[name](it, q0); outline(it, OL);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const v = it.d[y * 16 + x]; if (v && oy + y < 26 && ox + x < CW) s.d[(oy + y) * CW + ox + x] = v; }
  }
  for (const [x, y] of [[20, 24], [30, 23], [40, 24]]) { rect(s, x, y, 3, 2, GOLD); put(s, x, y, g0); put(s, x + 2, y + 1, g3); }   // 箱口的金幣
  /* 4. 右側面（比正面暗一階）：斜著往右上退 */
  for (let x = 38; x <= 47; x++) { const dy = Math.round((x - 38) * 5 / 9); for (let y = 26 - dy; y <= 42 - dy; y++) s.d[y * CW + x] = y >= 36 - dy ? q5 : y >= 30 - dy ? q4 : q3; }
  for (let x = 38; x <= 47; x++) { const dy = Math.round((x - 38) * 5 / 9); put(s, x, 26 - dy, g1); put(s, x, 27 - dy, g3); put(s, x, 42 - dy, g4); put(s, x, 41 - dy, g3); }
  rect(s, 47, 21, 1, 17, g4); rect(s, 46, 22, 1, 15, g3);
  for (let y = 28; y < 36; y += 3) for (let x = 40; x < 46; x += 3) { const dy = Math.round((x - 38) * 5 / 9); put(s, x, y - dy, q5); }
  /* 5. 正面：品質色、金框、翅膀紋、寶石 */
  rect(s, 3, 26, 35, 17, q); rect(s, 3, 26, 35, 4, q1); rect(s, 3, 30, 35, 1, q0); rect(s, 3, 37, 35, 5, q3); rect(s, 3, 41, 35, 1, q4);
  for (const x of [11, 29]) { rect(s, x, 30, 1, 11, q4); rect(s, x + 1, 30, 1, 11, q1); }
  rect(s, 3, 26, 35, 2, GOLD); rect(s, 3, 26, 35, 1, g0); rect(s, 3, 28, 35, 1, g3);
  rect(s, 3, 26, 2, 17, GOLD); rect(s, 3, 26, 1, 17, g0); rect(s, 36, 26, 2, 17, g3); rect(s, 37, 26, 1, 17, g4);
  rect(s, 3, 41, 35, 2, g3); rect(s, 3, 42, 35, 1, g4);
  for (const [x, y] of [[3, 26], [33, 26], [3, 38], [33, 38]]) { rect(s, x, y, 5, 5, GOLD); rect(s, x, y, 5, 1, g0); rect(s, x, y, 1, 5, g1); rect(s, x, y + 4, 5, 1, g3); put(s, x + 2, y + 2, g4); }
  for (const [x0, dir] of [[15, -1], [25, 1]]) for (let r = 0; r < 3; r++) for (let i = 0; i < 8 - r * 2; i++) { const x = x0 + dir * (i + 1), y = 36 - r * 3 - Math.floor(i * .55); put(s, x, y, GOLD); put(s, x, y + 1, g3); if (i % 3 === 0) put(s, x, y - 1, g0); }
  poly(s, [[20, 28], [26, 34.5], [20, 41], [14, 34.5]], GOLD); poly(s, [[20, 29], [25, 34.5], [20, 40], [15, 34.5]], g3);
  poly(s, [[20, 30], [24, 34.5], [20, 39], [16, 34.5]], gem[0]); poly(s, [[20, 31], [23, 34.5], [20, 38], [17, 34.5]], gem[1]);
  poly(s, [[20, 31], [20, 34.5], [17, 34.5]], gem[2]); put(s, 19, 33, '#ffffff'); put(s, 18, 34, '#ffffff'); put(s, 19, 32, '#ffffff');
  for (const x of [5, 31]) { rect(s, x, 43, 5, 3, GOLD); rect(s, x, 43, 5, 1, g0); rect(s, x, 45, 5, 1, g3); }
  rect(s, 40, 38, 5, 3, g3);
  /* 6. 箱口前緣、後緣、左緣的金邊（轉角有高光） */
  line(s, 12, 21, 47, 21, g1); line(s, 3, 26, 12, 21, g0); put(s, 3, 26, '#ffffff'); put(s, 38, 26, g0); put(s, 47, 21, g0);
  rim(s);
  /* 7. 腳下的像素陰影 */
  rect(s, 7, 46, 40, 1, '#0e0a06'); for (let x = 10; x < 44; x += 2) put(s, x, 47, '#0e0a06');
  /* 8. 像素星芒閃光 */
  for (const [x, y, r] of [[53, 9, 3], [2, 40, 2], [48, 1, 1]]) { put(s, x, y, '#ffffff'); for (let i = 1; i <= r; i++) for (const [dx, dy] of [[i, 0], [-i, 0], [0, i], [0, -i]]) put(s, x + dx, y + dy, i === 1 ? '#ffffff' : '#d6fbff'); }
  return s;
}

/* 小尺寸（26×24，不是縮放大圖）：給信件卡、小標籤用；同樣 3/4 斜視、半開、品質寶石 */
function smallChest(kind, color) {
  const q = CHEST_COLORS[color] || CHEST_COLORS.blue, s = mk(26, 24), gem = GEMS[color] || GEMS.blue;
  const q1 = lt(q, .16), q3 = dk(q, .28), q4 = dk(q, .5), g0 = lt(GOLD, .6), g3 = dk(GOLD, .25), inner = dk(mix('#2a1a10', q, .3), .1);
  poly(s, [[6, 8], [21, 8], [23, 1], [8, 1]], inner); rect(s, 8, 1, 15, 1, GOLD); line(s, 8, 2, 6, 8, GOLD); line(s, 23, 2, 21, 8, g3); rect(s, 7, 6, 15, 2, mix(inner, q, .6));
  const peek = { any: [[9, 3, 3, 5, '#c9d3df'], [14, 1, 1, 6, '#e6edf5'], [17, 4, 3, 4, '#8a5a34']], weapon: [[9, 3, 1, 5, '#8a5a34'], [14, 1, 1, 6, '#e6edf5'], [18, 2, 2, 5, q1]], armor: [[9, 3, 3, 5, '#c9d3df'], [14, 3, 3, 4, '#8a5a34'], [18, 4, 3, 4, '#8a5a34']] }[kind] || [];
  for (const [x, y, w, h, c] of peek) { rect(s, x, y, w, h, c); put(s, x, y, lt(c, .5)); }
  rect(s, 13, 3, 3, 1, GOLD);
  poly(s, [[1, 11], [16, 11], [21, 8], [6, 8]], mix(inner, q, .35));
  for (let x = 16; x <= 21; x++) { const dy = Math.round((x - 16) * 3 / 5); for (let y = 11 - dy; y <= 20 - dy; y++) s.d[y * 26 + x] = y > 15 - dy ? q4 : q3; put(s, x, 11 - dy, GOLD); put(s, x, 20 - dy, g3); }
  rect(s, 1, 11, 15, 10, q); rect(s, 1, 11, 15, 2, q1); rect(s, 1, 18, 15, 3, q3);
  rect(s, 1, 11, 15, 1, g0); rect(s, 1, 12, 15, 1, GOLD); rect(s, 1, 11, 1, 10, GOLD); rect(s, 15, 11, 1, 10, g3); rect(s, 1, 20, 15, 1, g3);
  poly(s, [[8, 13], [11, 16], [8, 19], [5, 16]], gem[1]); put(s, 7, 15, gem[2]); put(s, 8, 16, gem[0]); put(s, 9, 17, gem[0]);
  rect(s, 2, 21, 3, 1, GOLD); rect(s, 12, 21, 3, 1, GOLD);
  rim(s); rect(s, 3, 22, 18, 1, '#0e0a06');
  put(s, 24, 3, '#ffffff'); put(s, 23, 3, '#d6fbff'); put(s, 25, 3, '#d6fbff'); put(s, 24, 2, '#d6fbff'); put(s, 24, 4, '#d6fbff');
  return s;
}

/* 像素風光暈：箱子外圍一圈圈的色點（越外圈越稀），不是模糊發光。品質越高圈數越多、越亮（綠 1 圈、藍 2、紫 3、橙 4）。
   兩個畫格（frame 0／1）的點錯開，畫面上輪流顯示＝一閃一閃的像素閃光。 */
const RINGS = { green: 2, blue: 3, purple: 4, orange: 5 }, M = 6;
export const CHEST_HALO_SIZE = [CW + 2 * M, CH + 2 * M];

/**
 * @param {string} [kind]  'any'｜'weapon'｜'armor'；'gift'｜'giftopen'＝禮物箱（art/giftbox.js，不是裝備）
 * @param {string} [color]  green｜blue｜purple｜orange
 * @param {number|string} [frame]  不給＝只有箱子（大 56×48）；0／1＝外加像素光暈（68×60）；'s'＝小尺寸箱子（26×24）；'s0'／'s1'＝小尺寸加光暈（32×30）
 */
export function chestGrid(kind = 'any', color = 'blue', frame) {
  const small = typeof frame === 'string' && frame[0] === 's';
  const base = kind.startsWith('gift') ? (small ? giftSmall() : giftBig(kind === 'giftopen')) : small ? smallChest(kind, color) : baseChest(kind, color), fr = small ? frame.slice(1) : frame;
  if (fr === undefined || fr === '') return base;
  const f = +fr & 1, R = small ? Math.min(2, (RINGS[color] || 2) - 1) : RINGS[color] || 2, m = small ? 3 : M, q = CHEST_COLORS[color] || CHEST_COLORS.blue;
  const W = base.w + 2 * m, H = base.h + 2 * m, s = mk(W, H), at = (x, y) => (x >= 0 && y >= 0 && x < base.w && y < base.h) ? base.d[y * base.w + x] : null;
  const cols = [lt(q, .5), q, mix(q, '#ffffff', .15), dk(q, .15), dk(q, .3), dk(q, .4)];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let d = 99;
    for (let j = -R; j <= R && d > 1; j++) for (let i = -R; i <= R; i++) if (at(x - m + i, y - m + j)) d = Math.min(d, Math.max(Math.abs(i), Math.abs(j)));
    if (d > R) continue;
    const on = d <= 2 ? (d === 1 || (x + y + f) % 2 === 0) : d === 3 ? (x + y + f) % 2 === 0 && (x % 2 === 0 || f) : (x % 3 === f && y % 3 === 0);
    if (on) s.d[y * W + x] = cols[Math.min(5, d - 1)];
  }
  base.d.forEach((v, i) => { if (v) s.d[(Math.floor(i / base.w) + m) * W + (i % base.w) + m] = v; });
  return s;
}

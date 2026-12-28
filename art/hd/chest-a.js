// HD-2D 裝備箱（64×64）：四個品質 × 關著／搖晃／打開／發光。樣品，還沒接進遊戲；品質名稱沿用 core/gear/gearbox.js。
// 品質靠「輪廓」分，不是換色：綠＝木板箱、藍＝圓拱鐵箍箱加提環、紫＝尖頂羽翼箱加獸爪腳、橙＝高台王冠箱。
import { sprite, light, rampOf, RAMP, TEX } from './core.js';
import { shift } from './hero-kit.js';

export const CHEST_Q = ['green', 'blue', 'purple', 'orange'];
export const CHEST_STAGES = ['closed', 'shake', 'open', 'glow'];
/* 箱內裝什麼（跟 screens/box-icon.js 的 kind 同名） */
export const CHEST_KINDS = ['any', 'weapon', 'armor'];
export const CHEST_W = 64, CHEST_H = 64;

/* lamp＝箱內光色（亮→暗），beam＝光柱寬 */
const STYLE = {
  green: { body: 'wood', band: 'dark', trim: 'steel', lamp: ['#f4ffd8', '#b8f27a', '#5cc85a'], beam: 12 },
  blue: { body: rampOf('#3f6fc8'), band: 'steel', trim: 'gold', lamp: ['#f0fbff', '#9fe4ff', '#3f9fe8'], beam: 15 },
  purple: { body: rampOf('#6a3aa8'), band: 'gold', trim: 'steel', lamp: ['#fbefff', '#e0a8ff', '#a058e8'], beam: 18 },
  orange: { body: rampOf('#c8402a'), band: 'gold', trim: 'gold', lamp: ['#fffbe8', '#ffe27a', '#ff9626'], beam: 23 }
};
const flat = c => [c, c, c, c, c, c];
const lamp2 = C => C.lamp[2];

/* 每個品質的尺寸：左右緣、箱口高度、底、蓋高 */
const DIM = { green: { l: 14, r: 50, mouth: 39, bot: 56, lid: 11 }, blue: { l: 13, r: 51, mouth: 37, bot: 54, lid: 15 }, purple: { l: 16, r: 48, mouth: 36, bot: 53, lid: 14 }, orange: { l: 14, r: 50, mouth: 34, bot: 50, lid: 13 } };

function lidOutline(q, { l, r, mouth, lid }, dy) {
  const y = mouth + dy, top = y - lid, m = 32;
  if (q === 'green') return [[l - 1, y], [l - 1, top + 6], [l + 3, top + 1], [l + 9, top], [r - 9, top], [r - 3, top + 1], [r + 1, top + 6], [r + 1, y]];
  if (q === 'blue') return [[l - 1, y], [l - 1, y - 6], [l + 3, top + 4], [l + 10, top], [m, top - 1], [r - 10, top], [r - 3, top + 4], [r + 1, y - 6], [r + 1, y]];
  if (q === 'purple') return [[l - 1, y], [l, y - 6], [l + 6, top + 4], [m - 5, top + 2], [m, top - 4], [m + 5, top + 2], [r - 6, top + 4], [r, y - 6], [r + 1, y]];
  return [[l - 1, y], [l - 1, y - 7], [l + 3, top + 2], [l + 9, top - 5], [l + 12, top + 1], [m, top - 8], [r - 12, top + 1], [r - 9, top - 5], [r - 3, top + 2], [r + 1, y - 7], [r + 1, y]];
}

function deco(s, q, C, D, part, dy) {
  const { l, r, mouth, bot, lid } = D, top = mouth - lid + dy, m = 32;
  if (part === 'back') {
    if (q === 'purple') [-1, 1].forEach(k => {
      const x = m + k * 14;
      // 三層羽翼往外上方張開，是紫箱的招牌輪廓
      [[12, -16, 3.6], [13.5, -7, 3.4], [12, 2, 2.8]].forEach(([a, b, w], i) => s.tube([[x, mouth + 4, 2.4], [x + k * a * .55, mouth + b * .4, w], [x + k * a, mouth + b, .4]], { m: 'steel', id: 'wing' + k + i, bias: -.06 * i }));
    });
    if (q === 'orange') [-1, 1].forEach(k => { const x = m + k * 18; s.tube([[x, mouth + 6, 3], [x + k * 6, mouth - 1, 3.2], [x + k * 7, mouth - 12, 2], [x + k * 2, mouth - 17, .5]], { m: 'bone', id: 'horn' + k }); });
    return;
  }
  if (part === 'body') {
    if (q === 'green') { [l + 6, r - 7].forEach(x => s.tube([[x, mouth + 1, 1.7], [x, bot - 1, 1.7]], { m: C.band, id: 'band' + x, straight: true })); [46, 51].forEach(y => s.tube([[l + 1, y, .5], [r - 1, y, .5]], { m: flat('#4a2f2a'), id: 'seam', straight: true })); }
    if (q === 'blue') {
      [[l, mouth], [r, mouth], [l, bot], [r, bot]].forEach(([x, y]) => { const k = x < m ? 1 : -1, j = y > 45 ? -1 : 1; s.poly([[x, y], [x + k * 9, y], [x + k * 9, y + j * 3], [x + k * 3, y + j * 3], [x + k * 3, y + j * 9], [x, y + j * 9]], { m: C.band, bevel: 1.5, spec: .7, id: 'cg' + x + y }); });
      [-1, 1].forEach(k => { const x = m + k * 21; s.tube([[x, 43, 1.2], [x + k * 4, 46, 1.3], [x, 49, 1.2]], { m: 'steel', id: 'ring' + k, spec: .8 }); });
      [l + 7, r - 7].forEach(x => s.ell(x, bot + 2, 3.6, 2.6, { m: C.band, id: 'ft' + x }));
    }
    if (q === 'purple') {
      [-1, 1].forEach(k => { const x = m + k * 13; s.tube([[x, bot - 3, 3], [x + k * 4, bot + 2, 2.8]], { m: C.band, id: 'leg' + k }); [-2, 1, 4].forEach(d => s.dot(x + k * d, bot + 5, '#fffdf0', 0)); s.ell(x + k * 4, bot + 3, 4.4, 2.4, { m: C.band, id: 'paw' + k }); });
      [-1, 1].forEach(k => s.tube([[m + k * 14, mouth + 2, 1.2], [m + k * 7, mouth + 9, 1.4], [m + k * 12, bot - 2, 1]], { m: C.band, id: 'curl' + k, spec: .6 }));
    }
    if (q === 'orange') {
      s.poly([[l - 5, bot + 3], [l - 2, bot - 1], [r + 2, bot - 1], [r + 5, bot + 3]], { m: C.band, bevel: 2, spec: .5, id: 'ped1' });
      s.poly([[l - 9, bot + 9], [l - 7, bot + 3], [r + 7, bot + 3], [r + 9, bot + 9]], { m: 'stone', bevel: 2, id: 'ped2' });
      [l + 4, r - 4].forEach(x => s.tube([[x, mouth, 2.2], [x, bot - 1, 2.2]], { m: C.band, id: 'pil' + x, straight: true, spec: .6 }));
      [m - 12, m, m + 12].forEach(x => s.dot(x, bot + 6, '#ffe27a'));
    }
    // 箱口金屬框
    s.tube([[l - 1, mouth + 1, 1.8], [r + 1, mouth + 1, 1.8]], { m: q === 'green' ? C.band : C.trim === 'steel' ? 'gold' : C.trim, id: 'mouthrim', straight: true, spec: .7 });
    return;
  }
  // part === 'lid'
  if (q === 'green') [l + 6, r - 7].forEach(x => s.tube([[x, mouth + dy - 1, 1.7], [x, top + 3, 1.7], [x + (x < m ? 2 : -2), top + 1, 1.4]], { m: C.band, id: 'lband' + x }));
  if (q === 'blue') { [l + 8, r - 8].forEach(x => s.tube([[x, mouth + dy - 1, 1.8], [x + (x < m ? 1 : -1), top + 3, 1.8], [x + (x < m ? 3 : -3), top + 1, 1.4]], { m: C.band, id: 'lband' + x, spec: .8 })); s.ell(m, top + 1, 3.4, 2.6, { m: C.band, id: 'knob', spec: .8 }); }
  if (q === 'purple') {
    s.tube([[l + 1, mouth + dy - 6, 1.1], [m - 8, top + 5, 1.2], [m, top - 3, 1.4], [m + 8, top + 5, 1.2], [r - 1, mouth + dy - 6, 1.1]], { m: C.band, id: 'arch', spec: .7 });
    // 尖頂上的彎月
    s.tube([[m - 6, top - 10, .5], [m - 4, top - 5, 2], [m, top - 4, 2.4], [m + 4, top - 5, 2], [m + 6, top - 10, .5]], { m: 'steel', id: 'moon', spec: .8 });
    s.poly([[m, top - 13], [m + 2.5, top - 10], [m, top - 7], [m - 2.5, top - 10]], { m: C.lampRamp, glow: .8, id: 'star', bevel: 1 });
  }
  if (q === 'orange') {
    s.tube([[l - 1, mouth + dy - 7, 1.3], [l + 9, top - 4, 1], [l + 12, top + 2, 1.2], [m, top - 7, 1.2], [r - 12, top + 2, 1.2], [r - 9, top - 4, 1], [r + 1, mouth + dy - 7, 1.3]], { m: C.band, id: 'crown', straight: true, spec: .8 });
    [[l + 9, top - 6], [m, top - 9], [r - 9, top - 6]].forEach(([x, y]) => s.ell(x, y, 2.4, 2.4, { m: 'red', glow: .6, spec: .9, id: 'jewel' + x }));
  }
  s.tube([[l - 1, mouth + dy - 1, 1.6], [r + 1, mouth + dy - 1, 1.6]], { m: q === 'green' ? C.band : 'gold', id: 'lidrim', straight: true, spec: .7 });
}

function lock(s, q, C, mouth) {
  const y = mouth + 5, m = 32;
  if (q === 'green') { s.ell(m, y, 4, 4.4, { m: 'steel', id: 'lock', spec: .7 }); s.dots([[m - 1, y], [m, y], [m - 1, y + 1], [m, y + 1], [m - 1, y + 2]], '#1a1226', 0); }
  if (q === 'blue') { s.poly([[m, y - 6], [m + 6, y], [m, y + 7], [m - 6, y]], { m: 'gold', bevel: 1.5, spec: .8, id: 'lock' }); s.poly([[m, y - 3.5], [m + 3.5, y], [m, y + 4], [m - 3.5, y]], { m: 'blue', glow: .6, spec: 1, bevel: 2, id: 'gem' }); s.dot(m - 1, y - 2, '#ffffff'); }
  if (q === 'purple') { s.ell(m, y + 1, 6, 6, { m: 'gold', spec: .8, id: 'lock' }); s.ell(m, y + 1, 4, 4, { m: 'purple', glow: .65, spec: 1, id: 'gem' }); s.dots([[m - 2, y - 1], [m - 1, y - 1], [m - 2, y]], '#ffffff'); }
  if (q === 'orange') {
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, k = i % 2 ? 8 : 10; s.tube([[m + Math.cos(a) * 4, y + 1 + Math.sin(a) * 4, 2], [m + Math.cos(a) * k, y + 1 + Math.sin(a) * k, .4]], { m: 'gold', id: 'sun', spec: .7, straight: true }); }
    s.ell(m, y + 1, 6, 6, { m: 'gold', spec: .9, id: 'lock' }); s.ell(m, y + 1, 4, 4, { m: 'lava', glow: .85, id: 'gem' }); s.dots([[m - 2, y - 1], [m - 1, y - 1], [m - 2, y]], '#ffffff');
  }
}

/* 品質已經用掉輪廓，種類就用箱蓋正面的圓徽章：底色（紅＝武器、藍＝防具、深紫＝都有）加圖案，縮小時至少認得出底色 */
const BADGE = {
  weapon: { bg: '#b8322c', art: [
    '.......ww',
    '......wsw',
    '.....wsw.',
    '....wsw..',
    '.g.wsw...',
    '.ggsw....',
    '..gg.....',
    '.b.gg....',
    'b........'] },
  armor: { bg: '#2c62b8', art: [
    'wwwwwwwww',
    'wsssgsssw',
    'wsssgsssw',
    'wgggggggw',
    'wsssgsssw',
    '.wssgssw.',
    '.wssgssw.',
    '..wsgsw..',
    '...www...'] },
  any: { bg: '#3a2458', art: [
    'sssss..ww',
    'sgggs.wsw',
    'sgssswsw.',
    'sgsswsws.',
    'sgswsw.s.',
    '.ggsw.s..',
    '..ggssss.',
    '.b.gg....',
    'b........'] }
};
const INKS = { w: '#ffffff', s: '#b8c6dc', g: '#ffd040', b: '#c8703a' };
function badge(s, kind, y) {
  const m = 32, B = BADGE[kind];
  s.ell(m, y, 7.6, 7.6, { m: 'gold', id: 'badge', spec: .8 });
  for (let dy = -6; dy <= 6; dy++) for (let dx = -6; dx <= 6; dx++) if (dx * dx + dy * dy <= 40) s.dot(m + dx, y + dy, B.bg, 0);
  B.art.forEach((row, j) => [...row].forEach((c, i) => { if (c !== '.') s.dot(m - 4 + i, y - 4 + j, INKS[c], 0); }));
}

/* 打開後露出的東西要跟徽章一致：劍柄插在金幣堆裡、頭盔擺在上面 */
function loot(s, kind, mouth) {
  if (kind !== 'armor') {
    const x = kind === 'any' ? 23 : 32, y = mouth - 2;
    s.tube([[x, y, 1.6], [x, y - 9, 1.6]], { m: 'steel', id: 'blade', straight: true, spec: 1, glow: .3 });
    s.tube([[x - 5, y - 10, 1.3], [x + 5, y - 10, 1.3]], { m: 'gold', id: 'guard', straight: true, spec: .9 });
    s.tube([[x, y - 11, 1.2], [x, y - 15, 1.2]], { m: 'leather', id: 'grip', straight: true });
    s.ell(x, y - 17, 2.2, 2.2, { m: 'red', id: 'pommel', spec: 1, glow: .6 });
  }
  if (kind !== 'weapon') {
    const x = kind === 'any' ? 41 : 32, y = mouth - 8;
    s.poly([[x - 8, y + 6], [x - 8, y - 1], [x - 5, y - 6], [x, y - 8], [x + 5, y - 6], [x + 8, y - 1], [x + 8, y + 6], [x + 3, y + 6], [x + 2, y + 2], [x - 2, y + 2], [x - 3, y + 6]], { m: 'steel', id: 'helmet', bevel: 3, spec: 1, glow: .2 });
    s.tube([[x - 7, y - 1, 1], [x + 7, y - 1, 1]], { m: 'gold', id: 'hband', straight: true });
    s.tube([[x, y - 8, 1.5], [x + 4, y - 12, 2], [x + 8, y - 9, .6]], { m: 'red', id: 'plume' });
  }
}

/* lift＝箱蓋抬起幾格（搖晃時透出一線光）；open＝掀開 */
function draw(q, kind, { dx = 0, lift = 0, open = false, plain = false } = {}) {
  const S = sprite(CHEST_W, CHEST_H), s = shift(S, dx, 0), D = DIM[q], { l, r, mouth, bot, lid } = D;
  const C = { ...STYLE[q], lampRamp: [...STYLE[q].lamp, STYLE[q].lamp[2], STYLE[q].lamp[2], STYLE[q].lamp[2]] };
  const tex = q === 'green' ? TEX.wood(1) : undefined, glowIn = flat(C.lamp[0]);
  deco(s, q, C, D, 'back', 0);
  if (open) {
    // 掀開的箱蓋：看到的是內側，下緣被箱內的光照亮
    const h = lid + 5, y = mouth - 4;
    s.poly([[l, y], [l - 2, y - h + 5], [l + 5, y - h], [r - 5, y - h], [r + 2, y - h + 5], [r, y]], { m: C.body, bevel: 2, id: 'lidback', tex });
    if (q === 'orange') [[l + 4, y - h - 1], [32, y - h - 3], [r - 4, y - h - 1]].forEach(([x, t]) => { s.poly([[x - 4, y - h + 2], [x, t - 5], [x + 4, y - h + 2]], { m: 'gold', bevel: 1, id: 'cr' + x }); s.ell(x, t - 4, 1.8, 1.8, { m: 'red', glow: .7, id: 'jw' + x }); });
    if (q === 'purple') s.poly([[32, y - h - 6], [35, y - h], [29, y - h]], { m: C.lampRamp, glow: .8, bevel: 1, id: 'star' });
    s.poly([[l + 3, y], [l + 2, y - h + 7], [l + 7, y - h + 3], [r - 7, y - h + 3], [r - 2, y - h + 7], [r - 3, y]], { m: 'dark', bevel: 1, id: 'inner', bias: -.1 });
    // 箱蓋內側的反光：越靠箱口越亮，分三段階梯，不是一塊平平的色板
    const top = y - h + 8;
    [[0, lamp2(C), 2], [.42, C.lamp[1], 1], [.74, C.lamp[0], 0]].forEach(([from, c, n]) => {
      const a = top + (y - top) * from, k = i => l + 5 + 3 * (y - i) / (y - top);
      s.poly([[k(y), y], [k(a) + n, a], [64 - k(a) - n, a], [64 - k(y), y]], { m: flat(c), glow: 1, bevel: 1, id: 'innerlight' });
    });
    for (let x = l + 11; x < r - 10; x += 2) { s.dot(x, Math.round(top + (y - top) * .42), C.lamp[2]); s.dot(x + 1, Math.round(top + (y - top) * .74), C.lamp[1]); }
    s.tube([[l, y, 1.3], [l - 2, y - h + 5, 1.3], [l + 5, y - h, 1.3], [r - 5, y - h, 1.3], [r + 2, y - h + 5, 1.3], [r, y, 1.3]], { m: q === 'green' ? C.band : 'gold', straight: true, id: 'lidframe', spec: .7 });
    // 箱口：黑洞裡滿滿的光與寶物
    s.poly([[l, mouth], [l + 3, mouth - 6], [r - 3, mouth - 6], [r, mouth]], { m: 'dark', bevel: 1, id: 'hole' });
    s.ell(32, mouth - 2, (r - l) / 2 - 3, 4, { m: glowIn, glow: 1, id: 'pool' });
  }
  s.poly([[l, mouth], [r, mouth], [r - (q === 'purple' ? 3 : 1), bot - 3], [r - (q === 'purple' ? 7 : 4), bot], [l + (q === 'purple' ? 7 : 4), bot], [l + (q === 'purple' ? 3 : 1), bot - 3]], { m: C.body, bevel: 4, tex, id: 'body' });
  deco(s, q, C, D, 'body', 0);
  if (open) {
    const gold = [[l + 7, mouth - 1, 3], [l + 12, mouth - 3, 3.4], [32, mouth - 3, 4], [r - 12, mouth - 3, 3.4], [r - 7, mouth - 1, 3], [27, mouth - 1, 3], [38, mouth - 1, 3]];
    gold.forEach(([x, y, k], i) => s.ell(x, y, k, k * .65, { m: 'gold', spec: .9, glow: .35, id: 'coin' + i }));
    const gem = (x, y, m) => s.poly([[x, y - 4], [x + 3, y - 1], [x, y + 3], [x - 3, y - 1]], { m, glow: .55, spec: 1, bevel: 1.5, id: 'g' + x });
    if (q !== 'green') gem(24, mouth - 4, 'blue');
    if (q === 'purple' || q === 'orange') gem(41, mouth - 4, 'purple');
    if (q === 'orange') gem(32, mouth - 7, 'red');
    loot(s, kind, mouth);
    lock(s, q, C, mouth);
  } else {
    if (lift) s.poly([[l + 1, mouth - lift - 1], [r - 1, mouth - lift - 1], [r - 1, mouth + 1], [l + 1, mouth + 1]], { m: glowIn, glow: 1, id: 'crack', bevel: 1 });
    s.poly(lidOutline(q, D, -lift), { m: C.body, bevel: 6, tex, id: 'lid', bias: .04 });
    deco(s, q, C, D, 'lid', -lift);
    if (!plain) badge(s, kind, mouth - Math.max(8, Math.round(lid / 2)) + 1 - lift);
    lock(s, q, C, mouth);
  }
  return light(S);
}

const hex = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
const put = (img, x, y, c, a = 255) => {
  if (x < 0 || y < 0 || x >= img.w || y >= img.h) return;
  const i = (y * img.w + x) * 4;
  if (img.data[i + 3] === 255) for (let j = 0; j < 3; j++) img.data[i + j] += (c[j] - img.data[i + j]) * a / 255;
  else img.data.set([...c, a], i);
};

/* 光柱與火花直接畫在算好的圖上：只填透明格（在箱子後面），用整格的階梯透明度，不做模糊 */
function rays(img, q, f, strong) {
  const reach = strong ? 46 : 18;
  const { lamp, beam } = STYLE[q], D = DIM[q], oy = D.mouth - 3, c1 = hex(lamp[1]), c2 = hex(lamp[2]);
  for (let y = 0; y < oy; y++) for (let x = 0; x < img.w; x++) {
    const q4 = (y * img.w + x) * 4, up = oy - y, u = (x + .5 - 32) / (beam + up * .45);
    if (Math.abs(u) > 1) continue;
    if (img.data[q4 + 3]) {
      // 光也打在掀開的箱蓋上，才像從箱子裡面照出來
      const k = Math.abs(u) > .75 || up < 8 ? 0 : up < 14 ? .26 : up < 21 ? .12 : 0;
      for (let j = 0; k && j < 3; j++) img.data[q4 + j] += (c1[j] - img.data[q4 + j]) * k;
      continue;
    }
    const stripe = Math.floor((u + 1) * (q === 'orange' ? 4.5 : q === 'purple' ? 3.5 : 2.5) + f * .5) % 2 === 0;
    const fade = 1 - up / reach; if (fade <= 0) continue;
    if (stripe) put(img, x, y, c1, fade > .55 ? 150 : fade > .3 ? 100 : 55);
    else if (fade > .4 && Math.abs(u) < .8) put(img, x, y, c2, fade > .7 ? 90 : 50);
  }
}
function sparks(img, q, f, n) {
  const c = hex(STYLE[q].lamp[0]), e = hex(STYLE[q].lamp[2]);
  [[8, 14], [54, 10], [32, 3], [18, 5], [46, 20], [6, 34], [58, 30], [23, 17], [42, 8]].slice(0, n).forEach(([x, y], i) => {
    const big = (i + f) % 2 === 0, Y = y - (f ? 2 : 0);
    put(img, x, Y, c);
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(img, x + a, Y + b, big ? c : e, big ? 255 : 160);
    if (big) for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2]]) put(img, x + a, Y + b, e);
  });
}
const RANK = q => CHEST_Q.indexOf(q);

/** 一個品質、一個階段、一種內容的格子清單：[{w,h,data,ms}] */
export function chestFrames(q, stage, kind = 'any') {
  const n = RANK(q), out = (img, ms) => Object.assign(img, { ms });
  if (stage === 'closed') return [out(draw(q, kind), 600)];
  if (stage === 'shake') return [[-2, 0], [2, 1], [-3, 2], [3, 3], [0, 1]].map(([dx, lift], i) => {
    if (n > 1) dx = Math.max(-2, Math.min(2, dx));
    const img = draw(q, kind, { dx, lift: Math.min(lift, 1 + (n > 1)) });
    // 晃動線：高品質再多兩點火花，打開前就看得出期待
    const c = hex('#ffffff'), side = dx < 0 ? 1 : -1;
    // 左右各一道弧形晃動線，離箱子越遠越淡
    if (dx) for (const k of [-1, 1]) [[0, -3], [1, -2], [1, -1], [2, 0], [2, 1], [1, 2], [1, 3], [0, 4]].forEach(([a, b]) => { const x = k > 0 ? 58 : 5, al = k === side ? 255 : 110; put(img, x + k * a + (k > 0 ? 2 : -1), 30 + b, c, al); if (n > 0) put(img, x + k * (a - 2) + (k > 0 ? 3 : -2), 46 + b, c, al * .7); });
    if (n > 1) sparks(img, q, i % 2, n);
    return out(img, 90);
  });
  if (stage === 'open') return [0, 1].map(f => { const img = draw(q, kind, { open: true }); rays(img, q, f, false); sparks(img, q, f, n > 1 ? 1 : 0); return out(img, 220); });
  return [0, 1, 2, 3].map(f => { const img = draw(q, kind, { open: true }); rays(img, q, f, true); sparks(img, q, f % 2, 5 + n); return out(img, 180); });
}

/* 32px 小圖示：縮一半之後徽章會糊掉，所以徽章另外一格一格畫。
   三種用不同外形（圓＝武器、盾＝防具、方＝都有），看不出顏色也分得出來；白邊加黑框，壓在橙箱和藍箱上都跳得出來 */
const ICON = {
  weapon: [
    '....KKKKKKK....',
    '..KKwwwwwwwKK..',
    '.KwwrrrrrrrwwK.',
    '.KwrrrrrrWWrwK.',
    'KwrrrrrrWWWrrwK',
    'KwrrrrrWWWrrrwK',
    'KwrggrWWWrrrrwK',
    'KwrrggWWrrrrrwK',
    'KwrrrggrrrrrrwK',
    'KwrrWrggrrrrrwK',
    'KwrWrrrggrrrrwK',
    '.KwrrrrrrrrrwK.',
    '.KwwrrrrrrrwwK.',
    '..KKwwwwwwwKK..',
    '....KKKKKKK....'],
  armor: [
    'KKKKKKKKKKKKKKK',
    'KwwwwwwwwwwwwwK',
    'KwuuuuuWuuuuuwK',
    'KwuuuuuWuuuuuwK',
    'KwuuuuuWuuuuuwK',
    'KwWWWWWWWWWWWwK',
    'KwuuuuuWuuuuuwK',
    'KwuuuuuWuuuuuwK',
    'KwwuuuuWuuuuwwK',
    '.KwuuuuWuuuuwK.',
    '.KwwuuuWuuuwwK.',
    '..KwwuuWuuwwK..',
    '...KwwuuuwwK...',
    '....KKwwwKK....',
    '......KKK......'],
  any: [
    'KKKKKKKKKKKKKKK',
    'KwwwwwwwwwwwwwK',
    'KwrrrrrwuuuuuwK',
    'KwrrWrrwuuuuuwK',
    'KwrrWrrwgggggwK',
    'KwrrWrrwgggggwK',
    'KwrrWrrwgggggwK',
    'KwrrWrrwgggggwK',
    'KwrgggrwuggguwK',
    'KwrrgrrwuuguuwK',
    'KwrrgrrwuuuuuwK',
    'KwrrrrrwuuuuuwK',
    'KwrrrrrwuuuuuwK',
    'KwwwwwwwwwwwwwK',
    'KKKKKKKKKKKKKKK']
};
const ICON_INK = { K: '#14101c', w: '#ffffff', W: '#ffffff', r: '#c8322a', u: '#2456c0', g: '#ffd040', y: '#f4c850' };
const lum = (d, i) => d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;

/** 背包、清單用的 32×32 寶箱圖示：{w,h,data} */
export function chestIcon32(q, kind = 'any') {
  const src = draw(q, kind, { plain: true }), data = new Uint8ClampedArray(32 * 32 * 4);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    /* 2×2 併一格：兩點以上不透明才留；有黑框就取黑框，輪廓才不會斷 */
    const c = [0, 4, src.w * 4, src.w * 4 + 4].map(o => (y * 2 * src.w + x * 2) * 4 + o).filter(i => src.data[i + 3] > 128);
    if (c.length < 2) continue;
    const dark = c.find(i => lum(src.data, i) < 40), i = dark ?? c[0];
    data.set([src.data[i], src.data[i + 1], src.data[i + 2], 255], (y * 32 + x) * 4);
  }
  ICON[kind].forEach((row, j) => [...row].forEach((ch, i) => { if (ch !== '.') data.set([...hex(ICON_INK[ch]), 255], ((17 + j) * 32 + 17 + i) * 4); }));
  return { w: 32, h: 32, data };
}

/* hd-preview 用：列＝品質、欄＝三種內容的 32px 圖示 */
export const CHEST_ICON_SHEET = Object.fromEntries(CHEST_Q.flatMap(q => CHEST_KINDS.map(k => [`${q}-${k}`, () => chestIcon32(q, k)])));

/* hd-preview 用：列＝品質、欄＝關著、搖晃、打開、發光 */
export const CHEST_SHEET = Object.fromEntries(CHEST_Q.flatMap(q => CHEST_STAGES.map(st => [`${q}-${st}`, () => chestFrames(q, st)[st === 'shake' ? 2 : 0]])));

/* hd-preview 用：列＝品質、欄＝三種內容的關著與打開 */
export const CHEST_KIND_SHEET = Object.fromEntries(CHEST_Q.flatMap(q => CHEST_KINDS.flatMap(k => ['closed', 'open'].map(st => [`${q}-${k}-${st}`, () => chestFrames(q, st, k)[0]]))));

// 村莊走路小人 32×44：現在村莊的小人是 16×20（art/village.js 的 chibiGrid），這裡剛好兩倍，方向名稱與它相同。
// 64×80 的立繪直接縮小會糊，所以另外用同一套配色與裝備參數畫小尺寸版。腳底 y=42，水平中心 x=16。
import { sprite, light, rampOf } from './core.js';
import { colors, flip, shift } from './hero-kit.js';
import { L_W, L_H, L_OX, L_OY } from './hero-walk-rig.js';
import { heroLarge } from './hero-walk-l.js';
import { villagerFrame } from './hero-villager.js';

export { VILLAGERS } from './hero-villager.js';

const TOP = 4;
export const WALK_W = 32, WALK_H = 44, WALK_DIRS = ['down', 'up', 'left', 'right'];
const INK = '#2a1626';

const poly = (s, pts, m, id, bias = 0) => s.poly(pts, { m, id, bias, flat: 1 });
const limb = (s, pts, m, id, bias = 0) => s.tube(pts, { m, id, bias, straight: true });

/* 髮：dir 決定哪一面露臉；y＝走路的上下起伏 */
function hair(s, C, dir, y) {
  const st = C.L.style, f = C.L.body === 'f', m = C.hair, P = (pts, b = 0) => poly(s, pts.map(([a, c]) => [a, c + y]), m, 'hair', b);
  const end = st === 'long' ? 26 : st === 'short' && f ? 22 : 17;
  if (dir === 'down') {
    P([[7, 16], [7, 9], [11, 4.5], [16, 3.5], [21, 4.5], [25, 9], [25, 16], [23, 15], [22, 11], [19, 13], [17, 9.5], [14, 13], [12, 10], [10, 14], [9, 11.5]]);
    if (end > 17 || st !== 'spiky') [-1, 1].forEach(k => P([[16 + k * 9, 10], [16 + k * 9.5, end - 2], [16 + k * 7.5, end + 1], [16 + k * 7, 12]], -.2));
  } else if (dir === 'up') {
    if (st === 'long') {
      /* 三束分開的髮尾，中間露出衣服；左右兩道亮絲才不會像一塊板子 */
      P([[7, 14], [7.5, 9], [10, 5.5], [13.5, 3.8], [18.5, 3.8], [22, 5.5], [24.5, 9], [25, 14], [26.5, 22], [27, 28], [23, 24], [21, 18], [19.5, 24], [18, 31], [16, 29], [14.5, 25], [12.5, 18], [10, 24], [5, 28], [5.5, 21]]);
      P([[19, 8], [22.5, 12], [24.5, 22], [26, 27], [23, 23], [20, 14]], -.2); P([[16, 14], [18, 19], [18, 30], [16, 27], [15, 20]], -.2);
      P([[10, 12], [12, 10], [9.5, 20], [7, 24], [8, 17]], .2); P([[13.5, 9], [15.5, 9], [15, 16], [13.5, 20]], .2);
    } else {
    P([[7, 14], [7.5, 9], [10, 5.5], [13.5, 3.8], [18.5, 3.8], [22, 5.5], [24.5, 9], [25, 14], [25.5, end + 1], [22, end - 2], [19, end + 3], [16, end - 2], [13, end + 3], [10, end - 2], [6.5, end + 1]]);
    P([[17, 7], [21, 10], [21, end - 1], [19, end - 4]], -.2); P([[11, 10], [13, 13], [12.5, end - 1], [10, end - 3]], -.2);
    }
  } else {
    P([[8, 11], [9, 6.5], [13, 4], [18, 3.5], [22.5, 5.5], [25, 10], [25, end - 1], [22, end - 2], [20, end + 2], [17.5, end - 2], [17, 12], [14.5, 9.5], [11, 12], [10.5, 9]]);
    s.ell(17, 14 + y, 1.4, 1.8, { m: C.skin, id: 'ear', flat: .7 });
    P([[19, 8], [23, 12], [22.5, end - 2], [20, 14]], -.2);
  }
  P([[10, 8], [13, 5.5], [18, 5], [22, 7], [18, 6.5], [14, 7]], .2);
  if (C.L.helm !== 'none') return;
  if (st === 'spiky') [[[8, 9], [6, 3], [13, 5]], [[12, 5], [14, 0.8], [18, 4]], [[17, 4], [23, 1.5], [22, 7]], [[22, 7], [28, 8], [24, 12]]].forEach(t => P(t));
  if (st === 'bun') (f && dir === 'down' ? [9, 23] : [dir === 'left' ? 21 : 16]).forEach(x => s.ell(x, 3.8 + y, 3.4, 3, { m, id: 'bun' + x, flat: .5 }));
  if (st === 'pony') {
    if (dir === 'down') P([[23, 8], [28, 12], [28, 22], [25, 18]], -.2);
    else if (dir === 'up') { P([[13.5, 10], [18.5, 10], [20, 20], [16, 27], [14, 20]], .2); s.ell(16, 10 + y, 2, 1.4, { m: C.trim, id: 'tie' }); }
    else { P([[23, 8], [29, 13], [29.5, 23], [26, 20], [24, 13]]); s.ell(24, 9 + y, 1.6, 2, { m: C.trim, id: 'tie' }); }
  }
}

function hat(s, C, dir, y) {
  const L = C.L, h = L.helm; if (h === 'none') return;
  const m = rampOf(L.helmC || { cloth: '#a08a6a', coo: '#6aa84f', shroom: '#c0392b', hood: L.armor, helm: '#aeb8c4', horn: '#aeb8c4', cat: '#5a4a6a' }[h] || '#a08a6a'), trim = rampOf(L.helmTrim || L.trim);
  const P = (pts, mm = m, id = 'hat', b = 0) => poly(s, pts.map(([a, c]) => [a, c + y]), mm, id, b);
  P([[8, 10], [8.5, 7], [12, 3], [16, 2], [20, 3], [23.5, 7], [24, 10]]);
  P([[9.5, 7], [13, 3.5], [17, 3], [13, 5.5]], m, 'hat', .2);
  const w = h === 'shroom' ? 11 : 9;
  if (h !== 'hood' && h !== 'cat') limb(s, [[16 - w, 10 + y, .9], [16 + w, 10 + y, .9]], h === 'helm' || h === 'horn' ? trim : m, 'brim', -.2);
  if (h === 'coo') P([[15, 2], [16, -.2], [19, .5], [17, 2.5]], rampOf('#f0eee8'), 'fe');
  if (h === 'shroom') [[11.5, 6], [19, 4.5], [21, 8]].forEach(([a, b]) => s.ell(a, b + y, 1.3, 1, { m: 'white', id: 'sp' + a, flat: .6 }));
  if (h === 'horn') [-1, 1].forEach(k => limb(s, [[16 + k * 8, 8 + y, 1.4], [16 + k * 11, 5 + y, 1], [16 + k * 11, 2 + y, .4]], 'bone', 'horn' + k));
  if (h === 'cat') [-1, 1].forEach(k => P([[16 + k * 8, 8], [16 + k * 9, .5], [16 + k * 3, 3]], m, 'ear' + k));
  if (h === 'hood' || h === 'cat') {
    if (dir === 'down') [-1, 1].forEach(k => limb(s, [[16 + k * 8, 9 + y, 1.8], [16 + k * 8, 18 + y, 1.6], [16 + k * 3, 22 + y, 1.2]], m, 'hat'));
    else if (dir === 'up') { P([[7.5, 9], [24.5, 9], [25, 15], [23, 19.5], [19, 21], [16, 25], [13, 21], [9, 19.5], [7, 15]]); P([[15.5, 4], [16.8, 4], [16.8, 22], [15.5, 22]], m, 'hat', -.2); P([[9, 19], [13, 20.5], [16, 24], [19, 20.5], [23, 19], [19, 21.5], [16, 25], [13, 21.5]], trim, 'hat'); }
    else P([[14, 8], [24, 8], [27, 20], [19, 22], [16, 16]]);
  }
}

/* step＝0..3：0、2 是跨步（左右腳各一次），1、3 是併腳、身體抬高一格 */
function frameOf(look, dir, step, stand) {
  const C = colors(look), { L, skin, armor, pants, trim, boots, hands } = C, f = L.body === 'f';
  /* 整個人往下放 4 格畫，貓耳、尖刺、丸子頭抬高時才不會頂到畫布邊 */
  const base = sprite(WALK_W, WALK_H), s = shift(base, 0, TOP);
  const contact = step % 2 === 0, k = stand || !contact ? 0 : step === 0 ? 1 : -1, y = stand || contact ? 0 : -1, side = dir === 'left', kind = L.armorKind;
  const cape = C.cape || (!kind && C.mantle);
  if (cape && dir === 'down') poly(s, [[10, 22 + y], [22, 22 + y], [23.5, 32.5 + y], [8.5, 32.5 + y]], cape, 'capeB', -.2);
  if (cape && side) poly(s, [[16, 21 + y], [20, 22 + y], [24 + (contact ? 2 : 0), 32 + y], [17, 31 + y]], cape, 'capeB', -.1);

  // ── 腿
  const leg = (x, foot, lift, id, b) => {
    limb(s, [[x, 29 + y, 2.1], [foot, 34 - lift, 1.8]], pants, id, b);
    limb(s, [[foot, 33.5 - lift, 1.9], [foot, 36 - lift, 1.9]], boots, id + 'b', b);
    s.ell(foot - (side ? 1 : 0), 36.6 - lift, side ? 2.9 : 2.5, 1.7, { m: boots, id: id + 'b', bias: b });
  };
  if (side) {
    /* 併腳與站著時前後腳錯開：遠的那隻在後面、暗一階，近的亮一階 */
    leg(k ? 17 : 18, k ? 17 + k * 5 : 19, !stand && step === 3 ? 2 : 0, 'lb', -.24);
    leg(k ? 15 : 14.5, k ? 15 - k * 5 : 13.5, !stand && step === 1 ? 2 : 0, 'lf', 0);
  } else {
    leg(13, 12.5, k > 0 ? 2 : 0, 'll', k > 0 ? -.1 : 0);
    leg(19, 19.5, k < 0 ? 2 : 0, 'rl', k < 0 ? -.1 : 0);
  }

  // ── 身體與手
  const arm = (sx, hx, hy, id, b = 0) => { limb(s, [[sx, 23 + y, 1.9], [hx, hy + y, 1.3]], armor, id, b); s.ell(hx, hy + 1 + y, 1.6, 1.6, { m: hands, id: id + 'h', bias: b }); };
  if (side) arm(17, 17 + k * 5, 27, 'ab', -.2);
  const w = side ? 4.5 : f ? 5.5 : 6.5, hem = f ? 2 : .5;
  poly(s, [[16 - w, 21 + y], [16 + w, 21 + y], [16 + w - (f ? 1 : .5), 26 + y], [16 + w + hem, 31 + y], [16 - w - hem, 31 + y], [16 - w + (f ? 1 : .5), 26 + y]], armor, 'torso');
  poly(s, [[16 + w - 2.5, 21 + y], [16 + w, 21 + y], [16 + w + hem, 31 + y], [16 + w - 1.5, 31 + y]], armor, 'torso', -.2);
  limb(s, [[16 - w - hem + .5, 30.5 + y, .6], [16 + w + hem - .5, 30.5 + y, .6]], trim, 'hem');
  limb(s, [[16 - w + 1, 27 + y, .8], [16 + w - 1, 27 + y, .8]], 'leather', 'belt');
  if (dir === 'down') { s.ell(16, 27 + y, 1.2, 1.2, { m: 'gold', id: 'bk' }); limb(s, [[11, 22 + y, .6], [19, 26 + y, .6]], 'leather', 'strap'); }
  if (kind === 'frog') [-1, 1].forEach(a => { s.ell(16 + a * w, 22 + y, 2.4, 2.2, { m: armor, id: 'fp' + a, bias: .2 }); s.dot(16 + a * w, 21 + y, INK, 0); });
  if (kind === 'wolf') poly(s, [[16 - w - 1, 20 + y], [16 + w + 1, 20 + y], [16 + w, 23 + y], [19, 22.5 + y], [16, 26 + y], [13, 22.5 + y], [16 - w, 23 + y]], rampOf('#e8dcc0'), 'fur');
  if (kind === 'octo') [-5, 0, 5].forEach(a => limb(s, [[16 + a, 30 + y, 1.5], [16 + a * 1.4, 33.5 + y, .6]], armor, 'ten' + a, .2));
  if (kind === 'lava') { poly(s, [[12, 22 + y], [20, 22 + y], [18, 26 + y], [14, 26 + y]], rampOf('#6d6c7a'), 'plate', -.2); s.ell(16, 23.5 + y, 1.3, 1.3, { m: 'lava', glow: 1, id: 'core' }); }
  if (cape && dir === 'up') {
    poly(s, [[10, 21 + y], [22, 21 + y], [24, 32 + y], [19, 31 + y], [16, 34 + y], [13, 31 + y], [8, 32 + y]], cape, 'cape');
    poly(s, [[16, 23 + y], [18, 25.5 + y], [16, 28 + y], [14, 25.5 + y]], trim, 'crest');
  }
  if (side) arm(15, 15 - k * 5, 27, 'af');
  else { arm(16 - w + 1, 16 - w - 1.5, 27 - k, 'al'); arm(16 + w - 1, 16 + w + 1.5, 27 + k, 'ar', -.1); }

  // ── 頭
  if (dir === 'down') { s.ell(16, 13.5 + y, 7.6, 6.8, { m: skin, id: 'face', flat: .7, glow: .2 }); }
  else if (side) { s.ell(14.5, 13.5 + y, 6.6, 6.6, { m: skin, id: 'face', flat: .7, glow: .2 }); s.dot(8, 15 + y, skin[2], 0); }
  else s.ell(16, 13.5 + y, 7, 6.8, { m: skin, id: 'face', flat: .7 });
  /* 2 格寬的眼：上面一條眼線、下面眼白＋瞳孔；眉毛壓在上面、內側低 */
  const eye = (x, out) => {
    const o = out < 0 ? 0 : 1, i = 1 - o;
    s.dots([[x, 14 + y], [x + 1, 14 + y], [x + i, 15 + y]], INK, 0); s.dot(x + o, 15 + y, '#e8e0da', 0);
    s.dots([[x + o, 12 + y], [x + i, 13 + y]], C.hair[4], 0);
  };
  if (dir === 'down') { eye(11, -1); eye(19, 1); s.dots([[15, 18 + y], [16, 18 + y]], skin[5], 0); }
  if (side) { eye(10, -1); s.dot(10, 18 + y, skin[5], 0); }
  hat(s, C, dir, y);
  return base;
}

const SIZES = {
  s: { w: WALK_W, h: WALK_H, ox: 16, oy: 38 + TOP, draw: frameOf },
  l: { w: L_W, h: L_H, ox: L_OX, oy: L_OY, draw: heroLarge }
};
const cell = (draw, dir, step, stand) => {
  const s = draw(dir === 'right' ? 'left' : dir, stand ? 1 : step % 4, stand);
  return dir === 'right' ? flip(s) : s;
};

/** 單格零件圖（自己打光用）：dir 同村莊的 'down'|'up'|'left'|'right'，step 0..3；stand=true 是站著不動；size 's'＝32×44、'l'＝48×66 */
export const heroWalk = (look, dir = 'down', step = 0, stand = false, size = 's') => cell((d, i, st) => SIZES[size].draw(look, d, i, st), dir, step, stand);
/** 村民單格零件圖：kind＝chief|kid|smith|shop|teacher（'elder' 也認得） */
export const villagerWalk = (kind, dir = 'down', step = 0, stand = false) => cell((d, i, st) => villagerFrame(kind, d, i, st), dir, step, stand);

/* 四方向各 4 格加站姿，打好光 */
function sheet(size, draw, ms, tone) {
  const img = s => Object.assign(light(s, tone), { ms }), frames = {}, stand = {};
  for (const d of WALK_DIRS) { frames[d] = [0, 1, 2, 3].map(i => img(draw(d, i, false))); stand[d] = img(draw(d, 0, true)); }
  const { w, h, ox, oy } = SIZES[size];
  return { w, h, ox, oy, frames, stand };
}

/** 整套算好：{w,h,ox,oy,frames:{方向:[4 格]},stand:{方向:圖}}。(ox,oy)＝腳底中心在格圖裡的位置。
    size:'l' 是 48×66（一格 48 像素的地圖用）；light＝core.js light() 的打光參數。 */
export const buildWalk = (look, { size = 's', ms = 140, light: tone } = {}) => sheet(size, (d, i, st) => heroWalk(look, d, i, st, size), ms, tone);
export const buildVillager = (kind, { ms = 160, light: tone } = {}) => sheet('l', (d, i, st) => villagerWalk(kind, d, i, st), ms, tone);

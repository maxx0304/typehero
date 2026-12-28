// 主角戰鬥動作格（背面）。輸出格式跟 anim.js 的 builder 一樣：{w,h,ox,oy,frames:{動作:[{w,h,data,ms}]}}，播放端可以共用。
// anim.js 的 builder 綁魔物的尺寸與動作表，所以這裡只共用格式與留邊。
import { light, sprite } from './core.js';
import { PAD_X, PAD_T, PAD_B } from './rig.js';
import { colors, shift } from './hero-kit.js';
import { heroBack, STANCE, pull } from './hero-back.js';
import { headBack } from './hero-head.js';
import { weapon, shield } from './hero-weapon.js';
import { skinOf } from './hero-weapon-skin.js';

export const HERO_ACTIONS = ['idle', 'attack', 'hurt', 'down', 'victory'];
export const HERO_ACTION_NAMES = { idle: '待機', attack: '攻擊', hurt: '受傷', down: '倒下', victory: '勝利' };

const solid = c => [c, c, c, c, c, c];
const spark = (x, y, r, c = '#fff6b0') => s => { const o = { m: solid(c), glow: 1, id: 'fx' + x + '_' + y, straight: true }; s.tube([[x - r, y, .5], [x + r, y, .5]], o); s.tube([[x, y - r, .5], [x, y + r, .5]], o); if (r > 2) s.ell(x, y, 1.6, 1.6, o); };
const all = (...f) => (s, C) => f.forEach(g => g(s, C));
/* 刀光：圓弧，兩頭尖 */
const slash = (cx, cy, r, a0, a1, c = '#ffffff') => s => {
  const p = [0, .25, .5, .75, 1].map((k, i) => { const a = (a0 + (a1 - a0) * k) * Math.PI / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, [.4, 1.6, 2.4, 1.6, .4][i]]; });
  s.tube(p, { m: solid(c), glow: 1, id: 'slash' + a0 });
};
const tip = (hand, a, len) => [Math.round(hand[0] + Math.cos(a * Math.PI / 180) * len), Math.round(hand[1] + Math.sin(a * Math.PI / 180) * len)];
/* 法杖的光點跟著武器屬性變色 */
const orbFx = (hand, a, list) => (s, C) => { const [x, y] = tip(pull('far', hand), a, 30); list.forEach(([dx, dy, r]) => spark(x + dx, y + dy, r, skinOf(C.L, 'staff').spark)(s)); };
/* 射出去的東西跟手上的箭同一種 */
const flying = (x, y, kind) => (s, C) => { s.tube([[x, y, .6], [x + 14, y + 2, .6]], { m: 'bone', id: 'fa', straight: true }); const k = skinOf(C.L, kind), round = k.head === 'spore' || k.head === 'frog'; if (round) s.ell(x, y, 3, 3, { m: k.head === 'spore' ? 'gold' : k.tip, glow: .5, id: 'fah' }); else s.poly([[x - 4, y], [x + 2, y - 3], [x + 2, y + 3]], { m: k.tip, flat: 1, bias: .14, id: 'fah' }); [[17, 2], [21, 3]].forEach(([a, b]) => s.tube([[x + a, y + b, .4], [x + a + 2, y + b, .4]], { m: solid('#ffffff'), glow: 1, id: 'wind' + a, straight: true })); };

/* 每種武器 5 格：預備 → 蓄力 → 出手 → 收勢 → 回位 */
function attack(w) {
  if (w === 'staff') return [
    { ms: 120, by: 1, far: [16, 49], fa: -94 },
    { legs: { step: -2 }, ms: 220, by: 1, hy: 1, bx: 1, far: [16, 39], fa: -97, fx: orbFx([16, 39], -97, [[-9, -2, 2], [8, -5, 2], [-7, 9, 1]]) },
    { legs: { step: 6 }, ms: 90, bx: -4, far: [15, 43], fa: -138, near: [58, 46], fx: orbFx([15, 43], -138, [[-6, -5, 5], [-12, 3, 2], [2, -11, 2], [-13, -10, 1]]) },
    { legs: { step: 5 }, ms: 120, bx: -3, far: [16, 45], fa: -130, near: [57, 48], fx: orbFx([16, 45], -130, [[-10, -7, 3], [-5, 7, 1]]) },
    { legs: { step: 2 }, ms: 140, bx: -1, far: [18, 48], fa: -108 }];
  if (w === 'bow') return [
    { ms: 130, by: 1, far: [19, 50], near: [28, 51], fa: 152 },
    { legs: { step: 2 }, ms: 110, far: [17, 41], near: [27, 41], fa: 188 },
    { legs: { step: 5 }, ms: 240, by: 1, bx: 1, far: [16, 39], near: [36, 38], fa: 188, eyes: 'open', fx: spark(3, 36, 2) },
    { legs: { step: 4 }, ms: 80, bx: 2, far: [17, 39], near: [43, 36], fa: 192, pull: false, arrow: false, fx: flying(-14, 36, 'bow') },
    { legs: { step: 2 }, ms: 180, bx: 1, far: [18, 43], near: [44, 44], fa: 175, pull: false, arrow: false }];
  if (w === 'crossbow') return [
    { ms: 120, by: 1, near: [37, 50], fa: -150, legs: { step: -1 } },
    { ms: 200, by: 1, bx: -2, near: [34, 46], fa: -176, legs: { step: 4 } },
    { ms: 70, bx: -2, near: [34, 46], fa: -175, arrow: false, legs: { step: 4 }, fx: all(spark(4, 43, 5), flying(-15, 42, 'crossbow')) },
    { ms: 110, bx: 3, near: [40, 44], fa: -156, arrow: false, legs: { step: 2 } },
    { ms: 140, bx: 1, near: [36, 49], fa: -160, arrow: false }];
  const two = w === 'dagger' || w === 'testblade', fire = '#fff6d0', dk = w === 'testblade' ? '#c9a6ff' : fire;
  return [
    { legs: { step: -2 }, ms: 110, bx: 2, far: two ? [24, 40] : [23, 48], fa: -75, near: [56, 40], na: -40 },
    { ms: 170, bx: 3, by: 2, hy: 1, legs: { crouch: 2, step: -3 }, far: two ? [27, 39] : [24, 49], fa: -50, near: [57, 34], na: -30 },
    { legs: { step: 7 }, ms: 70, bx: -6, by: 1, far: two ? [13, 41] : [18, 46], fa: -165, near: [37, 52], na: -162, ...(w === 'sword' ? { far: [27, 45] } : {}), nb: -.6, fx: all(slash(34, 44, 32, 165, 250, dk), ...(two ? [spark(-4, 36, 3)] : [])) },
    { ms: 110, bx: -6, by: 2, legs: { crouch: 2, step: 6 }, far: two ? [13, 52] : [18, 50], fa: 150, near: [35, 54], na: 165, nb: -.5, ...(w === 'sword' ? { far: [28, 43] } : {}), fx: slash(36, 46, 30, 120, 190, dk) },
    { legs: { step: 2 }, ms: 150, bx: -2, far: two ? [19, 50] : [20, 48], fa: -150, near: [52, 51], na: -75 }];
}

const hit = spark(20, 30, 5, '#ffffff');
function victory(w) {
  const up = w === 'staff' ? { far: [18, 39], fa: -94, near: [58, 34] }
    : w === 'bow' ? { far: [15, 30], fa: 172, near: [56, 36], pull: false, arrow: false }
      : w === 'crossbow' ? { near: [37, 40], fa: -132, arrow: false }
      : { far: [17, 34], fa: -105, near: [59, 29], na: -72 };
  const stars = l => all(...l.map(([x, y, r]) => spark(x, y, r)));
  return [
    /* 勝利接在最後一箭後面，手上不能還搭著箭 */
    { ms: 150, by: 3, legs: { crouch: 3 }, eyes: 'happy', ...(w === 'bow' ? { arrow: false, pull: false, near: [40, 50] } : w === 'crossbow' ? { arrow: false } : {}) },
    { ms: 200, by: -6, legs: { lift: -5 }, eyes: 'happy', ...up, fx: stars([[4, 14, 3], [72, 20, 2], [66, 4, 1]]) },
    { ms: 420, eyes: 'happy', ...up, fx: stars([[2, 24, 2], [73, 11, 3], [63, 26, 1]]) }];
}

export function heroPoses(w, action) {
  if (action === 'idle') return [
    { ms: 260 },
    { ms: 200, by: 1 },
    { ms: 260, by: 1, hy: 1, ...(w === 'staff' ? { fx: orbFx(STANCE.staff.far, STANCE.staff.fa, [[8, -5, 2]]) } : {}) },
    { ms: 90, eyes: 'closed' }];
  if (action === 'attack') return attack(w);
  if (action === 'hurt') return [
    { ms: 90, bx: 5, by: 1, hx: 2, eyes: 'closed', red: .45, fx: hit },
    { ms: 220, bx: 3, by: 2, hx: 1, legs: { crouch: 2 }, eyes: 'closed' }];
  if (action === 'down') return [
    { ms: 260, bx: 2, by: 10, hy: 3, legs: { crouch: 9 }, eyes: 'dizzy', far: [20, w === 'staff' ? 44 : 50], fa: w === 'bow' ? 150 : w === 'staff' ? -86 : 172, near: w === 'crossbow' ? [38, 55] : [54, 53], ...(w === 'crossbow' ? { fa: 172 } : {}), na: 12, pull: false, arrow: false },
    { ms: 600, lying: true }];
  return victory(w);
}

/* 倒下的最後一格：趴在地上，另外畫（把站姿壓扁會像紙片）。
   身體往上收 5 格，前面空出地板放掉下來的武器；頭上轉小星星表示「昏昏的」 */
function lyingSprite(look) {
  const C = colors(look), { armor, pants, boots, trim, hands } = C, w = STANCE[C.L.weapon] ? C.L.weapon : 'staff';
  const R = sprite(80 + PAD_X * 2, 80 + PAD_T + PAD_B), ground = shift(R, PAD_X, PAD_T), s = shift(R, PAD_X, PAD_T - 6);
  s.tube([[52, 68, 4.4], [61, 70, 3.6], [68, 71, 3]], { m: pants, id: 'l2', bias: -.2 });
  s.tube([[64, 70, 3.4], [69, 66, 3], [70, 62, 2.6]], { m: boots, id: 'bt2', bias: -.14 });
  s.tube([[69, 60, 1.4], [73, 62, 1.4]], { m: 'leather', id: 'sole2', bias: -.3 });
  s.tube([[28, 69, 6.5], [40, 68, 7.5], [50, 70, 6]], { m: armor, id: 'torso' });
  s.tube([[50, 71, 4.6], [58, 73, 3.8], [65, 73.5, 3.2]], { m: pants, id: 'l1' });
  s.tube([[64, 73.5, 3.6], [69, 73.5, 3.8]], { m: boots, id: 'bt' });
  s.tube([[72.5, 69.5, 1.2], [73, 76.5, 1.2]], { m: 'leather', id: 'sole', bias: -.3 });
  s.tube([[64, 70.5, 1], [64, 76, 1]], { m: trim, id: 'btc' });
  s.tube([[47, 63.5, 1.8], [48.5, 69, 2], [48, 76, 1.6]], { m: 'leather', id: 'belt' });
  s.ell(48.5, 69, 2.2, 2.2, { m: 'gold', spec: 1, id: 'buckle' });
  if (C.cape) s.poly([[30, 62], [46, 60], [56, 67], [50, 70], [40, 67], [30, 69]], { m: C.cape, bevel: 4, id: 'cape' });
  /* 長髮站姿版會垂到膝蓋，趴下時改成散在背上，才不會插進地板 */
  const long = C.L.style === 'long';
  headBack(shift(s, -19, 35), long ? { ...C, L: { ...C.L, style: 'short' } } : C, { eyes: 'dizzy' });
  if (long) [[[27, 58, 4], [37, 63, 3.6], [47, 65, .4]], [[28, 55, 3], [39, 58, 2.4], [50, 62, .4]]].forEach((p, i) => s.tube(p, { m: C.hair, id: 'hair', bias: [-.06, .06][i] }));
  /* 手臂放在頭和身體前面：袖子、袖口、手掌都看得到 */
  s.tube([[37, 68, 3.6], [32, 75, 3]], { m: armor, id: 'arm', bias: .1 });
  s.tube([[32, 75, 3], [23, 76, 2.6]], { m: armor, id: 'arm', bias: .1 });
  s.tube([[23.5, 73.5, 1.1], [23.5, 78, 1.1]], { m: trim, id: 'cuff' });
  s.ell(19.5, 76, 3.2, 2.9, { m: hands, id: 'hand' });
  /* 武器掉在身前的地上 */
  if (w === 'sword') shield(ground, C, 66, 74);
  if (w === 'staff') weapon(ground, C, 'staff', 52, 76, 180, { id: 'drop' });
  else if (w === 'bow') weapon(ground, C, 'bow', 48, 76, -92, { arrow: false });
  else if (w === 'crossbow') weapon(ground, C, 'crossbow', 54, 78, 180, { arrow: false, wide: .5 });
  else {
    weapon(ground, C, w, 38, 77, 2, { id: 'drop' });
    if (w !== 'sword') weapon(ground, C, w, 68, 77, -6, { id: 'drop2' });
  }
  [[8, 40, 2], [21, 33, 3], [35, 39, 2]].forEach(([x, y, r]) => spark(x, y, r, '#ffe46a')(ground));
  return R;
}

export function renderPose(look, pose) {
  const { ms, red, lying: down, ...p } = pose;
  const img = light(down ? lyingSprite(look) : heroBack(look, { ...p, pad: true }));
  if (red) for (let q = 0; q < img.data.length; q += 4) if (img.data[q + 3]) [255, 60, 40].forEach((v, j) => { img.data[q + j] += (v - img.data[q + j]) * red; });
  let clipped = false;
  for (let y = 0; y < img.h; y++) for (let x = 0; x < img.w; x++) if ((!x || !y || x === img.w - 1 || y === img.h - 1) && img.data[(y * img.w + x) * 4 + 3]) clipped = true;
  return { w: img.w, h: img.h, data: img.data, ms, clipped };
}

/** 一格算一次就讓出去（網頁用），跟 anim.js 的 builder 同樣用法 */
export function* heroBuilder(look) {
  const C = colors(look), w = STANCE[C.L.weapon] ? C.L.weapon : 'staff', frames = {};
  for (const a of HERO_ACTIONS) { frames[a] = []; for (const p of heroPoses(w, a)) { frames[a].push(renderPose(look, p)); yield; } }
  const flat = Object.values(frames).flat();
  let x0 = PAD_X, x1 = PAD_X + 79, y0 = PAD_T, y1 = PAD_T + 79;
  for (const f of flat) for (let y = 0; y < f.h; y++) for (let x = 0; x < f.w; x++) if (f.data[(y * f.w + x) * 4 + 3]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const W = x1 - x0 + 1, H = y1 - y0 + 1;
  for (const a of HERO_ACTIONS) frames[a] = frames[a].map(f => {
    const data = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) data.set(f.data.subarray(((y + y0) * f.w + x0) * 4, ((y + y0) * f.w + x0 + W) * 4), y * W * 4);
    return { w: W, h: H, data, ms: f.ms };
  });
  return { w: W, h: H, ox: PAD_X - x0, oy: PAD_T - y0, bytes: W * H * 4 * flat.length, clipped: flat.filter(f => f.clipped).length, frames };
}
export function buildHero(look) { const g = heroBuilder(look); for (;;) { const r = g.next(); if (r.done) return r.value; } }

// 每把武器穿上身的樣子，對照裝備圖示（art/hd/gear-*.js 的 HG）挑兩三個認得出來的特徵。
// key 是裝備 id；base 是它的武器種類，傳來的 id 跟手上的種類對不上就忽略（預覽時常只換種類）。
import { rampOf } from './core.js';

const solid = c => [c, c, c, c, c, c];
const WOOD = 'wood', TEAL = rampOf('#3e9a96'), JADE = rampOf('#a7a7b2'), CHAR = rampOf('#4a3a40'), IRON = rampOf('#4a5070'), LEAF = rampOf('#a8d878'),
  CAP = rampOf('#c0392b'), COO = rampOf('#6aa84f'), PURPLE = rampOf('#7a5ac0'), IVORY = 'bone';
const WATER = ['#ffffff', '#dff8ff', '#93dcf7', '#4fa9e2', '#3273bd', '#274a8a'];
const DARK = ['#d8b8ff', '#9a5ae8', '#5a3a8a', '#3a2756', '#2a1b3a', '#140c1e'];
const HORN = ['#ffffff', '#fffbe0', '#ffeea0', '#f8cc5a', '#d29a38', '#a86c2c'];
const FIRE = ['#fff6c8', '#ffd94a', '#ff9626', '#ff7a22', '#c8341c', '#7a1c22'];
const CREAM = '#f6ecc0';

export const PAL = { solid, WATER, DARK, HORN, FIRE, TEAL, CAP, COO, LEAF, IVORY };

/* spark＝攻擊光點顏色、str＝弦、tip＝箭頭 */
export const SKINS = {
  w_staff: { base: 'staff', shaft: WOOD, head: 'orb', orb: 'purple', spark: '#e0a8ff', leaf: true },
  qilin_staff: { base: 'staff', shaft: JADE, head: 'horn', band: 'gold', spark: '#fff2a0' },
  shroom_staff: { base: 'staff', shaft: WOOD, head: 'shroom', spark: '#ffd45a' },
  frog_staff: { base: 'staff', shaft: TEAL, head: 'bubble', band: IVORY, spark: '#8fe0ff' },
  wolf_staff: { base: 'staff', shaft: CHAR, head: 'ember', spark: '#ffb04a' },
  w_bow: { base: 'bow', limb: WOOD, grip: 'gold', ends: 'bone', str: CREAM, tip: 'steel', fletch: 'red' },
  coo_bow: { base: 'bow', limb: WOOD, grip: COO, ends: 'feather', str: CREAM, tip: 'steel' },
  frog_bow: { base: 'bow', limb: TEAL, grip: IVORY, ends: 'curl', str: '#bff0ff', tip: WATER },
  wolf_bow: { base: 'bow', limb: IVORY, grip: CHAR, ends: 'fang', str: '#ffb23a', tip: 'orange', flame: true },
  w_crossbow: { base: 'crossbow', stock: WOOD, limb: IRON, ends: 'steel', str: CREAM, tip: 'steel', head: null },
  shroom_crossbow: { base: 'crossbow', stock: IVORY, limb: WOOD, ends: 'shroom', str: CREAM, tip: 'gold', head: 'spore' },
  frog_crossbow: { base: 'crossbow', stock: WOOD, limb: TEAL, ends: 'knob', str: CREAM, tip: WATER, head: 'frog' },
  wolf_crossbow: { base: 'crossbow', stock: CHAR, limb: 'steel', ends: 'teeth', str: CREAM, tip: 'orange', head: 'fire' },
  w_dagger: { base: 'dagger', edge: 'steel', back: 'steel', guard: IRON, pommel: IRON, grip: 'leather', len: 16, w: 2.5 },
  coo_dagger: { base: 'dagger', edge: LEAF, back: LEAF, tipc: 'white', guard: 'orange', pommel: 'red', grip: 'leather', len: 17, w: 3.2, shape: 'leaf' },
  frog_dagger: { base: 'dagger', edge: WATER, back: WATER, guard: 'gold', pommel: WATER, grip: TEAL, len: 17, w: 2.4, shape: 'wave' },
  flame_dagger: { base: 'dagger', edge: 'orange', back: 'steel', guard: 'gold', pommel: 'red', grip: 'leather', len: 18, w: 3, shape: 'fang', flame: true },
  cat_dagger: { base: 'dagger', edge: PURPLE, back: IRON, guard: PURPLE, pommel: 'gold', grip: PURPLE, len: 14, w: 2.8, shape: 'hook', ring: true },
  testblade: { base: 'testblade', edge: DARK, back: DARK, guard: solid('#c9a6ff'), pommel: DARK, grip: 'leather', len: 17, w: 3, shape: 'jag', glow: '#c9a6ff', spark: '#c9a6ff' }
};
const STARTER = { staff: 'w_staff', bow: 'w_bow', crossbow: 'w_crossbow', dagger: 'w_dagger', testblade: 'testblade' };
/* 沒給 id 時的舊規則：靠 wfx 認炎牙刀、換法杖寶珠的顏色 */
const ORB = { fire: ['orange', '#ffb04a'], water: ['blue', '#8fe0ff'], wood: ['green', '#b9f06a'] };

export function skinOf(L, kind) {
  const row = SKINS[L.weaponId];
  if (row && row.base === kind) return row;
  if (kind === 'dagger' && L.wfx === 'fire') return SKINS.flame_dagger;
  const s = SKINS[STARTER[kind]] || {};
  return kind === 'staff' && ORB[L.wfx] ? { ...s, orb: ORB[L.wfx][0], spark: ORB[L.wfx][1] } : kind === 'bow' && L.wfx === 'fire' ? { ...s, grip: 'orange', tip: 'orange' } : s;
}

// 主角（HD-2D）。HH 給樣品頁與預覽用；遊戲要換色就呼叫 heroBack(look)，look 用 heroLook() 的輸出加上 body:'m'|'f'。
import { heroBack } from './hero-back.js';
import { heroFront } from './hero-front.js';

export { heroBack } from './hero-back.js';
export { heroFront } from './hero-front.js';
export { flip } from './hero-kit.js';
export { heroBuilder, buildHero, heroPoses, renderPose, HERO_ACTIONS, HERO_ACTION_NAMES } from './hero-anim.js';
export { armorKindOf } from './hero-armor.js';
export { heroWalk, buildWalk, villagerWalk, buildVillager, VILLAGERS, WALK_W, WALK_H, WALK_DIRS } from './hero-walk.js';
export const HH = {};
[['m', { body: 'm', armor: '#4a8fb8', hair: '#5a3a22', style: 'short' }], ['f', { body: 'f', armor: '#b8506a', hair: '#e8b64c', style: 'long' }]].forEach(([k, base]) =>
  ['bow', 'staff', 'dagger', 'crossbow', 'sword', 'testblade'].forEach(w => { HH[`${k}_${w}`] = (look = {}) => heroBack({ ...base, weapon: w, ...look }); }));
HH.portrait_m = (look = {}) => heroFront({ body: 'm', ...look });
HH.portrait_f = (look = {}) => heroFront({ body: 'f', armor: '#b8506a', hair: '#e8b64c', style: 'long', ...look });

// 村莊裡的主角與村民：用主角組的 48×66 走路圖（hero-walk.js），這裡只打上村莊的黃昏光。
import { light } from './core.js';
import { heroWalk, villagerWalk } from './hero-walk.js';
import { L_OX, L_OY } from './hero-walk-rig.js';
import { LOOK } from './village-walk-build.js';

/* step 是 null＝站著 */
export const heroCell = (look, dir, step) => light(heroWalk(look, dir, step || 0, step === null, 'l'), LOOK);
export const npcCell = (id, dir, step) => light(villagerWalk(id, dir, step || 0, step === null), LOOK);
/* 腳底中心在格圖裡的位置，畫面照這個擺 */
export const CELL = { ox: L_OX, oy: L_OY };

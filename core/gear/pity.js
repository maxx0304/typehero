/* 隱性保底（老師 2026-12-21）：學生打了 100 場還沒有紫裝，所以連續掉了一定件數沒出紫（橙），從 start 件起機率逐件升高、到 hard 件必出。不顯示給學生。
   存 nw.lootPity ＝ { purple, orange }：距離上一件紫以上／橙已經掉幾件（只算真的掉出裝備的；沒掉、背包滿都不影響）。參數在 data/loot-pity.js。
   純函式，亂數由呼叫端傳進來；loot.js 的 rollLoot 在骰完品質後呼叫。 */
import { GEAR_COLORS } from '../../data/gear.js';
import { LOOT_PITY } from '../../data/loot-pity.js';
import { LOOT_TABLE } from './loot-table.js';

const idx = c => GEAR_COLORS.indexOf(c);
const ORDER = /** @type {const} */ (['orange', 'purple']);   // 先橙後紫：橙也算紫以上，兩個同時到上限就出橙
/** 讀存檔裡的保底計數；舊存檔沒有就當 0 */
export const pityOf = nw => { const o = (nw && nw.lootPity) || {}, c = x => Math.max(0, Math.floor(+x) || 0); return { purple: c(o.purple), orange: c(o.orange) }; };
/** 已連續 n 件沒出：這一件要不要強制（n<start 不骰、也不吃亂數；n 到 hard-1 必出） */
export function pityFires(n, cfg, rnd) {
  if (!cfg || n < cfg.start) return false;
  return n >= cfg.hard - 1 || rnd() < (n - cfg.start + 1) / (cfg.hard - cfg.start);
}
const canRoll = (pool, color) => pool.some(k => LOOT_TABLE[k].lo <= idx(color) && idx(color) <= LOOT_TABLE[k].hi);
/**
 * 骰到的顏色低於保底色、而且保底觸發時，改成保底色。
 * 這隻魔物這一區沒有任何品質區間含該色的裝備（例如只有藍上限）就不動它：計數照累積、不重置，留到下次有可能的掉落（補一次就歸 0，不會連續爆出）。
 * @param {string[]} pool  lootPool(mk, rk)
 * @param {string} color  原本骰到的顏色
 * @param {{ purple: number, orange: number }} pity
 * @param {() => number} rnd
 * @returns {string}
 */
export function applyPity(pool, color, pity, rnd) {
  for (const t of ORDER) if (idx(color) < idx(t) && pityFires(pity[t], LOOT_PITY[t], rnd) && canRoll(pool, t)) return t;
  return color;
}
/** 掉出這個顏色之後的新計數（紫以上歸 0 紫、橙歸 0 橙） */
export const nextPity = (pity, color) => ({ purple: idx(color) >= idx('purple') ? 0 : pity.purple + 1, orange: idx(color) >= idx('orange') ? 0 : pity.orange + 1 });

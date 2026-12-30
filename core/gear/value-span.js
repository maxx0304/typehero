/* 圖鑑用：一件裝備某個顏色「沒強化時」的數字範圍。掉落裝備的數字跟等級（哪一區、幾星掉的）和骰到的數有關，
   所以是範圍不是一個數。一律走 itemValue，畫面不自己查舊表（slotValue 只適用打造時代的武器，防具會差很多）。 */
import { REGIONS } from '../../data/regions.js';
import { defColors, gearDef, itemValue, valueText } from './items.js';
import { gearLv, lootPool } from './loot.js';
import { LOOT_TABLE } from './loot-table.js';
import { GEAR_COLORS } from '../../data/gear.js';

/** 這件拿得到的顏色：會掉的從灰色（骰到灰就是灰）到它的最高色；其他照配方 @param {string} k @returns {string[]} */
export const spanColors = k => LOOT_TABLE[k] ? GEAR_COLORS.slice(0, LOOT_TABLE[k].hi + 1) : defColors(gearDef(k));
/** 會掉這件的等級範圍；不是掉的回 null @param {string} k @returns {[number, number] | null} */
export function spanLv(k) {
  const d = LOOT_TABLE[k]; if (!d) return null;
  const lv = Object.entries(REGIONS).filter(([rk, r]) => (r.mons || []).includes(d.mk) && lootPool(d.mk, rk).includes(k)).flatMap(([rk]) => [gearLv(rk, 1), gearLv(rk, 5)]);
  return lv.length ? [Math.min(...lv), Math.max(...lv)] : null;
}
/** 沒強化時最低～最高 @param {string} k @param {string} c @returns {[number, number]} */
export function valueSpan(k, c) {
  const lv = spanLv(k), at = (/** @type {number} */ i) => itemValue(/** @type {any} */ (lv ? { k, c, p: 0, lv: lv[i], r: i * 100 } : { k, c, p: 0 }));
  return [at(0), at(1)];
}
/** 例：「攻擊力 96～112」「生命 +4～+9」；兩頭一樣就只寫一個 @param {string} k @param {string} c */
export function spanText(k, c) {
  const slot = /** @type {any} */ (gearDef(k)).slot, [a, b] = valueSpan(k, c).map(v => valueText(slot, v));
  if (a === b) return a;
  const num = /[+]?[\d.]+/;
  return a.replace(num, m => `${m}～${(b.match(num) || [''])[0]}`);
}

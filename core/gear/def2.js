/* 新防禦與防具基底公式（GEAR-SPEC §2.2～2.3，tools/nw-sim/gear-spec.mjs 的 defOf／cutOf／helmHp／shieldSec／warnSec）。純函式。
   武器基底不動（formula.js 的 weaponAtk）。強化只乘基底（enhMul）。 */
import { DEF2 } from '../../data/gear-def2.js'; import { LV_BY_COLOR } from '../../data/gear-loot.js';
import { QUALITY_MUL, ROLL_RANGE, enhMul } from './formula.js';
/** @typedef {{ c: string, p?: number, lv?: number, r?: number }} It */
const lvOf = (/** @type {It} */ it) => Math.max(1, it.lv || (/** @type {any} */ (LV_BY_COLOR))[it.c] || 1);
const rollOf = (/** @type {It} */ it) => { const [lo, hi] = (/** @type {any} */ (ROLL_RANGE))[it.c] || [1, 1]; return lo + (hi - lo) * ((typeof it.r === 'number' ? Math.max(0, Math.min(100, it.r)) : 50) / 100); };
const core2 = (/** @type {It} */ it) => (2 + lvOf(it)) * ((/** @type {any} */ (QUALITY_MUL))[it.c] ?? 1) * rollOf(it) * enhMul(it.p);
/** 一件防具的防禦點數（四件都有）。 @param {string} slot @param {It} it */
export const defOf = (slot, it) => Math.round((/** @type {any} */ (DEF2.W))[slot] * DEF2.DU * lvOf(it) * ((/** @type {any} */ (DEF2.DQ))[it.c] ?? 1) * rollOf(it) * enhMul(it.p));
/** 減傷率：mlv＝魔物原等級（不含菁英／困難加成）。 @param {number} def @param {number} mlv */
export const cutOf = (def, mlv) => Math.min(DEF2.CAP, def / (def + DEF2.K * mlv + DEF2.C));
export const helmHp = (/** @type {It} */ it) => Math.round(DEF2.HP_W * core2(it));
export const shieldSec = (/** @type {It} */ it) => +(DEF2.SH0 + DEF2.SH_W * core2(it)).toFixed(2);
export const warnSec = (/** @type {It} */ it) => +(DEF2.WA0 + DEF2.WA_W * core2(it)).toFixed(2);
/** itemValue 用：頭盔＝生命、盔甲＝防禦點數、護手＝舉盾秒、護腳＝預警秒。 @param {string} slot @param {It} it */
export const armorValue2 = (slot, it) => slot === 'helm' ? helmHp(it) : slot === 'armor' ? defOf('armor', it) : slot === 'gloves' ? shieldSec(it) : warnSec(it);

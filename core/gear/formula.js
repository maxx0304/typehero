/* 武器攻擊力公式：100u＝（97＋3×等級）× 品質倍率 × 骰到的數。強化每 +1 ＝裝備等級 +1（老師 2026-12-30；以前是乘 1.02，小數字會被四捨五入吃掉，防具強化了沒變）。
   所有武器都用這一條（炎牙刀、初心武器、老師送的也是），沒有另一張表。防具用 def2.js；這裡的 armorValue 只有詞條旗標關掉時才用。
   lootOn 放在這個不 import 其他 core 檔的檔：放 loot.js 會跟 items.js 循環。 */
import { flag } from '../../config/flags.js'; import { ENH_PER_HI } from '../../data/enhance.js'; import { LV_BY_COLOR } from '../../data/gear-loot.js';

/* 掉裝備與新公式開不開：預設開（老師 2026-12-14 決定上線）。出事要收回：改回 false 重新發版，學生的裝備不會消失。測試在 localhost 用 window.__NW_LOOT__ = false／true 強制 */
export const lootOn = () => flag('__NW_LOOT__', true);

/* 品質倍率與「骰到的數」範圍。橙色倍率老師 2026-12-12 決定 ×1.32（規格表上的 1.27 作廢）；金色固定 1.05、不骰 */
export const QUALITY_MUL = { gray: 1.00, green: 1.06, blue: 1.12, purple: 1.19, orange: 1.32, gold: 1.35 };
export const ROLL_RANGE = { gray: [0.96, 1.00], green: [0.97, 1.02], blue: [0.98, 1.04], purple: [0.99, 1.06], orange: [1.00, 1.08], gold: [1.05, 1.05] };
/* ENH_PER、enhMul（舊的強化倍率）沒有人用了；留一版是給快取到舊 def2.js 的頁面（R6），下一版刪 */
export const ENH_PER = 0.02;
export const enhMul = p => { p = Math.max(0, p || 0); return 1 + ENH_PER * Math.min(p, 5) + ENH_PER_HI * Math.max(0, p - 5); };

/** 算數值用的等級＝裝備等級＋強化級數；沒有 lv 的舊裝備照顏色估。 @param {{ c: string, p?: number, lv?: number }} it */
export const effLv = it => Math.max(1, it.lv || /** @type {any} */ (LV_BY_COLOR)[it.c] || 1) + Math.max(0, it.p || 0);

/** 防具：灰 +0 的現值、每升 1 個 u 多多少、受傷少上限（頭盔生命、護手舉盾秒、護腳紅線秒沒有上限） */
export const ARMOR_BASE = { helm: 10, armor: 0.05, gloves: 0.2, boots: 0.10 };
export const ARMOR_SLOPE = { helm: 150, armor: 0.5, gloves: 2.0, boots: 1.0 };
export const ARMOR_CUT_CAP = 0.35;

/**
 * 一件的「武器等效倍數」u（武器攻擊力＝100u）：基礎(等級)／100 × 品質倍率 × 骰到的數，等級含強化。
 * @param {{ c: string, p?: number, lv?: number, r?: number }} it
 * @returns {number}
 */
export function uOf(it) {
  const mul = QUALITY_MUL[it.c] ?? 1, [lo, hi] = ROLL_RANGE[it.c] || [1, 1];
  const r = (typeof it.r === 'number' ? Math.max(0, Math.min(100, it.r)) : 50) / 100;
  return (97 + 3 * effLv(it)) / 100 * mul * (lo + (hi - lo) * r);
}

/**
 * 防具的數字（+0 加強化）。進位照 slotValue 的存法：頭盔整數、盔甲小數 2 位（顯示成 %）、護手與護腳小數 2 位。
 * @param {'helm'|'armor'|'gloves'|'boots'} slot
 * @param {{ c: string, p?: number, lv?: number, r?: number }} it
 * @returns {number}
 */
export function armorValue(slot, it) {
  const v = ARMOR_BASE[slot] + ARMOR_SLOPE[slot] * (uOf(it) - 1);
  if (slot === 'helm') return Math.round(v);
  return Math.round((slot === 'armor' ? Math.min(ARMOR_CUT_CAP, v) : v) * 100) / 100;
}

/**
 * 武器攻擊力（+0 加強化）。
 * @param {{ c: string, p?: number, lv?: number, r?: number }} it
 * @returns {number}
 */
export const weaponAtk = it => Math.round(100 * uOf(it));

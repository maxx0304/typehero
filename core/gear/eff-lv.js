/* 算數值用的等級＝裝備等級＋強化級數（老師 2026-12-30：每強化一次就像裝備高一級）。獨立一檔：快取規則 R6，不在舊檔新增給別的舊檔 import 的名稱。 */
import { LV_BY_COLOR } from '../../data/gear-loot.js';

/** 沒有 lv 的舊裝備照顏色估。 @param {{ c: string, p?: number, lv?: number }} it */
export const effLv = it => Math.max(1, it.lv || /** @type {any} */ (LV_BY_COLOR)[it.c] || 1) + Math.max(0, it.p || 0);

/* 詞條傾向：這件裝備偏哪幾個詞條。獨立一檔（快取規則 R6）：affix-pool.js 是舊檔，不在裡面新增給別的舊檔 import 的名稱。 */
import { AFFIX_LEAN } from '../../data/loot-drop.js'; import { LOOT_TABLE } from './loot-table.js';

/** 看掉它的魔物；沒有魔物的裝備＝沒有傾向。 @param {string} k @returns {string[]} */
export const leanOf = k => /** @type {any} */ (AFFIX_LEAN)[LOOT_TABLE[k]?.mk] || [];

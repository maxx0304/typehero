/* 這一格現在可以抽到哪些詞條。掉落／補詞條（affix-roll.js）與重新打磨（reforge.js）共用，限制只寫一份。
   為什麼獨立一檔（快取規則 R6）：瀏覽器可能拿到舊的 affix-roll.js，新的 reforge.js 若向舊檔要新名稱，整頁會開不起來。 */
import { AFFIX, PER_SIDE, RARITY_W } from '../../data/affixes.js';
import { AFFIX_LEAN, LEAN_MUL } from '../../data/loot-drop.js'; import { LOOT_TABLE } from './loot-table.js';
/** 這件裝備偏哪幾個詞條（看掉它的魔物）；沒有魔物的裝備＝沒有傾向。 @param {string} k @returns {string[]} */
export const leanOf = k => /** @type {any} */ (AFFIX_LEAN)[LOOT_TABLE[k]?.mk] || [];
const col = (/** @type {string} */ c) => c === 'gold' ? 'orange' : c;
/**
 * 這一格現在可以抽到哪些詞條：回 [k, 定義, 權重]。部位、不重複、前後綴上限、幸運類、品質門檻都在這裡；
 * 補骰／掉落（rollAffixes）與重新打磨（reforge.js）共用同一個池，限制只寫一份。順序照 AFFIX 的鍵順序（抽樣靠它）。
 * @param {string} slot @param {string} c 品質 @param {{ k: string, v: number }[]} [keep] 這件其他已經有的詞條
 * @returns {[string, any, number][]}
 */
export function affixPool(slot, c, keep = [], lean = /** @type {string[]} */ ([])) {
  const used = new Set(keep.map(a => a.k)), cnt = { P: 0, S: 0 }, wc = col(c);
  let luck = 0; for (const a of keep) { const d = /** @type {any} */ (AFFIX)[a.k]; if (d) { cnt[/** @type {'P'|'S'} */ (d.g)]++; if (d.luck) luck = 1; } }
  const wt = (/** @type {any} */ a) => /** @type {any} */ (RARITY_W)[a.r][wc] || 0, mul = (/** @type {string} */ k) => lean.includes(k) ? LEAN_MUL : 1;
  return /** @type {[string, any, number][]} */ (Object.entries(AFFIX)
    .filter(([k, a]) => /** @type {string[]} */ (a.slots).includes(slot) && !used.has(k) && cnt[/** @type {'P'|'S'} */ (a.g)] < PER_SIDE && !(/** @type {any} */ (a).luck && luck) && wt(a) > 0)
    .map(([k, a]) => [k, a, wt(a) * mul(k)]));
}

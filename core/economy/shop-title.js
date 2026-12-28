/* 商店買斷稱號（docs/SPEC-SHOP-V2.md §4、§6）：純函式。只換 coins、words、shop.spent；
   不記進 shop.buy（normalizeShop 會丟掉不認得的 id）、不加 shop.n（主線「到商店買一次材料」不能用稱號過關）。 */
import { WORD_ROWS_SHOP } from '../../data/words-shop.js';
import { normalizeShop } from '../save/normalize.js';
import { stageOpen } from '../util/flags.js';

/** @param {any} nw  @param {string} id  @returns {{ ok: boolean, why?: 'locked'|'owned'|'coins', nw?: any }} */
export function titleBuy(nw, id) {
  const row = WORD_ROWS_SHOP.find(r => r.id === id);
  if (!row || !stageOpen(row.wip)) return { ok: false, why: 'locked' };
  const words = nw.words || [];
  if (words.includes(id)) return { ok: false, why: 'owned' };
  if ((nw.coins || 0) < row.price) return { ok: false, why: 'coins' };
  const sh = normalizeShop(nw.shop);
  return { ok: true, nw: Object.assign({}, nw, { coins: nw.coins - row.price, words: words.concat(id), shop: Object.assign({}, sh, { spent: sh.spent + row.price }) }) };
}

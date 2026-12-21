/* 學生卡的「高段強化」一行（SPEC-ENHANCE-10 §C③）：試幾次、成功幾次、掉級幾次、保護石用幾顆、最高 +N；異常標 ⚠。
   強化在本機擲、存檔本來就能改（firestore-rules 不看 mg_scores 欄位），所以用「看得出來」代替擋：數字對不上就標出來給老師看。 */
import { plusHtml } from '../art/plus-tier.js';
/** @param {any} nw @returns {string} HTML（沒有高段紀錄回空字串） */
export function enhLine(nw) {
  const f = nw.forge || {}, tries = f.tries | 0, top = f.top | 0, stones = (nw.items && nw.items.protectStone) | 0;
  const over = (nw.gear || []).some(g => g.p > 10);
  if (!tries && top < 6 && !stones) return '';
  const warn = (top >= 8 && tries < 3) || stones > 30 || over;
  const ok = Math.max(0, tries - (f.fails | 0));
  return `<b>✨ 高段強化</b><span data-own="enh">${warn ? '⚠ ' : ''}試 ${tries} 次、成功 ${ok}、掉級 ${f.drops | 0}、保護石用 ${f.saved | 0}｜最高 ${plusHtml(top) || '+0'}｜保護石 ${stones} 顆</span>`;
}

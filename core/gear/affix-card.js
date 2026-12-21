/* 裝備卡的詞條區資料（旗標開）：前綴區、後綴區各最多 2 條，空槽照品質槽數算。純函式。
   槽數：總共 cap 條（橙 4、紫 3、藍 2、綠 1），前綴後綴各最多 2；還沒骰滿的槽留空（舊裝備、或某部位可抽的詞條不夠）。 */
import { AFFIX, PER_SIDE } from '../../data/affixes.js';
import { affixView } from './affix-view.js'; import { SLOTS_BY_COLOR } from './affix-roll.js';
/** @param {{ c: string, lv?: number, af?: { k: string, v: number }[] }} it */
export function affixModel(it) {
  const cap = /** @type {any} */ (SLOTS_BY_COLOR)[it.c] || 0, list = (Array.isArray(it.af) ? it.af : []).slice(0, cap), lv = it.lv || 1;
  const side = (/** @type {string} */ g) => list.filter(a => /** @type {any} */ (AFFIX)[a.k] ? /** @type {any} */ (AFFIX)[a.k].g === g : g === 'P');
  const P = side('P').slice(0, PER_SIDE), S = side('S').slice(0, PER_SIDE), free = Math.max(0, cap - P.length - S.length);
  const pre = { have: P.length, slots: P.length + Math.min(PER_SIDE - P.length, free), list: P.map(a => affixView(a, lv)) };
  const suf = { have: S.length, slots: S.length + Math.min(PER_SIDE - S.length, free), list: S.map(a => affixView(a, lv)) };
  return { cap, have: P.length + S.length, pre, suf };
}

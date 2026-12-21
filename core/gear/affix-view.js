/* 一條詞條要給學生看的樣子（卡片用，純函式）：四階名稱、白話說明、數值、階、顏色。階不存檔，由 k＋v＋裝備等級反查（tierOf）。 */
import { AFFIX, TIER_COLOR } from '../../data/affixes.js';
import { tierOf } from './affix-sum.js';
const num = (/** @type {number} */ v, /** @type {number} */ d) => String(Number(v.toFixed(d)));
/**
 * @param {{ k: string, v: number }} a @param {number} lv 裝備等級
 * @returns {{ k: string, name: string, tier: number, color: string, pre: string, val: string, post: string, on: boolean, text: string }}
 */
export function affixView(a, lv) {
  const d = /** @type {any} */ (AFFIX)[a.k];
  if (!d) return { k: a.k, name: a.k, tier: 1, color: TIER_COLOR[0], pre: '', val: String(a.v), post: '', on: false, text: `${a.k} ${a.v}` };
  const T = tierOf(a.k, a.v, lv), v = num(a.v, d.dec), w = num(a.v * (d.wm || 0), d.dec);
  const name = d.tn ? d.tn[T - 1] : `${d.name}＋${T}`;
  const t = String(d.txt).replace('{w}', w), i = t.indexOf('{v}');
  return { k: a.k, name, tier: T, color: TIER_COLOR[T - 1], pre: t.slice(0, i), val: v, post: t.slice(i + 3), on: !!d.on, text: t.replace('{v}', v) };
}

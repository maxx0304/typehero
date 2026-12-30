/* 擲詞條（GEAR-SPEC §7 步驟 4～6）：品質→槽數→稀有度權重（品質門檻）→階（裝備等級決定最高階）→區間內均勻取值。
   純函式、rnd 可注入（() => 0..1）。同部位限制靠 AFFIX[k].slots、同一詞條不重複、前綴後綴各最多 2、幸運類同件最多 1；經濟類不出在武器。 */
import { TIER_P } from '../../data/affixes.js'; import { affixPool } from './affix-pool.js';
import { maxTier } from './affix-sum.js';
export const SLOTS_BY_COLOR = { gray: 0, green: 1, blue: 2, purple: 3, orange: 4, gold: 4 };
const rd = (/** @type {number} */ v, /** @type {number} */ d) => { const m = 10 ** d; return Math.round(v * m) / m; };
const col = (/** @type {string} */ c) => c === 'gold' ? 'orange' : c;
function pickTier(/** @type {string} */ c, /** @type {number} */ lv, /** @type {() => number} */ rnd) { const m = maxTier(lv), [a, b] = /** @type {any} */ (TIER_P)[col(c)] || TIER_P.green, x = rnd(); return Math.max(1, x < a ? m : x < a + b ? m - 1 : m - 2); }
/**
 * 骰一件裝備的詞條。keep＝已經有的詞條（補骰用）：算進槽數、前後綴數與不重複，只補不足的。
 * @param {string} slot @param {string} c 品質 @param {number} lv 裝備等級
 * @param {() => number} rnd @param {{ k: string, v: number }[]} [keep] @param {string[]} [lean] 偏好的詞條（leanOf）
 * @returns {{ k: string, v: number }[]} 新骰出來的（不含 keep）
 */
export function rollAffixes(slot, c, lv, rnd, keep = [], lean = []) {
  const n = (/** @type {any} */ (SLOTS_BY_COLOR))[c] || 0, out = /** @type {{ k: string, v: number }[]} */ ([]);
  for (let i = keep.length; i < n; i++) {
    const pool = affixPool(slot, c, keep.concat(out), lean);
    if (!pool.length) break;
    let x = rnd() * pool.reduce((s, p) => s + p[2], 0), pick = pool[pool.length - 1]; for (const p of pool) { x -= p[2]; if (x < 0) { pick = p; break; } }
    const [k, a] = pick, T = pickTier(c, lv, rnd), [lo, hi] = /** @type {number[]} */ (a.t[T - 1]);
    out.push({ k, v: a.int ? lo : rd(lo + (hi - lo) * rnd(), a.dec) });
  }
  return out;
}
/** 字串→確定性亂數（mulberry32，FNV-1a 雜湊當種子）：同一件裝備每次載入骰出一樣的結果。 @param {string} s */
export function seededRng(s) {
  let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

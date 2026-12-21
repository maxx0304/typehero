/* 擲詞條（GEAR-SPEC §7 步驟 4～6）：品質→槽數→稀有度權重（品質門檻）→階（裝備等級決定最高階）→區間內均勻取值。
   純函式、rnd 可注入（() => 0..1）。同部位限制靠 AFFIX[k].slots、同一詞條不重複、前綴後綴各最多 2、幸運類同件最多 1；經濟類不出在武器。 */
import { AFFIX, PER_SIDE, RARITY_W, TIER_P } from '../../data/affixes.js';
import { maxTier } from './affix-sum.js';
export const SLOTS_BY_COLOR = { gray: 0, green: 1, blue: 2, purple: 3, orange: 4, gold: 4 };
const rd = (/** @type {number} */ v, /** @type {number} */ d) => { const m = 10 ** d; return Math.round(v * m) / m; };
const col = (/** @type {string} */ c) => c === 'gold' ? 'orange' : c;
function pickTier(/** @type {string} */ c, /** @type {number} */ lv, /** @type {() => number} */ rnd) { const m = maxTier(lv), [a, b] = /** @type {any} */ (TIER_P)[col(c)] || TIER_P.green, x = rnd(); return Math.max(1, x < a ? m : x < a + b ? m - 1 : m - 2); }
/**
 * 骰一件裝備的詞條。keep＝已經有的詞條（補骰用）：算進槽數、前後綴數與不重複，只補不足的。
 * @param {string} slot @param {string} c 品質 @param {number} lv 裝備等級
 * @param {() => number} rnd @param {{ k: string, v: number }[]} [keep]
 * @returns {{ k: string, v: number }[]} 新骰出來的（不含 keep）
 */
export function rollAffixes(slot, c, lv, rnd, keep = []) {
  const n = (/** @type {any} */ (SLOTS_BY_COLOR))[c] || 0, out = [], used = new Set(keep.map(a => a.k)), cnt = { P: 0, S: 0 };
  let luck = 0; for (const a of keep) { const d = /** @type {any} */ (AFFIX)[a.k]; if (d) { cnt[/** @type {'P'|'S'} */ (d.g)]++; if (d.luck) luck = 1; } }
  const wc = col(c);
  for (let i = keep.length; i < n; i++) {
    const pool = Object.entries(AFFIX).filter(([k, a]) => /** @type {string[]} */ (a.slots).includes(slot) && !used.has(k) && cnt[/** @type {'P'|'S'} */ (a.g)] < PER_SIDE && !(/** @type {any} */ (a).luck && luck) && ((/** @type {any} */ (RARITY_W))[a.r][wc] || 0) > 0);
    if (!pool.length) break;
    const wt = (/** @type {any} */ a) => /** @type {any} */ (RARITY_W)[a.r][wc], tot = pool.reduce((s, [, a]) => s + wt(a), 0);
    let x = rnd() * tot, pick = pool[pool.length - 1]; for (const p of pool) { x -= wt(p[1]); if (x < 0) { pick = p; break; } }
    const [k, a] = pick, T = pickTier(c, lv, rnd), [lo, hi] = /** @type {number[]} */ (a.t[T - 1]);
    out.push({ k, v: /** @type {any} */ (a).int ? lo : rd(lo + (hi - lo) * rnd(), a.dec) }); used.add(k); cnt[/** @type {'P'|'S'} */ (a.g)]++; if (/** @type {any} */ (a).luck) luck = 1;
  }
  return out;
}
/** 字串→確定性亂數（mulberry32，FNV-1a 雜湊當種子）：同一件裝備每次載入骰出一樣的結果。 @param {string} s */
export function seededRng(s) {
  let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  let a = h >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

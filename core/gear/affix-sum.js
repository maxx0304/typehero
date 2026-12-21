/* 詞條加總與全身上限（GEAR-SPEC §5.4、§6.1；tools/nw-sim/gear-spec.mjs 的 sumAffix）。純函式。
   所有「超過上限怎麼算」只經過 capEffect 一個函式：現在是硬截斷 min(raw, cap)，老師想改成邊際效益遞減時只改它與 data 的 k 值。
   每條先過自己的全身上限，再過群組（條件式傷害 +12、生存點數 +16、防禦點數 +22）。神聖的傷害與暴擊折進強襲、會心後再算。 */
import { AFFIX, BASE_REF, GROUP_CAP } from '../../data/affixes.js';
/** 最高可出現階：裝備等級 1～3→T1、4～6→T2、7～9→T3、10 起→T4。 @param {number} lv */
export const maxTier = lv => lv >= 10 ? 4 : lv >= 7 ? 3 : lv >= 4 ? 2 : 1;
/** 由 k＋v＋裝備等級反查階：v 落在哪一階區間（重疊取較高階，不超過該等級的最高階）；都不在就取最近的。 @param {string} k @param {number} v @param {number} lv */
export function tierOf(k, v, lv) {
  const a = /** @type {any} */ (AFFIX)[k]; if (!a) return 1;
  const m = maxTier(lv || 1), E = 1e-9; let best = 0, near = 1, nd = Infinity;
  for (let T = 1; T <= m; T++) { const [lo, hi] = a.t[T - 1]; if (v >= lo - E && v <= hi + E) best = T; const d = v < lo ? lo - v : v > hi ? v - hi : 0; if (d <= nd) { nd = d; near = T; } }
  return best || near;
}
/**
 * 上限處理的唯一出口。name＝詞條鍵（用它的全身上限）或群組名（g_dmg／g_hp／g_def）。
 * 預設硬截斷；資料有 k 之後換成邊際效益遞減（漸近 cap），只改這裡。
 * @param {string} name @param {number} raw
 */
export function capEffect(name, raw) {
  const e = /** @type {any} */ (GROUP_CAP)[name] || { cap: /** @type {any} */ (AFFIX)[name].cap, k: /** @type {any} */ (AFFIX)[name].k };
  return Math.min(raw, e.cap);
}
/**
 * 全身加總。
 * @param {{ af?: { k: string, v: number }[] }[]} items 穿著的裝備
 * @returns {{ raw: Record<string, number>, cap: Record<string, number>, dmg: number, hp: number, barrier: number, def: number, atkFlat: number, atkPct: number, crit: number, shield: number }}
 */
export function sumAffix(items) {
  /** @type {Record<string, number>} */ const raw = {};
  for (const it of items) for (const a of (it && it.af) || []) if (/** @type {any} */ (AFFIX)[a.k]) raw[a.k] = (raw[a.k] || 0) + a.v;
  const g = raw.godly || 0;
  if (g) { raw.atk_pct = (raw.atk_pct || 0) + g; raw.crit = (raw.crit || 0) + g * (AFFIX.godly.wm || 0); }
  /** @type {Record<string, number>} */ const cap = {};
  for (const k in raw) cap[k] = capEffect(k, raw[k]);
  const dmg = capEffect('g_dmg', Object.keys(cap).reduce((s, k) => s + (/** @type {any} */ (AFFIX)[k].grp === 'dmg' ? cap[k] : 0), 0));
  const hp = capEffect('g_hp', (cap.hp || 0) + (cap.barrier || 0) + (cap.hp_pct || 0) / 100 * BASE_REF.hp);
  const barrier = Math.min(cap.barrier || 0, hp);   // 群組不夠大時，先犧牲護盾（它只擋一次，比生命弱）
  const def = capEffect('g_def', (cap.def || 0) + (cap.def_pct || 0) / 100 * BASE_REF.def);
  return { raw, cap, dmg, hp: hp - barrier, barrier, def, atkFlat: cap.atk || 0, atkPct: cap.atk_pct || 0, crit: cap.crit || 0, shield: cap.shield || 0 };
}
/** 戰力加成：這件「已接線的數值型詞條」每條加它的階數（T1～T4＝+1～+4）。戰鬥特效類詞條第二階段接線後再算。 @param {{ af?: { k: string, v: number }[], lv?: number }} it */
export const affixPower = it => (it.af || []).reduce((s, a) => s + ((/** @type {any} */ (AFFIX))[a.k] && /** @type {any} */ (AFFIX)[a.k].on ? tierOf(a.k, a.v, it.lv || 1) : 0), 0);

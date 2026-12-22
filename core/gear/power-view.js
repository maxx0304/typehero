/* 人物總戰力與「換上去會怎樣」（老師 2026-12-22）：所有畫面顯示戰力、升降箭頭都走這裡，算法在 power.js、係數在 data/power.js。
   總戰力 ＝ 每件 round(底數 × 等級係數) 加總 ＋ round(K × Σe)，Σe 用整身 sumAffix（有各條與群組上限）重算，超過上限的部分不加分。
   升降箭頭一律＝「換上去之後的總戰力 − 現在的總戰力」。純函式。 */
import { BASE_REF } from '../../data/affixes.js'; import { GEAR_SLOTS } from '../../data/gear.js'; import { POWER as P } from '../../data/power.js';
import { equippedItem, gearDef, gearPowerOf, itemPower, itemValue } from './items.js'; import { affixOn } from './affix-flag.js';
import { sumAffix, affixPower } from './affix-sum.js'; import { affixStrength, levelMul } from './power.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */
/** @typedef {import('../save/types.js').GearItem} GearItem */

/**
 * 一組穿著的總戰力。
 * @param {GearItem[]} items 穿著的裝備（每格最多一件）
 * @returns {number}
 */
export function bodyPower(items) {
  const its = items.filter(Boolean);
  let base = 0; for (const it of its) base += Math.round(gearPowerOf(it.c, it.p) * levelMul(it));
  if (!affixOn() || !its.some(it => it.af && it.af.length)) return base;
  const a = sumAffix(its), m = Object.assign({}, a.cap, { godly: 0 });   // 神聖已折進強襲、暴擊，不重複算（affixStrength 不看 godly）
  const scale = (/** @type {string[]} */ ks, /** @type {number} */ f) => { for (const k of ks) if (m[k]) m[k] *= f; };
  const cs = (m.dodge || 0) + (m.guard || 0) + (m.execute || 0); if (cs > a.dmg && cs > 0) scale(['dodge', 'guard', 'execute'], a.dmg / cs);
  const hs = (m.hp || 0) + (m.barrier || 0) + (m.hp_pct || 0) / 100 * BASE_REF.hp; if (hs > 0) scale(['hp', 'barrier', 'hp_pct'], Math.min(1, (a.hp + a.barrier) / hs));
  const ds = (m.def || 0) + (m.def_pct || 0) / 100 * BASE_REF.def; if (ds > 0) scale(['def', 'def_pct'], Math.min(1, a.def / ds));
  const w = its.find(it => (gearDef(it.k) || {}).slot === 'weapon');
  const pts = P.K * Object.values(affixStrength(m, { atk: w ? itemValue(w) : undefined })).reduce((s, x) => s + x, 0);
  return base + Math.round(pts);
}
/** 身上五格現在的樣子，可以把某幾格換掉。 @param {NwSave} nw @param {Record<string, GearItem|null>} [over] 部位 → 換上的那件 */
export function wornItems(nw, over = {}) {
  return GEAR_SLOTS.map(([slot]) => (slot in over ? over[slot] : equippedItem(nw, slot))).filter(Boolean);
}
/** 人物總戰力（同 gearStats().pw，不用組整包）。 @param {NwSave} nw @param {Record<string, GearItem|null>} [over] */
export const totalPower = (nw, over) => bodyPower(/** @type {GearItem[]} */ (wornItems(nw, over)));
/** 把這件換上去，總戰力變多少（變強＞0、變弱＜0）。 @param {NwSave} nw @param {GearItem} it */
export function swapDelta(nw, it) {
  const d = gearDef(it && it.k); if (!d) return 0;
  const worn = equippedItem(nw, d.slot); if (worn && worn.id === it.id) return 0;
  return totalPower(nw, { [d.slot]: it }) - totalPower(nw);
}
/**
 * 畫面要的戰力資料。arrow：'up'＝變強（紅▲）、'down'＝變弱（綠▼）、''＝持平或穿著中。
 * @param {NwSave} nw @param {GearItem} it
 * @returns {{ power: number, worn: boolean, deltaTotal: number, arrow: ''|'up'|'down', text: string }}
 */
export function powerLine(nw, it) {
  const d = gearDef(it && it.k), worn = !!(d && equippedItem(nw, d.slot) && /** @type {any} */ (equippedItem(nw, d.slot)).id === it.id);
  const deltaTotal = worn ? 0 : swapDelta(nw, it), arrow = deltaTotal > 0 ? 'up' : deltaTotal < 0 ? 'down' : '';
  return { power: itemPower(it), worn, deltaTotal, arrow, text: arrow === 'up' ? `▲＋${deltaTotal}` : arrow === 'down' ? `▼－${-deltaTotal}` : '' };
}
/** 兩個總戰力的升降（強化頁、打造確認用）。 @param {number} from @param {number} to */
export const arrowOf = (from, to) => { const dl = to - from; return { delta: dl, arrow: /** @type {''|'up'|'down'} */ (dl > 0 ? 'up' : dl < 0 ? 'down' : ''), text: dl > 0 ? `▲＋${dl}` : dl < 0 ? `▼－${-dl}` : '' }; };
/** 舊算法的總戰力（底數＋每條詞條的階數，不看數值）。只給「登入後新舊不同就重存一次榜單戰力」比對用，不拿來顯示。 @param {NwSave} nw */
export const legacyTotalPower = nw => wornItems(nw).reduce((s, it) => s + gearPowerOf(it.c, it.p) + (affixOn() ? affixPower(it) : 0), 0);

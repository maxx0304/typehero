/* 經濟類詞條（GEAR-SPEC §5.7）：財富（結算字元）、求知（結算經驗）、幸運（掉裝備起點機率）。只有防具出；全身上限在 sumAffix 已截斷。旗標關＝全 0。純函式。 */
import { GEAR_SLOTS } from '../../data/gear.js';
import { equippedItem, gearDef } from './items.js'; import { sumAffix } from './affix-sum.js'; import { affixOn } from './affix-flag.js';
/** 穿著裝備的財富／求知／幸運（小數：0.05＝+5%）。 @param {any} nw @returns {{ coin: number, exp: number, drop: number }} */
export function ecoOf(nw) {
  if (!affixOn()) return { coin: 0, exp: 0, drop: 0 };
  const its = []; for (const [slot] of GEAR_SLOTS) { const it = equippedItem(nw, slot), d = it && gearDef(it.k); if (d && d.slot === slot) its.push(it); }
  const k = sumAffix(its).cap; return { coin: (k.coin || 0) / 100, exp: (k.exp || 0) / 100, drop: (k.drop || 0) / 100 };
}
/** 字元倍率：1＋min(30%, 星圖寶藏區＋財富)；星圖本身已超過 30% 時不被砍。 @param {number} star @param {number} coin */
export const coinMulOf = (star, coin) => 1 + (coin > 0 ? Math.max(star, Math.min(.3, star + coin)) : star);

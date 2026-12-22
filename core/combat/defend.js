/* 兩層防禦（GEAR-SPEC §3b）。純函式：先扣固定防禦，再乘百分比減傷，小數以機率進位。
   固定扣除 ＝ min(一招×FLAT_MAX, FLAT_K×難度傷害倍率×防禦)；百分比 ＝ min(PCT_MAX, 減傷詞條%)；實際受傷 ＝ max(1, (一招－固定)×(1－百分比))。 */
import { DEF2 } from '../../data/gear-def2.js';
/**
 * @param {{ raw: number, def: number, dmgMul?: number, dr?: number, rnd?: () => number }} p raw＝未減傷的一招傷害；dmgMul＝戰鬥內難度傷害倍率；dr＝減傷詞條加總（%）
 * @returns {number} 整數傷害（至少 1）
 */
export function twoLayer({ raw, def, dmgMul = 1, dr = 0, rnd = Math.random }) {
  const flat = Math.min(raw * DEF2.FLAT_MAX, DEF2.FLAT_K * dmgMul * def), pct = Math.min(DEF2.PCT_MAX, dr / 100);
  const v = Math.max(1, (raw - flat) * (1 - pct)), f = Math.floor(v + 1e-9);
  return f + (rnd() < v - f ? 1 : 0);
}

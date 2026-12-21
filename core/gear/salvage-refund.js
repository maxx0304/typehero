/* 分解退回已投入的強化字元（老師 2026-12-21：8 折）。與強化畫面同源（upCost），所以改強化費用時退款自動跟著變。 */
import { upCost } from './enhance.js';

/** 分解退回「已投入強化字元」的幾成 */
export const SALVAGE_REFUND = 0.8;
/**
 * 已經花在強化上的名目字元：從 +0 一路強化到現在的 +p，每一級的 upCost（含顏色倍率）加總。
 * 只算成功那一級的費用，不含失敗重衝，所以不能靠失敗重衝來刷錢。
 * @param {{ c: string, p?: number }} it
 */
export function enhanceSpent(it) {
  let s = 0;
  for (let i = 0; i < (it.p | 0); i++) { const c = upCost({ ...it, p: i }); if (c) s += c.coins; }
  return s;
}
/** 退回的強化字元＝已投入的 80%，無條件捨去（+0 是 0） */
export const salvageRefund = (/** @type {{ c: string, p?: number }} */ it) => Math.floor(enhanceSpent(it) * SALVAGE_REFUND);

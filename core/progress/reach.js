/* 組隊可以打超過自己進度的房間，但只有「自己單人也打得到」的那一場能推進度（老師 2026-12-31：組隊不跳關）。
   另開一檔：zones.js 有行數上限，而且舊快取的頁面不能從舊檔匯入新名稱（R6）。 */
import { REGIONS } from '../../data/regions.js';
import { newStarLocked, starOpen, zoneOpen } from './zones.js';

export const reachable = (nw, rk, star) => zoneOpen(nw, rk) && starOpen(nw, rk, star);
/** 打不到時給學生看的話；打得到回空字串 */
export function noReachNote(nw, rk, star) {
  if (reachable(nw, rk, star)) return '';
  return zoneOpen(nw, rk) ? `這場可以一起打、獎勵照拿，但不算你的新星。先打贏 ★${(nw.zone[rk] || 0) + 1} 吧！` : `${(REGIONS[rk] || {}).name || '這個區域'}還沒開，這場獎勵照拿，不算開新星。`;
}
/** 今天的新星用完時只擋「算得到新星」的那種；打不到的房間反正不扣次數 */
export const dailyLocked = (nw, rk, star, d) => reachable(nw, rk, star) && newStarLocked(nw, rk, star, d);

/* 為什麼有這個檔：海鷗三連啄（docs/SPEC-COAST-V2.md §2.4）的出招規則。純函式，亂數由呼叫端傳入；數字在 data/coast.js 的 PECK。
   每一下的線等預告出現時才決定（瞄準學生當下站的線），所以 lane 先留空、aim:true。 */
import { PECK } from '../../data/coast.js';

/** 這一招要不要換成三連啄；forced＝測試指定的招式 */
export const usePeck = (mk, forced, rnd = Math.random) => mk === PECK.mk && (forced ? forced === 'peck' : rnd() < PECK.p);
export const peckAtk = () => ({ name: PECK.name, type: 'dodge', mul: 1 });
export const peckGap = star => PECK.gap[Math.max(1, Math.min(PECK.gap.length, star | 0)) - 1];
/**
 * @param {number} star
 * @param {number} H     第一下啄到的時間
 * @param {number} lead  一般招式的預告秒數
 * 預告不超過兩下的間隔：下一下的紅線要等上一下啄完才亮，不然會瞄到閃之前的線、閃了反而被啄。
 */
export function peckStrikes(star, H, lead) {
  const gap = peckGap(star), w = Math.min(gap, Math.max(PECK.minWarn, lead));
  return Array.from({ length: PECK.hits }, (_, i) => ({ lane: null, aim: true, warn: H + i * gap - w, hit: H + i * gap, mul: PECK.mul }));
}
/** 預告時間到了還沒瞄：瞄現在站的線 */
export function peckAim(st, lane, now) { if (st.aim && st.lane === null && now >= st.warn) st.lane = lane; }

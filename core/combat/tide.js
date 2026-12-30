/* 為什麼有這個檔：海岸的浪潮與潮濕（docs/SPEC-COAST-V2.md §2.2）的規則。純函式，時間（秒）與亂數都由呼叫端傳入，才測得到；
   畫面在 screens/battle-coast.js，數字在 data/coast.js 的 TIDE。狀態只存在這一場戰鬥，不進存檔、不寫進房間。
   浪跟魔物招式各自獨立，不互相避開（老師 2026-12-30）。 */
import { TIDE } from '../../data/coast.js';

/** 這場有沒有浪 */
export const tideOn = (rk, star) => rk === 'coast' && star >= TIDE.minStar;
const nextGap = rnd => TIDE.every + (rnd() * 2 - 1) * TIDE.jitter;
/** lane＝-1 沒有浪；from＝浪湧上的時間（之前是冒泡泡預告），until＝浪退掉的時間 */
export const newTide = (now, rnd = Math.random) => ({ lane: -1, from: 0, until: 0, next: now + nextGap(rnd), wetUntil: 0 });
/** @returns {'none'|'warn'|'wave'} */
export const tidePhase = (t, now) => (t.lane < 0 || now >= t.until ? 'none' : now < t.from ? 'warn' : 'wave');
export const wetLeft = (t, now) => Math.max(0, t.wetUntil - now);
export const wetAtk = (t, now) => (wetLeft(t, now) > 0 ? TIDE.atkMul : 1);
export const wetDef = (t, now) => (wetLeft(t, now) > 0 ? TIDE.defMul : 1);
const wet = (t, now) => { t.wetUntil = now + TIDE.wet; };   // 重新計時、不疊加

/** 每一幀：出浪、退浪、站在水裡就保持潮濕（離開水才開始倒數） */
export function tideStep(t, { now, lane, down, rnd = Math.random }) {
  if (t.lane >= 0 && now >= t.until) t.lane = -1;
  if (down) t.wetUntil = 0;   // 倒下：跟燃燒、中毒一樣清掉
  if (t.lane < 0 && now >= t.next) {
    if (down) t.next = now + 1;
    else {
      t.lane = Math.floor(rnd() * 3) % 3;
      t.from = now + TIDE.warn; t.until = t.from + TIDE.stay; t.next = now + nextGap(rnd);
    }
  }
  if (!down && tidePhase(t, now) === 'wave' && lane === t.lane) wet(t, now);
}
/** 換線：踏進浪的那條、或從它上面跨過去就會濕 */
export function tideMove(t, { now, from, to, down }) {
  if (down || from === to || tidePhase(t, now) !== 'wave') return;
  if (t.lane >= Math.min(from, to) && t.lane <= Math.max(from, to)) wet(t, now);
}

/* 為什麼有這個檔：海龜縮殼（docs/SPEC-COAST-V2.md §2.3）的規則。純函式，時間由呼叫端傳入；畫面在 screens/battle-coast.js，數字在 data/coast.js 的 SHELL。
   組隊沒有房間端的狀態：每人只回報自己的 { a～n:這次縮殼涵蓋第幾個到第幾個血量點, c:敲了幾下 }，各自加總同一次的，不會互相覆蓋。
   n 用「血量已經跌破幾個點」當編號：血量全隊共用，大家算出來的編號才會一樣。 */
import { SHELL } from '../../data/coast.js';

export const shellOn = mk => mk === SHELL.mk;
/** @param {number} players 開場人數 */
export const newShell = (players = 1) => { const p = Math.max(1, Math.min(4, players | 0 || 1)); return { party: p > 1, need: SHELL.need[p], n: 0, a: 0, c: 0, others: 0, closed: false, since: 0, openUntil: 0 }; };
/** 血量剩 frac（0～1）時已經跌破幾個點 */
export const crossed = frac => SHELL.at.filter(t => frac <= t + 1e-9).length;
export const shellBoosted = (s, now) => now < s.openUntil;
export const shellMul = (s, now) => (s.closed ? SHELL.cut : shellBoosted(s, now) ? SHELL.boost : 1);
export const shellCount = s => Math.min(s.need, s.c + s.others);
/** 同一次縮殼的隊友敲了幾下；舊版隊友沒有 sh＝0。
    血量晚 1～3 秒同步，兩邊縮殼時跌破的點可能差一格，所以比「這次縮殼涵蓋的範圍 a～n」有沒有重疊，不能只比 n（會讓進度跳回去） */
export const shellOthers = (list, s) => (list || []).reduce((sum, sh) => sum + (sh && (+sh.a || +sh.n) <= s.n && +sh.n >= s.a ? Math.max(0, +sh.c || 0) : 0), 0);
/** 回報給隊友的值 */
export const shellSnap = s => ({ n: s.n, a: s.a, c: s.c });

/** 每一幀：回 'close'（剛縮進去）｜'break'（敲開了）｜'timeout'（自己打開）｜'' */
export function shellStep(s, { now, frac, others = 0 }) {
  const k = crossed(frac);
  s.others = others;
  if (s.closed) {
    if (k > s.n) s.n = k;   // 縮著的時候又跌破一點：併成同一次（編號跟著走，隊友的進度才對得上），敲的下數保留
    if (s.c + s.others >= s.need) { s.closed = false; s.openUntil = now + SHELL.open; return 'break'; }
    if (now - s.since >= SHELL.timeout) { s.closed = false; return 'timeout'; }
    return '';
  }
  /* 敲開的加傷時間裡跌破下一點：等加傷用完才縮，不把獎勵切掉 */
  if (k > s.n && frac > 0 && !shellBoosted(s, now)) { s.a = s.n + 1; s.n = k; s.c = 0; s.others = 0; s.closed = true; s.since = now; return 'close'; }
  return '';
}
/** 送出一題：全對算 1 下；單人打錯歸 0，組隊打錯只是不加 */
export function shellAnswer(s, perfect) {
  if (!s.closed) return false;
  if (perfect) { s.c++; return true; }
  if (!s.party) s.c = 0;
  return false;
}

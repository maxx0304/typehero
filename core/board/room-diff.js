/* 組隊房間的難度：全隊照房主選的打（寫在房間文件的 diff）。
   為什麼獨立一檔：房主開房、隊員加入、開打三個地方要用同一套判斷，而且要能單獨測。 */
/** 房間文件裡的難度；舊版網頁開的房沒有這個欄位（或被亂寫）→ 空字串＝各自照自己委託板選的 */
export const roomDiff = v => (v === 'hard' || v === 'normal' ? v : '');
/** 這場實際用的難度：有房間難度就照房間；沒有才看自己選的（沒解鎖一律一般） */
export const battleDiff = (room, on, unlocked, own) => (!on ? 'normal' : room || (unlocked && own === 'hard' ? 'hard' : 'normal'));
/** 沒解鎖困難的人不能進困難房：解鎖規則跟委託板一樣，不能靠組隊繞過 */
export const diffBlocked = (room, on, unlocked) => !!on && room === 'hard' && !unlocked;

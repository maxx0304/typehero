/* 換人守門。「回營地 → 換座號」不會重新整理網頁：上一位按下、還在等雲端的操作回來時，X.nw 已經是下一位的。
   操作開始時 still = hold(X)，每個 await 之後、動任何東西（記憶體、本機、雲端、彈窗）之前看一次 still()。
   比的是「座號＋第幾次載入」，A→B→A 也算換過；瀏覽器快取裡舊版 svc/save.js 沒有 loadNo，只比座號。 */
export function hold(X) {
  const who = () => X.ME.docId + '|' + (X.save && X.save.loadNo ? X.save.loadNo() : '');
  const at = who();
  return () => who() === at;
}

/* 共用函式（syncGear）要讓呼叫端整段停下來時丟這個：回傳 false 的話呼叫端會照樣往下扣款 */
export function stopIfSwitched(still) {
  if (!still()) throw Object.assign(new Error('nw-switched'), { code: 'switched' });
}
/* 這是刻意中止，不是壞掉：按鈕回呼大多沒有 catch，在這裡收掉 */
if (typeof addEventListener === 'function') addEventListener('unhandledrejection', e => { if (e.reason && e.reason.code === 'switched') e.preventDefault(); });

/* 「等雲端回應」中的動作鎖：跟著整個頁面，不跟著某一個視窗。
   視窗自己的 busy 旗標在關掉重開（或離開再回來）後就歸零，學生再按一次會扣兩次、拿兩份。
   只用在「等待有上限」的動作（讀寫雲端都包了 withTimeout），鎖才不會卡住不放。 */
const held = new Set();
export const oneAtATime = (key, toast, fn) => async (...args) => {
  if (held.has(key)) { toast('上一次還在處理中，請等一下再按。'); return; }
  held.add(key);
  try { return await fn(...args); } finally { held.delete(key); }
};

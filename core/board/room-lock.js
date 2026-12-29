/* 組隊房間上鎖：房主開鎖時產生 4 個數字，寫在房間文件的 pin。
   為什麼用遊戲產生：學生自己想的話，常會打成平常用的密碼。只擋一般同學誤入，不是安全機制（房間文件大家都讀得到）。 */
/** 房間文件裡的數字；沒上鎖、舊房間、被亂寫 → 空字串＝沒鎖 */
export const roomPin = d => (d && typeof d.pin === 'string' && /^\d{4}$/.test(d.pin) ? d.pin : '');
/** 產生 4 個數字（不從 0 開頭，免得念的時候漏掉） */
export const newPin = (rnd = Math.random) => String(1000 + Math.floor(rnd() * 9000));

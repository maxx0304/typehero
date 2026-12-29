/* 序號的領取紀錄（mg_gift_used/{雜湊}_{座號}，一人一份）。
   回傳 'grant'（可以給）｜'had'（雲端存檔裡已經有）｜'full'（被領完）｜''（等的時候換人了）；讀寫失敗丟錯，step 說是哪一步。 */
import { giftUsed, giftUsedCol } from './paths.js';

export async function claimCode({ C, save, still, h, key, who, entry }) {
  const path = giftUsed(`${h}_${who}`);
  const marked = (await C.withTimeout(C.fb.get(C.db, path), 5000, 'gift-mine')).exists();
  if (marked) {
    /* 有紀錄、雲端存檔卻沒有這一份：上次寫完紀錄就換人或斷線了，獎勵還沒給，要補發（不再寫紀錄、不再算份數） */
    const c = await save.readCloud(5000, 'nw-gift-nw');
    return !still() ? '' : ((c && c.gifts) || []).includes(key) ? 'had' : 'grant';
  }
  /* 用 count 數全班領了幾份，不對 gift_codes 做 increment（學生不能寫 mg_config）。舊版 increment 出來的 used 要一起算 */
  if (entry.max) {
    const n = (await C.withTimeout(C.fb.count(C.db, giftUsedCol(), C.fb.where('h', '==', h)), 5000, 'gift-count')).data().count;
    if ((entry.used || 0) + n >= entry.max) return 'full';
  }
  if (!still()) return '';
  /* 先寫紀錄、成功才給獎勵：同一人兩台電腦同時領，第二份會被規則擋下（已存在就不能再 create） */
  try { await C.withTimeout(C.fb.set(C.db, path, { h, id: who, t: Date.now() }), 5000, 'gift-used'); }
  catch (e) { throw Object.assign(e, { step: 'set' }); }
  return still() ? 'grant' : '';
}

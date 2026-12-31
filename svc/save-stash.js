/* 本機那份要寫上雲端時，信箱收件匣（nw.stash）要不要把雲端的帶進來（品管情境 f：本機較新但從沒看過信箱，整個被蓋掉）。
   本機有 stash 欄位（含 []）就以本機為準，否則領過的會跑回來；唯一例外是 blind：這個欄位是在沒看過雲端信箱的情況下自己長出來的
   （離線時背包滿了）。blind 記在本機同步紀錄（svc/save-sync.js），不寫雲端。 */
import { cleanStash } from '../core/gear/stash.js';

/** @returns {any[]|null} 要換上的 stash；null＝照本機原樣 */
export function keepStash(mine, cloud, blind) {
  if (!mine || !cloud || !Array.isArray(cloud.stash) || !cloud.stash.length || (mine.stash !== undefined && !blind)) return null;
  return cleanStash([...(Array.isArray(mine.stash) ? mine.stash : []), ...cloud.stash], Array.isArray(mine.gear) ? mine.gear : []);
}

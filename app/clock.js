/* 為什麼有這個檔：「伺服器時間」只在進村時對一次（本機時間＋時差），學生在同一個分頁把電腦時間往前撥，每日、每週、活動、循環任務就能一直領。
   這裡另外用 performance.now()（改電腦時間不會動）記一份時間；兩邊差超過 2 分鐘就重新向伺服器對時，對到之前一律用 performance 推算的時間（往回撥也不能變成舊日期）。
   電腦睡眠時 performance.now() 可能停住，喚醒後推算的時間會落後：一樣走重新對時，不會卡住。平常不多寫任何東西。 */
const DRIFT_MS = 120000, RETRY_MS = 30000;

/**
 * @param {() => any} resync 向伺服器重新對時（成功時呼叫端要叫 anchor）
 */
export function makeClock(resync, wall = () => Date.now(), mono = () => performance.now()) {
  let base = wall(), m0 = mono(), tried = -Infinity, busy = false, server = false;
  return {
    /** @param {number} skew 剛對到的時差（伺服器減本機） @param {boolean} [real] 真的讀到伺服器時間 */
    anchor(skew, real) { base = wall() + skew; m0 = mono(); if (real) server = true; },
    /** 可以拿來改存檔裡的日期嗎：對過伺服器，而且本機時間之後沒有跑掉 @param {number} skew */
    trusted: skew => server && Math.abs(wall() + skew - (base + (mono() - m0))) <= DRIFT_MS,
    /** @param {number} skew */
    now(skew) {
      const a = wall() + skew, b = base + (mono() - m0);
      if (Math.abs(a - b) <= DRIFT_MS) return Math.round(a);
      if (!busy && mono() - tried >= RETRY_MS) { busy = true; tried = mono(); Promise.resolve().then(resync).catch(() => {}).finally(() => { busy = false; }); }
      return Math.round(b);
    }
  };
}

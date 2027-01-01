/* 主線判定的走訪順序。為什麼不是遇到沒完成的就停：「也可以先做」的任務（soft）做完當下就要算，
   但只限同一章（不然第一章就把第二、三章的 soft 任務偷偷做完），非 soft 的任務仍照順序、不能跳。 */

/**
 * @param {any} nw @param {any[]} quests MAIN_QUESTS
 * @param {() => void} tick 每個任務判定前要做的事（解鎖建築）
 * @param {(q: any) => void} award
 */
export function scanMain(nw, quests, tick, award) {
  let stopCh = null;   // 擋住主線的那一章
  for (const q of quests) {
    if (nw.quest.done.includes(q.id)) continue;
    if (!q.test || (q.hold && q.hold(nw))) continue;   // 沒有 test＝新舊快取混用（資料列比判斷函式新），跳過，不能讓人進不了村
    if (stopCh !== null && (q.ch !== stopCh || !q.soft)) continue;
    tick();
    if (!q.test(nw)) { if (!q.soft) stopCh = q.ch; continue; }
    award(q);
  }
}

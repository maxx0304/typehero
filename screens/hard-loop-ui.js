/* 為什麼有這個檔：第 4 章「困難的挑戰」與循環任務在任務條、任務面板、結算頁上的畫面（docs/SPEC-MAIN-HARD-LOOP.md §E）。
   quest-panel.js、result.js 有行數上限，只留呼叫；段 '3q' 沒開時全部回空字串。 */
import { HARD_ROWS, LOOP } from '../data/loop.js';
import { HARD_FN, hardLoopOn, hardLeft, hardDone, loopTask, swapLoop, taskText, loopRewardText } from '../core/progress/hard-loop.js';
import { esc as escHtml } from '../core/util/esc.js';

const chapter = nw => `困難挑戰 ${hardDone(nw)}／${HARD_ROWS.length}`;

/** 村莊任務條：main＝主線做完時取代標題（空字串＝照舊），more＝加在後面的小鈕 */
export function stripLoop(nw, now, noMain) {
  if (!hardLoopOn()) return { main: '', more: '' };
  const k = loopTask(nw), main = noMain && k ? `🔁 ${escHtml(taskText(k))}` : '';
  const loop = main ? `<span class="nwq-rew">🎁 ${loopRewardText(nw, now)}</span><button class="px-btn gold nwq-sm" data-loopgo>📍 帶我去</button>`
    : k ? '<button class="px-btn nwq-sm" data-qopen="main" aria-label="循環任務"><span>🔁<span class="nwq-long"> 循環</span></span></button>' : '';
  return { main, more: loop + (hardLeft(nw).length ? `<button class="px-btn nwq-sm" data-qopen="main" aria-label="${chapter(nw)}"><span>🔥 <span class="nwq-long">困難挑戰 </span>${hardDone(nw)}／${HARD_ROWS.length}</span></button>` : '') };
}

/** 任務面板主線分頁：第 4 章未完成的列＋循環任務卡 */
export function panelExtra(nw, now, esc) {
  if (!hardLoopOn()) return '';
  const left = hardLeft(nw), k = loopTask(nw);
  /* 提示與按鈕只放在第一張：同一句話印七次沒人看 */
  const card = (q, i) => `<div class="px-panel in nwq-card" data-qid="${q.id}"><div class="nwq-ct">⬜ ${esc(q.t)}</div><div class="nwq-cr">🎁 ${esc(q.rewardText)}</div>${q.prog ? `<div class="nwq-n">${q.prog(nw)}</div>` : ''}${i ? '' : `<div class="nwq-ch">${esc(q.hint)}</div><button class="px-btn gold nwq-sm" data-hardgo="${q.hardT ? q.hardT.rk : 'grass'}" style="margin-top:6px">🔥 去打困難</button>`}</div>`;
  const hard = left.length ? `<div class="nwq-h3">第 4 章　困難的挑戰　${hardDone(nw)}／${HARD_ROWS.length}</div><div class="nwq-grid" data-hard-list>${left.map((r, i) => card(Object.assign({ prog: HARD_FN[r.id].prog }, r), i)).join('')}</div>` : '';
  const loop = k ? `<div class="nwq-h3">🔁 循環任務（第 ${nw.loop.n + 1} 條）</div><div class="px-panel in nwq-card" data-loop><div class="nwq-ct">${esc(taskText(k))}</div><div class="nwq-cr">🎁 ${loopRewardText(nw, now)}</div><div class="flex gap-2 flex-wrap" style="margin-top:6px"><button class="px-btn gold nwq-sm" data-loopgo>📍 帶我去</button><button class="px-btn nwq-sm" data-loopswap>換一條</button></div></div>` : '';
  return hard + loop;
}

/** 「✅ 完成了」分頁多一行 */
export const doneExtra = nw => (hardLoopOn() && nw.loop && nw.loop.n ? `<div class="nwq-h3">🔁 循環任務</div><div class="nwq-done"><div class="nwq-drow"><span>✅ 循環任務 做完 ${nw.loop.n} 條</span></div></div>` : '');

/** 結算頁 */
export function resultLoopHtml(nw, done, esc, res, quests) {
  /* 打得太快（有效時間不到一分鐘的六成）不計任務，不講學生會以為壞掉 */
  const fast = res && hardLoopOn() && res.valid && !res.elite && res.result === 'win' && (+res.secs || 0) < 60 && (+res.live || 0) / 60 < LOOP.uMin && !(quests && quests.length) && (res.diff === 'hard' || loopTask(nw));
  if (!done) return fast ? '<p class="mt-3 px-panel in px-text" data-loop-fast style="color:#ffd98a">打太快了，這場不算任務。</p>' : '';
  const next = loopTask(nw);
  return `<p class="mt-3 px-panel in px-text" data-loop-res style="color:#ffd98a">🔁 第 ${done.n} 條完成！${done.paid ? `灰色材料 ×1、字元 ×${done.coins}` : '這週的獎勵拿滿了'}${next ? `<br>下一條：${esc(taskText(next))}` : ''}</p>`;
}

/**
 * 任務條與面板的按鈕。回 true＝這一下是它的
 * @param {import('../app/ctx.js').NwContext} X
 * @param {Element} t
 * @param {{ close: () => void, redraw: () => void }} [frame]
 */
export function hardLoopClick(X, t, frame) {
  const go = /** @type {any} */ (t.closest('[data-hardgo],[data-loopgo]'));
  if (go) {
    const k = go.hasAttribute('data-hardgo') ? { rk: go.dataset.hardgo, hard: true } : loopTask(X.nw);
    if (frame) frame.close();
    if (X.view === 'room') X.closeRoom();
    if (k && k.rk) X.boardHard(k.rk, k.hard); else X.viewBoard();
    return true;
  }
  if (t.closest('[data-loopswap]')) { if (swapLoop(X.nw, X.ME.docId)) { X.saveNw(); if (frame) frame.redraw(); } return true; }
  return false;
}

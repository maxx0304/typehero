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

/**
 * 任務面板主線分頁：第 4 章未完成的列＋循環任務卡。卡片上不放按鈕：選起來後按外殼右下的「帶我去」
 * @param {any} card quest-cards.js 的卡片（由它傳進來，避免兩個檔互相 import）
 */
export function panelExtra(nw, now, card) {
  if (!hardLoopOn()) return '';
  const left = hardLeft(nw), k = loopTask(nw);
  /* 提示只放在第一張：同一句話印七次沒人看 */
  const row = (r, i) => { const prog = HARD_FN[r.id].prog; return card({ pick: r.id, attr: `data-qid="${r.id}"`, mark: '⬜', title: r.t, reward: r.rewardText, hint: i ? '' : r.hint, right: prog ? prog(nw) : '' }); };
  const hard = left.length ? `<div class="nwq-h3">第 4 章　困難的挑戰　${hardDone(nw)}／${HARD_ROWS.length}</div><div class="nwq-grid" data-hard-list>${left.map(row).join('')}</div>` : '';
  const loop = k ? `<div class="nwq-h3">🔁 循環任務（第 ${nw.loop.n + 1} 條）</div><div class="nwq-grid">${card({ pick: 'loop', attr: 'data-loop', mark: '🔁', title: taskText(k), reward: loopRewardText(nw, now) })}</div>` : '';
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
 * 打開任務要打的委託板
 * @param {import('../app/ctx.js').NwContext} X
 * @param {{ rk?: string, hard?: boolean }|null} k 沒指定區域就開一般的委託板
 */
export function goBoard(X, k) {
  if (X.view === 'room') X.closeRoom();
  if (k && k.rk) X.boardHard(k.rk, k.hard); else X.viewBoard();
}

/** 循環任務「換一條」 */
export function swapTask(X) { if (swapLoop(X.nw, X.ME.docId)) X.saveNw(); }

/**
 * 任務條的循環任務「帶我去」。回 true＝這一下是它的
 * @param {import('../app/ctx.js').NwContext} X
 * @param {Element} t
 */
export function hardLoopClick(X, t) {
  if (!t.closest('[data-loopgo]')) return false;
  goBoard(X, loopTask(X.nw));
  return true;
}

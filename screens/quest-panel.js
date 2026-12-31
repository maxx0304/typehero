/* 任務面板（介面範本「大」，screens/frame.js）與村莊上方的任務條。分類表在 data/quest-cats.js；
   清單內容與「帶我去去哪裡」在 quest-cards.js，這裡接按鈕、開關面板。 */
import { MAIN_QUESTS, currentQuest, qText } from '../core/progress/quests.js';
import { sideRoll, weeklyList, sideNeedsZone } from '../core/progress/side.js';
import { SIDE_QUESTS } from '../core/progress/side-data.js';
import { loopTask } from '../core/progress/hard-loop.js';
import { nextLock } from '../core/progress/unlocks.js';
import { sideOn, lvGateOn } from '../core/util/flags.js';
import { QUEST_CATS } from '../data/quest-cats.js';
import { openFrame } from './frame.js';
import { ensureLayoutCss } from './layout-css.js'; import { stripLoop, hardLoopClick, swapTask } from './hard-loop-ui.js';
import { placeOf, nowMain, sideTodo, daysText, pickOf, destOf, mainHtml, weeklyHtml, sideHtml, sideKinds, doneHtml, half } from './quest-cards.js';

/* 手機分頁只放得下兩個字 */
const SHORT = { done: '完成' };

/** @param {import('../app/ctx.js').NwContext} X */
export function questStripHtml(X) {
  const nw = X.nw, esc = X.escHtml, q = currentQuest(nw), b = q ? placeOf(q) : '';
  const wl = sideOn() ? weeklyList(nw) : [], nl = lvGateOn() ? nextLock(nw) : null, hl = stripLoop(nw, X.now(), !q);   // 第 4 章與循環（段沒開時三個都是空的）
  /* data-act="bagq" 這顆一定要在（就算主線做完）：瀏覽器測試用它的文字讀「現在的任務」 */
  return `<div class="px-panel in nwh-quest">
    <button class="nwq-title px-title" data-act="bagq" title="看全部任務">${hl.main || `📌 ${q ? esc(qText(nw, q)) : '主線都做完了！看看每週和支線任務'}`}</button>
    ${q && q.prog ? `<span class="nwq-prog">${half(q.prog(nw))}</span>` : ''}
    ${q ? `<span class="nwq-rew">🎁 ${esc(q.rewardText)}</span>` : ''}
    ${b ? `<button class="px-btn gold nwq-sm" data-goto="${b}">📍 帶我去</button>` : ''}
    ${hl.more}<span class="nwh-sp"></span>
    ${wl.length ? `<button class="px-btn nwq-sm" data-qopen="weekly" aria-label="本週任務 ${wl.filter(w => w.done).length}/${wl.length}，${daysText(X.now())}"><span>📅 <span class="nwq-long">本週 </span>${wl.filter(w => w.done).length}/${wl.length}<span class="nwq-long">・${daysText(X.now())}</span></span></button>` : ''}
    ${nl ? `<span class="nwq-lock" data-nextlock>🔒 下一個：${nl.b.name} Lv ${nl.b.lv}（再 ${nl.need} 經驗）</span>` : ''}
    <button class="px-btn nwq-sm" data-qopen="" aria-label="全部任務"><span>📜<span class="nwq-long"> 全部任務 J</span></span></button></div>`;
}

/** @param {import('../app/ctx.js').NwContext} X */
export function installQuestPanel(X) {
  ensureLayoutCss();   // 安裝時就注入：村莊、委託板、背包的版面 CSS 都在裡面
  let kind = 'all', pick = '';   // 支線篩選、主線選到哪一張，只記在記憶體

  function goTo(b) {
    if (X.view === 'room') X.closeRoom();   // 從房間走掉等於離開房間，不然公會的「房間」分頁會一直掛著
    if (b === 'board') { X.viewBoard(); return; }
    if (X.view !== 'hub') X.viewHub();
    if (X.village) X.village.teleport(b);   // 只站到門口、不自動進去，跟小地圖一樣
  }

  /* 分頁角標和說明欄要是同一個數字 */
  const sideCount = () => sideTodo(X.nw).filter(q => !sideNeedsZone(X.nw, q)).length;
  const BADGE = {
    main: () => String(nowMain(X.nw).length || ''),
    weekly: () => { const wl = weeklyList(X.nw); return wl.length ? `${wl.filter(w => w.done).length}/${wl.length}` : ''; },
    side: () => String(sideCount() || ''),
    done: () => String(MAIN_QUESTS.filter(q => X.nw.quest.done.includes(q.id)).length + SIDE_QUESTS.filter(q => X.nw.side.done[q.id]).length)
  };
  const picked = () => pickOf(X.nw, pick);
  const BODY = {
    main: () => { const it = picked(); pick = it ? it.id : ''; return mainHtml(X, pick); },
    weekly: () => weeklyHtml(X),
    side: () => { if (!sideKinds(X.nw).some(x => x[0] === kind)) kind = 'all'; return sideHtml(X, kind); },
    done: () => doneHtml(X)
  };
  const HINT = { weekly: () => daysText(X.now()), side: () => { const n = sideCount(), far = sideTodo(X.nw).length - n; return [n ? `有 ${n} 個可以做` : '', far ? '灰色的要先去過那個地方' : ''].filter(Boolean).join('。'); }, done: () => '做完的任務都在這裡' };

  function switches(k) {
    const l = k === 'side' ? sideKinds(X.nw) : [];
    if (!l.length) return [];
    const i = Math.max(0, l.findIndex(x => x[0] === kind)), turn = d => () => { kind = l[(i + d + l.length) % l.length][0]; };
    return [{ k: 'kind', name: '種類', value: `${l[i][1]} ${l[i][2]}`, prev: turn(-1), next: turn(1) }];
  }

  /** @param {string} [cat] */
  function openQuests(cat) {
    if (!X.nw) return;
    if (sideOn() && sideRoll(X.nw, X.now())) X.saveNw();   // 換週要先抽，分頁上的「1/3」才對
    const cats = () => QUEST_CATS.filter(c => !c.side || sideOn());
    if (cat && cats().some(c => c.k === cat)) X.questTab = cat;
    if (!cats().some(c => c.k === X.questTab)) X.questTab = 'main';
    const bag = document.getElementById('nw-bag'); if (bag) bag.remove();   // 同時只開一個大視窗
    pick = '';
    const dest = () => { const it = picked(); return it && destOf(X, it, goTo); };
    const f = openFrame({
      id: 'nw-quests', icon: '📜', title: '任務', tab: X.questTab,
      tabs: () => cats().map(c => ({ k: c.k, name: c.name, short: SHORT[c.k], badge: BADGE[c.k] ? BADGE[c.k]() : '' })),
      body: k => { X.questTab = k; return BODY[k](); },
      switches,
      main: k => { const d = k === 'main' ? dest() : null; return d ? { text: '帶我去', on: !!d.go, why: d.why, do: () => { f.close(); d.go(); } } : null; },
      secondary: k => (k === 'main' && loopTask(X.nw) ? [{ text: '換一條', on: pick === 'loop', why: '先點最下面的 🔁 任務，才能換一條', do: () => swapTask(X) }] : []),
      hint: k => (HINT[k] ? HINT[k]() : (dest() || {}).say || ''),
      blockEsc: '#nw-intro, #nw-gift, #nw-qcatch, #nw-pickgreen',
      onClick: e => {
        const c = /** @type {any} */ (/** @type {Element} */ (e.target).closest('[data-qpick]'));
        if (c) { pick = c.dataset.qpick; f.redraw(); }
      }
    });
  }

  /* 村莊上的按鈕在 #nw-root 裡，app/nw.js 的 data-act 表不認得它們 */
  X.root.addEventListener('click', e => {
    const t = /** @type {Element} */ (e.target); if (hardLoopClick(X, t)) return;
    const o = /** @type {any} */ (t.closest('[data-qopen]')); if (o) { openQuests(o.dataset.qopen || undefined); return; }
    const g = /** @type {any} */ (t.closest('[data-goto]')); if (g) goTo(g.dataset.goto);
  });
  addEventListener('keydown', e => {
    if ((e.key || '').toLowerCase() !== 'j' || e.isComposing || e.ctrlKey || e.altKey || e.metaKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test((e.target && /** @type {any} */ (e.target).tagName) || '') || X.root.classList.contains('hidden') || !X.nw) return;
    if (!['hub', 'board', 'room'].includes(X.view)) return;
    const cur = /** @type {any} */ (document.getElementById('nw-quests')); if (cur) { cur._close(); return; }
    /* 別的視窗開著時不搶（背包例外：換成任務）。戰鬥蓋在房間畫面上、X.view 還是 room，所以要另外認 #nwb-root */
    if (document.querySelector('.nw-sheet:not(#nw-bag), .nwbd-ask, #nwb-root, #nw-title, #nw-acad, #nw-intro')) return;
    openQuests();
  });

  Object.assign(X, { openQuests });
}

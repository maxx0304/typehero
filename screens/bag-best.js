/* 背包的「一鍵穿最強／換回剛剛的」（學生要求，老師 2026-12-28）。算法在 core/gear/best.js；這裡只管按鈕與提示。
   另開一檔：bag.js 有行數上限。「換回剛剛的」只記在這次開背包的記憶體裡，關掉背包就沒了。
   按鈕的位置是故意的：主按鈕在總戰力旁邊（不多佔高度，下面的「改造型」才不會被推出畫面），「換回」放在護手下面的空位，
   離主按鈕遠，連點兩下不會換上又換回來。 */
import { bestSet, applyEq } from '../core/gear/best.js';
import { totalPower, arrowOf } from '../core/gear/power-view.js';
import { arrowHtml } from './power-ui.js';

const GUARD_MS = 700;   // 換完這段時間不收下一下：小朋友常常連點兩下
/* 算過的結果留著（關掉背包再開也在）：教室舊電腦算一次要一下子，按按鈕時不要再算一遍。鑰匙是整包裝備＋穿什麼，有一點不同就重算 */
const memo = new Map();
const keyOf = (/** @type {any} */ nw) => JSON.stringify([nw.eq, nw.gear]);
function remember(/** @type {string} */ key, /** @type {ReturnType<typeof bestSet>} */ r) { memo.set(key, r); if (memo.size > 4) memo.delete(memo.keys().next().value); return r; }
const solve = (/** @type {any} */ nw) => { const key = keyOf(nw); return memo.get(key) || remember(key, bestSet(nw)); };

/** @param {{ X: import('../app/ctx.js').NwContext, sheet: HTMLElement, redraw: () => void }} o  redraw＝重畫人物欄與目前分頁 */
export function mountBest({ X, sheet, redraw }) {
  let shown = false, guard = 0, waiting = false, seen = '';
  /** @type {Record<string, string|null>|null} 按一鍵前那幾格穿什麼 */ let undo = null;
  /** @type {{ done?: string, at?: string, back?: string }} 剛換完／剛換回的升降箭頭；at＝剛換完時的裝備與穿法 */ let said = {};
  const arrow = (/** @type {number} */ from, /** @type {number} */ to) => { const a = arrowOf(from, to); return arrowHtml(a.arrow, a.text, 13); };
  const part = (/** @type {string} */ q) => /** @type {HTMLElement|null} */ (sheet.querySelector(q));
  const BTN = 'width:100%;height:100%;padding:4px 4px;font-size:15px;line-height:1.3';

  /* 開背包、換裝備時先畫按鈕，空下來再算，點格子穿上不會因為這個變慢。算之前就按也沒關係（按的當下會算） */
  function later() {
    if (waiting) return;
    waiting = true;
    const run = () => { waiting = false; if (sheet.isConnected && shown && X.nw) { solve(X.nw); draw(); } };
    setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(run, { timeout: 500 }) : run()), 30);   // 先讓背包畫出來
  }

  function draw() {
    const main = part('[data-best]'), side = part('[data-best-side]'), note = part('[data-best-note]'); if (!main || !side || !note) return;
    for (const el of [main, side, note]) el.style.display = shown ? '' : 'none';
    if (!shown) return;
    if (said.done && said.at !== keyOf(X.nw)) said = {};   // 裝備或穿法變了（例如剛從信箱領到更強的），「換好了」就過時了
    const r = memo.get(keyOf(X.nw)); if (!r) later();
    main.innerHTML = said.done ? `<button class="px-btn" data-best-btn="done" style="${BTN};opacity:1" disabled><span data-best-line role="status">換好了！<br>戰力 ${said.done}</span></button>`
      : r && !r.changes.length ? `<button class="px-btn" data-best-btn="apply" style="${BTN};filter:grayscale(1)" disabled>已經是最強的了</button>`
        : `<button class="px-btn gold" data-best-btn="apply" style="${BTN}">⚡ 一鍵穿最強</button>`;
    side.innerHTML = undo ? `<button class="px-btn" data-best-btn="undo" style="width:100%;padding:8px 2px;font-size:13px;line-height:1.3;flex-direction:column;gap:0"><span>↩ 換回</span><span>剛剛的</span></button>`
      : said.back ? `<div class="px-text text-center" data-best-line role="status" style="font-size:12px;user-select:none">換回來了<br>${said.back}</div>` : '';
    note.innerHTML = r && r.other ? `<div data-best-other style="color:#ffd98a;font-size:11px;line-height:1.35;margin-top:2px">你還有更強的${X.escHtml(r.other.name)}，想換玩法可以點它穿上。</div>` : '';
  }

  /* 穿好 → 存一次 → 任務與稱號檢查 → 重畫。toast 只有一格，任務完成的話要併成同一句，不然會互相蓋掉 */
  function commit(/** @type {Record<string, string|null>} */ ids, /** @type {string} */ say) {
    applyEq(X.nw, ids); X.saveNw();
    const fx = X.afterGear();
    redraw();
    X.toast(fx.note ? `${say}　${fx.note}` : say, 3600);
    guard = performance.now() + GUARD_MS;   // 從做完起算：舊電腦上排隊中的第二下也擋得到
  }
  function apply() {
    const r = solve(X.nw);
    if (!r.changes.length) { draw(); return; }
    /** @type {Record<string, string|null>} */ const next = {}, prev = {};
    for (const s of r.changes) { next[s] = r.eq[s]; prev[s] = X.nw.eq[s] || null; }
    const n = r.changes.length;
    undo = prev; said = { done: arrow(r.from, r.to) };
    /* 剛穿上的就是最強的那套（core 測過「套用後要換 0 件」），直接記下來，重畫時不用再算 */
    const after = { ...X.nw, eq: { ...X.nw.eq } }; applyEq(after, next);
    said.at = keyOf(after);
    remember(said.at, { ...r, from: r.to, changes: [], other: r.other && r.other.pw > r.to ? r.other : null });
    commit(next, `換了 ${n} 件，戰力 ${r.from} → ${r.to}`);
  }
  function restore() {
    if (!undo) return;
    const from = totalPower(X.nw), prev = undo;
    undo = null;
    const probe = { ...X.nw, eq: { ...X.nw.eq } }; applyEq(probe, prev);   // 先在副本上算換回後的戰力，重畫時那行字才是新的
    const to = totalPower(probe);
    said = { back: arrow(from, to) };
    commit(prev, `換回剛剛的裝備了，戰力 ${from} → ${to}`);
  }

  /* 按住 Enter 會一直重複按：換完焦點移到「換回」上，不擋的話就來回切 */
  sheet.addEventListener('keydown', e => { if (e.repeat && (e.key === 'Enter' || e.key === ' ') && /** @type {Element} */ (e.target).closest('[data-best-btn]')) e.preventDefault(); });

  /* 信箱蓋在背包上面，領到裝備不會叫背包重畫。不改信箱：視窗（信箱、禮物）一開一關時看一下裝備有沒有變 */
  const watch = new MutationObserver(() => {
    if (!sheet.isConnected) { if (seen) watch.disconnect(); return; }   // seen 還是空的＝背包還沒掛上畫面
    if (X.nw && keyOf(X.nw) !== seen) redraw();
  });
  watch.observe(document.body, { childList: true });

  return {
    /** 人物欄重畫完呼叫。 */
    draw() { seen = keyOf(X.nw); draw(); },
    /** 切分頁：只有「裝備背包」分頁顯示。 @param {string} tab */
    tab(tab) { const on = tab === 'equip'; if (on !== shown) { shown = on; draw(); } },   // 只有換分頁才重畫（換排序不用）
    /** 學生自己挑了一件：「剛剛的」已經不是他要的，清掉免得蓋掉他剛選的。 */
    forget() { undo = null; said = {}; },
    /** @param {MouseEvent} e  回 true＝這一下是按這裡的按鈕 */
    click(e) {
      const b = /** @type {Element} */ (e.target).closest('[data-best-btn]'); if (!b) return false;
      if (e.detail > 1 || performance.now() < guard) return true;
      if (/** @type {HTMLElement} */ (b).dataset.bestBtn === 'undo') restore(); else apply();
      if (e.detail === 0) { const nb = part('[data-best-btn]:not([disabled])'); if (nb) nb.focus(); }   // 鍵盤操作：焦點移到下一個能按的（換回／一鍵）
      return true;
    }
  };
}

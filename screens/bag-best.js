/* 背包的「一鍵穿最強／換回剛剛的」（學生要求，老師 2026-12-28）。算法在 core/gear/best.js；這裡只管按鈕與提示。
   另開一檔：bag.js 有行數上限。「換回剛剛的」只記在這次開背包的記憶體裡，關掉背包就沒了。 */
import { bestSet, applyEq } from '../core/gear/best.js';
import { totalPower, arrowOf } from '../core/gear/power-view.js';
import { arrowHtml, powerNumHtml } from './power-ui.js';

/** @param {{ X: import('../app/ctx.js').NwContext, sheet: HTMLElement, redraw: () => void }} o  redraw＝重畫人物欄與裝備格子 */
export function mountBest({ X, sheet, redraw }) {
  let shown = false;
  /** @type {Record<string, string|null>|null} 按一鍵前那幾格穿什麼 */ let undo = null;
  let line = '';
  const lineHtml = (/** @type {string} */ head, /** @type {number} */ from, /** @type {number} */ to) => { const a = arrowOf(from, to); return `${head}戰力 ${from} → ${powerNumHtml(to, 16)} ${arrowHtml(a.arrow, a.text, 13)}`; };

  function draw() {
    const el = /** @type {HTMLElement|null} */ (sheet.querySelector('[data-best]')); if (!el) return;
    el.style.display = shown ? '' : 'none';
    if (!shown) return;
    const r = bestSet(X.nw), strongest = !r.changes.length;
    const btn = undo ? '<button class="px-btn" data-best-btn="undo" style="width:100%">↩ 換回剛剛的</button>'
      : strongest ? '<button class="px-btn" data-best-btn="apply" style="width:100%;filter:grayscale(1)" disabled>已經是最強的了</button>'
        : '<button class="px-btn gold" data-best-btn="apply" style="width:100%">⚡ 一鍵穿最強</button>';
    el.innerHTML = `${btn}${line ? `<div class="px-text text-sm text-center mt-1" data-best-line role="status">${line}</div>` : ''}${r.other ? `<div class="text-xs mt-1" data-best-other style="color:#ffd98a">你還有更強的${X.escHtml(r.other.name)}，想換玩法可以點它穿上。</div>` : ''}`;
  }

  /* 穿好 → 存一次 → 任務與稱號檢查 → 重畫。toast 只有一格，任務完成的話要併成同一句，不然會互相蓋掉 */
  function commit(/** @type {Record<string, string|null>} */ ids, /** @type {string} */ say) {
    applyEq(X.nw, ids); X.saveNw();
    const fx = X.afterGear();
    redraw();
    X.toast(fx.note ? `${say}　${fx.note}` : say, 3600);
  }
  function apply() {
    const r = bestSet(X.nw);   // 按下當下重算：存檔可能剛被雲端整份換掉
    if (!r.changes.length) { draw(); return; }
    /** @type {Record<string, string|null>} */ const next = {}, prev = {};
    for (const s of r.changes) { next[s] = r.eq[s]; prev[s] = X.nw.eq[s] || null; }
    const n = r.changes.length;
    undo = prev; line = lineHtml(`換了 ${n} 件，`, r.from, r.to);
    commit(next, `換了 ${n} 件，戰力 ${r.from} → ${r.to}`);
  }
  function restore() {
    if (!undo) return;
    const from = totalPower(X.nw), prev = undo;
    undo = null;
    const probe = { ...X.nw, eq: { ...X.nw.eq } }; applyEq(probe, prev);   // 先在副本上算換回後的戰力，重畫時那行字才是新的
    const to = totalPower(probe);
    line = lineHtml('換回來了，', from, to);
    commit(prev, `換回剛剛的裝備了，戰力 ${from} → ${to}`);
  }

  return {
    draw,
    /** 切分頁：只有「裝備背包」分頁顯示。 @param {string} tab */
    tab(tab) { const on = tab === 'equip'; if (on !== shown) { shown = on; draw(); } },   // 只有換分頁才重算（換排序不用）
    /** 學生自己挑了一件：「剛剛的」已經不是他要的，清掉免得蓋掉他剛選的。 */
    forget() { undo = null; line = ''; },
    /** @param {MouseEvent} e  回 true＝這一下是按這裡的按鈕 */
    click(e) {
      const b = /** @type {Element} */ (e.target).closest('[data-best-btn]'); if (!b) return false;
      if (/** @type {HTMLElement} */ (b).dataset.bestBtn === 'undo') restore(); else apply();
      if (e.detail === 0) { const nb = /** @type {HTMLElement|null} */ (sheet.querySelector('[data-best-btn]')); if (nb) nb.focus(); }   // 鍵盤操作：重畫後焦點留在同一個位置
      return true;
    }
  };
}

/* 困難模式說明：第一次選困難跳一次（nw.intro.hardDiff 記已看過，沿用既有 intro 欄位），之後靠難度列的小「?」。 */
import { ensureHardCss } from './guild-diff-art.js';
import { HARD_GROUPS, hardGroupsHtml } from './guild-diff-icons.js';
export const HARD_HELP = HARD_GROUPS.flatMap(g => g.items.map(([, text, v]) => v === 'up' ? text : `${text} ${v}`));
/* backSel：開啟前的按鈕已被重畫換掉時（第一次選困難），關閉後焦點改給這個選擇器找到的按鈕 */
export function hardHelp(onClose, backSel = '[data-hd-help]') {
  const prev = document.activeElement;
  ensureHardCss();
  const m = document.createElement('div'); m.id = 'hd-help'; m.setAttribute('role', 'dialog');
  m.innerHTML = `<div class="hd-win"><h3>困難模式</h3>${hardGroupsHtml()}<button data-hd-ok>知道了</button></div>`;
  const shut = () => {
    removeEventListener('keydown', key, true); m.remove();
    const back = prev && prev !== document.body && prev.isConnected ? prev : document.querySelector(backSel);
    if (back) /** @type {HTMLElement} */ (back).focus();
    if (onClose) onClose();
  };
  const key = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } };
  addEventListener('keydown', key, true);
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-hd-ok]')) shut(); });
  document.body.appendChild(m);
  m.querySelector('button').focus();
  return m;
}
/** nw：存檔物件；save：存檔函式。第一次選困難時回 true 並跳說明 */
export function diffBind(el, pick, nw, save) {
  el.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => {
    const first = b.dataset.diff === 'hard' && nw && !(nw.intro && nw.intro.hardDiff);
    if (first) { nw.intro = nw.intro || {}; nw.intro.hardDiff = 1; if (save) save(); }
    pick(b.dataset.diff);
    if (first) hardHelp(undefined, '[data-diff="hard"]');
  }));
  el.querySelectorAll('[data-hd-help]').forEach(b => b.addEventListener('click', () => hardHelp()));
}

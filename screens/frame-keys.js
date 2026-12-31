/* 介面範本外殼的鍵盤：所有外殼共用一疊與一個 keydown，Esc 和 Tab 只給最上面那層；重畫時焦點留在原本那一顆。
   用 capture＋stopPropagation：bag.js 在 window 上也聽 Esc（會去關背包、改名視窗），面板開著時要由面板先吃掉。 */

const stack = [];
const HOOKS = ['data-fcat', 'data-fmain', 'data-fsec', 'data-fdanger', 'data-fmore', 'data-fsw', 'data-qpick', 'data-frame-close'];
const CAN = 'button,[tabindex]:not([tabindex="-1"]),input,select,textarea,a[href]';

/* 外殼可能被別人直接 remove() 掉（沒經過 close），那種不能繼續佔著最上層 */
function top() {
  for (let i = stack.length - 1; i >= 0; i--) if (!stack[i].el.isConnected) stack.splice(i, 1);
  return stack[stack.length - 1];
}
function cycle(el, back) {
  const l = [...el.querySelectorAll(CAN)].filter(x => !x.disabled && x.getClientRects().length), i = l.indexOf(document.activeElement);
  if (l.length) l[i < 0 ? (back ? l.length - 1 : 0) : (i + (back ? l.length - 1 : 1)) % l.length].focus();
}
function arrowTab(el, from, step) {
  const l = [...el.querySelectorAll('[data-fcat]')], k = l[(l.indexOf(from) + step + l.length) % l.length].dataset.fcat, at = () => el.querySelector(`[data-fcat="${k}"]`);
  at().click(); at().focus();
}
function onKey(e) {
  const f = top();
  if (!f) return;
  if (f.block && document.querySelector(f.block)) return;   // 上面蓋著別的視窗：讓它自己處理
  const eat = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.key === 'Escape') { eat(); f.dismiss(); } else if (e.key === 'Tab') { eat(); cycle(f.el, e.shiftKey); } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.getAttribute && e.target.getAttribute('role') === 'tab' && f.el.contains(e.target)) { eat(); arrowTab(f.el, e.target, e.key === 'ArrowLeft' ? -1 : 1); }
}

/**
 * 打開一層。回傳「拿掉這一層」的函式（中間那層先關也可以）
 * @param {{ el: Element, block: string, dismiss: () => void }} f
 */
export function pushFrame(f) {
  if (!stack.length) addEventListener('keydown', onKey, true);
  stack.push(f);
  return () => { const i = stack.indexOf(f); if (i >= 0) stack.splice(i, 1); if (!stack.length) removeEventListener('keydown', onKey, true); };
}

/* 只有用鍵盤打開的才把焦點還回去：滑鼠打開的還回去，孩子下一下 Enter 又把它打開 */
export function opener() {
  const a = /** @type {any} */ (document.activeElement), kb = !!a && a !== document.body && a.matches(':focus-visible');
  return () => { if (kb && a.isConnected) a.focus({ preventScroll: true }); };
}

/** 重畫前後：捲動位置不變、焦點留在同一顆（按鈕整批換掉了，用 data 掛鉤找回來） */
export function keepPlace(el, paint) {
  const a = /** @type {any} */ (document.activeElement), inside = a !== el && el.contains(a), hook = inside ? HOOKS.find(h => a.hasAttribute(h)) : '';
  const body = el.querySelector('[data-fbody]'), y = body.scrollTop;
  const sel = hook ? `[${hook}="${a.getAttribute(hook)}"]` : '';
  paint(); body.scrollTop = y;
  if (!inside) return;
  const n = sel && el.querySelector(sel);
  (n && !n.disabled ? n : el).focus({ preventScroll: true });
}

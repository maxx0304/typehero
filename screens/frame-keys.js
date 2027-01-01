/* 介面範本外殼的鍵盤：所有外殼共用一疊與一個 keydown，Esc 和 Tab 只給最上面那層；重畫時焦點留在原本那一顆。
   用 capture＋stopPropagation：bag.js 在 window 上也聽 Esc（會去關背包、改名視窗），面板開著時要由面板先吃掉。 */

const stack = [];
const HOOKS = ['data-fbody', 'data-fcat', 'data-fmain', 'data-fsec', 'data-fdanger', 'data-fmore', 'data-fsw', 'data-qpick', 'data-frame-close'];
const CAN = 'button,[tabindex]:not([tabindex="-1"]),input,select,textarea,a[href]';

/* 每個視窗的主要鈕都在同一個座標：雙擊的第二下會按到剛換出來的那個。時間戳要全部外殼共用——
   兩個禮物疊著時下面那個早就開了，只記「自己何時打開」擋不到 */
let shownAt = 0;
export const mark = () => { shownAt = performance.now(); };
/** 畫面剛換過（開新窗、露出下層、換頁）時的連點第二下不算。鍵盤與單擊的 detail 是 0、1 */
export const doubled = e => e.detail > 1 && performance.now() - shownAt < 400;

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
  /* 上面蓋著別的視窗：讓它自己處理。符合選擇器但本身就在這一疊裡的不算，那一疊由最上層處理 */
  if (f.block && [...document.querySelectorAll(f.block)].some(x => !stack.some(s => s.el === x))) return;
  const eat = () => { e.preventDefault(); e.stopPropagation(); };
  if (e.key === 'Escape') { eat(); f.dismiss(); } else if (e.key === 'Tab') { eat(); cycle(f.el, e.shiftKey); } else if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target.getAttribute && e.target.getAttribute('role') === 'tab' && f.el.contains(e.target)) { eat(); arrowTab(f.el, e.target, e.key === 'ArrowLeft' ? -1 : 1); }
}

/**
 * 打開一層。回傳「拿掉這一層」的函式（中間那層先關也可以）
 * @param {{ el: Element, block: string, dismiss: () => void }} f
 */
export function pushFrame(f) {
  if (!stack.length) addEventListener('keydown', onKey, true);
  stack.push(f); mark();
  return () => { const i = stack.indexOf(f); if (i >= 0) { if (i === stack.length - 1) mark(); stack.splice(i, 1); } if (!stack.length) removeEventListener('keydown', onKey, true); };
}

/** 上層關掉後焦點沒地方去時，交給現在最上面的外殼 */
export function refocus() {
  const f = top();
  if (f && document.activeElement === document.body) /** @type {any} */ (f.el).focus({ preventScroll: true });
}

/** 打開時的焦點。給了按鈕要晚一拍：用 Enter 打開的話，同一下按鍵會直接把剛拿到焦點的按鈕按下去
 * @param {any} el @param {string} [want] 'main' 或選擇器；沒給放外殼 */
export function startFocus(el, want) {
  el.focus({ preventScroll: true });
  const n = want && el.querySelector(want === 'main' ? '[data-fmain]' : want);
  if (!n) return;
  if (n.tagName !== 'BUTTON') n.focus({ preventScroll: true });
  else setTimeout(() => { if (document.activeElement === el) n.focus({ preventScroll: true }); });
}

/** 按住 Enter 的連發不能按到按鈕；輸入框的 Enter 送出後視窗就關了，同一下不能再按到還回焦點的那顆。
 * still（有輸入框）的視窗：打字的按鍵不能傳到村莊、委託板的快捷鍵 */
export function guardKeys(el, still) {
  el.addEventListener('keydown', e => {
    if (still) e.stopPropagation();
    if (e.key === 'Enter' && !e.isComposing && (e.repeat || e.target.tagName === 'INPUT')) e.preventDefault();
  });
}

/* 只有用鍵盤打開的才把焦點還回去：滑鼠打開的還回去，孩子下一下 Enter 又把它打開。always＝有些窗一向都還（房間數字） */
export function opener(always) {
  const a = /** @type {any} */ (document.activeElement), kb = !!a && a !== document.body && (!!always || a.matches(':focus-visible'));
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

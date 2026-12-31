/* 介面範本（大、中、小）的共用外殼：標題列、分頁、只捲內容區、動作列、Esc。任務面板是第一個用的；之後的畫面也用它，不要各自再寫一套。
   版面在 frame-css.js、內容在 frame-parts.js、鍵盤在 frame-keys.js。署名由 index.html 的 #made-by 統一顯示，外框下緣留 18px 不壓到它。 */
import { ensureFrameCss } from './frame-css.js';
import { shellHtml, paint, route } from './frame-parts.js';
import { pushFrame, opener, keepPlace, guardKeys, startFocus, refocus } from './frame-keys.js';

/**
 * @typedef {{ text: string, on?: boolean, do?: () => void, why?: string, hook?: string }} FrameBtn
 * @param {{ id: string, icon?: string|(() => string), title: string|(() => string), short?: string|(() => string), size?: 'L'|'M'|'S',
 *   still?: boolean, outside?: boolean, keep?: boolean, restore?: boolean, focus?: string, onDraw?: (el: HTMLElement) => void, tabs?: () => { k: string, name: string, short?: string, badge?: string, dot?: boolean }[], tab?: string, say?: string,
 *   switches?: (k: string) => { k: string, name: string, value: string, prev: () => void, next: () => void }[], coin?: () => number,
 *   body: (k: string) => string, main?: (k: string) => FrameBtn|null, secondary?: (k: string) => FrameBtn[], danger?: (k: string) => FrameBtn|null,
 *   hint?: (k: string) => string, lockClose?: () => string, onClick?: (e: MouseEvent) => void, onClose?: () => void, blockEsc?: string }} o
 *   size 預設 L。lockClose 回空字串＝可以關，有字＝關閉變灰、那句話寫在說明欄。blockEsc：這些視窗開著時 Esc、Tab 讓給它們（外殼那一疊裡的不算）
 */
export function openFrame(o) {
  ensureFrameCss();
  const old = /** @type {any} */ (document.getElementById(o.id)); if (!o.keep && old && old._close) old._close();
  const back = opener(o.restore);
  let cat = o.tab || '', spec = null, gone = false, timer = 0, drop = () => {};
  const el = /** @type {any} */ (document.createElement('div'));
  el.id = o.id; el.className = `nw-sheet nwf${o.size === 'M' || o.size === 'S' ? ' nwf-pop' : ''}`; el.tabIndex = -1;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
  el.innerHTML = shellHtml(o);
  /* 變灰的按鈕按了只在說明欄講原因、2 秒後換回。只改字不重畫，焦點和捲動位置才不會動 */
  const tell = why => { if (!why) return; clearTimeout(timer); const box = el.querySelector('[data-fhint]'); box.textContent = why; timer = setTimeout(() => { box.textContent = spec.say; }, 2000); };
  const draw = () => { clearTimeout(timer); keepPlace(el, () => { spec = paint(el, o, cat); }); };
  const show = k => { cat = k; draw(); el.querySelector('[data-fbody]').scrollTop = 0; };
  function close() { if (gone) return; gone = true; clearTimeout(timer); drop(); el.remove(); back(); refocus(); if (o.onClose) o.onClose(); }
  const dismiss = () => { const why = o.lockClose && o.lockClose(); if (why) tell(why); else close(); };
  el.addEventListener('click', e => route(e, { el, o, spec: () => spec, show, redraw: draw, dismiss, tell }));
  el._close = close;   // 給別的畫面關它用（背包打開時、J 再按一次），跟佈告欄的 _esc 同一種做法
  guardKeys(el, o.still);
  document.body.appendChild(el); drop = pushFrame({ el, block: o.blockEsc || '#nw-intro, #nw-gift', dismiss }); draw();
  startFocus(el, o.focus);
  return { el, show, redraw: draw, close };
}

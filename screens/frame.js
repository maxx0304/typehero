/* 介面範本（大、中、小）的共用外殼：標題列、分頁、只捲內容區、動作列、Esc。任務面板是第一個用的；之後的畫面也用它，不要各自再寫一套。
   版面在 frame-css.js、內容在 frame-parts.js、鍵盤在 frame-keys.js。署名由 index.html 的 #made-by 統一顯示，外框下緣留 18px 不壓到它。 */
import { ensureFrameCss } from './frame-css.js';
import { shellHtml, paint, route } from './frame-parts.js';
import { pushFrame, opener, keepPlace } from './frame-keys.js';

/**
 * @typedef {{ text: string, on?: boolean, do?: () => void, why?: string }} FrameBtn
 * @param {{ id: string, icon?: string, title: string, short?: string, size?: 'L'|'M'|'S',
 *   tabs?: () => { k: string, name: string, short?: string, badge?: string, dot?: boolean }[], tab?: string, say?: string,
 *   switches?: (k: string) => { k: string, name: string, value: string, prev: () => void, next: () => void }[], coin?: () => number,
 *   body: (k: string) => string, main?: (k: string) => FrameBtn|null, secondary?: (k: string) => FrameBtn[], danger?: (k: string) => FrameBtn|null,
 *   hint?: (k: string) => string, lockClose?: () => string, onClick?: (e: MouseEvent) => void, onClose?: () => void, blockEsc?: string }} o
 *   size 預設 L。lockClose 回空字串＝可以關，有字＝關閉變灰、那句話寫在說明欄。blockEsc：這些視窗開著時 Esc、Tab 讓給它們
 */
export function openFrame(o) {
  ensureFrameCss();
  const old = /** @type {any} */ (document.getElementById(o.id)); if (old && old._close) old._close();
  const back = opener();
  let cat = o.tab || '', spec = null, gone = false, drop = () => {};
  const el = /** @type {any} */ (document.createElement('div'));
  el.id = o.id; el.className = 'nw-sheet nwf'; el.tabIndex = -1;
  el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', o.title);
  el.innerHTML = shellHtml(o);
  const draw = () => keepPlace(el, () => { spec = paint(el, o, cat); });
  const show = k => { cat = k; draw(); el.querySelector('[data-fbody]').scrollTop = 0; };
  function close() { if (gone) return; gone = true; drop(); el.remove(); back(); if (o.onClose) o.onClose(); }
  const dismiss = () => { if (!(o.lockClose && o.lockClose())) close(); };
  el.addEventListener('click', e => route(e, { el, o, spec: () => spec, show, redraw: draw, dismiss }));
  el._close = close;   // 給別的畫面關它用（背包打開時、J 再按一次），跟佈告欄的 _esc 同一種做法
  document.body.appendChild(el); drop = pushFrame({ el, block: o.blockEsc || '#nw-intro, #nw-gift', dismiss }); draw();
  el.focus({ preventScroll: true });
  return { el, show, redraw: draw, close };
}

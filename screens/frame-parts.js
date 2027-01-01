/* 介面範本外殼的內容：標題、分頁、切換條、動作列的 HTML 與點擊分派。
   按鈕只收「字、能不能按、按了做什麼、為什麼不能按」；class 和位置由這裡決定，畫面沒辦法自己搬按鈕。 */
import { esc } from '../core/util/esc.js';
import { mark, doubled } from './frame-keys.js';

const two = (long, short) => (short && short !== long ? `<span class="nwf-long">${esc(long)}</span><span class="nwf-short">${esc(short)}</span>` : esc(long));

export function shellHtml(o) {
  const size = o.size || 'L';
  return `<div class="nwf-box nwf-${size}"><div class="nwf-head"><span class="nwf-ic" aria-hidden="true"></span><div class="nwf-t"></div>${o.coin ? '<span class="nwf-coin" data-fcoin></span>' : ''}
    <button type="button" class="nwf-btn" data-frame-close>關閉<span class="nwf-long">Esc</span></button></div>
    ${size === 'L' ? '<div class="nwf-tabs" data-ftabs></div>' : ''}<div class="nwf-sws" data-fsws></div><section class="nwf-body" data-fbody></section><div class="nwf-ft" data-fft></div></div>`;
}

/* hook＝給測試與別的檔找按鈕的 data 屬性；close 留給外殼自己的關閉鈕 */
const hookOf = h => (/^[a-z]+$/.test(h || '') && h !== 'close' ? `data-${h}` : '');
const norm = b => (b ? { text: String(b.text), on: b.on !== false, why: b.why || '', do: b.do, hook: hookOf(b.hook) } : null);
const btn = (b, attr, cls) => (b ? `<button type="button" class="nwf-btn${cls}" ${attr} ${b.hook} ${b.on ? '' : 'aria-disabled="true"'}>${esc(b.text)}</button>` : '');

/* 標題、圖示可以是函式（新手說明一頁一個） */
const val = v => (typeof v === 'function' ? v() : v);
function head(el, o) {
  const t = val(o.title);
  el.querySelector('.nwf-ic').textContent = val(o.icon) || '';
  el.querySelector('.nwf-t').innerHTML = two(t, val(o.short));
  el.setAttribute('aria-label', t);
  if (el._page !== t) { el._page = t; mark(); }   // 換頁也算換了一個畫面
}

/* 小視窗內容放不下：捲動區要能用鍵盤聚焦。量要在 onDraw 之後，像素圖放進去才知道多高 */
function overflows(body, o) {
  const over = (o.size === 'M' || o.size === 'S') && body.scrollHeight > body.clientHeight + 1;
  if (over) body.tabIndex = 0; else body.removeAttribute('tabindex');
  return over;
}

const tabHtml = (t, cat) => `<button type="button" class="nwf-tab" role="tab" data-fcat="${esc(t.k)}" aria-selected="${t.k === cat}">${two(t.name, t.short)}${t.badge ? `<i>${esc(t.badge)}</i>` : ''}${t.dot ? '<span class="nwf-dot"></span>' : ''}</button>`;
const swHtml = (s, i) => `<div class="nwf-sw" data-fswitch="${esc(s.k)}"><button type="button" data-fsw="${i}:prev" aria-label="上一個${esc(s.name)}">◀</button><em>${esc(s.name)}</em><b>${esc(s.value)}</b><button type="button" data-fsw="${i}:next" aria-label="下一個${esc(s.name)}">▶</button></div>`;

/** 重畫一次。回傳這次畫出來的按鈕與切換條，點擊時照它做 */
export function paint(el, o, cat) {
  const q = s => el.querySelector(s), body = q('[data-fbody]');
  body.innerHTML = o.body(cat);   // 內容先畫：畫面常在這裡決定「現在選的是哪一個」，按鈕要照它
  head(el, o);
  const tabs = q('[data-ftabs]');
  if (tabs) { const list = o.tabs ? o.tabs() : null; tabs.setAttribute('role', list ? 'tablist' : 'presentation'); tabs.innerHTML = list ? list.map(t => tabHtml(t, cat)).join('') : `<span class="nwf-say2">${esc(o.say || '')}</span>`; }
  const sws = (o.switches && o.switches(cat)) || [];
  q('[data-fsws]').innerHTML = sws.map(swHtml).join(''); body.classList.toggle('has-sw', !!sws.length); body.classList.toggle('has-sw2', sws.length > 1);
  if (o.coin) q('[data-fcoin]').innerHTML = `<span class="nwf-long">字元 </span>${esc(o.coin())}`;
  const lock = o.lockClose ? o.lockClose() : '';
  q('[data-frame-close]').setAttribute('aria-disabled', String(!!lock));   // 不用 disabled：按了要能說明為什麼關不掉
  const main = norm(o.main && o.main(cat)), danger = norm(o.danger && o.danger(cat));
  const sec = danger ? [] : ((o.secondary && o.secondary(cat)) || []).filter(Boolean).slice(0, 2).map(norm);   // 有「拿不回來」就不放次要：手機放不下兩顆
  /* 次要、紅框不能按的原因按到才講；主要是孩子最想按的那顆，一直寫著 */
  const say = lock || (main && !main.on && main.why) || ((o.hint && o.hint(cat)) || '').replace(/。$/, '');
  const ft = q('[data-fft]');
  ft.className = `nwf-ft${sec.length ? ' s' + sec.length : ''}${danger ? ' dg' : ''}`;
  ft.innerHTML = `<div class="nwf-say" data-fhint aria-live="polite">${esc(say)}</div>${btn(danger, 'data-fdanger', ' bad')}${sec.length > 1 ? '<button type="button" class="nwf-btn" data-fmore aria-label="更多" aria-expanded="false">⋯</button>' : ''}${sec.length > 1 ? btn(sec[1], 'data-fsec="1"', '') : ''}${btn(sec[0], 'data-fsec="0"', '')}${btn(main, 'data-fmain', ' gold')}`;
  if (o.onDraw) o.onDraw(el);
  const shown = overflows(body, o) && say.length < 8 ? [say, '往下捲還有'].filter(Boolean).join('　') : say;   // 短的說明（頁數）一起寫，長的原因不能被擠掉
  q('[data-fhint]').textContent = shown;
  return { main, sec, danger, sws, say: shown };
}

/**
 * 外殼裡的一下點擊
 * @param {any} e
 * @param {{ el: Element, o: any, spec: () => any, show: (k: string) => void, redraw: () => void, dismiss: () => void, tell: (why: string) => void }} f
 */
export function route(e, f) {
  const t = e.target, hit = s => t.closest(s);
  if (doubled(e) && (t === f.el || hit('[data-fmain],[data-fsec],[data-fdanger],[data-frame-close]'))) return;
  if (t === f.el) { if (f.o.outside !== false) f.dismiss(); return; }
  if (hit('[data-frame-close]')) { f.dismiss(); return; }
  const tab = hit('[data-fcat]'); if (tab) { f.show(tab.dataset.fcat); return; }
  const sw = hit('[data-fsw]'); if (sw) { const [i, d] = sw.dataset.fsw.split(':'); f.spec().sws[i][d](); f.redraw(); return; }
  const more = hit('[data-fmore]'); if (more) { more.setAttribute('aria-expanded', String(more.parentElement.classList.toggle('open'))); return; }
  const a = hit('[data-fmain],[data-fsec],[data-fdanger]');
  if (a) {
    const s = f.spec(), b = a.hasAttribute('data-fmain') ? s.main : a.hasAttribute('data-fdanger') ? s.danger : s.sec[+a.dataset.fsec];
    if (b && !b.on) {
      const ft = a.parentElement;   // 手機「⋯」開著時說明欄是藏起來的，先收起來原因才看得到
      if (ft.classList.contains('open')) { ft.classList.remove('open'); const m = ft.querySelector('[data-fmore]'); m.setAttribute('aria-expanded', 'false'); m.focus(); }
      f.tell(b.why);
    } else if (b && b.do) { b.do(); if (f.el.isConnected && !f.o.still) f.redraw(); }   // 有輸入框的不重畫，打的字和錯誤訊息才不會被清掉
    return;
  }
  if (f.o.onClick) f.o.onClick(e);
}

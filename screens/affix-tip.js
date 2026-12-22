/* 詞條說明窗：全遊戲只有這一個。任何元素帶 data-aff-tip（詞條：data-tipk／tipv／tiplv；空槽：data-tipe）就會有說明。
   滑鼠指到顯示、移開消失；觸控點一下顯示、再點或點別處關閉；鍵盤 Tab 聚焦顯示、Esc 關閉。不擋住被指的那一行，靠邊自動換邊。
   內容文字在 core/gear/affix-view.js（affixTip、emptyTip）。事件掛在 document 一次，卡片重畫不用重掛。 */
import { affixTip, emptyTip } from '../core/gear/affix-view.js';
const ID = 'nw-affix-tip';
/** @type {HTMLElement | null} */ let tip = null, cur = null; let touch = false, on = false;
const esc = (/** @type {string} */ s) => String(s).replace(/[&<>"]/g, c => /** @type {any} */ ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
/** 說明窗的 HTML（純字串，方便測試）。 @param {DOMStringMap} ds */
export function tipHtml(ds) {
  if (ds.tipe) return `<div class="ds">${esc(emptyTip(/** @type {any} */ (ds.tipe)))}</div>`;
  const t = affixTip({ k: String(ds.tipk), v: Number(ds.tipv) }, Number(ds.tiplv) || 1);
  return `<div class="tt" style="color:${t.color}">${esc(t.name)}<span>T${t.tier}</span></div><div class="ds">${esc(t.desc)}</div>`
    + (t.range ? `<div class="rg">這一階 <b>${esc(t.range)}</b>　目前 <b style="color:${t.color}">${esc(t.cur)}</b></div>` : '')
    + (t.facts.length ? `<ul class="ft">${t.facts.map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : '') + (t.pending ? '<div class="pd">戰鬥效果還沒開放</div>' : '');
}
function hide() { if (tip) tip.hidden = true; if (cur) { cur.removeAttribute('aria-describedby'); cur = null; } }
function place(/** @type {HTMLElement} */ el, /** @type {HTMLElement} */ t) {
  const r = el.getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight, W = innerWidth, H = innerHeight, g = 6, M = 4;
  const cx = (/** @type {number} */ x) => Math.max(M, Math.min(W - w - M, x)), cy = (/** @type {number} */ y) => Math.max(M, Math.min(H - h - M, y));
  const opts = [[r.right + g, cy(r.top + r.height / 2 - h / 2), r.right + g + w <= W - M], [r.left - g - w, cy(r.top + r.height / 2 - h / 2), r.left - g - w >= M],
    [cx(r.left), r.bottom + g, r.bottom + g + h <= H - M], [cx(r.left), r.top - g - h, r.top - g - h >= M]];
  const o = opts.find(x => x[2]) || opts[2];
  t.style.left = o[0] + 'px'; t.style.top = (o[2] ? o[1] : cy(/** @type {number} */ (o[1]))) + 'px';
}
function show(/** @type {HTMLElement} */ el) {
  if (cur === el && tip && !tip.hidden) return;
  hide(); if (!tip) { tip = document.createElement('div'); tip.id = ID; tip.setAttribute('role', 'tooltip'); document.body.appendChild(tip); }
  tip.innerHTML = tipHtml(el.dataset); tip.hidden = false; cur = el; el.setAttribute('aria-describedby', ID); place(el, tip);
}
const tgt = (/** @type {Event} */ e) => e.target instanceof Element ? /** @type {HTMLElement | null} */ (e.target.closest('[data-aff-tip]')) : null;
/** 只掛一次 */
export function mountAffixTips() {
  if (on || typeof document === 'undefined') return; on = true;
  for (const n of ['pointerover', 'pointerdown']) document.addEventListener(n, e => { touch = /** @type {PointerEvent} */ (e).pointerType !== 'mouse'; }, true);
  document.addEventListener('mouseover', e => { const t = tgt(e); if (t && !touch) show(t); else if (!t && !touch) hide(); });
  document.addEventListener('click', e => { const t = tgt(e); if (!t) { hide(); return; } if (touch) { if (cur === t) hide(); else show(t); } });
  document.addEventListener('focusin', e => { if (touch) return; const t = tgt(e); if (t) show(t); else hide(); });
  document.addEventListener('focusout', e => { if (tgt(e)) hide(); });
  document.addEventListener('keydown', e => { touch = false; if (e.key === 'Escape' && cur) { hide(); e.stopPropagation(); } }, true);
  addEventListener('resize', hide); addEventListener('scroll', hide, true);
}

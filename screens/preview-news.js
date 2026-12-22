/* 新世界預告的「最新更新」頁（已開放）與「計畫中」頁，以及登入畫面按鈕上的「新」。只讀資料，看過的記在本機 localStorage。 */
import { NOTICES } from '../data/notices.js';
import { OPENED, SOON, STATUS, PREVIEW_REV } from '../data/preview-soon.js';
import { LS } from '../svc/paths.js';
import { PX } from '../art/px.js'; import { ico } from '../art/preview-art.js'; import { hdBlade, hdBladeScene } from '../art/hd-blade.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const SEAL = { ok: 'check', wip: 'hammer', plan: 'scroll' };
export const tagHtml = (t, c) => `<span class="nwp-tag ${c}">${ico(SEAL[c], 1)}${t}</span>`;
const tagOf = s => { const [t, c] = STATUS[s]; return tagHtml(t, c); };

/** 預告有沒有還沒看過的新內容（seen＝本機記的版本字串；沒記過＝有新） */
export const previewIsNew = (seen, rev = PREVIEW_REV) => seen !== rev;
export function previewHasNew() { try { return previewIsNew(localStorage.getItem(LS.nwPreviewSeen)); } catch (e) { return false; } }
export function previewMarkSeen() { try { localStorage.setItem(LS.nwPreviewSeen, PREVIEW_REV); } catch (e) { /* 私密視窗寫不進去就算了 */ } }

/** 公告一行：標題與第一句相同（或第一句以標題開頭）時只顯示一次 */
export const recentLine = n => { const t = n.title || '', f = n.items[0] || ''; return !f || f === t || f.startsWith(t + '：') || f.startsWith(t + ':') ? `<b>${esc(f || t)}</b>` : `<b>${esc(t)}：</b><span>${esc(f)}</span>`; };
/** 第一頁：最新更新（置頂高亮）＋已開放 */
export function newsPage() {
  const recent = NOTICES.slice(0, 3).map(n => `<li>${recentLine(n)}</li>`).join('');
  return `<div class="nwp-latest"><h3>🆕 最新更新 <span class="nwp-new">新</span></h3><ul class="nwp-ul">${recent}</ul>
      <p class="nwp-sm">更多公告在村子裡的「📢 佈告欄」。</p></div>
    <h3 class="nwp-h3">${tagOf('open')} 已經可以玩的</h3>
    <div class="nwp-grid nwp-open">${OPENED.map(o => `<div class="nwp-card open"><div class="nwp-bigico">${o.ic}</div><b>${esc(o.n)}</b><div class="nwp-sm mt-1">${esc(o.t)}</div></div>`).join('')}</div>`;
}
/** 計畫中頁：第一頁放「升級版美術」新舊對照，其餘三張一頁 */
export const SOON_PER = 3;
const artPage = o => `<div class="flex items-center justify-between gap-2"><h3 class="nwp-arth">🎨 升級版美術（施工中）</h3>${tagOf(o.s)}</div>
  <div class="nwp-cmp">
    <figure><div class="nwp-cmp-box nw-stage" data-u="old"></div><figcaption>現在</figcaption></figure>
    <figure><div class="nwp-cmp-box nw-stage" data-u="new"></div><figcaption>之後</figcaption></figure>
    <figure><div class="nwp-cmp-box nw-stage" data-u="scene"></div><figcaption>打魔物時的樣子</figcaption></figure>
  </div>
  <p class="nwp-artt">${esc(o.t)}</p><p class="nwp-sm">對你有用：${esc(o.why)}　（示意圖，正式版可能不同）</p>`;
export const soonPage = items => items[0].cmp ? artPage(items[0]) : `<h3>🛠 即將推出（不一定什麼時候，也不保證）</h3><div class="nwp-grid nwp-open nwp-soonG">${items.map(o => `<div class="nwp-card soon ${o.s}"><div class="nwp-bigico">${o.ic}</div><div class="flex items-center justify-between gap-2"><b>${esc(o.n)}</b>${tagOf(o.s)}</div>
  <div class="nwp-sm mt-1">${esc(o.t)}</div><div class="nwp-why">對你有用：${esc(o.why)}</div></div>`).join('')}</div>`;
export const soonPages = () => { const o = [[SOON[0]]]; for (let i = 1; i < SOON.length; i += SOON_PER) o.push(SOON.slice(i, i + SOON_PER)); return o; };
/** 新舊對照的圖：左＝現在的炎牙刀，中＝升級版，右＝打魔物時的樣子；依格子寬度取整數倍放大 */
export function mountUpgrade(page) {
  page.querySelectorAll('.nwp-cmp-box').forEach(el => {
    const w = (el.clientWidth || 100) - 20, big = el.dataset.u === 'scene', nw = Math.max(1, Math.min(innerWidth < 760 ? 3 : 5, Math.floor(w / (big ? 64 : 48))));
    el.replaceChildren(el.dataset.u === 'old' ? PX.canvas('weapon', 'flame_dagger', Math.max(1, Math.floor(nw * 48 / 28)), false) : el.dataset.u === 'new' ? hdBlade(nw) : hdBladeScene(Math.max(1, Math.min(innerWidth < 760 ? 2 : 4, Math.floor(w / 64)))));
  });
}

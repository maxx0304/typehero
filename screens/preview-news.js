/* 新世界預告的「最新更新」頁（已開放）與「計畫中」頁，以及登入畫面按鈕上的「新」。只讀資料，看過的記在本機 localStorage。 */
import { NOTICES } from '../data/notices.js';
import { OPENED, SOON, STATUS, PREVIEW_REV } from '../data/preview-soon.js';
import { LS } from '../svc/paths.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const tagOf = s => { const [t, c] = STATUS[s]; return `<span class="nwp-tag ${c}">${t}</span>`; };

/** 預告有沒有還沒看過的新內容（seen＝本機記的版本字串；沒記過＝有新） */
export const previewIsNew = (seen, rev = PREVIEW_REV) => seen !== rev;
export function previewHasNew() { try { return previewIsNew(localStorage.getItem(LS.nwPreviewSeen)); } catch (e) { return false; } }
export function previewMarkSeen() { try { localStorage.setItem(LS.nwPreviewSeen, PREVIEW_REV); } catch (e) { /* 私密視窗寫不進去就算了 */ } }

/** 第一頁：最新更新（置頂高亮）＋已開放 */
export function newsPage() {
  const recent = NOTICES.slice(0, 3).map(n => `<li><b>${esc(n.title)}：</b><span>${esc(n.items[0] || '')}</span></li>`).join('');
  return `<div class="nwp-latest"><h3>🆕 最新更新 <span class="nwp-new">新</span></h3><ul class="nwp-ul">${recent}</ul>
      <p class="nwp-sm">更多公告在村子裡的「📢 佈告欄」。</p></div>
    <h3 class="nwp-h3">${tagOf('open')} 已經可以玩的</h3>
    <div class="nwp-grid nwp-open">${OPENED.map(o => `<div class="nwp-card open"><b>${o.ic} ${esc(o.n)}</b><div class="nwp-sm mt-1">${esc(o.t)}</div></div>`).join('')}</div>`;
}
/** 計畫中頁：三張一頁 */
export const SOON_PER = 3;
export const soonPage = items => `<h3>🛠 即將推出（不一定什麼時候，也不保證）</h3><div class="nwp-grid nwp-open">${items.map(o => `<div class="nwp-card soon ${o.s}"><div class="flex items-center justify-between gap-2"><b>${o.ic} ${esc(o.n)}</b>${tagOf(o.s)}</div>
  <div class="nwp-sm mt-1">${esc(o.t)}</div><div class="nwp-why">對你有用：${esc(o.why)}</div></div>`).join('')}</div>`;
export const soonPages = () => { const o = []; for (let i = 0; i < SOON.length; i += SOON_PER) o.push(SOON.slice(i, i + SOON_PER)); return o; };

/* 組隊房間上鎖的畫面：房主的「🔒 上鎖」鈕、加入時輸入 4 個數字的視窗。
   為什麼獨立一檔：party.js 有行數上限，只留掛鉤。老師可以在教師頁「設定」整個關掉（mg_config/settings.roomLock＝false）。 */
import { roomPin, newPin } from '../core/board/room-lock.js';
import * as P from '../svc/paths.js';

/** 這間現在要不要數字；老師關掉上鎖時，已經上鎖的房間也直接能進 */
export const lockOf = (X, d) => (X.C.roomLockOn && !X.C.roomLockOn() ? '' : roomPin(d));

/** 房主等待室的上鎖鈕。上鎖時順便關掉徵召：叫了人來卻進不去會很掃興 */
export function mountRoomLock(X, el, q, id) {
  const box = el.querySelector('[data-room-lock]'), rec = el.querySelector('[data-recruit-box]');
  const recruit = () => { if (!rec) return; if (q.pin) rec.innerHTML = '<span class="px-text" style="font-size:.9em">上鎖時不能徵召，要先打開。</span>'; else if (X.mountRecruitControls) X.mountRecruitControls(rec, id); };
  if (!box || (X.C.roomLockOn && !X.C.roomLockOn())) { q.pin = ''; recruit(); return; }
  const paint = () => {
    box.innerHTML = q.pin
      ? `<button class="px-btn gold" data-lock>🔓 打開房間</button><span class="px-text">🔒 上鎖中，跟朋友說這 4 個數字：<b data-pin style="font-size:1.6em;letter-spacing:.2em;color:#ffd98a">${q.pin}</b></span>`
      : '<button class="px-btn" data-lock>🔒 上鎖</button><span class="px-text" style="font-size:.9em">上鎖後，要輸入 4 個數字才能加入。</span>';
  };
  box.onclick = async e => {
    const b = e.target.closest('[data-lock]'); if (!b || b.disabled) return;
    const pin = q.pin ? '' : newPin(); b.disabled = true;
    try { await X.C.withTimeout(X.C.fb.set(X.C.db, P.roomDoc(id), { pin, rc: false, t: Date.now() }, { merge: true }), 4000, 'nw-room-lock'); q.pin = pin; if (box.isConnected) recruit(); }
    catch (err) { console.warn('房間上鎖寫入失敗', err); X.toast('沒有成功，再按一次。', 2400); }
    if (box.isConnected) paint();
  };
  paint(); recruit();
}

/** 問 4 個數字；取消回 ''。wrong＝上一次打錯了 */
export function askPin(X, host, wrong) {
  return new Promise(done => {
    const old = document.getElementById('nw-roompin'); if (old) old.querySelector('[data-no]').click();
    const o = document.createElement('div'); o.id = 'nw-roompin';
    o.style.cssText = 'position:fixed;inset:0;z-index:90;background:rgba(5,3,15,.75);display:grid;place-items:center;padding:16px';
    o.innerHTML = `<div class="px-panel" role="dialog" aria-modal="true" aria-label="輸入房間數字" style="width:min(360px,100%);text-align:center">
      <div style="font-weight:900;font-size:1.3em;color:#ffd98a">🔒 這間房間上鎖了</div>
      <p class="px-text" style="margin:8px 0">輸入 4 個數字就能進去。不知道的話，問問房主${host ? `「${X.escHtml(host)}」` : ''}。</p>
      <input data-pinbox class="px-panel in mono" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="4 個數字" style="width:180px;font-size:2em;letter-spacing:.3em;text-align:center;color:#fff">
      <p data-pinmsg class="px-text" style="min-height:1.5em;color:#ff9a8a;margin:6px 0">${wrong ? '數字不對，問問房主。' : ''}</p>
      <div class="flex gap-2" style="justify-content:center"><button class="px-btn gold" data-yes>加入</button><button class="px-btn" data-no>不進去了</button></div></div>`;
    const box = o.querySelector('[data-pinbox]'), back = document.activeElement;
    const end = v => { o.remove(); if (back && back.isConnected && back.focus) back.focus(); done(v); };
    const go = () => { const v = box.value.normalize('NFKC').replace(/\D/g, ''); if (v.length === 4) end(v); else { o.querySelector('[data-pinmsg]').textContent = '要打 4 個數字喔。'; box.focus(); } };
    o.querySelector('[data-yes]').onclick = go; o.querySelector('[data-no]').onclick = () => end('');
    /* 村莊與委託板有自己的快捷鍵，打字時不能傳出去 */
    o.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') end(''); else if (e.key === 'Enter' && e.target === box && !e.isComposing) { e.preventDefault(); go(); } });
    document.body.appendChild(o); box.focus();
  });
}

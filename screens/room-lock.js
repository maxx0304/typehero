/* 組隊房間上鎖的畫面：房主的「🔒 上鎖」鈕、加入時輸入 4 個數字的視窗。
   為什麼獨立一檔：party.js 有行數上限，只留掛鉤。老師可以在教師頁「設定」整個關掉（mg_config/settings.roomLock＝false）。 */
import { roomPin, newPin } from '../core/board/room-lock.js';
import * as P from '../svc/paths.js';
import { openFrame } from './frame.js';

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
    let val = '', win = null;
    const go = () => {
      const box = win.el.querySelector('[data-pinbox]'), v = box.value.normalize('NFKC').replace(/\D/g, '');
      if (v.length === 4) { val = v; win.close(); } else { win.el.querySelector('[data-pinmsg]').textContent = '要打 4 個數字喔。'; box.focus(); }
    };
    /* still：村莊與委託板有自己的快捷鍵，打字時不能傳出去 */
    win = openFrame({
      id: 'nw-roompin', size: 'S', icon: '🔒', title: '這間房間上鎖了', still: true, restore: true, outside: false, focus: '[data-pinbox]',
      body: () => `<p class="nwf-note">輸入 4 個數字就能進去。不知道的話，問問房主${host ? `「${X.escHtml(host)}」` : ''}。</p>
        <input data-pinbox class="nwf-in nwf-pin" inputmode="numeric" maxlength="4" autocomplete="off" aria-label="4 個數字">
        <p data-pinmsg class="nwf-err">${wrong ? '數字不對，問問房主。' : ''}</p>`,
      onDraw: el => el.querySelector('[data-pinbox]').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) go(); }),
      main: () => ({ text: '加入', hook: 'yes', do: go }),
      onClose: () => done(val)
    });
  });
}

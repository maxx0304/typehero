/* 老師 email 登入小視窗。為什麼有這個檔：以前寫在 index.html 裡只是藏起來，學生按 F12 就看得到；現在按了齒輪（ensureAdmin）才放進頁面。 */
import { hydrateIcons } from './icons.js';
import { $ } from './ui.js';

const HTML = `<div id="admin-login-modal" class="hidden fixed inset-0 z-[96] flex items-center justify-center p-4"
     style="background:rgba(9,8,18,.88)">
  <div class="panel p-6 w-full max-w-sm">
    <h2 class="text-lg font-black mb-1 flex items-center gap-2"><span class="ico-slot" data-ico="lock" data-ico-size="17"></span>老師帳號登入</h2>
    <p class="text-xs mb-3" style="color:var(--dim)">用老師的 email 帳號登入。學生的遊戲不受影響。</p>
    <input id="al-email" type="email" autocomplete="username" placeholder="email"
           class="w-full p-3 rounded-lg bg-transparent border mb-2" style="border-color:var(--line)">
    <input id="al-pw" type="password" autocomplete="current-password" placeholder="密碼"
           class="w-full p-3 rounded-lg bg-transparent border mb-2" style="border-color:var(--line)">
    <label class="flex items-center gap-2 text-sm mb-2" style="color:var(--dim)">
      <input id="al-remember" type="checkbox"> 記住這台電腦（只在老師自己的電腦勾）
    </label>
    <div id="al-err" class="text-sm mb-2" style="color:#ff8a9c;min-height:1.3em"></div>
    <div class="flex gap-2">
      <button id="al-ok" class="flex-1 py-2 rounded-lg font-bold text-slate-900" style="background:var(--gold)">登入</button>
      <button id="al-cancel" class="flex-1 py-2 rounded-lg font-bold border" style="border-color:var(--line)">取消</button>
    </div>
  </div>
</div>`;

/** @param {() => void} onOk @param {() => void} onCancel */
export function mountAdminLogin(onOk, onCancel) {
  const old = $('admin-login-modal'); if (old) old.remove();   // 快取到舊 index.html 時裡面還有一份
  document.body.insertAdjacentHTML('beforeend', HTML);
  hydrateIcons($('admin-login-modal'));
  $('al-ok').addEventListener('click', onOk);
  $('al-cancel').addEventListener('click', onCancel);
  ['al-email', 'al-pw'].forEach(id => $(id).addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) onOk(); }));
}

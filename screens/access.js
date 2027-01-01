/* 進新世界的入口判斷與搶先體驗密語：gate()、通關密語視窗、標點挑戰通關提示。
   進場開關（nwMode）與密語雜湊由 index.html 透過 C 傳進來，這裡不存任何明文密語。 */
import { DEFAULT_CODE_HASH, sha256Hex, cleanCode } from '../nw-access.js';
import { PX } from '../art/px.js';
import { LS } from '../svc/paths.js';
import { openFrame } from './frame.js';

/** @param {import('../app/ctx.js').NwContext} X */
export function installAccess(X) {
  const { C, toast } = X;
  let access = false;

  const unlocked = () => C.bestLevel() >= C.unlockLevel;
  const HKEY = LS.nwCode;
  const effHash = () => (location.hostname === 'localhost' && window.__NW_CODE_HASH__) || C.nwCodeHash() || DEFAULT_CODE_HASH;

  async function refreshAccess() {
    let h = '';
    try { h = localStorage.getItem(HKEY) || ''; } catch (e) { h = ''; }
    access = !!h && h === effHash();
    return access;
  }

  async function redeem(raw) {
    const h = await sha256Hex(cleanCode(raw));
    if (h !== effHash()) return false;
    try { localStorage.setItem(HKEY, h); } catch (e) { /* 存不了就只有這次有效 */ }
    access = true;
    return true;
  }

  function showTicket() {
    const win = openFrame({
      id: 'nw-ticket', size: 'S', icon: '🏅', title: '標點挑戰通關！',
      body: () => `<div class="nwf-mid">${PX.badge(3, 4)}<p>標點符號挑戰全部通關，你好棒！</p><p>回到大廳，點「新世界之門」就能進去玩。</p></div>`,
      main: () => ({ text: '知道了', hook: 'x', do: () => win.close() })
    });
  }

  function gate() {
    /* 預設全開（老師 2026-12-02 決定）；教師控制台明確關閉才關。
       early 只管「搶先體驗禮物」：以前打完標點挑戰或有密語的人才拿得到，新進來的人不補發 */
    const early = !!(access || (C.punctDone && C.punctDone()));
    const mode = C.nwMode();
    if (access) return { ok: true, early };
    if (mode === 'closed') return { ok: false, closed: true, why: '新世界現在先關起來了，等老師通知！' };
    if (mode === 'epic' && !unlocked()) return { ok: false, why: `把打字練到 LV ${C.unlockLevel}（解鎖史詩）才能穿過傳送門！你目前最高 LV ${C.bestLevel()}。` };
    return { ok: true, early };
  }

  function openCodeSheet(after) {
    let win = null, busy = false;
    const submit = async () => {
      const inp = win.el.querySelector('#nw-code-in'), err = win.el.querySelector('#nw-code-err');
      if (busy) return;   // 檢查中連按不能讓 after 跑兩次
      if (!cleanCode(inp.value)) { err.textContent = '先輸入密語。'; return; }
      err.textContent = '檢查中…'; busy = true;
      const good = await redeem(inp.value);
      if (good) { win.close(); toast('歡迎搶先體驗新世界！', 2600); after && after(); }
      else { busy = false; err.textContent = '密語不對，再確認一次（要分大小寫）。'; }
    };
    win = openFrame({
      id: 'nw-codesheet', size: 'S', icon: '🔑', title: '搶先體驗', still: true, focus: '#nw-code-in',
      body: () => '<p class="nwf-note">老師有給你通關密語嗎？輸入在下面。</p><input id="nw-code-in" class="nwf-in" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="輸入通關密語"><div id="nw-code-err" class="nwf-err"></div>',
      onDraw: el => el.querySelector('#nw-code-in').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) submit(); }),
      main: () => ({ text: '確定', hook: 'ok', do: submit })
    });
  }

  Object.assign(X, { refreshAccess, showTicket, gate, openCodeSheet });
}

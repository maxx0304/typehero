/* 測試版帳號（教師測試模式，docs/TEACHER-SANDBOX.md）的唯一判斷：網址有 ?sandbox=1。
   頁面載入時決定、之後不能關（沒有 setter）。開著時：svc/fb.js 的所有寫入不碰 SDK、讀取只放白名單（svc/sandbox-gate.js），
   localStorage 換成記憶體版（關分頁或重新整理就消失），旗標改讀下面的 SANDBOX_FLAGS（config/flags.js 的 override）。 */
const on = typeof location !== 'undefined' && /(?:^|[?&])sandbox=1(?:&|$)/.test(location.search || '');
/** @returns {boolean} */
export const isSandbox = () => on;
export const SANDBOX_NAME = '測試版帳號';
export const SANDBOX_ID = 'sandbox';   // ME.docId：只當本機鍵名用，從不寫進 Firestore
export const ALL_STAGES = ['1', '2a', '2b', '3a', '3b', '3s', '5', '3', '4', '6'];
/* 測試模式的旗標預設（🧪 面板會改這個物件）；鍵名同 window.__NW_*__ */
/** @type {Record<string, any>} */
export const SANDBOX_FLAGS = { __NW_STAGES__: ALL_STAGES.slice(), __NW_LVGATE__: false, __NW_DIFFICULTY__: true, __NW_ENH__: true, __NW_REFORGE__: true, __NW_HARD_TEMPO__: true, __NW_HARD_COMBO__: true, __NW_AFFIX__: true };

/* 記憶體 localStorage：firebase: 開頭（SDK 的登入狀態）照樣讀寫真的，老師在教師頁的登入才帶得過來 */
function memStorage(real) {
  const m = new Map(), pass = k => String(k).startsWith('firebase:') && real;
  return {
    getItem: k => (pass(k) ? real.getItem(k) : (m.has(String(k)) ? m.get(String(k)) : null)),
    setItem: (k, v) => { if (pass(k)) real.setItem(k, v); else m.set(String(k), String(v)); },
    removeItem: k => { if (pass(k)) real.removeItem(k); else m.delete(String(k)); },
    clear: () => m.clear(),
    key: i => [...m.keys()][i] ?? null,
    get length() { return m.size; }
  };
}
export let memoryStorageOk = false;
if (on && typeof window !== 'undefined') {
  try {
    let real = null; try { real = window.localStorage; } catch (e) { /* 被封鎖 */ }
    Object.defineProperty(window, 'localStorage', { value: memStorage(real), configurable: true });
    memoryStorageOk = window.localStorage !== real;
  } catch (e) { memoryStorageOk = false; }
}

/* 測試版帳號的讀寫閘門（docs/TEACHER-SANDBOX.md §二）：svc/fb.js 的每個讀寫入口都先問這裡。
   測試模式關著（isSandbox() 為 false）時 svc/fb.js 完全照舊，這檔的函式一個都不會被呼叫到。
   寫：一律不碰 SDK，記一筆、回傳成功。讀：只放白名單（老師設定、活動、公告、自己的教師文件），其他回空的，
   所以不會讀到學生姓名與成績。 */
import { isSandbox } from '../config/sandbox.js';

export const on = isSandbox;
/* 可以讀的路徑：mg_config/settings、mg_events（含子文件）、mg_news、mg_admins/{uid} */
const READ_OK = /^(?:mg_config\/settings|mg_events(?:\/.*)?|mg_news(?:\/.*)?|mg_admins\/[^/]+)$/;
/** @param {string} path */
export const readOk = path => READ_OK.test(String(path || ''));

/** @type {{ op: string, path: string, t: number }[]} */
const BLOCKED = [];
/** 擋下的寫入（給 console 的 sandbox.blocked() 與測試看） */
export const blocked = () => BLOCKED.slice();
/** 不寫，記一筆，回傳成功的 Promise（呼叫端的 .then／await 照常往下走）
 * @param {string} op @param {string} path */
export function noop(op, path) {
  BLOCKED.push({ op, path: String(path || ''), t: Date.now() });
  return Promise.resolve();
}
/** 測試模式的 batch：路徑版介面同 svc/fb.js，commit 不送 */
export function batchNoop() {
  /** @type {string[]} */ const paths = [];
  const w = {
    set(/** @type {string} */ p) { paths.push(p); return w; },
    update(/** @type {string} */ p) { paths.push(p); return w; },
    delete(/** @type {string} */ p) { paths.push(p); return w; },
    commit: () => { paths.forEach(p => BLOCKED.push({ op: 'batch', path: p, t: Date.now() })); return Promise.resolve(); }
  };
  return w;
}

/* 查詢物件記住是哪個集合（onSnap 收到的是 query，不是路徑字串） */
const QPATH = new WeakMap();
/** @template T @param {T} q @param {string} colPath @returns {T} */
export function tagQuery(q, colPath) { if (q && typeof q === 'object') QPATH.set(/** @type {any} */ (q), colPath); return q; }
/** @param {any} target 路徑字串或 query */
export const pathOf = target => (typeof target === 'string' ? target : (QPATH.get(target) || ''));

/* 假快照：形狀跟 SDK 用到的部分一樣 */
/** @param {string} path */
export const emptyDoc = path => ({ exists: () => false, data: () => undefined, get: () => undefined, id: String(path || '').split('/').pop(), ref: null, metadata: {} });
export const emptyList = () => ({ docs: [], empty: true, size: 0, forEach() {}, docChanges: () => [], metadata: {} });
export const emptyCount = () => ({ data: () => ({ count: 0 }) });
/** onSnap 被擋：非同步回一次空的，回傳取消函式 */
export function emptySnap(/** @type {any} */ target, /** @type {Function} */ next) {
  const t = setTimeout(() => next(typeof target === 'string' ? emptyDoc(target) : emptyList()), 0);
  return () => clearTimeout(t);
}

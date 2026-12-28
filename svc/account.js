// 學生密碼的帳號流程（docs/SPEC-ACCOUNT.md §4～§7、§10）。為什麼獨立一檔：三個 app 的分工、建帳號的順序、
// 中途失敗的重試與本機要清哪些東西都在這裡，畫面（screens/account.js）只管顯示。密碼與答案只在記憶體裡傳給 Firebase，
// 不寫進任何文件、localStorage 或 console。
import { fb } from './fb.js';
import * as P from './paths.js';
import * as R from '../core/account/rules.js';

/* lobby：長駐匿名，登入前的查詢都走它；預設 app：遊戲本身；recover：只在建復原帳號、重設密碼時用（記憶體保存） */
/* SDK 函式由 svc/fb.js 交過來（全專案只有它能 import SDK）；測試版帳號一律擋下 */
const S = () => fb.sdk;
const guard = fn => (...a) => (S().sbOn() ? Promise.reject(new Error('sandbox: 測試版帳號不做登入')) : fn(...a));
const PORT = {
  auth: name => S().authOf(name ? S().appOf(name) : S().studentApp()),
  db: name => S().dbOf(name ? S().appOf(name) : S().studentApp()),
  /* SDK 還原登入狀態要一點時間；沒等就問 currentUser 會以為沒人登入，而多建一個匿名帳號 */
  ready: a => new Promise(res => { let off = null, done = false; off = S().onAuthStateChanged(a, u => { done = true; if (off) off(); res(u); }); if (done) off(); }),
  anon: guard(a => S().sdkAnon(a)),
  adopt: guard((a, user) => S().updateCurrentUser(a, user)),
  create: guard((a, email, pw) => S().createUserWithEmailAndPassword(a, email, pw)),
  signIn: guard((a, email, pw) => S().signInWithEmailAndPassword(a, email, pw)),
  signOut: guard(a => S().signOut(a)),
  session: a => S().setPersistence(a, S().browserSessionPersistence),
  memory: a => S().setPersistence(a, S().inMemoryPersistence),
  flushed: db => (S().sbOn() ? Promise.resolve() : S().waitForPendingWrites(db)),
  freeze: () => S().freeze()
};
const A = () => PORT;
const def = () => A().auth();
const lobby = () => A().auth('lobby');
const recover = () => A().auth('recover');
export const lobbyDb = () => A().db('lobby');
export const gameDb = () => A().db();
export const currentUser = () => def().currentUser;

const timed = (p, ms = 8000) => new Promise((res, rej) => {
  const t = setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'timeout' })), ms);
  p.then(v => { clearTimeout(t); res(v); }, e => { clearTimeout(t); rej(e); });
});
const email = h => h + R.EMAIL_DOMAIN;
const WRONG = ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-login-credentials'];
/** 只有「帳號密碼不對」才算一次打錯；斷線、限流不算 */
export const isWrong = e => WRONG.includes(e && e.code);
export const isBusy = e => !!e && e.code === 'auth/too-many-requests';

/* 現有電腦的匿名使用者存在預設 app 底下；直接讓 lobby 匿名登入會每台多建一個，所以搬過去 */
export async function bootLobby() {
  await Promise.all([A().ready(def()), A().ready(lobby())]);
  if (lobby().currentUser) return;
  const u = def().currentUser;
  if (u && u.isAnonymous) await A().adopt(lobby(), u); else await A().anon(lobby());
}
/* 沒有密碼的人玩遊戲時，預設 app 用 lobby 那一個匿名使用者（不另外建） */
export async function useAnon() {
  await A().ready(def());
  const u = def().currentUser;
  if (u && u.isAnonymous) return;
  if (u) await A().signOut(def());
  if (lobby().currentUser) await A().adopt(def(), lobby().currentUser); else await A().anon(def());
}

/** 讀不到要丟錯：呼叫端不可以把「讀取失敗」當成「沒設密碼」 */
export async function getAccount(docId) {
  const s = await timed(fb.get(lobbyDb(), P.accountDoc(docId)), 6000);
  return s.exists() ? s.data() : null;
}

export async function login(acct, pw) {
  await A().session(def());
  const c = await timed(A().signIn(def(), email(acct.h), R.normPw(pw)), 10000);
  if (c.user.uid !== acct.uid) { await A().signOut(def()); throw Object.assign(new Error('mismatch'), { code: 'auth/invalid-credential' }); }
}

/** 第一次設定。回傳的物件記得做到哪一步：設定碼打錯只重送文件，不會再建帳號（畫面要把做完的欄位鎖住） */
export function newSetup(docId) {
  let main = null, rec = null;
  return {
    get hasMain() { return !!main; },
    get hasRecover() { return !!rec; },
    async makeMain(pw) {
      if (main) return;
      const h = R.newHandle();
      await A().session(def());
      const c = await timed(A().create(def(), email(h), R.normPw(pw)), 15000);
      main = { h, uid: c.user.uid };
    },
    /** @param {{ id: string, a: string }[]} qa */
    async makeRecover(qa) {
      if (rec) return;
      const rh = R.newHandle(), sorted = R.sortQa(qa);
      const rpw = await R.recoveryPassword(sorted.map(x => x.a), rh);
      await A().memory(recover());
      const c = await timed(A().create(recover(), email(rh), rpw), 15000);
      rec = { rh, ruid: c.user.uid, qs: sorted.map(x => x.id) };
      await A().signOut(recover());
    },
    /** @returns {Promise<'ok'|'code'|'taken'>} 連線問題照樣丟錯 */
    async link(code) {
      try {
        await timed(fb.set(gameDb(), P.accountDoc(docId), { v: 1, uid: main.uid, h: main.h, ruid: rec.ruid, rh: rec.rh, qs: rec.qs, code: R.normCode(code), t: fb.serverTs() }));
        return 'ok';
      } catch (e) {
        /* 上次其實寫進去了只是逾時、或別人搶先設了：看文件現在是誰的 */
        const cur = await getAccount(docId).catch(() => null);
        if (cur) return cur.uid === main.uid ? 'ok' : 'taken';
        if (e && e.code === 'permission-denied') return 'code';
        throw e;
      }
    }
  };
}

/** 忘記密碼：三題答案→復原帳號→建新的主帳號→改歸屬文件。 */
export function newRecovery(docId, acct) {
  let main = null;
  return {
    get hasMain() { return !!main; },
    /** @param {string[]} answers 照 acct.qs 的順序 */
    async answer(answers) {
      const rpw = await R.recoveryPassword(answers, acct.rh);
      await A().memory(recover());
      await timed(A().signIn(recover(), email(acct.rh), rpw), 15000);
    },
    async reset(pw) {
      if (!main) {
        const h = R.newHandle();
        await A().session(def());
        const c = await timed(A().create(def(), email(h), R.normPw(pw)), 15000);
        main = { h, uid: c.user.uid };
      }
      await timed(fb.update(A().db('recover'), P.accountDoc(docId), { uid: main.uid, h: main.h, rt: fb.serverTs() }));
      await A().signOut(recover());
    },
    async cancel() { if (recover().currentUser) await A().signOut(recover()); }
  };
}

/* ── 登出 ── */
const WHO = 'mg_acct_who';   // sessionStorage：F5 後要知道這個分頁登入的是哪個座號，登出才清得到
export const remember = docId => { try { sessionStorage.setItem(WHO, docId); } catch (e) { /* 只是清不到本機快取 */ } };
export const remembered = () => { try { return sessionStorage.getItem(WHO) || ''; } catch (e) { return ''; } };
export const flushWrites = () => timed(A().flushed(gameDb()), 6000);
export const signOutGame = () => A().signOut(def());
/* 登出清本機前要確定雲端追得上：上次沒傳成功就 F5、或 F5 後沒進新世界就登出，記憶體裡沒有東西可補送，
   清掉就真的沒了。讀不到雲端也當作沒追上（本機沒有資料的話沒什麼好丟） */
export async function localAhead(docId) {
  const json = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const nw = json(P.LS.nwSave(docId)), hist = json(P.LS.hist(docId));
  if (!nw && !hist) return false;
  let cloud;
  try { const s = await timed(fb.get(gameDb(), P.scoreDoc(docId)), 6000); cloud = s.exists() ? s.data() : {}; }
  catch (e) { return true; }
  if (nw && (!cloud.nw || (nw.savedAt || 0) > (cloud.nw.savedAt || 0))) return true;
  if (!hist) return false;
  /* 舊世界只比「只會增加」的欄位：本機比雲端舊不算沒存到 */
  const more = k => (+hist[k] || 0) > (+cloud[k] || 0);
  return ['plays', 'totalKills', 'growthTotal', 'punctStage', 'talentCount'].some(k => more(k) && !(k === 'punctStage' && cloud.punctDone))
    || (hist.scoreVer === cloud.scoreVer && more('bestScore')) || ['tutorialDone', 'punctDone'].some(k => !!hist[k] && !cloud[k]);
}
/* 新世界本機存檔加上它的同步紀錄、分頁代號（svc/save-sync.js）：清的清、練習時不寫的不寫，要三個一起 */
const nwKeys = docId => ['', '_base', '_tab'].map(x => P.LS.nwSave(docId) + x);
export function clearLocal(docId) {
  try {
    sessionStorage.removeItem(WHO);
    if (!docId) return;
    nwKeys(docId).forEach(k => localStorage.removeItem(k));
    localStorage.removeItem(P.LS.hist(docId));
  } catch (e) { /* 沒權限就沒有本機資料可清 */ }
}
export function clearName() {
  try { const m = JSON.parse(localStorage.getItem(P.LS.me) || '{}'); m.name = ''; localStorage.setItem(P.LS.me, JSON.stringify(m)); } catch (e) { /* 同上 */ }
}

/* ── 離線練習：雲端整頁不寫、這個座號的本機存檔不動（否則離線冒用後，本人下次登入會被較新的本機檔蓋掉） ── */
export function practice(docId) {
  A().freeze();
  const banned = [...nwKeys(docId), P.LS.hist(docId), P.LS.punctLearned(docId)];
  const raw = Storage.prototype.setItem;
  Storage.prototype.setItem = function (k, v) { if (this === window.localStorage && banned.includes(String(k))) return; raw.call(this, k, v); };
}

/* ── 開放的班級（快取給離線用） ── */
export const classOpen = (list, className) => Array.isArray(list) && (list.includes('*') || list.includes(className));
export const cacheClasses = list => { try { localStorage.setItem(P.LS.acctClasses, JSON.stringify(Array.isArray(list) ? list : [])); } catch (e) { /* 不快取 */ } };
export const cachedClasses = () => { try { return JSON.parse(localStorage.getItem(P.LS.acctClasses) || '[]'); } catch (e) { return []; } };

/* ── 打錯次數與倒數（記本機、依座號） ── */
export const lockState = (kind, docId) => { try { return JSON.parse(localStorage.getItem(P.LS.acctLock(kind, docId)) || 'null') || { n: 0, until: 0 }; } catch (e) { return { n: 0, until: 0 }; } };
export function lockFail(kind, docId) {
  const st = R.afterFail(lockState(kind, docId), Date.now());
  try { localStorage.setItem(P.LS.acctLock(kind, docId), JSON.stringify(st)); } catch (e) { /* 只靠 Firebase 限流 */ }
  return st;
}
export const lockClear = (kind, docId) => { try { localStorage.removeItem(P.LS.acctLock(kind, docId)); } catch (e) { /* 同上 */ } };

/* ── 老師端（db 一律是 admin 連線）── */
export async function listAccounts(db) {
  const [a, c] = await Promise.all([fb.list(db, P.accountsCol()), fb.list(db, P.accountCodesCol())]);
  const accounts = {}, codes = {};
  a.forEach(d => { accounts[d.id] = d.data() || {}; }); c.forEach(d => { codes[d.id] = d.data() || {}; });
  return { accounts, codes };
}
/** 只補沒有帳號也沒有碼的座號。回傳 [{ id, code }] */
export async function makeCodes(db, ids) {
  const { accounts, codes } = await listAccounts(db);
  const out = ids.filter(id => !accounts[id] && !codes[id]).map(id => ({ id, code: R.newCode() }));
  await fb.commitAll(db, out.map(x => b => b.set(P.accountCodeDoc(x.id), { code: x.code, t: Date.now() })));
  return out;
}
/** 重設密碼要連設定碼一起換，舊紙條才不能拿來重搶。呼叫端把操作紀錄放進同一個 batch。 */
export async function resetAccount(db, id, extra) {
  const code = R.newCode(), b = fb.batch(db);
  b.delete(P.accountDoc(id));
  b.set(P.accountCodeDoc(id), { code, t: Date.now() });
  if (extra) extra(b);
  await b.commit();
  return code;
}
/** 學年清空：整班的歸屬文件與設定碼 */
export async function clearClassAccounts(db, ids) {
  await fb.commitAll(db, ids.flatMap(id => [b => b.delete(P.accountDoc(id)), b => b.delete(P.accountCodeDoc(id))]));
}

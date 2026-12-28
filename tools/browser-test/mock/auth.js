/* 每個 app 一個 auth。管理者登入（admin app）可用：
     window.__ADMIN_PRESIGNED = { uid, email }   一開始就已登入（測試捷徑）
     window.__MOCK_ADMIN = { email, password, uid }   signInWithEmailAndPassword 認哪一組（預設見下）
   「記住這台電腦」：persistence 是 LOCAL 時把使用者存進 localStorage，重新整理還在；SESSION 存 sessionStorage。 */
const AUTHS = {};
export const browserLocalPersistence = { type: 'LOCAL' };
export const browserSessionPersistence = { type: 'SESSION' };
export const inMemoryPersistence = { type: 'NONE' };
const KEY = 'mock_admin_user';
function restore() {
  try { const s = sessionStorage.getItem(KEY) || localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; }
}
/* 學生密碼（window.__MOCK_ACCOUNTS，docs/SPEC-ACCOUNT.md）：每個 app 各有自己的使用者，會建多個帳號。沒開這個開關時行為跟原本一樣。
   帳號表放 localStorage 'mock_accts'、匿名帳號累計 'mock_anon_n'；使用者依 persistence 放 localStorage／sessionStorage／只在記憶體 */
const multi = a => !!window.__MOCK_ACCOUNTS && a.name !== 'admin';
const userKey = name => 'mock_user_' + name;
const readUser = name => { try { return JSON.parse(sessionStorage.getItem(userKey(name)) || localStorage.getItem(userKey(name)) || 'null'); } catch (e) { return null; } };
function keep(a) {
  sessionStorage.removeItem(userKey(a.name)); localStorage.removeItem(userKey(a.name));
  if (a.currentUser && a.persistence.type !== 'NONE') (a.persistence.type === 'SESSION' ? sessionStorage : localStorage).setItem(userKey(a.name), JSON.stringify(a.currentUser));
}
const fail = code => { const e = new Error(code); e.code = code; throw e; };
const accts = () => JSON.parse(localStorage.getItem('mock_accts') || '{}');
const nextId = k => { const n = 1 + Number(localStorage.getItem(k) || 0); localStorage.setItem(k, String(n)); return n; };
export function getAuth(app) {
  const name = (app && app.name) || '[DEFAULT]';
  if (!AUTHS[name]) {
    const a = AUTHS[name] = { app, name, currentUser: name === 'admin' ? (restore() || window.__ADMIN_PRESIGNED || null) : null, subs: [], persistence: browserLocalPersistence };
    if (multi(a)) { a.currentUser = readUser(name); if (sessionStorage.getItem(userKey(name))) a.persistence = browserSessionPersistence; }
  }
  return AUTHS[name];
}
window.__AUTH_USER = name => (AUTHS[name] && AUTHS[name].currentUser) || null;
export async function updateCurrentUser(a, user) { a.currentUser = user ? { ...user } : null; keep(a); emit(a); }
export async function createUserWithEmailAndPassword(a, email, password) {
  if (window.__MOCK_CREATE_FAIL) fail(window.__MOCK_CREATE_FAIL);
  if (window.__SIGNUP_BUSY !== undefined && window.__SIGNUP_BUSY-- <= 0) fail('auth/too-many-requests');   // 註冊額度只剩幾個
  const db = accts();
  if (db[email]) fail('auth/email-already-in-use');
  if (password.length < 6) fail('auth/weak-password');
  db[email] = { uid: 'pw' + nextId('mock_pw_n'), password }; localStorage.setItem('mock_accts', JSON.stringify(db));
  a.currentUser = { uid: db[email].uid, email, isAnonymous: false }; keep(a); emit(a); return { user: a.currentUser };
}
const emit = a => a.subs.forEach(f => f(a.currentUser));
export async function signInAnonymously(a) {
  if (window.__ANON_BUSY) fail('auth/too-many-requests');   // 註冊額度也算匿名帳號
  if (!multi(a)) { a.currentUser = { uid: 'u1', isAnonymous: true }; emit(a); return { user: a.currentUser }; }
  if (!(a.currentUser && a.currentUser.isAnonymous)) { a.currentUser = { uid: 'anon' + nextId('mock_anon_n'), isAnonymous: true }; keep(a); emit(a); }
  return { user: a.currentUser };
}
export function onAuthStateChanged(a, cb) {
  a.subs.push(cb);
  setTimeout(() => cb(a.currentUser || (a.name === 'admin' || multi(a) ? null : { uid: 'u1', isAnonymous: true })), 10);
  return () => { a.subs = a.subs.filter(f => f !== cb); };
}
export async function setPersistence(a, p) { a.persistence = p; window.__LAST_PERSISTENCE = p.type; if (multi(a)) keep(a); }
export async function signInWithEmailAndPassword(a, email, password) {
  if (multi(a)) {
    const u = accts()[email];
    if (window.__MOCK_TOO_MANY) fail('auth/too-many-requests');
    if (!u || u.password !== password) fail('auth/invalid-credential');
    a.currentUser = { uid: u.uid, email, isAnonymous: false }; keep(a); emit(a); return { user: a.currentUser };
  }
  const ok = Object.assign({ email: 'teacher@example.test', password: 'pw-ok', uid: 'T1' }, window.__MOCK_ADMIN || {});
  if (email !== ok.email || password !== ok.password) { const e = new Error('invalid'); e.code = 'auth/invalid-credential'; throw e; }
  a.currentUser = { uid: ok.uid, email, isAnonymous: false };
  const s = JSON.stringify(a.currentUser);
  try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); (a.persistence.type === 'LOCAL' ? localStorage : sessionStorage).setItem(KEY, s); } catch (e) { /* 無痕視窗 */ }
  window.__ADMIN_SIGNINS = (window.__ADMIN_SIGNINS || 0) + 1;
  emit(a); return { user: a.currentUser };
}
export async function signOut(a) {
  a.currentUser = null;
  if (multi(a)) { keep(a); emit(a); return; }
  try { sessionStorage.removeItem(KEY); localStorage.removeItem(KEY); } catch (e) { /* 無痕視窗 */ }
  emit(a);
}
/* fs.js 判斷老師身分要看 admin app 現在登入的是誰 */
window.__AUTHS_ADMIN = () => (AUTHS.admin && AUTHS.admin.currentUser) || null;

/* node 單元測試用：把 svc/fb.js 的三個 gstatic Firebase 網址換成「只記錄呼叫」的假 SDK（tools/unit/sandbox.test.mjs）。
   每個 SDK 函式被呼叫就 push 名字到 globalThis.__SDK，測試用它證明「測試模式下寫入沒有打到 SDK」。 */
const NAMES = ['initializeApp', 'getAuth', 'signInAnonymously', 'onAuthStateChanged', 'signInWithEmailAndPassword', 'signOut', 'setPersistence',
  'createUserWithEmailAndPassword', 'updateCurrentUser', 'waitForPendingWrites', 'getFirestore', 'doc', 'collection', 'setDoc', 'getDoc', 'getDocs', 'updateDoc', 'deleteDoc', 'onSnapshot', 'query', 'orderBy', 'where',
  'serverTimestamp', 'increment', 'arrayUnion', 'arrayRemove', 'deleteField', 'documentId', 'limit', 'getCountFromServer', 'writeBatch'];
const SRC = `const rec = n => (globalThis.__SDK = globalThis.__SDK || []).push(n);
const snap = { exists: () => true, data: () => ({ real: 1 }) };
const batchObj = () => ({ set() { rec('batch.set'); }, update() { rec('batch.update'); }, delete() { rec('batch.delete'); }, commit: async () => rec('batch.commit') });
const ret = { getDoc: () => Promise.resolve(snap), getDocs: () => Promise.resolve({ docs: [{ id: 'real' }], size: 1 }), getCountFromServer: () => Promise.resolve({ data: () => ({ count: 7 }) }),
  setDoc: () => Promise.resolve(), updateDoc: () => Promise.resolve(), deleteDoc: () => Promise.resolve(), writeBatch: batchObj, onSnapshot: () => () => {},
  signInAnonymously: () => Promise.resolve({ user: { uid: 'anon' } }), query: () => ({ q: 1 }), doc: (db, p) => ({ p }), collection: (db, p) => ({ p }) };
` + NAMES.map(n => `export const ${n} = (...a) => { rec('${n}'); return ret['${n}'] ? ret['${n}'](...a) : {}; };`).join('\n') +
  `\nexport const browserLocalPersistence = {}; export const browserSessionPersistence = {}; export const inMemoryPersistence = {};`;
export async function resolve(spec, ctx, next) {
  if (spec.startsWith('https://www.gstatic.com/firebasejs/')) return { url: 'data:text/javascript,' + encodeURIComponent(SRC), shortCircuit: true };
  return next(spec, ctx);
}

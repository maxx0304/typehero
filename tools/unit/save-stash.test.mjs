/* 信箱收件匣 nw.stash 跨電腦（品管情境 f）：本機那份贏了，也不能把它沒看過的信箱蓋掉。假 Firestore 沿用 save.test.mjs 的。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSave, withDeletes, keyTree, deletedPaths } from '../../svc/save.js';
import { normalizeNw } from '../../core/save/normalize.js';

const DEL = { __del: true };
const clone = v => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const isPlain = v => v && typeof v === 'object' && !Array.isArray(v) && !v.__del;
function merge(a, b) {
  for (const k of Object.keys(b)) {
    if (b[k] && b[k].__del) delete a[k];
    else a[k] = isPlain(b[k]) && isPlain(a[k]) ? merge(a[k], b[k]) : (isPlain(b[k]) ? merge({}, b[k]) : b[k]);
  }
  return a;
}
/* 假 Firestore：記錄每次 set 的原始 data（含 deleteField 哨兵），方便檢查「送了什麼」 */
function fakeFb(store = {}, o = {}) {
  const writes = [];
  return {
    store, writes,
    deleteField: () => DEL,
    async get(db, path) { if (o.failGet) throw new Error('offline'); return { exists: () => path in store, data: () => clone(store[path]) }; },
    async set(db, path, data, opt) {
      if (o.failSet) throw new Error('offline');
      writes.push({ path, data, opt });
      store[path] = opt && opt.merge ? merge(store[path] || {}, clone(data)) : clone(data);
    }
  };
}
const ME = { docId: '五年級3班_5號', className: '五年級3班', seat: 5, name: '小明' };
const DOC = 'mg_scores/' + ME.docId, LKEY = 'mg_nw_' + ME.docId;
function mk(fb, o = {}) {
  const ls = o.ls || {};
  const timers = [];
  const sv = createSave({
    fb, db: {}, me: () => ME, online: () => o.online !== false, withTimeout: p => p,
    storage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v; } },
    normalize: normalizeNw, delKeys: () => o.delKeys !== false, now: () => (o.t = (o.t || 100) + 1),
    setTimer: fn => { timers.push(fn); return timers.length; }, clearTimer: h => { if (h) timers[h - 1] = null; }, warn: () => {}
  });
  return { sv, ls, timers, fire: () => timers.splice(0).forEach(f => f && f()) };
}
const cloudDoc = nw => ({ className: ME.className, seat: 5, name: ME.name, nw });
const settle = () => new Promise(r => setTimeout(r, 0));

const item = id => ({ id, k: 'coo_hat', c: 'green', p: 0, t: 1, lv: 3, r: 5 });
const base = (extra = {}) => ({ v: 1, savedAt: 10, gearV: 1, gear: [item('g1')], ...extra });
const THREE = ['s1', 's2', 's3'].map(item);
const ids = l => (l || []).map(g => g.id).sort();
/* A 開著（沒有信箱欄位）→ B 寫進 3 件 → A 存不上雲端又玩一場 → A 重整 */
async function scenarioF(addOffline) {
  const store = { [DOC]: cloudDoc(base()) }, ls = {}, off = {};
  const A = mk(fakeFb(store, off), { ls }); const nw = await A.sv.load();
  store[DOC].nw.stash = THREE; store[DOC].nw.savedAt = 50;
  off.failSet = true; off.failGet = true; A.sv.nw().hunts = 9; if (addOffline) nw.stash = [item('a1')];
  await A.sv.saveNow(); await settle();
  off.failSet = off.failGet = false;
  const again = mk(fakeFb(store), { ls, t: 1000 }); const got = await again.sv.load(); await settle();
  return { store, again, got };
}

test('刪鍵比對永遠不刪 stash', () => {
  const tree = keyTree({ stash: [], a: 1 });
  assert.deepEqual(withDeletes({}, tree, () => DEL), { a: DEL });
  assert.deepEqual(deletedPaths({}, tree), ['a']);
});
test('f：本機較新且沒有信箱欄位，重整後雲端那 3 件還在；之後再滿一次也還在', async () => {
  const { store, again, got } = await scenarioF(false);
  assert.equal(got.hunts, 9);
  assert.deepEqual(ids(got.stash), ['s1', 's2', 's3']); assert.deepEqual(ids(store[DOC].nw.stash), ['s1', 's2', 's3']);
  got.stash.push(item('n1')); await again.sv.saveNow(); await settle();
  assert.deepEqual(ids(store[DOC].nw.stash), ['n1', 's1', 's2', 's3']);
});
test('f 的變形：離線那場背包就滿了（本機自己建了信箱），兩邊的都留著', async () => {
  const { store, got } = await scenarioF(true);
  assert.deepEqual(ids(got.stash), ['a1', 's1', 's2', 's3']); assert.deepEqual(ids(store[DOC].nw.stash), ['a1', 's1', 's2', 's3']);
});
test('沒重整、直接恢復連線（resume）：一樣不蓋掉', async () => {
  const store = { [DOC]: cloudDoc(base()) }, off = {}, A = mk(fakeFb(store, off), {}); const nw = await A.sv.load();
  store[DOC].nw.stash = THREE; store[DOC].nw.savedAt = 50;
  off.failSet = off.failGet = true; await A.sv.saveNow(); await settle(); off.failSet = off.failGet = false;
  nw.stash = [item('a1')]; await A.sv.saveNow(); await settle();
  assert.deepEqual(ids(store[DOC].nw.stash), ['a1', 's1', 's2', 's3']);
});
test('背包已經有的不會再從雲端信箱帶回來', async () => {
  const store = { [DOC]: cloudDoc(base({ stash: THREE })) };
  const ls = { [LKEY]: JSON.stringify(base({ savedAt: 99, gear: [item('g1'), item('s2')] })) };
  const got = await mk(fakeFb(store), { ls }).sv.load();
  assert.deepEqual(ids(got.stash), ['s1', 's3']);
});
test('領完（stash 是 []）再重整：不會跑回來', async () => {
  const store = { [DOC]: cloudDoc(base({ stash: THREE })) }, ls = {}, off = {};
  const A = mk(fakeFb(store, off), { ls }); const nw = await A.sv.load();
  off.failSet = off.failGet = true; nw.gear.push(...nw.stash); nw.stash = []; await A.sv.saveNow(); await settle();
  off.failSet = off.failGet = false;
  const got = await mk(fakeFb(store), { ls, t: 1000 }).sv.load(); await settle();
  assert.deepEqual(got.stash, []); assert.deepEqual(store[DOC].nw.stash, []); assert.equal(got.gear.length, 4);
});
test('沒滿過的人：存檔不會多出 stash 欄位', async () => {
  const store = { [DOC]: cloudDoc(base()) }, ls = { [LKEY]: JSON.stringify(base({ savedAt: 99 })) };
  const A = mk(fakeFb(store), { ls }); const got = await A.sv.load(); await A.sv.saveNow(); await settle();
  assert.equal('stash' in got, false); assert.equal('stash' in store[DOC].nw, false);
});

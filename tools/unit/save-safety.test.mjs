/* 為什麼有這個檔：健檢 H1／M2／M4／H4(a) 的回歸測試。每一條都是「舊版會弄丟學生進度」的重現步驟，
   用兩三個 createSave 當成兩台電腦／兩個分頁，共用同一份假雲端。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSave } from '../../svc/save.js';
import { normalizeNw } from '../../core/save/normalize.js';

const clone = v => JSON.parse(JSON.stringify(v));
const ME = { docId: '五年級3班_5號', className: '五年級3班', seat: 5, name: '小明' };
const DOC = 'mg_scores/' + ME.docId, LKEY = 'mg_nw_' + ME.docId;
const DAY = 86400000, T = 1800000000000;
const tick = () => new Promise(r => setImmediate(r));

/* 假雲端：mode 控制讀寫怎麼壞 */
function cloud(nw) {
  const c = { doc: nw ? { nw: clone(nw) } : null, writes: 0, mode: {}, queued: [] };
  c.fb = {
    deleteField: () => null,
    async get() {
      if (c.mode.failGet) throw new Error('unavailable');
      const d = c.mode.fromCache ? (c.mode.cacheDoc || null) : c.doc;
      return { exists: () => !!d, data: () => clone(d), metadata: { fromCache: !!c.mode.fromCache, hasPendingWrites: c.queued.length > 0 } };
    },
    set(db, path, data) {
      c.writes++;
      const apply = () => { c.doc = { ...c.doc, ...clone(data) }; };
      if (c.mode.failSet) return Promise.reject(Object.assign(new Error('unavailable'), { code: 'unavailable' }));
      if (c.mode.hold) return new Promise(res => c.queued.push(() => { apply(); res(); }));   // SDK 排隊，連上才送
      apply(); return Promise.resolve();
    }
  };
  return c;
}
/* 一台電腦（ls）上的一個分頁 */
function tab(c, ls = {}, o = {}) {
  const env = { timers: [], online: true, offset: o.offset || 0, stale: 0, states: [], ls };
  env.sv = createSave({
    fb: c.fb, db: {}, me: () => env.me || ME, online: () => env.online,
    withTimeout: (p, ms, tag) => (c.mode.hold && tag === 'nw-save') ? Promise.reject(new Error(tag)) : p,
    storage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); } },
    normalize: normalizeNw, delKeys: () => true,
    now: () => T + (env.t = (env.t || 0) + 1000) + env.offset + (o.skew || 0), skew: () => o.skew || 0,
    setTimer: fn => env.timers.push(fn), clearTimer: h => { if (h) env.timers[h - 1] = null; }, warn: () => {},
    onStale: () => env.stale++, onState: ok => env.states.push(ok)
  });
  env.fire = async () => { const run = env.timers.slice(); env.timers.fill(null); run.forEach(f => f && f()); for (let i = 0; i < 6; i++) await tick(); };
  return env;
}
const full = { savedAt: T - DAY, coins: 500000, hunts: 26 };

for (const [name, local] of [['空白本機', null], ['舊本機', { savedAt: T - 2 * DAY, coins: 100 }]]) {
  test(`H1 ${name}：雲端讀失敗 → 存檔 → 之後雲端正常，雲端進度還在`, async () => {
    const c = cloud(full), ls = local ? { [LKEY]: JSON.stringify(local) } : {};
    c.mode.failGet = true;
    const A = tab(c, ls);
    const nw = await A.sv.load(); nw.coins += 40; A.sv.save(); await A.fire(); await A.sv.saveNow();
    assert.equal(A.sv.verified(), false);
    assert.equal(c.writes, 0, '雲端不能寫');
    assert.equal(ls[LKEY], local ? JSON.stringify(local) : undefined, '本機不能蓋');
    c.mode.failGet = false;
    const B = tab(c, ls);
    assert.equal((await B.sv.load()).coins, 500000);
    B.sv.save(); await B.fire();
    assert.equal(c.doc.nw.coins, 500000);
  });
}

test('H1：斷線時快取回一份沒有 nw 的文件，不能當成全新學生', async () => {
  const c = cloud(full); c.mode.fromCache = true; c.mode.cacheDoc = { hunts: 1 };
  const A = tab(c); await A.sv.load();
  assert.equal(A.sv.verified(), false);
  await A.sv.saveNow();
  assert.equal(c.writes, 0);
});

test('H1：雲端確定沒有文件的新學生照常寫', async () => {
  const c = cloud(null), A = tab(c);
  await A.sv.load();
  assert.equal(A.sv.verified(), true);
  await A.sv.saveNow();
  assert.equal(c.writes, 1);
});

test('H1：換學生後，前一位的延遲寫入不會寫進新文件', async () => {
  const c = cloud(full), A = tab(c);
  await A.sv.load(); A.sv.save();
  A.me = { docId: '五年級3班_6號', className: '五年級3班', seat: 6, name: '小華' };
  await A.fire(); await A.sv.saveNow();
  assert.equal(c.writes, 0);
});

for (const [name, synced] of [['新版寫的本機', true], ['舊版寫的本機（沒有同步紀錄）', false]]) {
  test(`M2 ${name}：時鐘快一天的電腦隔兩天重開，不蓋掉別台後來存的進度`, async () => {
    const c = cloud(full), pc1 = {};
    if (synced) {
      const A = tab(c, pc1, { offset: DAY, skew: -DAY }), nw = await A.sv.load(); nw.coins = 100; await A.sv.saveNow();
    } else {   // 舊版：savedAt 直接用自己的時鐘（快一天），寫完雲端本機一樣
      const old = { savedAt: T + DAY, coins: 100 };
      pc1[LKEY] = JSON.stringify(old); c.doc = { nw: clone(old) };
    }
    const B = tab(c, {}), nw = await B.sv.load(); nw.coins = 900; await B.sv.saveNow();
    const A2 = tab(c, pc1, { offset: 3 * DAY, skew: -DAY });   // 兩天後，時鐘還是快一天
    assert.equal((await A2.sv.load()).coins, 900);
    A2.sv.save(); await A2.fire();
    assert.equal(c.doc.nw.coins, 900);
  });
}

test('M4：離線時的改動，回線後自動補寫一次', async () => {
  const c = cloud(full), A = tab(c), nw = await A.sv.load();
  A.online = false; nw.coins = 7; A.sv.save(); await A.fire();
  assert.equal(c.writes, 0);
  assert.deepEqual(A.states, [false], '要讓學生知道還沒存到');
  A.online = true; await A.sv.flush();
  assert.equal(c.doc.nw.coins, 7); assert.equal(c.writes, 1);
  assert.deepEqual(A.states, [false, true]);
  await A.sv.flush(); assert.equal(c.writes, 1, '沒有新改動就不寫');
});

test('M4：沒送到就關頁，下次載入補寫', async () => {
  const c = cloud(full), ls = {}, A = tab(c, ls), nw = await A.sv.load();
  c.mode.failSet = true; nw.coins = 7; await A.sv.saveNow();
  c.mode.failSet = false; c.writes = 0;
  const B = tab(c, ls);
  assert.equal((await B.sv.load()).coins, 7);
  for (let i = 0; i < 6; i++) await tick();
  assert.equal(c.doc.nw.coins, 7); assert.equal(c.writes, 1);
});

test('M4：逾時但 SDK 還排著隊，不重送', async () => {
  const c = cloud(full), A = tab(c), nw = await A.sv.load();
  c.mode.hold = true; nw.coins = 7;
  assert.equal((await A.sv.saveNow()).ok, false);
  await A.sv.flush();
  assert.equal(c.writes, 1, '同一份內容還在路上');
  c.queued.splice(0).forEach(f => f()); c.mode.hold = false;
  await tick(); await A.fire(); await A.sv.flush();
  assert.equal(c.writes, 1);
  assert.equal(c.doc.nw.coins, 7);
});

test('M4：斷線期間別台存了更新的，回線不蓋掉', async () => {
  const c = cloud(full), A = tab(c), nw = await A.sv.load();
  A.online = false; nw.coins = 7; A.sv.save(); await A.fire();
  const B = tab(c, {}, { offset: DAY }), nb = await B.sv.load(); nb.coins = 900; await B.sv.saveNow();
  c.writes = 0; A.online = true; await A.sv.flush();
  assert.equal(c.writes, 0); assert.equal(c.doc.nw.coins, 900);
  assert.equal(A.sv.nw().coins, 900); assert.equal(A.stale, 1);
});

test('H4：同一台電腦兩個分頁，舊分頁停止寫入；接手後拿到新資料', async () => {
  const c = cloud(full), ls = {};
  const A = tab(c, ls), a = await A.sv.load();
  const B = tab(c, ls, { offset: 5000 }), b = await B.sv.load();
  b.coins += 500; await B.sv.saveNow(); const saved = ls[LKEY]; c.writes = 0;
  assert.equal(A.sv.owns(), false);
  a.coins = 100; A.sv.save(); await A.fire(); await A.sv.saveNow();
  assert.equal(c.writes, 0); assert.equal(ls[LKEY], saved);
  assert.equal((await A.sv.load()).coins, 500500);
  assert.equal(A.sv.owns(), true); assert.equal(B.sv.owns(), false);
});

test('H4：舊分頁還在等的 800ms 寫入，被接手後到時也不寫', async () => {
  const c = cloud(full), ls = {}, A = tab(c, ls), a = await A.sv.load();
  a.coins = 100; A.sv.save();
  const B = tab(c, ls, { offset: 5000 });
  const b = await B.sv.load();
  assert.equal(b.coins, 100, '新分頁拿得到舊分頁剛存在本機的');
  for (let i = 0; i < 6; i++) await tick();
  c.writes = 0; await A.fire();
  assert.equal(c.writes, 0);
});

test('重新進村時沒讀到：之後寫入前先看雲端，別台存了更新的不蓋', async () => {
  const c = cloud(full), A = tab(c);
  await A.sv.load();
  const B = tab(c, {}, { offset: DAY }), nb = await B.sv.load(); nb.coins = 900; await B.sv.saveNow();
  c.mode.failGet = true; const a = await A.sv.load(); c.mode.failGet = false;
  c.writes = 0; a.coins = 7; await A.sv.saveNow();
  assert.equal(c.doc.nw.coins, 900);
});

test('舊請求晚到，不能當成新的那版也存好了', async () => {
  const c = cloud(full), A = tab(c), nw = await A.sv.load();
  c.mode.hold = true; nw.coins = 1; await A.sv.saveNow();
  c.mode.hold = false; c.mode.failSet = true; nw.coins = 2; await A.sv.saveNow();
  c.queued.splice(0).forEach(f => f()); await tick(); await tick();
  assert.deepEqual(A.states, [false], '還有沒送到的，不能說存好了');
  c.mode.failSet = false; await A.sv.flush(); await tick();
  assert.equal(c.doc.nw.coins, 2);
});

test('進村重試：每一次都重新算時差；斷網時 navigator 說離線就不排進 SDK', async () => {
  const { loadVerified, saveHooks } = await import('../../app/save-notice.js');
  globalThis.document = { getElementById: () => null };
  const real = globalThis.setTimeout; globalThis.setTimeout = f => real(f, 0);
  let n = 0, clocks = 0;
  const X = { C: { online: () => true } };
  try {
    await loadVerified(X, { load: async () => ({ n: ++n }), verified: () => n >= 3 }, async () => { clocks++; });
  } finally { globalThis.setTimeout = real; delete globalThis.document; }
  assert.equal(clocks, 3); assert.equal(X.nw.n, 3);
  const was = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { onLine: false }, configurable: true });
  try { assert.equal(saveHooks(X, () => 0).online(), false); } finally { Object.defineProperty(globalThis, 'navigator', was); }
});

/* ── 驗收退回的 F1～F7（scratchpad qa-save）：每一條先寫成會失敗的測試 ── */
const YOU = { docId: '五年級3班_6號', className: '五年級3班', seat: 6, name: '小華' };
const later = () => { let res; const p = new Promise(r => { res = r; }); return { p, res }; };
/* 讓下一次讀取掛住，之後手動放行 */
function holdNextGet(c) {
  const gate = later(), real = c.fb.get;
  c.fb.get = async (...a) => { c.fb.get = real; const s = await real(...a); await gate.p; return s; };
  return gate.res;
}

test('F1：讀檔還沒回就被另一個分頁接手，回來不蓋本機、不寫雲端', async () => {
  const c = cloud(full), ls = {}, A = tab(c, ls), release = holdNextGet(c);
  const slow = A.sv.load();
  const B = tab(c, ls, { offset: 5000 }), b = await B.sv.load(); b.coins += 140; await B.sv.saveNow();
  const saved = ls[LKEY]; release(); await slow; c.writes = 0;
  assert.equal(A.sv.owns(), false);
  assert.equal(ls[LKEY], saved, '舊分頁不可以把本機蓋回舊的');
  await A.sv.saveNow(); assert.equal(c.writes, 0);
});

test('F2：補寫的讀取還掛著就換學生（含換回來），不把前一位的資料寫進下一位', async () => {
  for (const back of [false, true]) {
    const docs = { [DOC]: { nw: { savedAt: T + 3 * DAY, coins: 111 } } }, mine = { nw: { savedAt: T - DAY, coins: 222 } };
    docs['mg_scores/' + YOU.docId] = mine;
    const c = cloud(null); let hold = null;
    c.fb.get = async (_, p) => { const snapDoc = clone(docs[p]); const h = hold; hold = null; if (h) await h.p; return { exists: () => !!snapDoc, data: () => snapDoc, metadata: {} }; };
    c.fb.set = (_, p, d) => { if (c.mode.failSet) return Promise.reject(new Error('unavailable')); docs[p] = { ...docs[p], ...clone(d) }; return Promise.resolve(); };
    const ls = {}, A = tab(c, ls); const nw = await A.sv.load();
    c.mode.failSet = true; nw.coins = 112; await A.sv.saveNow(); c.mode.failSet = false;
    docs[DOC] = { nw: { savedAt: T + 9 * DAY, coins: 115 } };
    hold = later(); const h = hold, resume = A.sv.flush();
    A.me = YOU; await A.sv.load();
    if (back) { A.me = ME; docs[DOC] = { nw: { savedAt: T + 9 * DAY, coins: 115 } }; await A.sv.load(); A.sv.nw().coins = 333; }
    h.res(); await resume;
    if (back) { assert.equal(A.sv.nw().coins, 333, 'A→B→A：舊的回覆不能蓋掉新讀的'); continue; }
    assert.equal(A.sv.nw().coins, 222);
    assert.equal(JSON.parse(ls['mg_nw_' + YOU.docId] || '{"coins":222}').coins, 222);
    A.sv.save(); await A.fire();
    assert.equal(docs['mg_scores/' + YOU.docId].nw.coins, 222);
  }
});

test('F2：換學生後，readCloud／load 的舊回覆作廢', async () => {
  const c = cloud(full), A = tab(c); await A.sv.load();
  let release = holdNextGet(c); const read = A.sv.readCloud(100, 'x'); A.me = YOU; release();
  await assert.rejects(read);
  A.me = ME; release = holdNextGet(c); const slow = A.sv.load(); A.me = YOU; release();
  await assert.rejects(slow);
});

test('F3：舊版本機＋電腦快一天＋有沒送到的進度，升級不丟', async () => {
  const c = cloud({ savedAt: T - 3600000, coins: 500 }), ls = { [LKEY]: JSON.stringify({ savedAt: T + DAY - 60000, coins: 900 }) };
  const A = tab(c, ls, { offset: DAY, skew: -DAY });
  assert.equal((await A.sv.load()).coins, 900);
});

test('F4：重試讀取不搶回分頁寫入權', async () => {
  const c = cloud(full), ls = {}, A = tab(c, ls);
  c.mode.failGet = true; await A.sv.load(); c.mode.failGet = false;
  const B = tab(c, ls); await B.sv.load();
  await A.sv.load(undefined, true);
  assert.equal(B.sv.owns(), true); assert.equal(A.sv.owns(), false);
});

test('F6：讀到的文件還有沒送出的寫入，不記成已確認', async () => {
  const c = cloud(full), ls = {}, A = tab(c, ls), nw = await A.sv.load();
  c.mode.hold = true; nw.coins = 2; await A.sv.saveNow();
  const server = clone(c.doc); c.doc = { nw: JSON.parse(ls[LKEY]) };   // SDK 把自己排隊中的寫入套進快照
  await A.sv.load(); c.mode.hold = false; c.queued.length = 0; c.doc = server;   // 關頁，寫入沒送到
  const B = tab(c, ls);
  assert.equal((await B.sv.load()).coins, 2);
});

test('F7：已上線的舊版 store.js（有 extra、沒有狀態回呼、load() 不帶參數）讀不到時丟錯，不回傳像新學生的空白進度', async () => {
  const c = cloud(full); c.mode.failGet = true;
  const sv = createSave({ fb: c.fb, db: {}, me: () => ME, online: () => true, withTimeout: p => p, storage: { getItem: () => null, setItem() {} }, normalize: normalizeNw, delKeys: () => true, extra: () => ({}), warn() {} });
  await assert.rejects(sv.load());
});

test('F5：進村重試間隔越拉越長、時差拿到後不再重算；被接手就停', async () => {
  const { loadVerified } = await import('../../app/save-notice.js');
  globalThis.document = { getElementById: () => null };
  const real = globalThis.setTimeout, waits = []; globalThis.setTimeout = (f, ms) => { waits.push(ms); return real(f, 0); };
  let n = 0, clocks = 0; const X = { C: { online: () => true } };
  try {
    await loadVerified(X, { load: async () => ++n, verified: () => n >= 8, owns: () => true }, async () => { clocks++; return true; });
    assert.equal(clocks, 1);
    assert.equal(waits.length, 7);
    assert.ok(waits[3] > waits[0] * 3 && waits.every(w => w <= 75000), waits.join());
    n = 0;
    await assert.rejects(loadVerified(X, { load: async () => ++n, verified: () => false, owns: () => n < 2 }, async () => true));
    assert.equal(n, 2);
  } finally { globalThis.setTimeout = real; delete globalThis.document; }
});

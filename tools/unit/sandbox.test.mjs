/* 測試版帳號（docs/TEACHER-SANDBOX.md）：測試模式下 svc/fb.js 的每個寫入函式都不打 SDK、讀取只放白名單、旗標預設全開、
   存檔層（svc/save.js）推雲端也被擋，所以測試帳號不可能出現在 mg_scores／榜單。SDK 用 _sdk-stub-loader.mjs 的假的（只記錄呼叫）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./_sdk-stub-loader.mjs', import.meta.url);
/** @type {any} */ (globalThis).location = { search: '?sandbox=1', hostname: 'example.test' };   // 任何部署都一樣：只看網址
const F = await import('../../svc/fb.js');
const SB = await import('../../svc/sandbox-gate.js');
const P = await import('../../svc/paths.js');
const sdk = () => /** @type {string[]} */ ((/** @type {any} */ (globalThis)).__SDK || []);
const WRITE_SDK = ['setDoc', 'updateDoc', 'deleteDoc', 'writeBatch', 'batch.set', 'batch.update', 'batch.delete', 'batch.commit', 'signInAnonymously'];
const wrote = () => sdk().filter(n => WRITE_SDK.includes(n));
const db = {};

test('網址帶 sandbox=1 就是測試模式', () => { assert.equal(SB.on(), true); });

test('每個集合、每個寫入函式都不打 SDK', async () => {
  const before = SB.blocked().length;
  for (const c of P.COLLECTIONS) {
    const p = c + '/x';
    await F.set(db, p, { a: 1 }); await F.set(db, p, { a: 1 }, { merge: true }); await F.update(db, p, { a: 1 }); await F.del(db, p);
    await F.fb.set(db, p, { a: 1 }, { merge: true }); await F.fb.update(db, p, { a: 1 }); await F.fb.del(db, p);
    await F.batch(db).set(p, { a: 1 }).update(p, { a: 1 }).delete(p).commit();
    await F.fb.batch(db).set(p, { a: 1 }).commit();
    await F.commitAll(db, [b => b.set(p, { a: 1 }), b => b.delete(p)]);
    await F.fb.commitAll(db, [b => b.update(p, { a: 1 })]);
  }
  assert.deepEqual(wrote(), [], '沒有任何寫入打到 SDK');
  assert.equal(SB.blocked().length - before, P.COLLECTIONS.length * 14, '每一筆都記在 blocked()');
  await assert.rejects(F.signInAnonymously({}), /sandbox/, '不做匿名登入（不建 Firebase 帳號）');
  assert.deepEqual(wrote(), []);
});

test('讀取：學生資料回空的、白名單照讀', async () => {
  const n0 = sdk().length;
  for (const p of [P.scoreDoc('5年3班_5'), P.nwRun('r'), P.mail('m'), P.bugboard('b'), P.giftCodesDoc(), P.classSizesDoc(), P.roundDoc(), P.clockDoc('x'), P.nwBoard('5')]) {
    const s = await F.get(db, p); assert.equal(s.exists(), false, p);
  }
  for (const c of [P.scoresCol(), P.nwRunsCol(), P.nwBoardCol(), P.bugboardCol(), P.mailCol()]) {
    assert.equal((await F.list(db, c)).size, 0, c); assert.equal((await F.count(db, c)).data().count, 0, c);
  }
  assert.deepEqual(sdk().slice(n0).filter(n => ['getDoc', 'getDocs', 'getCountFromServer'].includes(n)), [], '被擋的讀取沒打 SDK');
  assert.equal((await F.get(db, P.settingsDoc())).exists(), true);
  assert.equal((await F.get(db, P.adminDoc('T1'))).exists(), true);
  assert.equal((await F.list(db, P.eventsCol())).size, 1);
  assert.equal((await F.list(db, P.newsCol())).size, 1);
  /* onSnap：學生集合的查詢回空的、不掛 SDK 監聽 */
  const got = await new Promise(res => F.onSnap(db, F.query(db, P.scoresCol()), res));
  assert.equal(/** @type {any} */ (got).size, 0);
  const k = sdk().filter(n => n === 'onSnapshot').length;
  F.onSnap(db, F.query(db, P.eventsCol()), () => {});
  assert.equal(sdk().filter(n => n === 'onSnapshot').length, k + 1, '活動照常監聽');
});

test('旗標預設：所有區域（含星圖台 5、海岸 3b）、不擋等級、困難、強化 +10', async () => {
  const fl = await import('../../core/util/flags.js');
  const { ENH } = await import('../../data/enhance.js');
  assert.ok(fl.stageOpen('5') && fl.stageOpen('3b') && fl.stageOpen('2b'));
  assert.equal(fl.lvGateOn(), false);
  assert.equal(fl.difficultyOn(), true);
  assert.equal(ENH.on, true);
});

test('存檔層推雲端也被擋：測試帳號不會進 mg_scores（排行、班級統計、活動人數都從這裡算）', async () => {
  const { createSave } = await import('../../svc/save.js');
  const { buildSandboxNw } = await import('../../app/sandbox-seed.js');
  const mem = new Map();
  const nw0 = buildSandboxNw('測試版帳號', 1000);
  mem.set(P.LS.nwSave('sandbox'), JSON.stringify(nw0));
  const save = createSave({ fb: F.fb, db, me: () => ({ docId: 'sandbox', className: '', seat: '', name: '測試版帳號' }), online: () => true,
    withTimeout: p => p, storage: { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, v) }, normalize: x => x, delayMs: 0 });
  const n0 = sdk().length;
  const nw = await save.load();
  assert.equal(nw.name0, '測試版帳號', '用記憶體那份預設存檔');
  assert.ok(nw.coins >= 999999 && nw.hr === 50 && nw.gear.length > 10);
  await save.saveNow();
  assert.deepEqual(sdk().slice(n0).filter(n => WRITE_SDK.includes(n) || n === 'getDoc'), [], '讀 mg_scores、寫 mg_scores 都沒打 SDK');
  assert.ok(SB.blocked().some(b => b.path === 'mg_scores/sandbox'), '寫入被記下來');
});

test('give：改記憶體存檔', async () => {
  const { applyGive } = await import('../../app/sandbox-helpers.js');
  const nw = { coins: 0, stars: 0, hr: 1, hrExp: 0, items: {}, mats: {}, bp: [], words: [], quest: { done: [] }, zone: {}, dex: {}, tut: {} };
  assert.equal(applyGive(nw, 'coins', '', 500), '字元 +500'); assert.equal(nw.coins, 500);
  applyGive(nw, 'mat', 'ust_blue', 3); assert.equal(nw.mats.ust_blue, 3);
  applyGive(nw, 'item', 'protectStone', 2); assert.equal(nw.items.protectStone, 2);
  applyGive(nw, 'hr', '', 30); assert.equal(nw.hr, 30); assert.equal(nw.stars, 29);
  assert.equal(applyGive(nw, 'nope', '', 1), null);
});

/* 雲端讀進來的資料不保證型別正確：存檔的數字欄位、房間、提名在讀進來的地方就整理乾淨；合法資料逐字不變。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNw } from '../../core/save/normalize.js';

globalThis.location = { hostname: 'localhost' }; globalThis.window = Object.assign(globalThis.window || {}, { __NW_AFFIX__: false });
const BAD = '<i data-bad></i>';
const NUMS = ['hr', 'hrExp', 'coins', 'hunts', 'stars', 'bugs', 'bugsSent', 'swaps', 'flags'];

test('存檔的數字欄位：壞值變成合法的非負數', () => {
  const raw = Object.fromEntries(NUMS.map(k => [k, BAD]));
  Object.assign(raw, { stat: { wins: BAD, fails: -3, accSum: {} }, zone: { grass: BAD }, dex: { coo: BAD, frog: 2 }, mats: { coo_down: BAD }, items: BAD, fastest: { 'grass:1': BAD }, fastMk: { 'coo:1': -1 },
    used: { dagger: BAD }, wwin: { dagger: BAD }, bpDry: { coo: BAD }, esc: { 'coo:1': BAD }, ev: { e1: { n: BAD, t: '活動' }, e2: null }, forge: { made: BAD, ups: null, top: -1, tries: BAD, rn: BAD }, gearV: 1, gear: [] });
  const o = normalizeNw(raw);
  assert.equal(o.hr, 1);
  for (const k of NUMS.slice(1)) assert.equal(o[k], 0, k);
  for (const v of Object.values(o.stat)) assert.ok(Number.isFinite(v) && v >= 0);
  assert.deepEqual([o.zone.grass, o.dex.coo, o.dex.frog, o.mats.coo_down, o.fastest['grass:1'], 'coo:1' in o.fastMk, o.used.dagger, o.wwin.dagger, o.bpDry.coo, o.esc['coo:1']], [0, 0, 2, 0, 0, false, 0, 0, 0, 0]);
  assert.deepEqual(o.items, {});
  assert.deepEqual(o.ev.e1, { n: 0, t: '活動' });
  assert.deepEqual([o.forge.made, o.forge.ups, o.forge.top, o.forge.tries, o.forge.rn], [0, 0, 0, 0, 0]);
});

test('合法的值逐字不變：小數、日期字串、重新打磨待選', () => {
  const forge = { made: 3, ups: 4, top: 7, gift: 0, hd: 20000, hn: 2, tries: 9, fails: 3, drops: 1, saved: 1, rd: '2026-12-27', rn: 2, rt: 5, rp: { id: 'x', i: 0, k0: 'atk', v0: 1.5, k: 'hp', v: 2.5 } };
  const stat = { dodgeOk: 3, dodgeAll: 5, defOk: 1, defAll: 2, accN: 7, accSum: 612.5, wins: 9, fails: 2, flowWin: 1 };
  const raw = { hr: 5, hrExp: 12.5, coins: 500, hunts: 3, stat, fastest: { 'grass:3': 42.7 }, fastMk: { 'coo:3': 18.3 }, ev: { e1: { n: 3, s: 88.5 } }, forge, gearV: 1, gear: [] };
  const o = normalizeNw(structuredClone(raw));
  for (const k of ['hr', 'hrExp', 'coins', 'hunts', 'stat', 'fastest', 'fastMk', 'ev']) assert.deepEqual(o[k], raw[k], k);
  assert.deepEqual(o.forge, forge);
});

test('房間與提名：數字夾範圍、查不到魔物就丟掉、合法的不變', async () => {
  const { cleanRoom, cleanVote } = await import('../../core/board/others.js');
  const good = { host: '甲', cls: '五年級3班', mk: 'coo', rk: 'grass', star: 3, lv: 12, state: 'open', n: 2, title: '', tn: 1, t: 5 };
  assert.deepEqual(cleanRoom(good), good);
  const r = cleanRoom({ ...good, n: BAD, star: -1, lv: BAD, tn: BAD, host: 5, t: 'x', elite: { name: BAD, hm: 99, am: BAD, s: -1 } });
  assert.deepEqual([r.n, r.star, r.lv, r.tn, r.host, r.t], [1, 1, 1, 0, '', 0]);
  assert.ok(!r.elite.name.includes('<') && r.elite.hm === 3 && r.elite.am === 1 && r.elite.s === 0);
  assert.equal(cleanRoom({ ...good, star: 99, n: 99 }).star, 5);
  for (const bad of [{ mk: 'nope' }, { mk: 'constructor' }, { rk: 'nope' }]) assert.equal(cleanRoom({ ...good, ...bad }), null);
  assert.equal(cleanRoom(null), null);
  const nom = { id: 'a1', cat: 'monster', text: '龍', cls: '五年級3班', seat: 5, name: '甲', t: 1 };
  assert.deepEqual(cleanVote({ noms: [nom], v: { a1: { x: 1 } }, hidden: ['a1'] }), { noms: [nom], v: { a1: { x: 1 } }, hidden: ['a1'] });
  assert.deepEqual(cleanVote({ noms: [null, 5, { id: 1 }, nom], v: { a1: null }, hidden: 7 }), { noms: [nom], v: {}, hidden: [] });
  assert.deepEqual(cleanVote({ noms: BAD }), { noms: [], v: {}, hidden: [] });
});

test('esc：五個符號都換掉，空值變空字串', async () => {
  const { esc } = await import('../../core/util/esc.js');
  assert.equal(esc(`&<>"'`), '&amp;&lt;&gt;&quot;&#39;');
  assert.deepEqual([esc(null), esc(undefined), esc(0)], ['', '', '0']);
});

test('cleanNums／cleanGearNums：整份合法的表回傳原物件', async () => {
  const { cleanNums, cleanGearNums } = await import('../../core/save/nums.js');
  const o = { stat: { wins: 1 }, zone: { grass: 2 }, forge: { made: 1, rp: null }, bpDry: { coo: 3 } };
  const { stat, zone, bpDry } = o;
  cleanNums(o); cleanGearNums(o);
  assert.ok(o.stat === stat && o.zone === zone && o.bpDry === bpDry);
  assert.deepEqual(o.forge, { made: 1, rp: null });
});

test('榜單：班級名稱不是字串的那一筆不會讓整個榜讀不出來', async () => {
  const { readLevelBoard } = await import('../../svc/level-board.js');
  const docs = [{ id: 'a', data: () => ({ className: { toString: 1 }, seat: 1, name: '甲', nwHr: 5, nwPw: 5, nwMain: 5, nwExp: 5 }) }];
  const fb = { list: async (db, col) => ({ forEach: f => (String(col).includes('bugboard') ? [] : docs).forEach(f) }), where: () => ({}), orderBy: () => ({}), limit: () => ({}), documentId: () => '' };
  const out = await readLevelBoard({ fb, db: {}, withTimeout: p => p }, { kind: 'school' });
  assert.equal(out.hr.length, 1);
  assert.equal(out.hr[0].c, '');
});

/* 壞資料：欄位名剛好蓋掉物件轉字串／轉數字的方法，任何轉型都會丟錯 */
const ODD = () => ({ toString: 1, valueOf: 1 });

test('plain：拿掉會讓轉型丟錯的欄位；沒有的話回傳原物件', async () => {
  const { plain } = await import('../../core/util/plain.js');
  const ok = { a: 1, b: [{ c: 'x' }], t: { seconds: 1, toMillis: () => 1000 }, d: new Date(0) };
  assert.equal(plain(ok), ok);
  const o = plain({ a: ODD(), b: [ODD()], c: { d: { e: ODD(), keep: 2 } } });
  assert.equal(o.c.d.keep, 2);
  for (const v of [o.a, o.b[0], o.c.d.e]) assert.doesNotThrow(() => `${v}` + Number(v));
});

test('normalizeNw：任何一個欄位是壞資料都不丟錯，zone／stat／quest 不是物件就用預設', () => {
  const values = [null, 5, 'x', true, [null], {}, ODD(), { a: ODD() }, { a: null }, [ODD()]];
  const keys = [...new Set([...Object.keys(normalizeNw(null)), 'pos', 'posV', 'day', 'nick'])];
  const failed = [];
  const run = (label, raw) => { try { const o = normalizeNw({ gearV: 1, gear: [], ...raw }); `${o.savedAt}${o.seenNews}${o.shop.spent}`; assert.ok(o.zone && o.stat && Array.isArray(o.quest.done), label); } catch (e) { failed.push(label + ' ' + e.message.slice(0, 40)); } };
  for (const k of keys) values.forEach((v, i) => run(k + '#' + i, { [k]: structuredClone(v) }));
  for (const k of ['zone', 'stat', 'quest', 'dex', 'mats', 'forge', 'shop', 'side', 'elite', 'board', 'boards', 'intro', 'eq', 'ev', 'day', 'lootPity', 'fastMk', 'gear', 'nameLog', 'unl', 'bpDry'])
    for (const k2 of ['grass', 'done', 'day', 'buy', 'weapon', 'hm', 'd', 'n', 'made', 'id', 'purple', 'work', 'ws', 'p', 'wp', 'a', 'coo', 'forge', 'b', 'on', 'q', 'list', 's', 't'])
      values.forEach((v, i) => run(`${k}.${k2}#${i}`, { [k]: { [k2]: structuredClone(v) } }));
  assert.deepEqual(failed.slice(0, 5), []);
  assert.equal(normalizeNw({ zone: 'x', gearV: 1, gear: [] }).zone.grass, 0);
});

test('房間自帶的 id、me 不沿用；投票裡的壞時間與隱藏清單不影響別則', async () => {
  const { cleanRoom, cleanVote } = await import('../../core/board/others.js');
  const room = { host: '甲', mk: 'coo', rk: 'grass' };
  const r = cleanRoom({ ...room, id: ODD(), me: true, t: ODD(), n: ODD(), members: ODD() });
  assert.ok(!('id' in r) && !('me' in r));
  const nom = { id: 'a1', cat: 'monster', text: '龍', t: ODD() };
  const v = cleanVote({ noms: [nom], v: { a1: { x: ODD() } }, hidden: [ODD()] });
  assert.equal(v.noms.length, 1);
  assert.doesNotThrow(() => `${v.noms[0].t}${v.hidden}${v.v.a1.x}` + (Date.now() - v.noms[0].t));
});

test('plainSave：只有 zone／stat／quest 不是物件時才拿掉，其餘原樣', async () => {
  const { plainSave } = await import('../../core/util/plain.js');
  const ok = { zone: { grass: 1 }, coins: 3 };
  assert.equal(plainSave(ok), ok);
  assert.deepEqual(plainSave({ zone: [1], stat: null, quest: 'x', coins: 3 }), { coins: 3 });
});

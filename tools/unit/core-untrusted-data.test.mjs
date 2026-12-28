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
  const good = { host: '甲', cls: '五年級3班', mk: 'coo', rk: 'grass', star: 3, lv: 12, state: 'open', n: 2, title: '', tn: 1, t: 5, me: false };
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

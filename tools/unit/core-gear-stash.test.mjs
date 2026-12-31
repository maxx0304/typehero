import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNw, defaultNw } from '../../core/save/normalize.js';
import { lootAfterWin, addLoot } from '../../core/gear/loot.js';
import { STASH_MAX, stashTake, stashPut, stashTrim, cleanStash, brokeNote } from '../../core/gear/stash.js';
import { giveQuestGear } from '../../core/progress/quest-gear.js';
import { GEAR_MAX } from '../../data/gear.js';
import { seededRng } from '../../core/gear/affix-roll.js';

const fill = (n, k = GEAR_MAX) => { while (n.gear.length < k) n.gear.push({ id: 'z' + n.gear.length, k: 'cloth_hat', c: 'gray', p: 0, t: 1, lv: 1, r: 50, af: [] }); return n; };
const fresh = () => normalizeNw({ ...defaultNw(), gearV: 1, starter: 'sword', gear: [] });
const run = { rk: 'grass', mk: 'coo', star: 3 };
const win = (nw, seed) => lootAfterWin(nw, run, seededRng(seed));
/* 找一個一定掉得出裝備的亂數種子 */
const SEED = [...Array(500).keys()].map(i => 's' + i).find(s => win(fresh(), s).length);

test('背包沒滿：不出現信箱欄位、掉的東西照舊進背包', () => {
  const n = fresh(), d = win(n, SEED);
  assert.ok(d.length); assert.equal(n.stash, undefined); assert.equal(n.gear.length, d.length); assert.ok(d.every(x => !x.full && !x.sent));
});
test('背包滿：原封不動收到信箱（詞條、品質、等級），保底計數與沒滿時相同', () => {
  const a = fresh(), b = fill(fresh()), da = win(a, SEED), db = win(b, SEED);
  assert.equal(b.gear.length, GEAR_MAX); assert.equal(b.stash.length, da.length); assert.ok(db.every(x => x.full && x.sent));
  assert.deepEqual(b.lootPity, a.lootPity);
  const strip = l => l.map(({ id, t, ...g }) => g);
  assert.deepEqual(strip(b.stash), strip(a.gear));
});
test('領回：有幾格領幾件、整件搬過去、不重複；重新讀檔還在', () => {
  const n = fill(fresh()); for (let i = 0; n.stash === undefined || n.stash.length < 3; i++) win(n, SEED + i);
  const before = JSON.parse(JSON.stringify(n.stash)), loaded = normalizeNw(JSON.parse(JSON.stringify(n)));
  assert.deepEqual(loaded.stash, before);
  assert.equal(stashTake(loaded).length, 0); assert.equal(loaded.stash.length, before.length);
  loaded.gear.splice(0, 2);
  const got = stashTake(loaded);
  assert.equal(got.length, 2); assert.equal(loaded.gear.length, GEAR_MAX); assert.equal(loaded.stash.length, before.length - 2);
  for (const g of got) assert.deepEqual(g, before.find(x => x.id === g.id));
  assert.equal(stashTake(loaded).length, 0);
  const ids = [...loaded.gear, ...loaded.stash].map(g => g.id); assert.equal(new Set(ids).size, ids.length);
});
test('讀檔：信箱裡跟背包同 id 的、壞掉的丟掉；舊存檔沒有欄位就不加', () => {
  const g = { id: 'gaaaa', k: 'coo_hat', c: 'green', p: 0, t: 1, lv: 3, r: 5 };
  assert.deepEqual(normalizeNw({ gearV: 1, gear: [g], stash: [g, { id: 'x', k: 'nope', c: 'green', p: 0 }, null] }).stash, []);
  assert.equal('stash' in normalizeNw({ gearV: 1, gear: [g] }), false);
});
test('信箱超過上限：分解品質最低的、給材料與字元、說得出是哪件', () => {
  const n = fill(fresh()); n.stash = [...Array(STASH_MAX)].map((_, i) => ({ id: 's' + i, k: 'coo_hat', c: 'purple', p: 0, t: 1, lv: 3, r: 50, af: [] }));
  n.stash[7] = { ...n.stash[7], c: 'gray', r: 1 };
  const coins = n.coins, d = win(n, SEED);
  assert.equal(n.stash.length, STASH_MAX);
  const broke = d.flatMap(x => x.broke || []);
  assert.equal(broke.length, d.length); assert.ok(broke.some(x => x.id === 's7'));
  assert.equal(n.coins - coins, broke.reduce((s, x) => s + x.coins, 0)); assert.ok(n.coins > coins);
});
test('任務獎勵裝備：背包滿了送信箱（自己的綠色初心武器照舊先欠著），信箱裡有的不再送', () => {
  const n = fill(fresh()), c0 = n.coins;
  giveQuestGear(n, [{ k: 'coo_hat', c: 'green' }, { starter: 'self', c: 'green' }]);
  assert.deepEqual(n.stash.map(g => g.k), ['coo_hat']); assert.equal(n.coins, c0);
  giveQuestGear(n, [{ k: 'coo_hat', c: 'green' }]);
  assert.equal(n.stash.length, 1); assert.ok(n.coins > c0);
});
test('stashPut／stashTrim／cleanStash：沒超過上限不分解；老師送的武器不拆；不是陣列當空的', () => {
  const n = {}; stashPut(n, { id: 'a' }); assert.equal(n.stash.length, 1); assert.deepEqual(stashTrim(n), []);
  const g = { id: 'w', k: 'testblade', c: 'gray', p: 0, t: 1, lv: 1, r: 0 };
  const full = fresh(); full.stash = [g, ...[...Array(STASH_MAX)].map((_, i) => ({ ...g, id: 'q' + i, k: 'coo_hat', c: 'orange' }))];
  assert.equal(stashTrim(full)[0].k, 'coo_hat');
  assert.deepEqual(cleanStash('壞掉', []), []);
});
test('一場掉 3 件、信箱 49 件都比較好：被同場整理拆掉的不能算「送到信箱」', () => {
  let seen = 0;
  for (let i = 0; i < 3000 && seen < 40; i++) {
    const n = fill(fresh()); n.stash = [...Array(STASH_MAX - 1)].map((_, j) => ({ id: 's' + j, k: 'coo_hat', c: 'gold', p: 10, t: 1, lv: 10, r: 99, af: [] }));
    const d = win(n, 'm' + i); if (d.length !== 3) continue;
    seen++;
    const kept = n.stash.filter(g => !/^s\d/.test(g.id));
    assert.equal(d.filter(x => x.sent).length, kept.length, 'm' + i); assert.equal(n.stash.length, STASH_MAX);
    for (const x of d.filter(y => y.sent)) assert.ok(kept.some(g => g.k === x.k && g.c === x.c && g.r === x.r), 'm' + i);
  }
  assert.ok(seen > 5);
});
test('brokeNote：講得出拆了哪件、拿到多少；沒拆回空字串', () => {
  assert.equal(brokeNote([]), ''); assert.match(brokeNote([{ k: 'coo_hat', c: 'gray', coins: 15 }]), /自動分解了：.+（灰）。拿到 15 字元/);
});

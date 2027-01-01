/* 新帳號的裝備重新登入後全部不見：defaultNw 的 gearV 是 0，讀檔時當成舊格式把 gear 清掉重搬。
   新帳號要一開始就是 1；已經存成 0、但裡面有裝備的存檔要救回來。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaultNw, normalizeNw } from '../../core/save/normalize.js';
import { setStarter } from '../../core/gear/forge.js';
import { addLoot } from '../../core/gear/loot.js';
import { curWeapon } from '../../core/gear/weapons.js';
import { fillOwned, okGear } from '../../core/gear/rescue.js';

console.warn = () => {};
const copy = x => JSON.parse(JSON.stringify(x));
const keys = o => o.gear.map(g => g.k).sort();
/* 壞掉的版本存出來的樣子：gearV 0，但裝備、穿戴都在 */
const broken = extra => Object.assign({ v: 1, savedAt: 5, starter: 'staff', gearV: 0, gw: [], equip: '',
  gear: [{ id: 'g0', k: 'w_staff', c: 'gray', p: 0, t: 0, s: 1, lv: 1, r: 50 },
    { id: 'a', k: 'coo_f_hat', c: 'purple', p: 3, t: 9, lv: 8, r: 77, af: [{ k: 'hp', v: 5 }] }],
  eq: { weapon: 'g0', helm: 'a', armor: null, gloves: null, boots: null } }, extra);

test('新帳號一開始就是 gearV 1', () => {
  assert.equal(defaultNw().gearV, 1);
  assert.equal(normalizeNw(null).gearV, 1);
});

test('新帳號：選法杖、掉裝備、穿上 → 重新讀檔什麼都沒少', () => {
  const nw = normalizeNw(null);
  setStarter(nw, 'staff');
  const it = addLoot(nw, { k: 'coo_f_hat', c: 'purple', lv: 8, r: 60 });
  nw.eq.helm = it.id;
  assert.equal(curWeapon(nw), 'staff');
  const again = normalizeNw(copy(nw));
  assert.deepEqual(again.gear, nw.gear);
  assert.deepEqual(again.eq, nw.eq);
  assert.equal(curWeapon(again), 'staff');
});

test('gearV 0 但已經有裝備：保留裝備、穿戴、強化、等級、詞條，不多一把初心武器', () => {
  const o = normalizeNw(broken());
  assert.equal(o.gearV, 1);
  assert.deepEqual(o.gear, normalizeNw(broken({ gearV: 1 })).gear);   // 跟正常的 gearV 1 存檔整理出來一樣（含補詞條）
  assert.deepEqual(o.gear.map(g => [g.id, g.p, g.lv, g.r]), broken().gear.map(g => [g.id, g.p, g.lv, g.r]));
  assert.ok(o.gear[1].af.some(a => a.k === 'hp'));
  assert.deepEqual(o.eq, broken().eq);
  assert.deepEqual(normalizeNw(copy(o)).gear, o.gear);   // 再讀一次還是一樣
});

test('gearV 沒寫、有裝備：一樣救回', () => {
  const d = broken(); delete d.gearV;
  assert.deepEqual(normalizeNw(d).gear, normalizeNw(broken({ gearV: 1 })).gear);
});

test('救回時補上缺的初心武器與送的武器，已經有的不重複', () => {
  const d = broken({ gw: ['testblade'], equip: 'testblade', gear: [broken().gear[1]], eq: { helm: 'a' } });
  const o = normalizeNw(d);
  assert.deepEqual(keys(o), ['coo_f_hat', 'testblade', 'w_staff']);
  assert.equal(curWeapon(o), 'testblade');
  assert.deepEqual(keys(normalizeNw(copy(o))), keys(o));
  assert.deepEqual(keys(normalizeNw(broken({ gw: ['testblade'], gear: o.gear }))), keys(o));
});

test('g0 被別件用掉時，補的初心武器換一個 id', () => {
  const o = normalizeNw(broken({ gear: [{ id: 'g0', k: 'coo_f_hat', c: 'purple', p: 0, t: 1 }], eq: {} }));
  assert.equal(new Set(o.gear.map(g => g.id)).size, 2);
});

test('真的舊存檔（沒有裝備）照舊搬', () => {
  for (const gear of [undefined, [], [{ id: 'x', k: 'nope', c: 'gray', p: 0 }]]) {
    const o = normalizeNw({ starter: 'bow', gw: ['testblade'], equip: 'testblade', gear });
    assert.deepEqual(keys(o), ['testblade', 'w_bow']);
    assert.equal(o.gearV, 1);
    assert.equal(curWeapon(o), 'testblade');
  }
});

test('okGear／fillOwned：只認合法裝備；沒選過初心武器就不補、有的不重給', () => {
  assert.ok(okGear({ id: 'a', k: 'w_bow', c: 'gray', p: 0 }));
  assert.ok(!okGear({ id: 'a', k: 'nope', c: 'gray', p: 0 }));
  const o = { gear: [{ id: 'g0', k: 'w_bow', c: 'gray', p: 0, s: 1 }], gw: ['testblade', 'nope'] };
  fillOwned(o, null); fillOwned(o, { id: 'g0', k: 'w_bow', s: 1 });
  assert.deepEqual(o.gear.map(g => g.k), ['w_bow', 'testblade']);
});

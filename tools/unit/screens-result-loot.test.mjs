import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lootSlot } from '../../screens/result-loot.js';

const slot = (inner, extra = '') => `<div style="${extra}">${inner}</div>`;
test('結算掉裝備格：沒有掉＝空字串；多件全部列出；背包滿了寫幾件沒拿到', () => {
  assert.equal(lootSlot({}, slot), ''); assert.equal(lootSlot({ loot: [] }, slot), '');
  const a = { k: 'coo_f_hat', c: 'purple', lv: 8, r: 50, full: false, n: 3 }, b = { k: 'coo_hat', c: 'gray', lv: 1, r: 50, full: false, n: 4 };
  const h = lootSlot({ loot: [a, b] }, slot);
  assert.match(h, /疾風盔（紫）Lv 8/); assert.match(h, /（灰）Lv 1/); assert.equal(h.match(/新！/g).length, 2); assert.ok(h.indexOf('（紫）') < h.indexOf('（灰）'));
  assert.match(lootSlot({ loot: [a, { ...b, full: true }] }, slot), /有 1 件沒拿到/);
  assert.equal(lootSlot({ loot: [{ k: 'nope', c: 'gray', lv: 1, r: 1 }] }, slot), '');
});

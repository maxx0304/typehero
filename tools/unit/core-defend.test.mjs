import test from 'node:test'; import assert from 'node:assert/strict';
import { twoLayer } from '../../core/combat/defend.js';
import { strikeDamage } from '../../core/combat/damage.js';
const lo = () => 0.999999, hi = () => 0;   // lo＝不進位、hi＝進位（rnd() < 小數部分才加 1）
const avg = (p, n = 1000) => { let s = 0; for (let i = 0; i < n; i++) s += twoLayer({ ...p, rnd: () => (i + .5) / n }); return s / n; };
test('森林★5 一招 26、防禦 111：扣 3.33、剩 22.67（進位 22 或 23，期望 22.67）', () => {
  assert.equal(twoLayer({ raw: 26, def: 111, rnd: lo }), 22); assert.equal(twoLayer({ raw: 26, def: 111, rnd: hi }), 23);
  assert.ok(Math.abs(avg({ raw: 26, def: 111 }) - 22.67) < 0.01);
});
test('加減傷詞條：10% → 22.67×0.9＝20.4；20% → 18.136', () => {
  assert.ok(Math.abs(avg({ raw: 26, def: 111, dr: 10 }) - 20.403) < 0.01);
  assert.ok(Math.abs(avg({ raw: 26, def: 111, dr: 20 }) - 18.136) < 0.01);
});
test('困難節奏 dmgMul 1.4：一招 49、防禦 111 → 固定扣 4.662（約 9.5%）', () => {
  assert.ok(Math.abs(avg({ raw: 49, def: 111, dmgMul: 1.4 }) - (49 - 4.662)) < 0.01);
  assert.ok(Math.abs(4.662 / 49 - 0.095) < 0.001);
});
test('上限：固定 ≤ 一招×50%、百分比 ≤ 50%、最低 1 點', () => {
  assert.equal(twoLayer({ raw: 10, def: 9999, rnd: lo }), 5);
  assert.equal(twoLayer({ raw: 10, def: 0, dr: 999, rnd: lo }), 5);
  assert.equal(twoLayer({ raw: 10, def: 9999, dr: 999, rnd: lo }), 2);   // 10→5→2.5，進位 2 或 3
  assert.equal(twoLayer({ raw: 1, def: 9999, dr: 999, rnd: lo }), 1); assert.equal(twoLayer({ raw: 1, def: 9999, dr: 999, rnd: hi }), 1);
});
test('沒防禦沒減傷＝原傷害', () => { assert.equal(twoLayer({ raw: 26, def: 0, rnd: hi }), 26); });
test('舊分支（GS.def==null）仍用 strikeDamage 的 cut', () => { assert.equal(strikeDamage(26, 1, false, 0.1), 23); });

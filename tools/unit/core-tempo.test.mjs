import test from 'node:test'; import assert from 'node:assert/strict';
import { HARD_TEMPO as H, HARD_COMBO } from '../../data/hard-tempo.js';
import { HARD_TEMPO_ON, HARD_COMBO_ON } from '../../config/flags.js';
import { SANDBOX_FLAGS } from '../../config/sandbox.js';
import { hardActive, monLv, hardMuls, hardCastDur, hardInterval, comboChance, pickCombo, comboStrikes, hardRewards } from '../../core/combat/tempo.js';
import { regionLv, castTime, atkInterval } from '../../core/combat/monsters.js';
import { hardTempoOn, hardComboOn } from '../../core/util/flags.js';
import { difficultyOf } from '../../data/difficulty.js';
const near = (a, b, e = 0.06) => assert.ok(Math.abs(a - b) <= e, `${a} vs ${b}`);

test('旗標預設開（老師 2026-12-22）、教師測試版帳號也開；覆寫 false 可關', () => {
  assert.equal(HARD_TEMPO_ON, true); assert.equal(HARD_COMBO_ON, true);
  assert.equal(SANDBOX_FLAGS.__NW_HARD_TEMPO__, true); assert.equal(SANDBOX_FLAGS.__NW_HARD_COMBO__, true);
  assert.equal(hardTempoOn(), true); assert.equal(hardComboOn(), true);   // 沒有覆寫時用預設（開）
  globalThis.window = { __NW_HARD_TEMPO__: false, __NW_HARD_COMBO__: false }; globalThis.location = { hostname: 'localhost' };
  try { assert.equal(hardTempoOn(), false); assert.equal(hardComboOn(), false); } finally { delete globalThis.window; delete globalThis.location; }
});
test('旗標關、一般模式、菁英、組隊、沒有節奏表的區域：不套節奏，等級不加', () => {
  assert.equal(hardActive('hard', false, null, null, 'grass'), false);
  assert.equal(hardActive('normal', true, null, null, 'grass'), false);
  assert.equal(hardActive('hard', true, { s: 1 }, null, 'grass'), false);
  assert.equal(hardActive('hard', true, null, { n: 2 }, 'grass'), false);
  assert.equal(hardActive('hard', true, null, null, 'sea'), false);
  assert.equal(hardActive('hard', true, null, null, 'forest'), true);
  assert.equal(monLv('grass', 5, 'hard', false), regionLv('grass', 5)); assert.equal(monLv('grass', 5, 'normal', true), regionLv('grass', 5));
  assert.equal(monLv('grass', 1, 'hard', true), 11); assert.equal(monLv('grass', 5, 'hard', true), 22); assert.equal(monLv('forest', 1, 'hard', true), 20); assert.equal(monLv('forest', 5, 'hard', true), 32);
  const d = difficultyOf('hard'); assert.equal(hardRewards(d, 0), d);
});
test('血傷倍率：草原血 ×1.3、森林 ×1.2、傷 ×1.4（在 Lv+10 之上再乘）', () => {
  assert.deepEqual(hardMuls('grass'), { hpMul: 1.3, dmgMul: 1.4 }); assert.deepEqual(hardMuls('forest'), { hpMul: 1.2, dmgMul: 1.4 });
  const r = hardRewards(difficultyOf('hard'), 1); assert.equal(r.expMul, 1); assert.equal(r.rewardMul, 1); assert.equal(r.matMul, 1.5);
});
test('讀條 ×0.65、間隔＝讀條＋2.5 秒（撞到下限）：草原 10.3／9.3、森林 9.3／8.4', () => {
  near(hardCastDur(11, 'B', false), 12 * 0.65, 1e-9); near(hardCastDur(22, 'B', false), 10.5 * 0.65, 1e-9);
  const iv = (rk, st, quick = false) => hardInterval(monLv(rk, st, 'hard', true), 'B', rk, st, quick, false);
  near(iv('grass', 1), 10.3); near(iv('grass', 2), 10.3); near(iv('grass', 3), 9.3); near(iv('grass', 5), 9.3);
  near(iv('forest', 1), 9.3); near(iv('forest', 4), 9.3); near(iv('forest', 5), 8.4);
  for (const rk of ['grass', 'forest']) for (let s = 1; s <= 5; s++) { const L = monLv(rk, s, 'hard', true); assert.ok(iv(rk, s) < atkInterval(L, 'B'), '比一般短'); assert.ok(iv(rk, s) >= hardCastDur(L, 'B', false) + 2.5 - 1e-9); }
  near(iv('grass', 1, true), 12 * 0.75 * 0.65 + 2.5, 1e-9);   // 咕咕鳥：讀條 ×0.75
  assert.ok(castTime(11, 'B') > hardCastDur(11, 'B', false));
});
test('連擊機率：草原 0／.10／.20／.25／.30，森林全 0（不做連擊）', () => {
  assert.deepEqual([1, 2, 3, 4, 5].map(s => comboChance('grass', s)), [0, 0.1, 0.2, 0.25, 0.3]);
  assert.deepEqual([1, 2, 3, 4, 5].map(s => comboChance('forest', s)), [0, 0, 0, 0, 0]);
  assert.equal(pickCombo('coo', 'grass', 1, false, () => 0), null);        // ★1 機率 0
  assert.equal(pickCombo('coo', 'grass', 5, false, () => 0.29).name, '連環啄');
  assert.equal(pickCombo('coo', 'grass', 5, false, () => 0.31), null);
  assert.equal(pickCombo('shroom', 'forest', 5, false, () => 0), null);    // 森林不連擊
  assert.equal(pickCombo('wolf', 'forest', 5, true), null);               // 沒有連擊的魔物
  assert.equal(pickCombo('frog', 'grass', 1, true).atk.mul, 1);           // 測試強制
});
test('連擊兩下：第 1 下中路、間隔 2.0 秒、第 2 下紅線在第 1 下出手前 1 秒亮', () => {
  const W = 3, B = 0, Hh = 100;
  for (const mk of ['coo', 'frog']) {
    for (const r of [0, 0.9]) {
      const [a, b, ...rest] = comboStrikes(HARD_COMBO[mk], Hh, W, B, () => r); assert.equal(rest.length, 0);
      assert.equal(a.lane, 1); assert.equal(a.hit, 100); near(a.warn, 97, 1e-9); assert.equal(a.mul, HARD_COMBO[mk].mul[0]);
      assert.ok(b.lane === 0 || b.lane === 2); assert.equal(b.hit, 102); near(b.warn, 99, 1e-9); assert.ok(!b.slam);
    }
  }
  assert.deepEqual([HARD_COMBO.coo.mul, HARD_COMBO.frog.mul], [[0.7, 0.7], [0.9, 0.9]]);
  const s = comboStrikes(HARD_COMBO.shroom, Hh, W, 0.5); assert.equal(s.length, 4);
  assert.equal(s[0].lane, 1); assert.ok(!s[0].slam); assert.equal(s[0].mul, 1); near(s[0].warn, 96.5, 1e-9);
  assert.ok(s.slice(1).every(x => x.slam && x.hit === 102 && x.mul === 1)); near(s[1].warn, 102 - 3.3 - 0.5, 1e-9);
  assert.equal(H.comboGap, 2);
});
test('森林 ★5 的血量 ×1.10（掉裝備旗標）用基準等級比對：困難草原 ★5（Lv22）不會誤中', async () => {
  const { nwMaxHp } = await import('../../core/combat/monsters.js');
  try {
    const plain = nwMaxHp('coo', 22, 'B', 1, true, 1), forest5 = nwMaxHp('coo', 22, 'B', 1, true, 22), hardGrass5 = nwMaxHp('coo', 22, 'B', 1, true, regionLv('grass', 5));
    assert.ok(forest5 > plain, '森林 ★5 本人要吃 ×1.10'); assert.equal(hardGrass5, plain, '困難草原 ★5 不吃');
  } finally { delete globalThis.window; delete globalThis.location; }
});

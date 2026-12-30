import test from 'node:test'; import assert from 'node:assert/strict';
import { DIFFICULTIES, HARD_UNLOCK_QUEST, difficultyOf, hardUnlocked } from '../../data/difficulty.js';
import { DIFFICULTY_ON } from '../../config/flags.js';
import { difficultyOn } from '../../core/util/flags.js';
import { rollBlueprints } from '../../core/gear/forge.js';
import { MONSTERS } from '../../data/monsters.js';
import { lootAfterWin } from '../../core/gear/loot.js';
import { DROP_COUNT } from '../../data/loot-drop.js';
test('困難模式旗標預設開（老師 2026-12-21 同意）；覆寫 false 可強制關', () => {
  assert.equal(DIFFICULTY_ON, true); assert.equal(difficultyOn(), true);
  globalThis.window = { __NW_DIFFICULTY__: false }; globalThis.location = { hostname: 'localhost' };
  try { assert.equal(difficultyOn(), false); } finally { delete globalThis.window; delete globalThis.location; }
});
test('一般模式倍率全 1，未知難度退回一般', () => {
  const n = DIFFICULTIES.normal;
  assert.deepEqual([n.hpMul, n.dmgMul, n.rewardMul, n.expMul, n.matMul, n.bpMul], [1, 1, 1, 1, 1, 1]);
  assert.equal(difficultyOf('nope').id, 'normal'); assert.equal(difficultyOf(undefined).id, 'normal');
});
test('困難：血 1.5、傷 1.3、經驗字元素材 ×1.5（跟血量同倍率，不比一般更好練功）', () => {
  const h = difficultyOf('hard');
  assert.deepEqual([h.hpMul, h.dmgMul, h.rewardMul, h.expMul, h.matMul, h.bpMul], [1.5, 1.3, 1.5, 1.5, 1.5, 2]);
  assert.ok(!/圖紙/.test(h.desc), '說明不能寫圖紙（預設路徑不擲圖紙）');
});
/* 2026-12-30 掉落改成「先骰件數」：原本比 dropBase／dropPity 的兩條換成比件數 */
test('困難掉裝備：件數比一般多，平均約 1.1～1.2 倍', () => {
  const avg = t => t.reduce((s, p, i) => s + p * (i + 1), 0);
  const r = avg(DROP_COUNT.hard) / avg(DROP_COUNT.normal);
  assert.ok(r > 1.1 && r < 1.2, '比值 ' + r.toFixed(3));
});
test('lootAfterWin 吃難度：同一個亂數，困難掉的件數比較多', () => {
  const run = { rk: 'grass', mk: 'coo', star: 1 };
  assert.equal(lootAfterWin({ gear: [] }, run, () => 0.5).length, 1);                            // 0.5 ≥ 一般的 0.4
  assert.equal(lootAfterWin({ gear: [] }, run, () => 0.5, difficultyOf('hard')).length, 2);      // 0.5 < 困難的 0.55
});
test('解鎖＝主線 1-7（草原 ★5，第一章通關），不用主線全通關', () => {
  assert.equal(HARD_UNLOCK_QUEST, '1-7');
  assert.equal(hardUnlocked(['1-1', '1-7'], [HARD_UNLOCK_QUEST]), true);
  assert.equal(hardUnlocked(['1-1'], [HARD_UNLOCK_QUEST]), false);
  assert.equal(hardUnlocked([], []), false); assert.equal(hardUnlocked(null, ['1-7']), false);
});
test('困難圖紙：機率倍率生效、保底場數減半', () => {
  const mk = Object.keys(MONSTERS).find(k => (MONSTERS[k].rare || []).length);
  assert.ok(mk, '要有會掉圖紙的魔物');
  const seq = vals => { let i = 0; return () => vals[Math.min(i++, vals.length - 1)]; };
  // BP_RATE=0.3：擲 0.5 一般模式不掉、困難 ×2（0.6）掉
  assert.equal(rollBlueprints({ bp: [], bpDry: {} }, mk, seq([0.5]), 1).length, 0);
  assert.ok(rollBlueprints({ bp: [], bpDry: {} }, mk, seq([0.5]), 2).length >= 1);
  // 保底 BP_PITY=5：乾旱 3 場一般不保底、困難（ceil(5/2)=3）保底
  assert.equal(rollBlueprints({ bp: [], bpDry: { [mk]: 3 } }, mk, seq([0.99]), 1).length, 0);
  assert.equal(rollBlueprints({ bp: [], bpDry: { [mk]: 3 } }, mk, seq([0.99, 0]), 2).length, 1);
});
test('困難：保護石掉落率比一般高（同一組 ×1.4，大樣本固定種子）', async () => {
  globalThis.window = { __NW_ENH__: true }; globalThis.location = { hostname: 'localhost' };
  try {
    const { rollStone } = await import('../../core/gear/enhance.js');
    assert.equal(DIFFICULTIES.hard.stoneMul, 1.4);
    let s = 12345; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
    const run = (mul, elite) => { let n = 0; for (let i = 0; i < 200000; i++) if (rollStone({ items: {} }, { win: true, star: 5, elite }, rnd, mul)) n++; return n / 200000; };
    const a = run(1, false), b = run(1.4, false), c = run(1, true), d = run(1.4, true);
    assert.ok(Math.abs(a - 0.02) < 0.002 && Math.abs(b - 0.028) < 0.002, `一般 ${a}、困難 ${b}`);
    assert.ok(Math.abs(c - 0.2) < 0.005 && Math.abs(d - 0.28) < 0.005, `菁英一般 ${c}、困難 ${d}`);
  } finally { delete globalThis.window; delete globalThis.location; }
});

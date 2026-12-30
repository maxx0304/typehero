import { test } from 'node:test';
import assert from 'node:assert/strict';
import { COLOR_ODDS, LOOT_TABLE, lootPool, pickLoot, rollColor, rollCount, rollLoot, gearLv } from '../../core/gear/loot.js';
import { GEAR_COLORS, GEAR_MAX } from '../../data/gear.js';
import { gearDef } from '../../core/gear/items.js';
/* 旗標 __NW_LOOT__ 2026-12-14 起預設開；這份測試測的是「旗標關」的舊行為，所以一開始就強制關（要測旗標開的地方自己設 true，用完 OFF() 回來） */
const OFF = () => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: false }; }; OFF();

/* 可重現的亂數 */
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test('顏色表：每一列加起來 100，沒有金色', () => {
  for (const [k, t] of Object.entries(COLOR_ODDS)) { assert.equal(Object.values(t).reduce((a, b) => a + b, 0), 100, `列 ${k}`); assert.ok(!('gold' in t)); }
});
test('rollColor：分布大致照表（★5 十萬次）；★1 不會出紫橙；菁英沒有灰', () => {
  const r = mulberry(1), n = 100000, c = {}; for (let i = 0; i < n; i++) { const k = rollColor(5, r); c[k] = (c[k] || 0) + 1; }
  for (const [k, w] of Object.entries(COLOR_ODDS[5])) assert.ok(Math.abs(c[k] / n * 100 - w) < 1, `${k} ${c[k] / n * 100}`);
  const r1 = mulberry(2); for (let i = 0; i < 5000; i++) assert.ok(['gray', 'green', 'blue'].includes(rollColor(1, r1)));
  const re = mulberry(3); for (let i = 0; i < 5000; i++) assert.notEqual(rollColor('elite', re), 'gray');
});
test('裝備表：47 件（新 29＋海岸 11＋舊 7），每件都認得、品質區間合理、金色不在區間外掉', () => {
  assert.equal(Object.keys(LOOT_TABLE).length, 47);
  for (const [k, d] of Object.entries(LOOT_TABLE)) { assert.ok(gearDef(k), k); assert.ok(d.lo >= 0 && d.hi <= GEAR_COLORS.indexOf('orange') && d.lo <= d.hi, `${k} 區間`); }
});
test('lootPool：草原咕咕＝咕咕套＋木系武器；森林咕咕＝疾風套；泡泡蛙只有草原有；炎牙狼草原沒有套裝', () => {
  const cg = lootPool('coo', 'grass'), cf = lootPool('coo', 'forest');
  assert.ok(cg.includes('coo_hat') && cg.includes('coo_g_vest') && cg.includes('coo_bow') && !cg.includes('coo_f_hat'));
  assert.ok(cf.includes('coo_f_hat') && cf.includes('coo_dagger') && !cf.includes('coo_hat'));
  assert.ok(lootPool('frog', 'forest').every(k => !LOOT_TABLE[k].set));   // 只剩武器（泡泡蛙不住森林，實際不會打到）
  assert.ok(lootPool('wolf', 'grass').every(k => !LOOT_TABLE[k].set));
});
test('pickLoot：區間內的才會被挑到；沒有就往下降、降到底往上找，不會掉空', () => {
  const r = mulberry(4);
  for (let i = 0; i < 2000; i++) {
    const p = pickLoot(lootPool('wolf', 'forest'), 'gray', [], r);   // 炎牙套最低綠、炎牙狼武器最低藍：灰要往上找
    assert.ok(p && GEAR_COLORS.indexOf(p.c) >= 1);
    const d = LOOT_TABLE[p.k]; assert.ok(d.lo <= GEAR_COLORS.indexOf(p.c) && GEAR_COLORS.indexOf(p.c) <= d.hi);
  }
  const hi = pickLoot(['wolf_f_hat'], 'orange', [], r); assert.equal(hi.c, 'purple');   // 橙降到紫（炎牙盔最高紫）
  assert.equal(pickLoot(['coo_hat'], 'orange', [], r).c, 'orange');   // 草原防具 2026-12-21 起灰～橙，橙直接中
  assert.equal(pickLoot([], 'gray', [], r), null);
});
test('pickLoot：還沒有的優先（約 7 成）', () => {
  const r = mulberry(5), pool = ['coo_hat', 'coo_gloves']; let fresh = 0; const n = 20000;
  for (let i = 0; i < n; i++) if (pickLoot(pool, 'gray', ['coo_hat'], r).k === 'coo_gloves') fresh++;
  assert.ok(Math.abs(fresh / n - (0.7 + 0.3 * 0.5)) < 0.02, String(fresh / n));
});
test('gearLv：草原 1～5、森林 6～10', () => { assert.deepEqual([1, 5].map(s => gearLv('grass', s)), [1, 5]); assert.deepEqual([1, 5].map(s => gearLv('forest', s)), [6, 10]); });
/* 2026-12-30 老師改掉落規則（先骰件數、每件各自骰顏色、至少 1 件）：原本測「22% 起點＋沒掉累進」的幾條換成下面這些 */
test('rollCount：一般 60／30／10、困難 45／40／15、菁英 0／85／15；幸運只放大 2 件以上', () => {
  const r = mulberry(6), n = 100000;
  const dist = (kind, luck) => { const c = [0, 0, 0, 0]; for (let i = 0; i < n; i++) c[rollCount(kind, luck, r)]++; return c.slice(1).map(x => x / n); };
  for (const [kind, want] of [['normal', [.6, .3, .1]], ['hard', [.45, .4, .15]], ['elite', [0, .85, .15]]])
    dist(kind, 0).forEach((p, i) => assert.ok(Math.abs(p - want[i]) < 0.01, `${kind} ${i + 1} 件 ${p}`));
  const lucky = dist('normal', 0.06); assert.ok(Math.abs(lucky[1] + lucky[2] - 0.4 * 1.06) < 0.01, String(lucky));
  assert.equal(rollCount('elite', 0.06, () => 0.9999), 2);
});
test('rollLoot：一定至少掉 1 件、最多 3 件；顏色高的排前面；欄位合法', () => {
  const r = mulberry(7);
  for (let i = 0; i < 5000; i++) {
    const o = rollLoot({ gear: [] }, { rk: 'grass', mk: 'coo', star: 3 }, r);
    assert.ok(o.drops.length >= 1 && o.drops.length <= 3);
    o.drops.forEach((d, j) => { assert.ok(Number.isInteger(d.r) && d.r >= 0 && d.r <= 100 && d.lv === 3 && gearDef(d.k)); if (j) assert.ok(GEAR_COLORS.indexOf(d.c) <= GEAR_COLORS.indexOf(o.drops[j - 1].c)); });
  }
});
test('rollLoot：骰到灰就是灰，就算那隻魔物的裝備平常最低是綠（炎牙狼）', () => {
  const o = rollLoot({ gear: [] }, { rk: 'forest', mk: 'wolf', star: 1 }, () => 0.001);   // 第一個亂數＝3 件、顏色全骰灰
  assert.ok(o.drops.length >= 1 && o.drops.every(d => d.c === 'gray' && lootPool('wolf', 'forest').includes(d.k)), JSON.stringify(o.drops));
});
test('rollLoot：同一場剛掉過的算已經有，優先給還沒有的', () => {
  const r = mulberry(12); let multi = 0, same = 0;
  for (let i = 0; i < 5000; i++) { const k = rollLoot({ gear: [] }, { rk: 'grass', mk: 'frog', star: 1 }, r).drops.map(d => d.k); if (k.length > 1) { multi++; if (new Set(k).size < k.length) same++; } }
  assert.ok(same / multi < 0.1, `${same}/${multi}`);   // 完全隨機約 2 成
});
test('preferNew：還沒有的優先；全都有了就整池抽', async () => {
  const { preferNew } = await import('../../core/gear/loot-count.js');
  assert.equal(preferNew(['a', 'b'], new Set(['a']), () => 0), 'b');
  assert.equal(preferNew(['a', 'b'], new Set(['a', 'b']), () => 0), 'a');
});
test('rollR：0～100 的整數，兩端都出得來', async () => {
  const { rollR } = await import('../../core/gear/loot.js');
  assert.equal(rollR(() => 0), 0); assert.equal(rollR(() => 0.999999), 100);
  const r = mulberry(8); for (let i = 0; i < 2000; i++) { const x = rollR(r); assert.ok(Number.isInteger(x) && x >= 0 && x <= 100); }
});
test('addLoot：放進背包、有 lv／r；背包滿了回 full、不放；lootOn 沒有 window 時是關的', async () => {
  const { addLoot, lootOn } = await import('../../core/gear/loot.js');
  const nw = { gear: [], eq: {} };
  const it = addLoot(nw, { k: 'coo_f_hat', c: 'purple', lv: 8, r: 70 }, 5);
  assert.deepEqual([it.k, it.c, it.lv, it.r, it.p, nw.gear.length], ['coo_f_hat', 'purple', 8, 70, 0, 1]);
  const full = { gear: Array.from({ length: GEAR_MAX }, (_, i) => ({ id: 'x' + i, k: 'cloth_hat', c: 'gray', p: 0, t: 0 })) };
  assert.equal(addLoot(full, { k: 'coo_hat', c: 'gray', lv: 1, r: 50 }), 'full'); assert.equal(full.gear.length, GEAR_MAX);
  assert.equal(lootOn(), false);
});
test('lootAfterWin：掉的全部放進背包、寫回隱性保底；背包只剩一格時顏色高的先放', async () => {
  const { lootAfterWin } = await import('../../core/gear/loot.js');
  const nw = { gear: [] };
  const got = lootAfterWin(nw, { rk: 'grass', mk: 'coo', star: 2 }, mulberry(9));
  assert.ok(got.length >= 1 && nw.gear.length === got.length && got.every(d => !d.full) && nw.lootPity);
  const almost = { gear: Array.from({ length: GEAR_MAX - 1 }, (_, i) => ({ id: 'x' + i, k: 'cloth_hat', c: 'gray', p: 0, t: 0 })) };
  const two = lootAfterWin(almost, { rk: 'forest', mk: 'wolf', star: 5, elite: true }, mulberry(10));
  assert.ok(two.length >= 2 && !two[0].full && two.slice(1).every(d => d.full) && almost.gear.length === GEAR_MAX);
  assert.ok(GEAR_COLORS.indexOf(two[0].c) >= GEAR_COLORS.indexOf(two[1].c));
});

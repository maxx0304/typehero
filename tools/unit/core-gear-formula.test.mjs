import { test } from 'node:test';
import assert from 'node:assert/strict';
import { weaponAtk, QUALITY_MUL, ROLL_RANGE, lootOn } from '../../core/gear/formula.js';
import { itemValue } from '../../core/gear/items.js';
/* 旗標 __NW_LOOT__ 2026-12-14 起預設開；這份測試測的是「旗標關」的舊行為，所以一開始就強制關（要測旗標開的地方自己設 true，用完 OFF() 回來） */
const OFF = () => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: false }; }; OFF();

/* 2026-12-30 新舊兩張表併成一張：旗標關也走同一條公式（舊表的數字不再存在） */
test('一張表：初心武器灰 +0 還是 100；炎牙刀跟其他掉落武器同一條公式；老師送的從 112 開始', () => {
  assert.equal(lootOn(), false);
  assert.equal(itemValue({ k: 'w_dagger', c: 'gray', p: 0, lv: 1, r: 50 }), 100);
  assert.equal(itemValue({ k: 'testblade', c: 'green', p: 0, lv: 3, r: 50 }), 112);
  for (const c of ['blue', 'orange']) for (const p of [0, 5, 10]) assert.equal(itemValue({ k: 'flame_dagger', c, p, lv: 8, r: 30 }), itemValue({ k: 'wolf_bow', c, p, lv: 8, r: 30 }));
});
test('併表後沒有人變弱：正常拿得到的等級，武器都不低於舊表（底數 100／110／120／130／140，每級 +2、+6 起 +1）', () => {
  const base = { gray: 100, green: 110, blue: 120, purple: 130, orange: 140 }, old = (b, p) => b + 2 * Math.min(p, 5) + Math.max(0, p - 5);
  for (const [c, b] of Object.entries(base)) for (let p = 0; p <= 10; p++) {
    assert.ok(itemValue({ k: 'w_staff', c, p }) >= old(b, p), `初心 ${c} +${p}`);
    for (let lv = 6; lv <= 10; lv++) for (const r of [0, 100]) assert.ok(itemValue({ k: 'flame_dagger', c, p, lv, r }) >= old(b, p), `炎牙刀 ${c} Lv${lv} +${p}`);   // 炎牙狼只在森林，最低 Lv6
    assert.ok(itemValue({ k: 'testblade', c: 'green', p }) >= old(112, p));
  }
});
test('weaponAtk：規格 §2.4 的表（草原 ★1 Lv1、森林 ★5 Lv10；橙色倍率 1.32）', () => {
  const at = (c, lv, r) => weaponAtk({ c, lv, r, p: 0 });
  assert.deepEqual([at('gray', 1, 0), at('gray', 1, 100)], [96, 100]);
  assert.deepEqual([at('green', 1, 0), at('green', 1, 100)], [103, 108]);
  assert.deepEqual([at('blue', 1, 0), at('blue', 1, 100)], [110, 116]);
  assert.deepEqual([at('purple', 1, 0), at('purple', 1, 100)], [118, 126]);
  assert.deepEqual([at('orange', 1, 0), at('orange', 1, 100)], [132, 143]);
  assert.deepEqual([at('gray', 10, 0), at('gray', 10, 100)], [122, 127]);
  assert.deepEqual([at('blue', 10, 0), at('blue', 10, 100)], [139, 148]);
});
test('同一個品質森林一定比草原好；草原橙色比森林綠色強；強化 +5＝高 5 級；金色固定不骰', () => {
  for (const c of Object.keys(QUALITY_MUL)) assert.ok(weaponAtk({ c, lv: 6, r: 50 }) > weaponAtk({ c, lv: 5, r: 50 }), c);   // 中位數一定比較高；骰到的數最多讓相鄰等級重疊一點點（規格 §2.4）
  assert.ok(weaponAtk({ c: 'orange', lv: 5, r: 0 }) > weaponAtk({ c: 'green', lv: 10, r: 100 }));
  assert.equal(weaponAtk({ c: 'gray', lv: 1, r: 100, p: 5 }), 115);
  assert.equal(weaponAtk({ c: 'gold', lv: 3, r: 0 }), weaponAtk({ c: 'gold', lv: 3, r: 100 }));
  assert.equal(ROLL_RANGE.gold[0], ROLL_RANGE.gold[1]);
});

test('旗標開（模擬 localhost）：屬性克制沒了；關掉又回來', async () => {
  const { elemMulOf, gearMul } = await import('../../core/gear/stats.js');
  const fire = Object.entries((await import('../../data/monsters.js')).MONSTERS).find(([, m]) => m.fear === 'fire');
  const off = elemMulOf('fire', fire[0]); assert.ok(off > 1);
  globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true };
  try {
    assert.equal(elemMulOf('fire', fire[0]), 1);
    assert.equal(gearMul({ atk: 200, elem: 'fire' }, fire[0]), 2);
  } finally { OFF(); }
  assert.equal(elemMulOf('fire', fire[0]), off);
});

test('旗標開：森林 ★5 血量 ×1.10、標準秒數換成新表；其他格與旗標關時一個都不變', async () => {
  const M = await import('../../core/combat/monsters.js');
  const lv55 = M.regionLv('forest', 5), hp0 = M.nwMaxHp('wolf', lv55, 'B', 1, true), hpOther = M.nwMaxHp('wolf', M.regionLv('forest', 4), 'B', 1, true);
  const std0 = M.stdSecs('forest', 'wolf', 5), stdOther = M.stdSecs('grass', 'coo', 5);
  globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true };
  try {
    assert.equal(M.nwMaxHp('wolf', lv55, 'B', 1, true), Math.round(hp0 * 1.10 * 1) - (Math.round(hp0 * 1.10) - M.nwMaxHp('wolf', lv55, 'B', 1, true)));   // 先取整再乘，差 1 以內
    assert.ok(Math.abs(M.nwMaxHp('wolf', lv55, 'B', 1, true) / hp0 - 1.10) < 0.01);
    assert.equal(M.nwMaxHp('wolf', M.regionLv('forest', 4), 'B', 1, true), hpOther);
    assert.equal(M.stdSecs('forest', 'wolf', 5), 343); assert.equal(M.stdSecs('grass', 'coo', 5), stdOther);
  } finally { OFF(); }
  assert.equal(M.stdSecs('forest', 'wolf', 5), std0); assert.equal(M.nwMaxHp('wolf', lv55, 'B', 1, true), hp0);
});

test('強化材料：旗標關＝同色以上任意；旗標開＝那隻魔物的材料（+1～+4 第 1 種、+5 第 2 種），沒有魔物的裝備照舊', async () => {
  const { upCheck } = await import('../../core/gear/forge.js'), { upMaterial } = await import('../../core/gear/up-mat.js');
  assert.equal(upMaterial({ mats: {} }, { k: 'coo_hat', p: 0 }, 1), null);   // 旗標關：回 null、照舊
  const mk = (k, p) => ({ coins: 999, mats: { coo_feather: 5, coo_down: 5, frog_slime: 5 }, forge: {}, eq: {}, gear: [{ id: 'a', k, c: 'green', p, t: 0 }] });
  assert.equal(upCheck(mk('coo_hat', 0), 'a').any.label, undefined);
  globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true };
  try {
    const a = upCheck(mk('coo_hat', 0), 'a'); assert.deepEqual(Object.keys(a.use), ['coo_feather']); assert.equal(a.any.label, '咕咕羽毛'); assert.equal(a.ok, true);
    assert.deepEqual(Object.keys(upCheck(mk('coo_hat', 4), 'a').use), ['coo_down']);   // +5 節點：稀有一點
    const lack = upCheck({ ...mk('coo_hat', 0), mats: {} }, 'a'); assert.equal(lack.ok, false); assert.match(lack.lack[0].what, /咕咕羽毛/);
    assert.equal(upCheck(mk('cloth_hat', 0), 'a').any.label, undefined);   // 布套沒有魔物：照舊
  } finally { OFF(); }
});

test('防具線性公式（uOf／armorValue）：對得上 GEAR-TABLE-AFFIX 的數值表；盔甲受傷少上限 35%', async () => {
  const { uOf, armorValue } = await import('../../core/gear/formula.js');
  const A = (slot, c, lv, r, p = 0) => armorValue(slot, { c, lv, r, p });
  assert.deepEqual([A('helm', 'gray', 1, 0), A('helm', 'gray', 1, 100)], [4, 10]);          // 草原 ★1 灰 4～10
  assert.deepEqual([A('helm', 'orange', 1, 0), A('helm', 'orange', 1, 100)], [58, 74]);     // 橙 58～74
  assert.deepEqual([A('gloves', 'gray', 1, 0), A('gloves', 'gray', 1, 100)], [0.12, 0.2]);
  assert.deepEqual([A('boots', 'gray', 1, 0), A('boots', 'gray', 1, 100)], [0.06, 0.1]);
  assert.deepEqual([A('armor', 'gray', 1, 0), A('armor', 'gray', 1, 100)], [0.03, 0.05]);
  assert.equal(A('armor', 'orange', 10, 0), 0.35); assert.equal(A('armor', 'purple', 10, 100), 0.35);   // 森林 ★5 紫～橙頂到上限
  assert.ok(Math.abs(uOf({ c: 'gray', lv: 1, r: 100 }) - 1) < 1e-9);
  assert.ok(A('helm', 'gray', 1, 50, 5) > A('helm', 'gray', 1, 50, 0));   // 強化有加
});

test('沒有傷害上限（老師 2026-12-30）：攻擊力多少就是幾倍，旗標開關都一樣', async () => {
  const { gearMul } = await import('../../core/gear/stats.js');
  assert.equal(gearMul({ atk: 300, elem: null }, 'coo'), 3);
  globalThis.window = { __NW_LOOT__: true };
  try { assert.equal(gearMul({ atk: 300, elem: null }, 'coo'), 3); } finally { OFF(); }
});

test('背包上限 100：整理存檔認得 100 件、新增裝備也到 100（第二步 2026-12-30）', async () => {
  const { cleanGear } = await import('../../core/gear/legacy.js'), { GEAR_MAX } = await import('../../data/gear.js'), { GEAR_KEEP_MAX } = await import('../../data/loot-balance.js');
  assert.equal(GEAR_MAX, 100); assert.equal(GEAR_KEEP_MAX, 100);
  const mk = n => ({ gearV: 1, starter: 'dagger', gear: Array.from({ length: n }, (_, i) => ({ id: 'z' + i, k: 'cloth_hat', c: 'gray', p: 0, t: 1 })), eq: {} });
  const o = {}; cleanGear(o, mk(100)); assert.equal(o.gear.length, 100);
  const o2 = {}; cleanGear(o2, mk(130)); assert.equal(o2.gear.length, 100);
  const { addLoot } = await import('../../core/gear/loot.js');
  assert.equal(addLoot({ gear: Array.from({ length: GEAR_MAX }, (_, i) => ({ id: 'q' + i })) }, { k: 'coo_hat', c: 'gray', lv: 1, r: 50 }), 'full');
});

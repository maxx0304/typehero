import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LOOT_PITY } from '../../data/loot-pity.js';
import { LOOT_TABLE, rollLoot, lootAfterWin } from '../../core/gear/loot.js';
import { pityFires, pityOf } from '../../core/gear/pity.js';
import { normalizeNw, defaultNw } from '../../core/save/normalize.js';
import { GEAR_COLORS } from '../../data/gear.js';
/* 隱性保底（nw.lootPity）：紫（橙）連續掉了一定件數沒出，下一件逐步提高、到上限必出 */
globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true };
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rank = c => GEAR_COLORS.indexOf(c);
const P = LOOT_PITY.purple, O = LOOT_PITY.orange;

test('pityFires：start 以前不觸發也不吃亂數；到 hard-1 必出；中間線性升高', () => {
  const never = () => { throw new Error('不該擲'); };
  assert.equal(pityFires(P.start - 1, P, never), false);
  assert.equal(pityFires(P.hard - 1, P, never), true);
  assert.equal(pityFires(P.hard + 50, P, never), true);   // 累積超過上限也只是必出一次
  const r = mulberry(1); let hit = 0; const n = 20000, mid = P.start;   // 第一個有機會的件數：機率 1/(hard-start)
  for (let i = 0; i < n; i++) if (pityFires(mid, P, r)) hit++;
  assert.ok(Math.abs(hit / n - 1 / (P.hard - P.start)) < 0.02, String(hit / n));
});

test('保底：連續掉落，距離上一件紫以上不會超過 hard 件、橙不會超過 hard 件（多組種子，兩區、一般與困難）', () => {
  for (const [rk, mk, diff] of [['grass', 'coo', undefined], ['forest', 'wolf', undefined], ['forest', 'shroom', { id: 'hard' }]]) {
    for (let seed = 1; seed <= 150; seed++) {
      const r = mulberry(seed * 31), nw = { gear: [] };
      for (let i = 0; i < 400; i++) {
        lootAfterWin(nw, { rk, mk, star: 1 + (i % 5), elite: i % 7 === 0 }, r, diff); nw.gear.length = 0;
        assert.ok(nw.lootPity.purple < P.hard, `紫 ${rk}/${mk} seed ${seed} 連續 ${nw.lootPity.purple} 件`);
        assert.ok(nw.lootPity.orange < O.hard, `橙 ${rk}/${mk} seed ${seed} 連續 ${nw.lootPity.orange} 件`);
      }
    }
  }
});

/* 2026-12-30 一場可能好幾件、每件各自更新計數：原本看單一件與「沒掉」的斷言改成看整場 */
test('保底：計數到上限的那一件一定是紫（橙優先）；出了就重置；出橙兩個都重置', () => {
  const r = mulberry(2);
  const a = rollLoot({ gear: [], lootPity: { purple: P.hard - 1, orange: 0 } }, { rk: 'forest', mk: 'coo', star: 1, elite: true }, r);
  assert.ok(a.drops.some(d => rank(d.c) >= rank('purple'))); assert.ok(a.pity.purple < a.drops.length);
  const b = rollLoot({ gear: [], lootPity: { purple: 3, orange: O.hard - 1 } }, { rk: 'forest', mk: 'coo', star: 1, elite: true }, r);
  assert.equal(b.drops[0].c, 'orange'); assert.ok(b.pity.orange < b.drops.length);
  const c = rollLoot({ gear: [], lootPity: { purple: 0, orange: 0 } }, { rk: 'grass', mk: 'coo', star: 1, elite: true }, () => 0.01);   // 菁英最低色：沒保底、也沒出紫
  assert.deepEqual(c.pity, { purple: c.drops.length, orange: c.drops.length });
});

test('保底：掉了灰／綠／藍每件各 +1', () => {
  const nw = { gear: [], lootPity: { purple: 4, orange: 9 } };
  const got = lootAfterWin(nw, { rk: 'grass', mk: 'coo', star: 1 }, () => 0.9999);   // 1 件、藍
  assert.equal(got.length, 1); assert.deepEqual(nw.lootPity, { purple: 5, orange: 10 });
});

test('保底：這隻魔物這一區沒有能出該色的裝備 → 不卡死、不消耗也不重置，留到下次', () => {
  LOOT_TABLE.zz_a = { mk: 'zz', set: null, slot: 'helm', lo: 0, hi: 2 }; LOOT_TABLE.zz_b = { mk: 'zz', set: null, slot: 'gloves', lo: 0, hi: 2 };   // 只有灰～藍的假魔物
  try {
    const r = mulberry(3); let pity = { purple: 99, orange: 99 };
    for (let i = 0; i < 30; i++) {
      const o = rollLoot({ gear: [], bpDry: {}, lootPity: pity }, { rk: 'grass', mk: 'zz', star: 5, elite: true }, r);
      assert.ok(o.drops.length && o.drops.every(d => rank(d.c) <= rank('blue')), JSON.stringify(o.drops));
      assert.equal(o.pity.purple, pity.purple + o.drops.length); assert.equal(o.pity.orange, pity.orange + o.drops.length); pity = o.pity;
    }
    const real = rollLoot({ gear: [], lootPity: pity }, { rk: 'forest', mk: 'coo', star: 1, elite: true }, r);   // 換到能出的魔物：馬上補一次（橙優先）
    assert.equal(real.drops.filter(d => d.c === 'orange').length >= 1, true); assert.ok(real.pity.purple < real.drops.length && real.pity.orange < real.drops.length);
  } finally { delete LOOT_TABLE.zz_a; delete LOOT_TABLE.zz_b; }
});

test('保底：掉的裝備一定在自己的品質區間內（強制出的紫／橙也是）', () => {
  const r = mulberry(4);
  for (let i = 0; i < 3000; i++) {
    const rk = i % 2 ? 'forest' : 'grass', mk = ['coo', 'shroom', 'frog', 'wolf'][i % 4];
    const o = rollLoot({ gear: [], bpDry: {}, lootPity: { purple: P.hard, orange: i % 3 ? 0 : O.hard } }, { rk, mk, star: 3, elite: true }, r);
    for (const x of o.drops) { const d = LOOT_TABLE[x.k], ci = rank(x.c); if (x.c !== 'gray') assert.ok(d.lo <= ci && ci <= d.hi, `${x.k} ${x.c}`); }   // 灰例外：骰到灰就是灰
  }
});

test('保底：長期仍有隨機性（顏色不是固定的）、沒到保底前不強制', () => {
  const r = mulberry(5), seen = new Set();
  for (let i = 0; i < 300; i++) rollLoot({ gear: [], lootPity: { purple: 0, orange: 0 } }, { rk: 'forest', mk: 'coo', star: 3, elite: true }, r).drops.forEach(d => seen.add(d.c));
  assert.ok(seen.size >= 3 && seen.has('green'), [...seen].join());
});

test('舊存檔相容：沒有 lootPity 補 0；壞值清成 0；好值保留；rollLoot／lootAfterWin 沒欄位也能跑並寫回', () => {
  assert.deepEqual(normalizeNw({}).lootPity, { purple: 0, orange: 0 });
  assert.deepEqual(defaultNw().lootPity, { purple: 0, orange: 0 });
  assert.deepEqual(normalizeNw({ lootPity: { purple: 5, orange: 'x' } }).lootPity, { purple: 5, orange: 0 });
  assert.deepEqual(normalizeNw({ lootPity: { purple: -3, orange: 7.9 } }).lootPity, { purple: 0, orange: 7 });
  assert.deepEqual(normalizeNw({ lootPity: 'bad' }).lootPity, { purple: 0, orange: 0 });
  assert.deepEqual(pityOf({}), { purple: 0, orange: 0 });
  const nw = { gear: [], bpDry: {} }; const d = lootAfterWin(nw, { rk: 'forest', mk: 'coo', star: 5, elite: true }, mulberry(6));
  assert.ok(d.length && nw.lootPity && Number.isInteger(nw.lootPity.purple));
});

test('applyPity／nextPity：只往上改顏色；紫以上、橙各自歸 0', async () => {
  const { applyPity, nextPity } = await import('../../core/gear/pity.js');
  const pool = ['coo_bow'], never = () => { throw new Error('不該擲'); };   // 灰～橙的武器
  assert.equal(applyPity(pool, 'orange', { purple: 99, orange: 99 }, never), 'orange');   // 已經是橙：不動、不擲
  assert.equal(applyPity(pool, 'gray', { purple: 0, orange: 0 }, never), 'gray');
  assert.equal(applyPity(pool, 'blue', { purple: P.hard, orange: 0 }, () => 0), 'purple');
  assert.equal(applyPity(pool, 'purple', { purple: 0, orange: O.hard }, () => 0), 'orange');
  assert.deepEqual(nextPity({ purple: 3, orange: 5 }, 'blue'), { purple: 4, orange: 6 });
  assert.deepEqual(nextPity({ purple: 3, orange: 5 }, 'purple'), { purple: 0, orange: 6 });
  assert.deepEqual(nextPity({ purple: 3, orange: 5 }, 'orange'), { purple: 0, orange: 0 });
});

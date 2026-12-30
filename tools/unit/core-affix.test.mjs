/* 詞條系統第一階段（docs/GEAR-SPEC.md）：擲詞條、加總上限、新防禦公式、存檔補詞條、旗標關＝舊行為。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const ON = () => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_AFFIX__: true, __NW_LOOT__: true }; };
const OFF = () => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_AFFIX__: false, __NW_LOOT__: true }; };
ON();
const { AFFIX, RARITY_W } = await import('../../data/affixes.js');
const { rollAffixes, seededRng, SLOTS_BY_COLOR } = await import('../../core/gear/affix-roll.js');
const { sumAffix, maxTier, tierOf, capEffect } = await import('../../core/gear/affix-sum.js');
const { defOf, cutOf, helmHp } = await import('../../core/gear/def2.js');
const { backfillAffixes } = await import('../../core/gear/affix-migrate.js');
const { itemValue } = await import('../../core/gear/items.js');
const { affixOn } = await import('../../core/gear/affix-flag.js');
const { gearCardModel } = await import('../../core/gear/card.js');
const SLOTS = ['weapon', 'helm', 'armor', 'gloves', 'boots'];
const rng = seed => seededRng('t' + seed);

test('詞條表：32 條、鍵齊全、T 階 4 段、經濟類武器不出', () => {
  assert.equal(Object.keys(AFFIX).length, 32);
  for (const [k, a] of Object.entries(AFFIX)) { assert.equal(a.t.length, 4, k); assert.ok(a.cap > 0 && a.slots.length, k); }
  for (const k of ['coin', 'drop', 'exp']) assert.ok(!AFFIX[k].slots.includes('weapon'), k);
});
test('擲詞條：槽數依品質、前後綴各 ≤ 2、不重複、階 ≤ 裝備等級最高階、稀有度門檻、武器不出經濟類', () => {
  const R = { 1: 1, 2: 2, 3: 3, 4: 4 };
  for (const c of ['gray', 'green', 'blue', 'purple', 'orange']) for (const slot of SLOTS) for (const lv of [1, 4, 7, 10]) for (let s = 0; s < 60; s++) {
    const af = rollAffixes(slot, c, lv, rng(s + lv));
    assert.ok(af.length <= SLOTS_BY_COLOR[c]);
    if (['armor', 'weapon'].includes(slot) && c !== 'gray') assert.equal(af.length, SLOTS_BY_COLOR[c], `${slot}${c}`);
    assert.equal(new Set(af.map(a => a.k)).size, af.length);
    assert.ok(af.filter(a => AFFIX[a.k].g === 'P').length <= 2 && af.filter(a => AFFIX[a.k].g === 'S').length <= 2);
    assert.ok(af.filter(a => AFFIX[a.k].luck).length <= 1);
    for (const a of af) {
      const d = AFFIX[a.k]; assert.ok(d.slots.includes(slot));
      assert.ok(RARITY_W[R[d.r]][c] > 0, `${a.k} 不該出在 ${c}`);
      assert.ok(a.v >= d.t[0][0] - 1e-9 && a.v <= d.t[maxTier(lv) - 1][1] + 1e-9, `${a.k} ${a.v} lv${lv}`);
      assert.ok(tierOf(a.k, a.v, lv) <= maxTier(lv));
      if (slot === 'weapon') assert.ok(!['coin', 'drop', 'exp'].includes(a.k));
    }
  }
});
test('擲詞條：確定性（同種子同結果）；灰色 0 條；rng 可注入', () => {
  const a = rollAffixes('gloves', 'orange', 10, seededRng('x1')), b = rollAffixes('gloves', 'orange', 10, seededRng('x1'));
  assert.deepEqual(a, b); assert.equal(a.length, 4);
  assert.deepEqual(rollAffixes('armor', 'gray', 10, rng(1)), []);
  assert.equal(maxTier(3), 1); assert.equal(maxTier(6), 2); assert.equal(maxTier(9), 3); assert.equal(maxTier(10), 4);
});
test('加總：每個部位塞滿所有能出的詞條、全取 T4 上緣——全身總量不超過上限', () => {
  const items = SLOTS.map(slot => ({ af: Object.entries(AFFIX).filter(([, a]) => a.slots.includes(slot)).map(([k, a]) => ({ k, v: a.t[3][1] })) }));
  const s = sumAffix(items);
  for (const [k, v] of Object.entries(s.cap)) assert.ok(v <= AFFIX[k].cap + 1e-9, k);
  assert.ok(s.dmg <= 12 && s.hp + s.barrier <= 16 && s.def <= 22);
  assert.equal(s.dmg, 12); assert.equal(s.def, 22);
  assert.equal(capEffect('g_dmg', 99), 12); assert.equal(capEffect('atk', 99), 6);
  assert.ok(s.atkPct <= 4 + 1e-9 && s.crit <= 10 + 1e-9);   // 神聖折進強襲與會心後仍受上限
});
test('新防禦公式：對得上 GEAR-SPEC §3 表（整身 4 件、骰 50）', () => {
  const body = (c, lv, p) => SLOTS.slice(1).reduce((s, sl) => s + defOf(sl, { c, lv, p, r: 50 }), 0);
  const cell = (c, lv, p, mlv) => { const d = body(c, lv, p); return [d, Math.round(cutOf(d, mlv) * 1000) / 10]; };
  assert.deepEqual(cell('gray', 1, 0, 1), [5, 3.7]);        // 灰 草原★1
  assert.deepEqual(cell('orange', 6, 5, 10), [64, 13.8]);    // 橙+5 森林★1
  assert.deepEqual(cell('orange', 10, 5, 22), [106, 12.2]);  // 橙+5 森林★5
  assert.deepEqual(cell('orange', 3, 5, 7), [32, 9.4]);      // 橙+5 草原★3
  assert.deepEqual(cell('blue', 3, 5, 7), [19, 5.8]);        // 藍+5 草原★3
  assert.deepEqual(cell('purple', 8, 5, 16), [65, 10.1]);    // 紫+5 森林★3
  assert.deepEqual(cell('gray', 10, 0, 22), [34, 4.3]);      // 灰+0 森林★5
  assert.equal(Math.round(cutOf(106, 1) * 100), 18);          // 錯位：橙打 Lv1 魔物碰到 18% 上限
  assert.equal(helmHp({ c: 'orange', lv: 10, p: 5, r: 50 }), 22);   // 橙 Lv10 +5 頭盔生命 +22
});
test('itemValue：旗標開防具改點數，旗標關＝舊公式', () => {
  const it = { k: 'shroom_f_vest', c: 'orange', lv: 10, r: 50, p: 5 };
  assert.equal(itemValue(it), 49);
  OFF(); assert.equal(affixOn(), false);
  const old = itemValue(it); assert.ok(old < 1 && old > 0.05, String(old));
  ON();
});
test('存檔補詞條：冪等、確定性、不動初心武器與已有的詞條；旗標關完全不動', () => {
  const mk = () => ({ gear: [{ id: 'a1', k: 'shroom_f_vest', c: 'orange', p: 0, lv: 10, r: 50 }, { id: 'a2', k: 'coo_g_boots', c: 'blue', p: 2, lv: 6, r: 50, af: [{ k: 'def', v: 3 }] }, { id: 'g0', k: 'w_staff', c: 'gray', p: 0, s: 1, lv: 1, r: 50 }, { id: 'a3', k: 'coo_hat', c: 'purple', p: 0, lv: 8, r: 50 }] });
  const a = mk(), b = mk();
  assert.equal(backfillAffixes(a), 3); backfillAffixes(b);
  assert.deepEqual(a.gear, b.gear);
  const snap = JSON.stringify(a);
  assert.equal(backfillAffixes(a), 0); assert.equal(JSON.stringify(a), snap);
  assert.deepEqual(a.gear.map(g => (g.af || []).length), [4, 2, 0, 3]);
  assert.deepEqual(a.gear[1].af[0], { k: 'def', v: 3 }); assert.equal(a.afV, 1);
  OFF(); const c = mk(); assert.equal(backfillAffixes(c), 0); assert.ok(c.gear.every(g => !g.af || g.af.length <= 1)); assert.equal(c.afV, undefined); ON();
});
test('卡片資料：旗標開回傳真實詞條（階名、前後綴）；旗標關維持舊的空槽', () => {
  const it = { id: 'z', k: 'coo_f_gloves', c: 'purple', p: 0, lv: 8, r: 50, af: [{ k: 'atk', v: 2.5 }, { k: 'shield', v: 0.09 }, { k: 'guard', v: 3 }] };
  const m = gearCardModel({ gear: [it], eq: {} }, it);
  assert.equal(m.affix.have, 3); assert.equal(m.affix.pre.list[0].name, '憤怒'); assert.equal(m.affix.suf.list.length, 2);
  assert.equal(m.affix.pre.list[0].tier, 3);
  OFF(); const m2 = gearCardModel({ gear: [it], eq: {} }, it); assert.equal(m2.affix.cap, 3); assert.equal(m2.affix.pre.list[0].k, 'atk'); ON();
});
test('其餘匯出：卡片詞條模型、戰力加成、補骰入口、舉盾秒、五格加總', async () => {
  const { affixModel } = await import('../../core/gear/affix-card.js'), { lootAf } = await import('../../core/gear/affix-migrate.js');
  const { affixPower } = await import('../../core/gear/affix-sum.js'), { affixView } = await import('../../core/gear/affix-view.js');
  const { armorValue2, shieldSec } = await import('../../core/gear/def2.js'), { withAffixes } = await import('../../core/gear/stats2.js');
  const it = { c: 'orange', lv: 10, p: 0, r: 50, af: [{ k: 'atk', v: 3.5 }, { k: 'leech', v: 2 }] };
  assert.equal(affixModel(it).have, 2); assert.equal(affixView({ k: 'atk', v: 3.5 }, 10).name, '威嚇');
  { const { AFFIX: D } = await import('../../data/affixes.js'); const seen = Object.values(D).filter(d => d.tn).map(d => d.tn.join()); assert.equal(new Set(seen).size, seen.length, '各詞條的四階名稱組不可重複'); }
  assert.equal(affixPower(it), 8);   // 鋒利 T4＝4、吸血 T4＝4（第二階段已接線，兩條都算）
  assert.deepEqual(lootAf({ k: 'shroom_f_vest', c: 'orange', lv: 10 }, rng(9)).af.length, 4);
  assert.equal(armorValue2('armor', it), defOf('armor', it)); assert.equal(armorValue2('boots', it), defOf('boots', it)); assert.ok(shieldSec(it) > 0.05);
  const s = withAffixes({ atk: 100, hp: 10, shield: 1.5, def: 50 }, [{ af: [{ k: 'atk', v: 4 }, { k: 'def', v: 5 }, { k: 'hp', v: 3 }, { k: 'barrier', v: 6 }] }]);
  assert.deepEqual([s.atk, s.def, s.hp, s.barrier], [104, 55, 13, 6]);
});
test('說明窗內容：有機率／冷卻才有 facts、範圍與目前值同階、藥師標還沒開放、空槽一句話', async () => {
  const { affixTip, emptyTip, affixView } = await import('../../core/gear/affix-view.js'), { FXC } = await import('../../core/combat/affix-fx.js');
  const f = affixTip({ k: 'freeze', v: 9 }, 10);
  assert.equal(f.tier, 4); assert.equal(f.range, '8～10%'); assert.equal(f.cur, '9%'); assert.ok(f.desc.includes('9%') && !f.desc.includes('25 秒'));
  assert.ok(f.facts.some(x => x.includes(String(FXC.ccCd))) && f.facts.some(x => x.includes(String(FXC.freezeSecs))) && !f.pending);
  const a = affixTip({ k: 'atk', v: 3 }, 10); assert.deepEqual(a.facts, []); assert.equal(a.cur, '+3'); assert.equal(a.range, '+3～4');
  const p = affixTip({ k: 'potion', v: 9 }, 10); assert.equal(p.pending, true); assert.equal(p.facts.length, 0);
  assert.ok(affixTip({ k: 'dr', v: 3 }, 10).desc.length < 24); assert.equal(affixTip({ k: 'shield', v: 0.11 }, 10).cur, '+0.11 秒');
  assert.equal(affixView({ k: 'freeze', v: 9 }, 10).short, '9%');
  assert.ok(emptyTip('pre').includes('前綴') && emptyTip('suf').includes('後綴') && emptyTip('closed').includes('還沒開放'));
  for (const k of Object.keys(AFFIX)) { const d = AFFIX[k], t = affixTip({ k, v: d.t[3][1] }, 10); assert.ok(t.desc && !t.desc.includes('{') && t.range, k); }
});

test('詞條傾向：掉牠的魔物決定哪幾個詞條權重 ×3；部位限制照舊；沒有魔物的裝備沒有傾向', async () => {
  const { affixPool } = await import('../../core/gear/affix-pool.js'), { leanOf } = await import('../../core/gear/affix-lean.js');
  const w = (pool, k) => (pool.find(p => p[0] === k) || [])[2];
  assert.deepEqual(leanOf('cloth_hat'), []); assert.ok(leanOf('wolf_bow').includes('burn'));
  assert.equal(w(affixPool('weapon', 'purple', [], leanOf('wolf_bow')), 'burn'), 3 * w(affixPool('weapon', 'purple'), 'burn'));
  assert.equal(w(affixPool('weapon', 'purple', [], leanOf('wolf_bow')), 'crit'), w(affixPool('weapon', 'purple'), 'crit'));
  assert.deepEqual(affixPool('boots', 'orange', [], leanOf('wolf_bow')).map(p => p[0]), affixPool('boots', 'orange').map(p => p[0]));
});

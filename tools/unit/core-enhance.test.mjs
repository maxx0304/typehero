/* 強化開放到 +10＋保護石（docs/SPEC-ENHANCE-10.md）：成功率表、降級規則、保護石、一天高段上限、舊存檔相容、保護石掉落、+N 數字三階。
   旗標 ENH.on 預設開（3.18.30）；用 window.__NW_ENH__ 強制（localhost 才讀），「旗標關」的測試明確傳 false。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const flags = (o = {}) => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: false, ...o }; };
flags();
const { ENH, UP_TABLE, upMax } = await import('../../data/enhance.js');
const { upCost, upCheck, doUpgrade, doUpgradeX, rollStone, hiUsed, stoneOf } = await import('../../core/gear/enhance.js');
const { doUpgrade: viaForge, giveGear } = await import('../../core/gear/forge.js');
const { slotValue, gearPowerOf, itemValue } = await import('../../core/gear/items.js');
const { cleanGear } = await import('../../core/gear/legacy.js');
const { defaultNw, normalizeNw, normalizeShop } = await import('../../core/save/normalize.js');
const { shopList, shopBuy } = await import('../../screens/shop.js');
const { plusTier, plusHtml, PLUS_TIERS, plusCss } = await import('../../art/plus-tier.js');
const { GEAR_MAX_P } = await import('../../data/gear.js');

const DAY = 20000 * 86400000, T0 = DAY + 6 * 3600000;
const mk = (p, c = 'green', extra = {}) => {
  const nw = defaultNw(); nw.coins = 99999; nw.mats = { coo_down: 50, wolf_fang: 50, coo_feather: 50 };
  nw.gear = [{ id: 'a', k: 'cloth_hat', c, p, t: 0 }, { id: 'g0', k: 'w_staff', c: 'gray', p: 0, t: 0, s: 1 }]; nw.eq.weapon = 'g0';
  Object.assign(nw, extra); return nw;
};
const seq = (...v) => { let i = 0; return () => v[i++ % v.length]; };

test('旗標關：最高 +5、+5 以上不能強化，舊行為一個字不變', () => {
  flags({ __NW_ENH__: false }); assert.equal(ENH.on, false); assert.equal(upMax(), 5);
  assert.equal(upCost({ p: 5, c: 'gray' }), null);
  assert.deepEqual(upCost({ p: 0, c: 'blue' }), { coins: 60, mats: 1 });
  const ck = upCheck(mk(5), 'a'); assert.equal(ck.ok, false); assert.match(ck.why, /\+6 以上之後開放/);
  const nw = mk(4); const it = doUpgrade(nw, 'a', undefined, { rnd: () => 0.99 }); assert.equal(it.p, 5);   // +1～+5 一定成功，不看亂數
  assert.equal(giveGear(mk(0), 'cloth_hat', 'gray', 9, 1, T0).p, 5);   // 老師送的夾到現在能強化到幾
});
test('旗標開：成功率表 80／65／50／40／30、+6～+7 失敗不降、+8～+10 一半降', () => {
  flags({ __NW_ENH__: true }); assert.equal(upMax(), 10);
  assert.deepEqual(UP_TABLE.slice(5).map(r => r.r), [.8, .65, .5, .4, .3]);
  assert.deepEqual(UP_TABLE.slice(5).map(r => r.drop), [0, 0, .5, .5, .5]);
  assert.deepEqual(UP_TABLE.slice(5).map(r => r.hi || 0), [0, 0, 1, 1, 1]);
  assert.equal(upCost({ p: 10, c: 'gray' }), null);
  /* 字元 110／115／150／210／300（3.18.30 新曲線，後段拉高）× 顏色倍率（灰 1 綠 2 藍 3）、材料 2／2／2／2／3（3.18.30 放寬：原 3／3／4／4／5） */
  for (const [p, coins, mats] of [[5, 110, 2], [6, 115, 2], [7, 150, 2], [8, 210, 2], [9, 300, 3]]) for (const [c, m] of [['gray', 1], ['green', 2], ['blue', 3]]) assert.deepEqual([upCost({ p, c }).coins, upCost({ p, c }).mats], [coins * m, mats]);
  /* +6：成功／失敗不變（rnd 擲 .79 成功、.8 失敗） */
  let nw = mk(5), r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.79), now: T0 }); assert.deepEqual([r.out, r.it.p], ['ok', 6]);
  nw = mk(5); r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.8), now: T0 }); assert.deepEqual([r.out, r.it.p], ['same', 5]);
  nw = mk(6); r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.99), now: T0 }); assert.deepEqual([r.out, r.it.p], ['same', 6], '+7 失敗也不降');
  /* +8 以上失敗：第二個亂數 < .5 降一級、否則不變 */
  nw = mk(7); r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.99, .49), now: T0 }); assert.deepEqual([r.out, r.it.p], ['drop', 6]);
  nw = mk(7); r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.99, .5), now: T0 }); assert.deepEqual([r.out, r.it.p], ['same', 7]);
  nw = mk(9); r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.29), now: T0 }); assert.deepEqual([r.out, r.it.p], ['ok', 10]);
  assert.equal(nw.forge.top, 10); assert.equal(viaForge(mk(5), 'a', undefined, { rnd: () => 0, now: T0 }).p, 6, 'forge.js 原名再出口');
});
test('失敗照扣字元與材料；ups 只在成功時加、top 掉級不減；掉到最低 +6', () => {
  flags({ __NW_ENH__: true });
  const nw = mk(7, 'blue', { forge: { made: 0, ups: 3, top: 8, gift: 0 } }); const c0 = nw.coins, m0 = Object.values(nw.mats).reduce((a, b) => a + b, 0);
  const r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.99, 0), now: T0 });
  assert.equal(r.out, 'drop'); assert.equal(nw.coins, c0 - 150 * 3);
  assert.equal(Object.values(nw.mats).reduce((a, b) => a + b, 0), m0 - 2, '藍色 +6 起收綠色以上，+8 要 2 個（3.18.30 放寬）');
  assert.deepEqual([nw.forge.ups, nw.forge.top, nw.forge.tries, nw.forge.fails, nw.forge.drops], [3, 8, 1, 1, 1]);
  for (let p = 7; p <= 9; p++) { const n = mk(p); n.coins = 1e6; const x = doUpgradeX(n, 'a', undefined, { rnd: seq(.99, 0), now: T0 }); assert.ok(x.it.p >= 6); }
});
test('藍色裝備 +6 起用綠色以上材料；灰色要灰以上', () => {
  flags({ __NW_ENH__: true });
  const nw = mk(5, 'blue'); nw.mats = { coo_down: 10 };   // 綠材料？coo_down 是灰
  const ck0 = upCheck(nw, 'a'); assert.equal(ck0.ok, true, '灰材料不夠？' + ck0.why);
});
test('保護石：只在要掉級那次碎掉；成功、不變都不扣；useStone 關就照掉', () => {
  flags({ __NW_ENH__: true });
  let nw = mk(7, 'green', { items: { protectStone: 2 } }), r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.99, 0), now: T0 });
  assert.deepEqual([r.out, r.it.p, nw.items.protectStone, nw.forge.saved], ['saved', 7, 1, 1]);
  nw = mk(7, 'green', { items: { protectStone: 2 } }); r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.99, .9), now: T0 }); assert.deepEqual([r.out, nw.items.protectStone], ['same', 2]);
  nw = mk(7, 'green', { items: { protectStone: 2 } }); r = doUpgradeX(nw, 'a', undefined, { rnd: seq(0), now: T0 }); assert.deepEqual([r.out, nw.items.protectStone], ['ok', 2]);
  nw = mk(7, 'green', { items: { protectStone: 2 } }); r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.99, 0), useStone: false, now: T0 }); assert.deepEqual([r.out, r.it.p, nw.items.protectStone], ['drop', 6, 2]);
  assert.equal(stoneOf(nw), 2);
  nw = mk(5, 'green', { items: { protectStone: 1 } }); r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.99), now: T0 }); assert.equal(nw.items.protectStone, 1, '+6 失敗不會降，不用石頭');
});
test('一天高段（+8～+10）合計 3 次；+6、+7 不算；換日恢復、hn 鍵還在值 0', () => {
  flags({ __NW_ENH__: true });
  const nw = mk(7); nw.coins = 1e6;
  for (let i = 0; i < 3; i++) { const r = doUpgradeX(nw, 'a', undefined, { rnd: seq(.99, .9), now: T0 }); assert.equal(r.out, 'same'); }
  assert.equal(hiUsed(nw, T0), 3);
  const ck = upCheck(nw, 'a', undefined, T0); assert.equal(ck.ok, false); assert.equal(ck.limit, true); assert.match(ck.why, /明天再來/);
  assert.equal(doUpgradeX(nw, 'a', undefined, { now: T0 }), null);
  assert.equal(upCheck(nw, 'a', undefined, T0 + 86400000).ok, true, '隔天恢復');
  const x = mk(5); x.coins = 1e6; for (let i = 0; i < 6; i++) doUpgradeX(x, 'a', undefined, { rnd: seq(.99), now: T0 }); assert.equal(x.forge.hn | 0, 0, '+6 的嘗試不算高段');
  doUpgradeX(nw, 'a', undefined, { rnd: seq(.99, .9), now: T0 + 86400000 }); assert.equal(nw.forge.hn, 1); assert.equal(nw.forge.hd, 20001);
});
/* 2026-12-30 老師改：強化每 +1 ＝裝備等級 +1、+6 以上不減半、沒有傷害上限。原本釘「+6 起減半、上限 1.42、每級 2%」的兩條換成下面這條 */
test('數值：強化每 +1 ＝裝備等級 +1；五個部位、每種顏色與等級，每一級都真的變大；戰力每級 +2', async () => {
  flags(); assert.equal(GEAR_MAX_P, 10);
  const { weaponAtk, enhMul } = await import('../../core/gear/formula.js'), { effLv } = await import('../../core/gear/eff-lv.js');
  assert.equal(effLv({ c: 'gray', lv: 4, p: 3 }), 7); assert.equal(effLv({ c: 'blue' }), 6);   // 沒有 lv 照顏色估
  assert.equal(weaponAtk({ c: 'blue', lv: 5, r: 50, p: 5 }), weaponAtk({ c: 'blue', lv: 10, r: 50, p: 0 }));
  for (const k of ['wolf_bow', 'flame_dagger', 'w_staff', 'testblade', 'coo_f_hat', 'cloth_hat', 'coo_f_vest', 'coo_f_gloves', 'coo_f_boots', 'frog_boots'])
    for (const c of ['gray', 'green', 'blue', 'purple', 'orange']) for (const lv of [1, 5, 10]) for (const r of [0, 50, 100]) for (let p = 1; p <= 10; p++)
      assert.ok(itemValue({ k, c, lv, r, p }) > itemValue({ k, c, lv, r, p: p - 1 }), `${k} ${c} Lv${lv} r${r} +${p}`);
  assert.deepEqual([gearPowerOf('green', 5), gearPowerOf('green', 10), gearPowerOf('blue', 10)], [32, 42, 54]);
  assert.equal(slotValue('weapon', 'gray', 5), 115); assert.equal(itemValue({ k: 'w_staff', c: 'gray', p: 5 }), 115);
  assert.equal(enhMul(5), 1.1);   // 舊倍率，留給舊快取，下一版刪
});
test('舊存檔相容：存檔容得下 +6～+10（旗標關也不會被刪掉）、超過 10 丟掉', () => {
  flags(); const o = defaultNw();
  cleanGear(o, { gearV: 1, gear: [{ id: 'g1', k: 'w_dagger', c: 'gray', p: 0, s: 1 }, { id: 'a', k: 'cloth_hat', c: 'green', p: 7 }, { id: 'b', k: 'cloth_hat', c: 'blue', p: 10 }, { id: 'x', k: 'cloth_hat', c: 'gray', p: 11 }], eq: {} });
  assert.deepEqual(o.gear.map(g => g.id), ['g1', 'a', 'b']);
  const n = normalizeNw({ gearV: 1, gear: [{ id: 'a', k: 'cloth_hat', c: 'green', p: 8, t: 0 }], eq: {}, forge: { made: 1, ups: 2, top: 8, hd: 5, hn: 2, tries: 4, fails: 2, drops: 1, saved: 1 }, items: { protectStone: 3 } });
  assert.equal(n.gear.find(g => g.id === 'a').p, 8); assert.equal(n.forge.hn, 2); assert.equal(n.items.protectStone, 3);
  assert.equal(normalizeShop({ day: 1, buy: { protectStone: 1 } }).buy.protectStone, 1);
});
test('保護石掉落：旗標關不擲；★3 以上打贏 2%、菁英 20%', () => {
  flags({ __NW_ENH__: false }); const nw = mk(0); assert.equal(rollStone(nw, { win: true, star: 5 }, () => 0), false);
  flags({ __NW_ENH__: true });
  assert.equal(rollStone(nw, { win: true, star: 2 }, () => 0), false, '★1～2 不掉');
  assert.equal(rollStone(nw, { win: false, star: 5 }, () => 0), false);
  assert.equal(rollStone(nw, { win: true, star: 3 }, () => 0.02), false); assert.equal(rollStone(nw, { win: true, star: 3 }, () => 0.0199), true);
  assert.equal(rollStone(nw, { win: true, star: 1, elite: true }, () => 0.19), true); assert.equal(rollStone(nw, { win: true, star: 1, elite: true }, () => 0.2), false);
  assert.equal(nw.items.protectStone, 2);
});
test('商店：旗標關不賣保護石；開了 250 字元、一天 1 顆', () => {
  flags({ __NW_ENH__: false }); const nw = mk(0); nw.shop = { day: 0, buy: {}, spent: 0, n: 0 };
  assert.equal(shopList(nw, T0).some(x => x.id === 'protectStone'), false); assert.equal(shopBuy(nw, 'protectStone', T0).ok, false);
  flags({ __NW_ENH__: true });
  const row = shopList(nw, T0).find(x => x.id === 'protectStone'); assert.deepEqual([row.price, row.left, row.ok], [250, 1, true]);
  const b = shopBuy(nw, 'protectStone', T0); assert.equal(b.ok, true); assert.equal(b.nw.coins, nw.coins - 250); assert.equal(b.nw.items.protectStone, 1);
  assert.equal(shopBuy(b.nw, 'protectStone', T0).why, 'limit');
});
test('+N 數字三階：+1～+4 無特效、+5 金、+7 青藍、+10 紅橘，同一套動畫、強度遞增', () => {
  assert.deepEqual([1, 4, 5, 6, 7, 9, 10].map(plusTier), [0, 0, 1, 1, 2, 2, 3]);
  assert.match(plusHtml(4), /pl-t0/); assert.match(plusHtml(5), /pl-t1/); assert.match(plusHtml(7), /pl-t2/); assert.match(plusHtml(10), /pl-t3/); assert.equal(plusHtml(0), '');
  const [, a, b, c] = PLUS_TIERS; assert.equal(new Set([a.c, b.c, c.c]).size, 3, '三階顏色不同');
  assert.ok(a.r < b.r && b.r < c.r && a.a > b.a && b.a > c.a && a.s < b.s && b.s < c.s, '光暈越大、越快、放大越多');
  const css = plusCss(); assert.match(css, /prefers-reduced-motion/); assert.equal((css.match(/@keyframes/g) || []).length, 1, '只有一套動畫');
});

test('紫、橙裝備：+0～+5 收藍色以上材料（沒有紫橙材料）、+6 起收綠色以上；字元 ×4／×5', () => {
  flags({ __NW_ENH__: true });
  for (const [c, m] of [['purple', 4], ['orange', 5]]) {
    assert.equal(upCost({ p: 0, c }).coins, 20 * m); assert.equal(upCost({ p: 5, c }).coins, 110 * m); assert.equal(upCost({ p: 9, c }).coins, 300 * m);
    let nw = mk(0, c); nw.mats = { wolf_fang: 3 }; assert.equal(upCheck(nw, 'a').ok, true, c + ' +0 用藍材料');
    nw = mk(0, c); nw.mats = { coo_down: 3 }; assert.equal(upCheck(nw, 'a').ok, false, c + ' +0 綠材料不夠');
    nw = mk(6, c); nw.mats = { coo_down: 3 }; assert.equal(upCheck(nw, 'a').ok, true, c + ' +6 起綠材料就行');
  }
});

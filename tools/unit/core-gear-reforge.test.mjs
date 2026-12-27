/* 詞條「重新打磨」（docs/SPEC-REFORGE.md §11、§12）：能不能打磨、其他詞條不動、限制守住、公開的機會和實際抽到的一致、
   費用與次數、待選結果、舊存檔。rollAffixes 抽出詞條池後，同一個種子的輸出必須跟改前一樣（固定值是改之前記下的）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_REFORGE__: true };
const { AFFIX, PER_SIDE } = await import('../../data/affixes.js');
const { REFORGE } = await import('../../data/reforge.js');
const { rollAffixes, seededRng, SLOTS_BY_COLOR } = await import('../../core/gear/affix-roll.js'), { affixPool } = await import('../../core/gear/affix-pool.js');
const { maxTier, tierOf } = await import('../../core/gear/affix-sum.js');
const R = await import('../../core/gear/reforge.js');
const { doSalvage } = await import('../../core/gear/salvage.js');
const { gearDef } = await import('../../core/gear/items.js');
const { defaultNw, normalizeNw } = await import('../../core/save/normalize.js');

const DAY = 86400000, NOW = 20500 * DAY + 4 * 3600000;
const SLOTS = ['weapon', 'helm', 'armor', 'gloves', 'boots'], KEY = { weapon: 'w_dagger', helm: 'cloth_hat', armor: 'cloth_vest', gloves: 'cloth_gloves', boots: 'cloth_shoes' };
const COLORS = ['green', 'blue', 'purple', 'orange', 'gold'];
const clone = o => JSON.parse(JSON.stringify(o));
const item = (slot, c, lv, id = 'a', af) => ({ id, k: KEY[slot], c, p: 0, lv, t: 1, af: af || rollAffixes(slot, c, lv, seededRng(`t:${slot}:${c}:${lv}:${id}`)) });
const save = (gear, extra = {}) => {
  const nw = defaultNw();
  Object.assign(nw, { coins: 5000, mats: { ust_gray: 9, ust_green: 9, ust_blue: 9 }, gear, gearV: 1 }, extra);
  return nw;
};
const orange = () => item('weapon', 'orange', 10, 'a', [{ k: 'atk', v: 3 }, { k: 'crit', v: 2 }, { k: 'dodge', v: 4 }, { k: 'first', v: 45 }]);

test('rollAffixes：同種子輸出與重構前相同（360 組固定值）', () => {
  const out = [];
  for (const slot of SLOTS) for (const c of ['gray', ...COLORS]) for (const lv of [1, 5, 8, 10]) {
    [[], [{ k: 'hp', v: 1 }], [{ k: 'zzz_unknown', v: 3 }, { k: 'coin', v: 1 }]].forEach((keep, n) =>
      out.push(`${slot}|${c}|${lv}|${n}|` + rollAffixes(slot, c, lv, seededRng(`fix:${slot}:${c}:${lv}:${n}`), keep).map(a => a.k + '=' + a.v).join(',')));
  }
  assert.equal(out.length, 360);
  assert.equal(createHash('sha256').update(out.join('\n')).digest('hex'), '996da3b608e20f99b977408274107fe7a1b9d6cddb2527618fe22f97e7602c2a');
});

test('affixPool：重新打磨和掉落共用的詞條池守部位、不重複、前後綴上限、幸運類', () => {
  const keys = (slot, c, keep) => affixPool(slot, c, keep).map(([k]) => k);
  assert.deepEqual(keys('weapon', 'green', []), ['atk']);
  assert.ok(!keys('helm', 'orange', [{ k: 'def', v: 1 }, { k: 'hp', v: 1 }]).some(k => AFFIX[k].g === 'P'));
  assert.ok(!keys('helm', 'orange', [{ k: 'coin', v: 1 }]).some(k => AFFIX[k].luck));
  assert.ok(affixPool('gloves', 'gold', []).every(([k, a, w]) => a.slots.includes('gloves') && w > 0 && a === AFFIX[k]));
});

test('驗收 2：灰色、初心、老師武器（fixed／gift）、wip、沒有詞條的不能打磨', async () => {
  const { GEAR_DEFS } = await import('../../data/gear.js'), { LOOT_GEAR } = await import('../../data/gear-loot.js'), { GIFT_WEAPONS } = await import('../../data/weapons.js');
  const af = [{ k: 'atk', v: 1 }];
  assert.equal(R.canReforge({ ...item('weapon', 'green', 5), c: 'gray', af }).ok, false);
  assert.equal(R.canReforge({ ...item('weapon', 'green', 5), s: 1 }).ok, false);
  assert.equal(R.canReforge({ ...item('weapon', 'green', 5), af: [] }).ok, false);
  const gift = Object.keys(GIFT_WEAPONS)[0];
  assert.equal(R.canReforge({ id: 'x', k: gift, c: 'green', p: 0, af }).ok, false);
  for (const [k, d] of Object.entries({ ...GEAR_DEFS, ...LOOT_GEAR })) if (d.wip || d.fixed) assert.equal(R.canReforge({ id: 'x', k, c: 'green', p: 0, af }).ok, false, k);
  const wip = Object.entries(GEAR_DEFS).find(([, d]) => d.wip);
  if (wip) assert.equal(R.canReforge({ id: 'x', k: wip[0], c: 'green', p: 0, af }).why, '這件還在準備中');
  assert.equal(R.canReforge(orange()).ok, true);
});

test('驗收 3：只改被選的那一條，其他 k、v、順序、總條數不變', () => {
  for (const c of COLORS) for (const slot of SLOTS) {
    const it = item(slot, c, 10);
    it.af.forEach((_, i) => {
      const nw = save([clone(it)]), before = clone(nw.gear[0].af);
      const r = R.doReforge(nw, 'a', i, { now: NOW });
      if (!r) return;
      assert.deepEqual(nw.gear[0].af, before);
      R.chooseReforge(nw, true, R.pendingKey(nw));
      const after = nw.gear[0].af;
      assert.equal(after.length, before.length);
      after.forEach((a, j) => { if (j !== i) assert.deepEqual(a, before[j]); });
      assert.deepEqual(after[i], { k: r.k, v: r.v });
    });
  }
});

test('驗收 4：每種品質×部位各抽 2000 次都守住限制', () => {
  for (const c of COLORS) for (const slot of SLOTS) for (const lv of [5, 10]) {
    const tables = new Map(), rnd = seededRng(`v4:${slot}:${c}:${lv}`);
    for (let n = 0; n < 2000; n++) {
      const it = item(slot, c, lv, 'b' + (n % 20)), i = n % it.af.length, key = `${it.id}:${i}`;
      if (!tables.has(key)) tables.set(key, R.reforgeTable(it, i));
      const rows = tables.get(key);
      if (!rows.length) continue;
      let x = rnd(), pick = rows[rows.length - 1]; for (const r of rows) { x -= r.p; if (x < 0) { pick = r; break; } }
      const af = it.af.map((a, j) => j === i ? { k: pick.k, v: pick.v } : a), defs = af.map(a => AFFIX[a.k]);
      assert.equal(new Set(af.map(a => a.k)).size, af.length, '重複');
      for (const g of ['P', 'S']) assert.ok(defs.filter(d => d.g === g).length <= PER_SIDE);
      assert.ok(defs.filter(d => d.luck).length <= 1);
      const d = AFFIX[pick.k];
      assert.ok(d.slots.includes(slot));
      assert.equal(d.on, 1);
      assert.ok(pick.v <= d.t[maxTier(lv) - 1][1] + 1e-9, `${pick.k}=${pick.v} 超過 Lv${lv} 的階`);
      assert.ok(pick.v >= d.t[0][0] - 1e-9);
    }
  }
});

test('驗收 5：公開的機會加起來 100，跟照 rollAffixes 算法抽 20000 次相差不超過 3 個百分點', () => {
  const cases = [[orange(), 3], [item('armor', 'blue', 8, 'c'), 0], [item('gloves', 'purple', 5, 'd'), 1], [item('helm', 'green', 10, 'e'), 0]];
  for (const [it, i] of cases) {
    const slot = gearDef(it.k).slot, keep = it.af.filter((_, j) => j !== i), cur = it.af[i], odds = R.reforgeOdds(it, i);
    const sum = odds.reduce((s, g) => s + g.pct, 0); assert.ok(sum >= 99 && sum <= 101, `加總 ${sum}`);
    odds.forEach(g => { const t = g.tiers.reduce((s, x) => s + x.pct, 0); assert.ok(t >= 99 && t <= 101, `${g.k} 階加總 ${t}`); });
    /* 對照組不用 reforgeTable：讓 rollAffixes 在「留著其他條」的情況下只抽 1 條，藥師和原值丟掉重抽 */
    const c = it.c === 'gold' ? 'gold' : it.c, one = { green: 1, blue: 2, purple: 3, orange: 4, gold: 4 }[c];
    assert.equal(keep.length, one - 1);
    const rnd = seededRng(`v5:${it.id}`), seen = {}; let n = 0;
    while (n < 20000) {
      const [a] = rollAffixes(slot, c, it.lv, rnd, keep);
      if (AFFIX[a.k].on !== 1 || (a.k === cur.k && a.v === cur.v)) continue;
      const t = tierOf(a.k, a.v, it.lv); (seen[a.k] ||= {})[t] = (seen[a.k][t] || 0) + 1; n++;
    }
    assert.deepEqual(Object.keys(seen).sort(), odds.map(g => g.k).sort());
    for (const g of odds) {
      const tot = Object.values(seen[g.k]).reduce((s, x) => s + x, 0);
      assert.ok(Math.abs(tot / n - g.p) <= 0.03, `${g.k} ${tot / n} vs ${g.p}`);
      for (const t of g.tiers) {
        const got = seen[g.k][t.t] || 0;
        assert.ok(Math.abs(got / n - g.p * t.p) <= 0.03, `${g.k} T${t.t} ${got / n} vs ${g.p * t.p}`);
        if (tot >= 3000) assert.ok(Math.abs(got / tot - t.p) <= 0.03, `${g.k} T${t.t}（這一種裡）${got / tot} vs ${t.p}`);   // 少見的種類樣本太少，比例會飄
      }
    }
  }
});

test('規格 §3.4 的例子：10 級橙武器換第 4 條，五種各約 20%，冰凍 T4 約 51%', () => {
  const it = item('weapon', 'orange', 10, 'a', [{ k: 'atk', v: 3 }, { k: 'crit', v: 2 }, { k: 'dodge', v: 4 }, { k: 'leech', v: 2 }]);
  const odds = R.reforgeOdds(it, 3), freeze = odds.find(g => g.k === 'freeze');
  assert.ok(freeze && freeze.pct > 0);
  const t4 = freeze.tiers.find(t => t.t === 4); assert.ok(Math.abs(t4.p - 0.51) < 0.015, String(t4.p));
});

test('pctInts：整數加起來 100，不到 1% 的回 0', () => {
  assert.deepEqual(R.pctInts([1 / 3, 1 / 3, 1 / 3]), [34, 33, 33]);
  const r = R.pctInts([0.005, 0.4975, 0.4975]); assert.equal(r[0], 0); assert.equal(r[1] + r[2], 100);
});

test('驗收 6：抽到的永遠不是原本那一個；已經最好就不能按、不扣東西', () => {
  const g = v => item('weapon', 'green', 5, 'a', [{ k: 'atk', v }]);
  assert.deepEqual(R.reforgeTable(g(1), 0).map(r => [r.k, r.v]), [['atk', 2]]);
  for (let n = 0; n < 300; n++) { const nw = save([g(1)]); nw.forge.rt = n; const r = R.doReforge(nw, 'a', 0, { now: NOW }); assert.ok(r.k !== 'atk' || r.v !== 1); }
  for (const it of [g(2), item('weapon', 'green', 2, 'a', [{ k: 'atk', v: 1 }])]) {
    const nw = save([it]), before = clone(nw);
    assert.equal(R.reforgeCheck(nw, 'a', 0, NOW).why, '這一條已經是最好的了');
    assert.equal(R.doReforge(nw, 'a', 0, { now: NOW }), null);
    assert.deepEqual(nw, before);
  }
  const o = orange();
  for (let i = 0; i < 4; i++) for (const r of R.reforgeTable(o, i)) assert.ok(r.k !== o.af[i].k || r.v !== o.af[i].v);
});

test('驗收 7：五種品質的費用；通用材料同色以上代替、先用低色', () => {
  const want = { green: [60, 'gray'], blue: [90, 'gray'], purple: [120, 'green'], orange: [150, 'green'], gold: [180, 'green'] };
  for (const c of COLORS) assert.deepEqual(R.reforgeCost({ c }), { coins: want[c][0], mat: want[c][1] });
  const spend = (c, mats) => { const nw = save([item('weapon', c, 10)], { mats }); R.doReforge(nw, 'a', nw.gear[0].af.findIndex((_, i) => R.reforgeCheck(nw, 'a', i, NOW).ok), { now: NOW }); return nw.mats; };
  assert.deepEqual(spend('blue', { ust_gray: 1, ust_green: 1 }), { ust_gray: 0, ust_green: 1 });
  assert.deepEqual(spend('blue', { ust_green: 1, ust_blue: 1 }), { ust_green: 0, ust_blue: 1 });
  assert.deepEqual(spend('blue', { ust_blue: 2 }), { ust_blue: 1 });
  assert.deepEqual(spend('orange', { ust_gray: 5, ust_blue: 1 }), { ust_gray: 5, ust_blue: 0 });
  const nw = save([orange()], { mats: { ust_gray: 5 } });
  assert.equal(R.reforgeCheck(nw, 'a', 0, NOW).why, '還差 1 個綠通用材料');
});

test('驗收 8、9：不夠或次數用完什麼都不扣；第 4 次不行，台灣時間過午夜可以', () => {
  const poor = save([orange()], { coins: 100 }), b = clone(poor);
  assert.equal(R.reforgeCheck(poor, 'a', 0, NOW).why, '還差 50 字元');
  assert.equal(R.doReforge(poor, 'a', 0, { now: NOW }), null); assert.deepEqual(poor, b);
  const nw = save([orange()]);
  const lastMin = 20500 * DAY + 15 * 3600000 + 59 * 60000;   // 台灣 23:59
  for (let n = 0; n < REFORGE.perDay; n++) { assert.ok(R.doReforge(nw, 'a', 0, { now: lastMin })); R.chooseReforge(nw, false, R.pendingKey(nw)); }
  const before = clone(nw);
  assert.equal(R.reforgeCheck(nw, 'a', 0, lastMin).why, '今天打磨完了，明天再來');
  assert.equal(R.doReforge(nw, 'a', 0, { now: lastMin }), null); assert.deepEqual(nw, before);
  assert.equal(R.usedToday(nw, lastMin + 120000), 0);
  assert.ok(R.doReforge(nw, 'a', 0, { now: lastMin + 120000 }));
  assert.equal(nw.forge.rn, 1); assert.equal(nw.forge.rt, 4);
  assert.equal(nw.coins, 5000 - 4 * 150);
});

test('驗收 12：同一份打磨前存檔、同件同條，結果相同', () => {
  const a = save([orange()]), b = clone(a);
  assert.deepEqual(R.doReforge(a, 'a', 2, { now: NOW }), R.doReforge(b, 'a', 2, { now: NOW + 5 * DAY }));
});

test('驗收 13、14：留下／換成新的；重複選回 null；待選時不能打磨別件、那件不能分解', () => {
  const nw = save([orange(), item('helm', 'blue', 10, 'h')]), before = JSON.stringify(nw.gear[0].af);
  R.doReforge(nw, 'a', 1, { now: NOW });
  assert.equal(R.reforgeCheck(nw, 'h', 0, NOW).why, '先選好上一次打磨的結果');
  assert.equal(R.doReforge(nw, 'h', 0, { now: NOW }), null);
  assert.deepEqual(doSalvage(clone(nw), ['a']).skipped, ['a']);
  assert.ok(R.chooseReforge(nw, false, R.pendingKey(nw)));
  assert.equal(JSON.stringify(nw.gear[0].af), before); assert.equal(nw.forge.rp, null);
  assert.equal(R.chooseReforge(nw, true, R.pendingKey(nw)), null);
  R.doReforge(nw, 'a', 1, { now: NOW });
  const rp = clone(nw.forge.rp); R.chooseReforge(nw, true, R.pendingKey(nw));
  const was = JSON.parse(before);
  nw.gear[0].af.forEach((x, j) => assert.deepEqual(x, j === 1 ? { k: rp.k, v: rp.v } : was[j]));
  assert.equal(nw.forge.rp, null);
  assert.deepEqual(doSalvage(nw, ['a']).done, ['a']);
});

test('旗標關：分解不擋待選那件', () => {
  const nw = save([orange()]); R.doReforge(nw, 'a', 0, { now: NOW });
  globalThis.window.__NW_REFORGE__ = false;
  try { assert.equal(R.reforgeOn(), false); assert.deepEqual(doSalvage(nw, ['a']).done, ['a']); }
  finally { globalThis.window.__NW_REFORGE__ = true; }
  assert.equal(R.pendingOf(nw), null);
});

test('待選結果對不上就作廢；不認得的詞條原樣保留、那一條不能選', () => {
  const nw = save([orange()]); R.doReforge(nw, 'a', 0, { now: NOW });
  const ok = clone(nw.forge.rp);
  for (const bad of [{ id: 'zz' }, { k0: 'hp' }, { v0: 99 }, { k: 'zzz' }, { i: 9 }]) { nw.forge.rp = { ...ok, ...bad }; assert.equal(R.pendingOf(nw), null, JSON.stringify(bad)); }
  const u = save([item('weapon', 'orange', 10, 'a', [{ k: 'zzz', v: 7 }, { k: 'atk', v: 1 }])]);
  assert.equal(R.reforgeCheck(u, 'a', 0, NOW).why, '這一條不能打磨');
  assert.ok(R.doReforge(u, 'a', 1, { now: NOW })); R.chooseReforge(u, true, R.pendingKey(u));
  assert.deepEqual(u.gear[0].af[0], { k: 'zzz', v: 7 });
});

test('驗收 16：舊存檔沒有新鍵也正常；帶 rp 的存檔經 normalizeNw 保留', () => {
  const old = normalizeNw(clone(save([orange()], { starter: 'dagger' })));
  assert.deepEqual(Object.keys(old.forge).filter(k => ['rd', 'rn', 'rt', 'rp'].includes(k)), []);
  assert.equal(R.usedToday(old, NOW), 0); assert.equal(R.pendingOf(old), null);
  R.doReforge(old, 'a', 0, { now: NOW });
  const again = normalizeNw(clone(old));
  assert.deepEqual(again.forge, old.forge);
  assert.ok(R.pendingOf(again));
  R.chooseReforge(again, false, R.pendingKey(again));
  assert.equal(normalizeNw(clone(again)).forge.rp, null);
});

test('名稱：每一種可抽的詞條都有各階名稱可用', () => {
  for (const [k, a] of Object.entries(AFFIX)) assert.ok(!a.tn || a.tn.length === 4, k);
  assert.equal(Object.keys(SLOTS_BY_COLOR).length, 6);
});

test('退回 1：畫面上那一筆跟存檔不同（別的分頁選完又打磨了），不動任何東西', () => {
  const nw = save([orange(), item('helm', 'blue', 10, 'h')]);
  R.doReforge(nw, 'a', 0, { now: NOW });
  const seen = R.pendingKey(nw);
  R.chooseReforge(nw, false, seen);
  R.doReforge(nw, 'a', 1, { now: NOW });
  const before = clone(nw);
  assert.equal(R.chooseReforge(nw, true, seen), null);
  assert.equal(R.chooseReforge(nw, true), null, '沒帶畫面上那一筆也不能選');
  assert.deepEqual(nw, before);
  assert.ok(R.chooseReforge(nw, true, R.pendingKey(nw)));
});

test('退回 7：rn 是負數當 0', () => {
  const nw = save([orange()]); Object.assign(nw.forge, { rd: Math.floor((NOW + 8 * 3600000) / DAY), rn: -5 });
  assert.equal(R.usedToday(nw, NOW), 0);
  assert.equal(R.reforgeCheck(nw, 'a', 0, NOW).left, REFORGE.perDay);
});

test('退回 6：幸運詞條的說明用小朋友看得懂的話', async () => {
  const { affixTip } = await import('../../core/gear/affix-view.js');
  const d = affixTip({ k: 'drop', v: 3 }, 10).desc;
  assert.ok(!/起點|×|機率/.test(d), d);
});

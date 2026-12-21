import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEvent, applyRun, ruleLines, runCounts } from '../../core/ranking/events.js';
import { sportsState, sportsStages, claimSports } from '../../core/ranking/sports.js';
import { BOX_COLORS, boxPool, openBox, boxLabel, boxOk } from '../../core/gear/gearbox.js';
import { gearLv, LOOT_TABLE } from '../../core/gear/loot.js';
import { gearDef, itemValue } from '../../core/gear/items.js';
import { LV_BY_COLOR } from '../../data/gear-loot.js';
import { GEAR_CAP_LOOT_DEFAULT } from '../../data/loot-balance.js';
import { GEAR_COLORS } from '../../data/gear.js';
import { EVENT_TEMPLATES, EVENT_DEFAULTS } from '../../data/events.js';
import { MONSTERS } from '../../data/monsters.js';

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const T0 = Date.UTC(2026, 11, 21), DAY = 86400000;
const tpl = EVENT_TEMPLATES.find(t => t.id === 'sports');
const mk = (over = {}) => normalizeEvent('sp1', Object.assign({}, tpl.fields, { startAt: T0, endAt: T0 + 14 * DAY }, over));
const win = (extra = {}) => Object.assign({ result: 'win', mk: 'coo', star: 1, rk: 'grass', secs: 10, accuracy: 1 }, extra);

test('範本：全校運動會 14 天、5／10／15／30 場、綠／藍／紫／橙箱、不限魔物', () => {
  assert.ok(tpl); assert.equal(tpl.days, 14);
  assert.deepEqual(EVENT_DEFAULTS.sports.stages, [5, 10, 15, 30]);
  const ev = mk();
  assert.deepEqual(ev.stages.map(s => s.n), [5, 10, 15, 30]);
  assert.deepEqual(ev.stages.map(s => s.items[0]), BOX_COLORS.map(c => ({ type: 'gearbox', key: c })));
  assert.equal(ev.mk, '');
});

test('舊活動相容：舊類型照常、沒有階段的 sports 被丟掉、壞階段被清掉', () => {
  assert.ok(normalizeEvent('h1', { type: 'hunt', mk: 'coo', goal: 5, endAt: T0 + DAY, items: [] }));
  assert.equal(normalizeEvent('s0', { type: 'sports', endAt: T0 + DAY }), null);
  assert.equal(normalizeEvent('s0', { type: 'sports', endAt: T0 + DAY, stages: [{ n: 0, items: [] }, { n: 'x', items: [] }, null] }), null);
  assert.deepEqual(sportsStages([{ n: 20, items: [] }, { n: 10, items: [{ type: 'coins', n: 1 }] }, { n: 10, items: [] }, { n: 5 }]).map(s => s.n), [10, 20]);
  assert.equal(sportsStages(Array.from({ length: 9 }, (_, i) => ({ n: i + 1, items: [] }))).length, EVENT_DEFAULTS.sports.maxStages);
  assert.ok(ruleLines(mk()).length >= 4);
});

test('階段達標判定：4 場沒有、5 場剛好一階、10、15、30；輸了與不符的不算', () => {
  const ev = mk(); let st;
  for (let i = 1; i <= 4; i++) st = applyRun(ev, st, win(), undefined).st;
  assert.equal(sportsState(ev, st).pending.length, 0); assert.equal(sportsState(ev, st).left, 1);
  let r = applyRun(ev, st, win(), undefined); st = r.st;
  assert.equal(r.reached, true); assert.deepEqual(sportsState(ev, st).pending, [0]);
  for (const [n, want] of [[9, [0]], [10, [0, 1]], [14, [0, 1]], [15, [0, 1, 2]], [29, [0, 1, 2]], [30, [0, 1, 2, 3]]]) assert.deepEqual(sportsState(ev, { n }).pending, want, `${n} 場`);
  const lost = applyRun(ev, st, win({ result: 'lose' }), undefined); assert.equal(lost.hit, false); assert.equal(lost.st.n, 5);
  const stN = { n: 30 }; assert.deepEqual(sportsState(ev, stN).pending, [0, 1, 2, 3]);
  assert.equal(sportsState(ev, { n: 30, got: [0, 1, 2, 3] }).allDone, true);
  /* 所有魔物、所有區域、菁英都算 */
  for (const x of [{ mk: 'frog', rk: 'forest', star: 5 }, { mk: 'wolf', rk: 'forest', star: 3, elite: true }]) assert.equal(applyRun(ev, { n: 0 }, win(x), undefined).st.n, 1);
  /* 活動時間外的場不算（呼叫端用 runCounts 擋） */
  assert.equal(runCounts(ev, T0 - 2 * DAY, T0 - DAY), false);
});

test('一人一次：claimSports 同一階只發一次；背包放不下停在該階、之後補領；不跳階不重發', () => {
  const ev = mk(), st = { n: 5 }, given = []; let room = false;
  const grant = items => { if (!room) return null; given.push(items[0].key); return items.map(i => ({ title: i.key })); };
  assert.equal(claimSports(ev, st, grant).length, 0); assert.deepEqual(st.got, []);   // 放不下：沒領、沒記
  room = true;
  assert.equal(claimSports(ev, st, grant).length, 1); assert.deepEqual(st.got, [0]);
  assert.equal(claimSports(ev, st, grant).length, 0);                                   // 再來一次：已領，不重發
  st.n = 30; assert.equal(claimSports(ev, st, grant).length, 3);                         // 一次達三階：依序各一
  assert.deepEqual(given, ['green', 'blue', 'purple', 'orange']); assert.deepEqual(st.got, [0, 1, 2, 3]);
  assert.equal(claimSports(ev, st, grant).length, 0);
  /* 第二階領失敗（不認得的東西）：停在第二階，第一階不被重發 */
  const st2 = { n: 30, got: [] }, g2 = items => items[0].key === 'purple' ? null : items.map(i => ({ title: i.key }));
  assert.equal(claimSports(ev, st2, g2).length, 2); assert.deepEqual(st2.got, [0, 1]);
});

test('裝備箱：四色裝備池不空、不含 wip、區間包含該顏色；橙色只有橙色出得了的', () => {
  assert.ok(!boxOk('gray') && !boxOk('gold') && boxOk('orange') && boxOk('green'));
  for (const c of BOX_COLORS) {
    const pool = boxPool(c); assert.ok(pool.length > 5, c);
    for (const k of pool) { const t = LOOT_TABLE[k]; assert.ok(!gearDef(k).wip && !MONSTERS[t.mk].wip); assert.ok(t.lo <= GEAR_COLORS.indexOf(c) && GEAR_COLORS.indexOf(c) <= t.hi, `${k} ${c}`); }
  }
  assert.ok(boxPool('orange').length < boxPool('blue').length);
  assert.ok(boxPool('green').length > 5);
  assert.equal(boxLabel('green'), '🎁 綠色隨機裝備箱'); assert.equal(boxLabel('blue'), '🎁 藍色隨機裝備箱'); assert.equal(boxLabel('purple'), '🎁 紫色隨機裝備箱'); assert.equal(boxLabel('orange'), '🎁 橙色隨機裝備箱');
});

test('裝備箱開出：顏色＝箱子顏色、等級照顏色（綠 3／藍 6／紫 8／橙 10）、r 在 0～100、5 萬次都在池內；沒有的優先', () => {
  const rnd = mulberry(7);
  for (const c of BOX_COLORS) {
    const pool = new Set(boxPool(c)), seen = new Set();
    for (let i = 0; i < 50000; i++) {
      const o = openBox(c, [], rnd);
      assert.ok(pool.has(o.k)); assert.equal(o.c, c); assert.equal(o.lv, LV_BY_COLOR[c]); assert.ok(Number.isInteger(o.r) && o.r >= 0 && o.r <= 100); assert.equal(o.p, 0);
      seen.add(o.k);
    }
    assert.equal(seen.size, pool.size, `${c} 每件都抽得到`);
  }
  assert.equal(openBox('red', [], rnd), null);
  const have = boxPool('purple').slice(1), r2 = mulberry(9); let fresh = 0;
  for (let i = 0; i < 1000; i++) if (openBox('purple', have, r2).k === boxPool('purple')[0]) fresh++;
  assert.ok(fresh > 600, `沒有的優先 ${fresh}/1000`);
});

test('平衡：箱子裝備等級不超過掉落公式最高（森林 ★5＝Lv10），最強數值（r=100）不超過 GEAR_CAP_LOOT；橙最強', () => {
  const top = gearLv('forest', 5); assert.equal(top, 10);
  const best = {};
  for (const c of BOX_COLORS) {
    assert.ok(LV_BY_COLOR[c] <= top);
    let mx = 0;
    for (const k of boxPool(c)) { const d = gearDef(k); if (d.slot !== 'weapon') continue; const v = itemValue({ k, c, p: 0, lv: LV_BY_COLOR[c], r: 100 }); mx = Math.max(mx, v); }
    best[c] = mx; assert.ok(mx / 100 <= GEAR_CAP_LOOT_DEFAULT, `${c} 武器 ×${mx / 100}`);
  }
  assert.ok(LV_BY_COLOR.green === 3 && LV_BY_COLOR.green < top, '綠箱 Lv3 低於掉落公式上限 Lv10');
  assert.ok(best.green < best.blue && best.blue < best.purple && best.purple < best.orange, JSON.stringify(best));
  /* 同一件、同顏色，箱子的 Lv 不高於「最高等級區域掉出來」的同色裝備 */
  for (const c of BOX_COLORS) for (const k of boxPool(c)) assert.ok(itemValue({ k, c, p: 0, lv: LV_BY_COLOR[c], r: 100 }) <= itemValue({ k, c, p: 0, lv: top, r: 100 }));
});

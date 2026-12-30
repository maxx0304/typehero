/* 珊瑚海岸（docs/SPEC-COAST-V2.md）驗收 1～4、6、8～11 裡能用純函式測的部分 */
import { test } from 'node:test';
import assert from 'node:assert/strict';

globalThis.location = { hostname: 'localhost' };
globalThis.window = {};
const BASE = ['1', '2a', '2b', '3a', '3s', '3t', '3q'];
const open = on => { globalThis.window.__NW_STAGES__ = on ? [...BASE, '3b'] : [...BASE]; };
open(false);

const C = await import('../../data/coast.js');
const { REGIONS } = await import('../../data/regions.js');
const { MONSTERS } = await import('../../data/monsters.js');
const { LOOT_GEAR, GIFT_LV_MAX } = await import('../../data/gear-loot.js');
const { nwMaxHp } = await import('../../core/combat/monsters.js');
const { eliteAmCap } = await import('../../core/combat/coast-rules.js');
const { gearShowLv } = await import('../../core/gear/show-lv.js');
const { lootPool } = await import('../../core/gear/loot.js');
const { boxPool } = await import('../../core/gear/gearbox.js');
const { MAIN_QUESTS, currentQuest } = await import('../../core/progress/quests.js');
const { applyQuestReward } = await import('../../core/progress/side.js');
const { COAST_FN, coastWorn } = await import('../../core/progress/coast-quests.js');
const { SIDE_QUESTS } = await import('../../core/progress/side-data.js');
const { normalizeNw } = await import('../../core/save/normalize.js');
const T = await import('../../core/combat/tide.js');
const { SHELL } = await import('../../data/coast.js');
const S = await import('../../core/combat/shell.js');
const P = await import('../../core/combat/peck.js');

const MONS = C.COAST_MONS;
const save = o => normalizeNw(Object.assign({ starter: 'bow' }, o));

test("'3b' 關：區域、魔物、裝備都是施工中；開了就沒有 wip", () => {
  open(false);
  assert.ok(REGIONS.coast.wip && MONS.every(k => MONSTERS[k].wip) && Object.keys(C.COAST_GEAR).every(k => LOOT_GEAR[k].wip));
  open(true);
  assert.ok(!REGIONS.coast.wip && MONS.every(k => !MONSTERS[k].wip) && Object.keys(C.COAST_GEAR).every(k => !LOOT_GEAR[k].wip));
  open(false);
});

test('血量：25 格照 §6（±1），草原森林不受影響', () => {
  const want = { crab: [274, 301, 304, 328, 413], mudskipper: [236, 260, 263, 283, 357], gull: [211, 233, 235, 253, 319], turtle: [311, 342, 346, 373, 470], mantis: [249, 274, 276, 298, 376] };
  for (const [mk, list] of Object.entries(want)) [20, 23, 26, 29, 32].forEach((lv, i) => assert.ok(Math.abs(nwMaxHp(mk, lv, 'B', 1, true) - list[i]) <= 1, `${mk} ★${i + 1} ${nwMaxHp(mk, lv, 'B', 1, true)}`));
  for (const mk of ['coo', 'wolf']) assert.equal(nwMaxHp(mk, 20, 'B', 1, true), nwMaxHp(mk, 20, 'B', 1, true, 32));   // 海岸倍率看基準等級：其他區域不受影響
});

test('菁英上限只限海岸；顯示等級；Lv 上限 15；裝備只在海岸掉、不進裝備箱', () => {
  assert.equal(eliteAmCap('crab', 3), 1.4);
  assert.equal(eliteAmCap('coo', 3), 3);
  assert.deepEqual([11, 12, 13, 14, 15].map(lv => gearShowLv({ lv })), [20, 23, 26, 29, 32]);
  assert.equal(GIFT_LV_MAX, 15);
  open(true);
  for (const mk of MONS) {
    assert.ok(lootPool(mk, 'coast').some(k => C.COAST_GEAR[k]), mk);
    assert.ok(lootPool(mk, 'grass').every(k => !LOOT_GEAR[k] || !LOOT_GEAR[k].loot.set), mk);
  }
  assert.ok(lootPool('coo', 'grass').every(k => !C.COAST_GEAR[k]));
  for (const c of ['green', 'blue', 'purple', 'orange']) assert.ok(boxPool(c).every(x => !C.COAST_GEAR[x.k || x]), c);
  open(false);
});

test("主線：第 3 章做完、'3b' 開了 → 目前任務 5-1；沒開不出現；沒有 2-3u", () => {
  const done = MAIN_QUESTS.filter(q => q.ch <= 3 && !q.side4).map(q => q.id);
  const nw = save({ hr: 20, quest: { done }, zone: { grass: 5, forest: 5 } });
  assert.ok(!MAIN_QUESTS.some(q => q.id === '2-3u'));
  open(true);
  assert.equal(currentQuest(nw).id, '5-1');
  open(false);
  assert.ok(!String((currentQuest(nw) || {}).id).startsWith('5-'));
});

test('5-1～5-7 的條件與獎勵（5-2 的殼甲是藍色 Lv11）', () => {
  open(true);
  const nw = save({ hr: 20, zone: { grass: 5, forest: 5 } });
  const ok = id => !COAST_FN[id].hold() && COAST_FN[id].test(nw);
  assert.equal(ok('5-1'), false); nw.zone.coast = 1; assert.equal(ok('5-1'), true);
  for (const [id, mk] of [['5-2', 'crab'], ['5-3', 'mudskipper'], ['5-4', 'gull']]) { assert.equal(ok(id), false); nw.dex[mk] = 1; assert.equal(ok(id), true); }
  nw.dex.turtle = 1; assert.equal(ok('5-5'), false); assert.equal(COAST_FN['5-5'].prog(nw), '1／2'); assert.equal(COAST_FN['5-5'].targetOf(nw).mk, 'mantis'); nw.dex.mantis = 1; assert.equal(ok('5-5'), true);
  let hr = 0, coins = 0;
  for (const q of C.COAST_QUEST_ROWS) { applyQuestReward(nw, MAIN_QUESTS.find(x => x.id === q.id).reward); hr += q.reward.hrExp; coins += q.reward.coins || 0; }
  assert.equal(hr, 560); assert.equal(coins, 350);
  const vest = nw.gear.find(g => g.k === 'shore_c_vest');
  assert.deepEqual([vest.c, vest.lv], ['blue', 11]);
  assert.deepEqual([nw.mats.ust_green, nw.mats.ust_blue], [2, 1]);
  assert.equal(ok('5-6'), false);
  const boots = { id: 'cb', k: 'shore_c_boots', c: 'green', p: 0, lv: 11 }; nw.gear.push(boots);
  nw.eq = Object.assign({}, nw.eq, { armor: vest.id, boots: boots.id });
  assert.equal(coastWorn(nw), 2); assert.equal(ok('5-6'), true);
  assert.equal(ok('5-7'), false); nw.zone.coast = 5; assert.equal(ok('5-7'), true);
  open(false);
});

test('舊存檔打過原本四隻：sh1 照樣完成（開了海岸也不變成要打 9 種）', () => {
  open(true);
  const nw = save({ dex: { coo: 1, frog: 1, shroom: 1, wolf: 1 } });
  assert.equal(SIDE_QUESTS.find(q => q.id === 'sh1').test(nw), true);
  open(false);
});

const seq = (...v) => () => (v.length > 1 ? v.shift() : v[0]);

test('浪潮：★1 沒有、★2 有；預告中踩到不中；站著或跨過會中；不疊加、到期', () => {
  assert.equal(T.tideOn('coast', 1), false); assert.equal(T.tideOn('coast', 2), true); assert.equal(T.tideOn('grass', 5), false); assert.equal(T.tideOn('forest', 5), false);
  const t = T.newTide(0, () => .5);
  T.tideStep(t, { now: t.next, lane: 1, down: false, rnd: () => .5 });   // 中間出浪
  assert.equal(t.lane, 1);
  const s = t.from - C.TIDE.warn;
  assert.equal(T.tidePhase(t, s + 1), 'warn');
  T.tideStep(t, { now: s + 1, lane: 1, down: false });
  T.tideMove(t, { now: s + 1, from: 0, to: 2, down: false });
  assert.equal(T.wetLeft(t, s + 1), 0);
  T.tideMove(t, { now: t.from + 1, from: 0, to: 2, down: false });   // 左到右一定經過中間
  assert.equal(T.wetLeft(t, t.from + 1), C.TIDE.wet);
  assert.equal(T.wetAtk(t, t.from + 1), .85); assert.equal(T.wetDef(t, t.from + 1), .8);
  T.tideStep(t, { now: t.from + 3, lane: 1, down: false });   // 站在水裡：重新計時、不疊加
  assert.equal(T.wetLeft(t, t.from + 3), C.TIDE.wet);
  assert.equal(T.wetAtk(t, t.from + 3 + C.TIDE.wet), 1); assert.equal(T.wetDef(t, t.from + 3 + C.TIDE.wet), 1);
  T.tideStep(t, { now: t.until, lane: 0, down: false, rnd: () => 0 });
  assert.equal(T.tidePhase(t, t.until), 'none');
});

test('浪潮：倒下不出新浪、也不潮濕', () => {
  const t = T.newTide(0, () => .5);
  T.tideStep(t, { now: t.next, lane: 0, down: true });
  assert.equal(t.lane, -1);
  t.wetUntil = 99; T.tideStep(t, { now: 1, lane: 0, down: true });
  assert.equal(T.wetLeft(t, 1), 0);
});

test('縮殼：海龜剩一半血縮一次、180 秒保險', () => {
  const s = S.newShell(1);
  assert.equal(S.shellStep(s, { now: 1, frac: .51 }), ''); assert.equal(S.shellStep(s, { now: 2, frac: .5 }), 'close');
  assert.equal(S.shellStep(s, { now: 181, frac: .4 }), ''); assert.equal(S.shellStep(s, { now: 182, frac: .4 }), 'timeout');
  assert.equal(S.shellStep(s, { now: 190, frac: .1 }), '');
});

/* 規則本身支援多個血量點（以後調 SHELL.at 就好），所以用三個點測 */
const three = fn => () => { const at = SHELL.at; SHELL.at = [.75, .5, .25]; try { fn(); } finally { SHELL.at = at; } };
test('縮殼：多個血量點各一次、減傷加傷、時間到自動開', three(() => {
  assert.equal(S.shellOn('turtle'), true); assert.equal(S.shellOn('crab'), false);
  assert.deepEqual([.8, .75, .5, .2].map(S.crossed), [0, 1, 2, 3]);
  const s = S.newShell(1);
  assert.equal(S.shellStep(s, { now: 1, frac: .9 }), '');
  assert.equal(S.shellStep(s, { now: 2, frac: .7 }), 'close');
  assert.equal(S.shellMul(s, 2), .5);
  S.shellAnswer(s, true); S.shellAnswer(s, true); S.shellAnswer(s, false); assert.equal(S.shellCount(s), 0);   // 單人打錯歸 0
  S.shellAnswer(s, true); S.shellAnswer(s, true); assert.equal(S.shellStep(s, { now: 3, frac: .7 }), ''); S.shellAnswer(s, true);
  assert.equal(S.shellStep(s, { now: 10, frac: .7 }), 'break');
  assert.equal(S.shellMul(s, 17), 1.5); assert.equal(S.shellBoosted(s, 18), false); assert.equal(S.shellMul(s, 18), 1);
  assert.equal(S.shellStep(s, { now: 20, frac: .2 }), 'close');   // 一次掉過兩格只縮一次
  assert.equal(S.shellStep(s, { now: 199, frac: .2 }), '');
  assert.equal(S.shellStep(s, { now: 200, frac: .2 }), 'timeout'); assert.equal(S.shellMul(s, 200), 1);
  assert.equal(S.shellStep(s, { now: 210, frac: .1 }), '');   // 三次用完
}));

test('縮殼：組隊 5／7／9 下、各自加總、打錯不清、舊版隊友沒有 sh 當 0', three(() => {
  assert.deepEqual([2, 3, 4].map(n => S.newShell(n).need), [5, 7, 9]);
  const a = S.newShell(2), b = S.newShell(2);
  S.shellStep(a, { now: 1, frac: .7 }); S.shellStep(b, { now: 1.5, frac: .7 });
  [1, 2, 3].forEach(() => S.shellAnswer(a, true)); S.shellAnswer(a, false); assert.equal(a.c, 3);
  S.shellAnswer(b, true); S.shellAnswer(b, true);
  const others = list => S.shellOthers(list, a);
  assert.equal(others([undefined, null, { n: 2, a: 2, c: 9 }]), 0);
  assert.equal(others([{ n: 2, a: 1, c: 2 }]), 2);   // 隊友的血量先跌破下一點：還是同一次縮殼，進度不可以跳回去
  assert.equal(S.shellStep(a, { now: 3, frac: .7, others: others([S.shellSnap(b), undefined]) }), 'break');
  assert.equal(S.shellStep(b, { now: 4, frac: .7, others: others([S.shellSnap(a)]) }), 'break');
}));

test('三連啄：只有海鷗、約四成、間隔照星級、每下瞄準預告當下的線、預告至少 0.9 秒', () => {
  assert.equal(P.usePeck('gull', false, () => .39), true); assert.equal(P.usePeck('gull', false, () => .41), false);
  assert.equal(P.usePeck('crab', 'peck'), false); assert.equal(P.usePeck('gull', 'single'), false); assert.equal(P.usePeck('gull', 'peck'), true);
  assert.deepEqual([1, 2, 3, 4, 5].map(P.peckGap), [1.4, 1.4, 1.2, 1.2, 1.0]);
  assert.equal(P.peckAtk().type, 'dodge');
  for (const star of [1, 3, 5]) {
    const st = P.peckStrikes(star, 10, 3);
    assert.equal(st.length, 3);
    st.forEach((x, i) => { assert.ok(Math.abs(x.hit - (10 + i * P.peckGap(star))) < 1e-9); assert.ok(x.hit - x.warn >= .9 - 1e-9); assert.equal(x.mul, .35); if (i) assert.ok(x.warn >= st[i - 1].hit - 1e-9); });
  }
  const one = P.peckStrikes(1, 10, 3)[0];
  P.peckAim(one, 2, one.warn - .1); assert.equal(one.lane, null);
  P.peckAim(one, 2, one.warn); P.peckAim(one, 0, one.warn + .5); assert.equal(one.lane, 2);
});

test("教師送禮清單：'3b' 沒開時沒有海岸的裝備、素材、詞條、任務", async () => {
  const { giftType } = await import('../../teacher/gifts.js');
  const all = () => ['gear', 'word', 'quest', 'mat'].map(t => { try { return JSON.stringify(giftType(t).pick()); } catch (e) { return ''; } }).join();
  const SECRET = /螃蟹|彈塗魚|海鷗|海龜|螳螂蝦|沙灘|龜甲|浪花|泥巴球|大鉗尖/;
  open(false);
  assert.ok(all().length > 500);
  assert.doesNotMatch(all(), SECRET);
});

test('困難：Lv＋10、間隔比一般短；★5 重壓（螃蟹）打不掉滿血 100', async () => {
  const { monDmg } = await import('../../core/combat/monsters.js'); const { strikeDamage } = await import('../../core/combat/damage.js');
  const H = await import('../../core/combat/tempo.js'); const { HARD_TEMPO } = await import('../../data/hard-tempo.js'); const { atkInterval } = await import('../../core/combat/monsters.js');
  assert.equal(HARD_TEMPO.iv.coast.length, 5); assert.equal(HARD_TEMPO.hpMul.coast, 1.1);
  assert.ok(H.hardInterval(42, 'A', 'coast', 5, false, false) < atkInterval(42, 'A', false));
  const hit = strikeDamage(monDmg(32 + HARD_TEMPO.lvPlus, 1.0 * HARD_TEMPO.dmgMul), 1, true, 0);
  assert.ok(hit < 100, String(hit));
});

test('海岸 11 件裝備強化扣的是掉它那隻魔物的素材（+1 用第 1 種、+5 那一步用第 2 種）', async () => {
  const { upMaterial } = await import('../../core/gear/up-mat.js');
  assert.equal(Object.keys(C.COAST_GEAR).length, 11);
  for (const [k, d] of Object.entries(C.COAST_GEAR)) {
    const [a, b] = C.COAST_MONSTERS[d.mk].drops;
    assert.equal(upMaterial({ mats: {} }, { k, p: 0 }, 1).id, a[0], k);
    assert.equal(upMaterial({ mats: {} }, { k, p: 4 }, 1).id, b[0], k);
  }
});

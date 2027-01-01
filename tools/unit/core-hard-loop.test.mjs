/* 主線第 4 章「困難的挑戰」與循環任務（docs/SPEC-MAIN-HARD-LOOP.md §G）：舊存檔初始化、計數、抽題、判定、週上限、目標單、旗標關零差異。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as HL from '../../core/progress/hard-loop.js';
import { MAIN_QUESTS, currentQuest, goalOf } from '../../core/progress/quests.js';
import { checkWords } from '../../core/progress/words.js';
import { normalizeNw } from '../../core/save/normalize.js';
import { goalCards, ctxOf } from '../../core/board/rot.js';
import { HARD_ROWS, LOOP } from '../../data/loop.js';
import { settleHardLoop, markLoopCards } from '../../core/progress/hard-loop.js';
import { ensureRegionBoard, setRegionBoard } from '../../core/board/regions.js';
import { twWeek } from '../../core/util/time.js';

const STAGES = ['1', '2a', '2b', '3a', '3s'];
const open = (on = true, extra = {}) => { globalThis.location = { hostname: 'localhost' }; globalThis.window = Object.assign({ __NW_STAGES__: on ? [...STAGES, '3q'] : STAGES }, extra); };
const T0 = Date.UTC(2026, 11, 28, 2), WEEK = 7 * 86400000;
const CH3 = MAIN_QUESTS.filter(q => q.ch <= 3).map(q => q.id);
const save = (patch = {}) => normalizeNw(Object.assign({ v: 1, savedAt: 1, starter: 'dagger', hr: 20, quest: { done: CH3.slice() }, zone: { grass: 5, forest: 3 }, dex: { coo: 9, wolf: 5, frog: 3 }, questV: 1, unlV: 1 }, patch));
const res = (o = {}) => Object.assign({ valid: true, win: true, rk: 'grass', mk: 'coo', star: 3, diff: 'normal', live: 100, secs: 100, cor: 30, accuracy: 0.9, dodgeOk: 0, defOk: 0 }, o);
const run = (nw, o = {}, now = T0, seed = '甲', elite = false) => { const r = res(o); return HL.afterHardLoop(nw, r, r.win, elite, now, seed); };
/** 跟畫面的 checkQuests 一樣：把 h 列達成的記成完成（只回新完成的） */
const settleH = nw => MAIN_QUESTS.filter(q => q.side4 && !nw.quest.done.includes(q.id) && !q.hold(nw) && q.test(nw)).map(q => (nw.quest.done.push(q.id), q.id));

test('旗標關：不新增存檔鍵、不計數、任務與目標跟原本一樣；已存在的原樣保留', () => {
  open(false);
  assert.equal(HL.hardLoopOn(), false);
  const nw = save({ stat: { hardWins: 5 } });
  assert.ok(!('hard' in nw) && !('loop' in nw));
  assert.ok(!('hard' in normalizeNw(null)));
  assert.equal(run(nw, { diff: 'hard', dodgeOk: 9 }), null);
  assert.equal(HL.settleHardLoop(nw, MAIN_QUESTS, '甲'), false);
  assert.ok(!('hard' in nw) && !('loop' in nw));
  assert.deepEqual(HL.hardLeft(nw), []);
  assert.equal(HL.nextHard(nw), null);
  assert.equal(HL.extraGoalOf(nw), null);
  assert.equal(goalOf(save({ quest: { done: MAIN_QUESTS.map(q => q.id) } })), null);
  assert.equal(HL.teacherQuestText(nw), '全部完成');
  const all = save({ quest: { done: CH3.slice() } });
  assert.equal(HL.questTotal(all, MAIN_QUESTS), `${all.quest.done.length} / ${MAIN_QUESTS.length - HARD_ROWS.length}`);
  const out = [{ id: 'x' }];
  assert.equal(HL.addExtraGoals(nw, out, {}), out);
  const cards = [{ id: 'grass:coo:1', rk: 'grass', mk: 'coo', star: 1, tag: '' }];
  assert.equal(HL.markLoopCards(nw, cards, []), cards);
  const kept = save({ hard: { d: 3 }, loop: { n: 7, cur: 'x' } });
  assert.deepEqual([kept.hard, kept.loop], [{ d: 3 }, { n: 7, cur: 'x' }]);
});

test('舊存檔三種：沒打過困難、打過（寧可多給）、主線全做完', () => {
  open();
  const none = save();
  assert.deepEqual(none.hard, { d: 0, k: 0, sg: 0, sf: 0, seen: 0 });
  assert.deepEqual(none.loop, { on: 0, n: 0, sk: 0, cur: '', last: '', wk: 0, wn: 0 });
  assert.deepEqual(settleH(none), []);
  assert.deepEqual(normalizeNw(null).hard, { d: 0, k: 0, sg: 0, sf: 0, seen: 0 }, '新學生也在載入時就是 0：之後打的困難場不會被當成舊紀錄');
  const two = save({ stat: { hardWins: 2 } });
  assert.equal(MAIN_QUESTS.find(q => q.id === 'h-3').prog(two), '2／3 種');
  const five = save({ stat: { hardWins: 5 } });
  assert.deepEqual(five.hard, { d: 20, k: 0b1011, sg: 5, sf: 3, seen: 0 });
  assert.deepEqual(settleH(five), ['h-1', 'h-2', 'h-3', 'h-4', 'h-5', 'h-6']);
  assert.deepEqual(settleH(five), [], '只發一次');
  /* 之後一般模式打到森林 ★5 不會混進來 */
  five.zone.forest = 5;
  const again = normalizeNw(JSON.parse(JSON.stringify(five)));
  assert.equal(again.hard.sf, 3);
  assert.deepEqual(settleH(again), []);
  const full = save({ stat: { hardWins: 1 }, quest: { done: MAIN_QUESTS.filter(q => !q.side4).map(q => q.id) } });
  assert.equal(currentQuest(full), null);
  assert.equal(HL.settleHardLoop(full, MAIN_QUESTS, '甲'), true);
  assert.equal(full.loop.on, 1); assert.ok(HL.loopTask(full));
  assert.equal(full.hard.seen, 1);
  assert.equal(HL.settleHardLoop(full, MAIN_QUESTS, '甲'), false, '第二次沒有東西要存');
});

test('第 4 章：1-7 做完才出現、不擋現在的任務、壞值歸 0', () => {
  open();
  const early = save({ quest: { done: ['1-0'] } });
  assert.equal(HL.hardHold(early), true); assert.deepEqual(HL.hardLeft(early), []);
  const mid = save({ quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3', '1-4', '1-7'] } });
  assert.equal(HL.hardLeft(mid).length, 7); assert.equal(HL.nextHard(mid).id, 'h-1'); assert.equal(HL.hardDone(mid), 0);
  assert.ok(!currentQuest(mid).side4);
  assert.equal(HL.ensureLoop(mid, MAIN_QUESTS, '甲'), false, '3-4 沒完成：循環不出現');
  open(true, { __NW_DIFFICULTY__: false }); assert.equal(HL.hardHold(mid), true); open();
  const bad = save({ hard: { d: 'x', k: 99, sg: -1, sf: 8 }, loop: { n: -3, cur: 5 } });
  assert.deepEqual(bad.hard, { d: 0, k: 3, sg: 0, sf: 5, seen: 0 });
  assert.deepEqual([bad.loop.n, bad.loop.cur], [0, '']);
  assert.deepEqual(Object.keys(HL.HARD_FN), HARD_ROWS.map(r => r.id));
});

test('計數：只算有效的困難場；輸了也算擋閃；菁英、掛機不算', () => {
  open();
  const nw = save();
  run(nw, { diff: 'hard', win: false, dodgeOk: 5, defOk: 3 });
  assert.deepEqual([nw.hard.d, nw.hard.k, nw.hard.sg], [8, 0, 0]);
  run(nw, { diff: 'hard', win: false, dodgeOk: 5, live: 30, secs: 100 });
  run(nw, { diff: 'hard', dodgeOk: 5, valid: false });
  run(nw, { diff: 'hard', dodgeOk: 5 }, T0, '甲', true);
  run(nw, { diff: 'normal', dodgeOk: 5 });
  assert.equal(nw.hard.d, 8);
  run(nw, { diff: 'hard' });
  assert.deepEqual([nw.hard.k, nw.hard.sg, nw.hard.sf], [1, 3, 0]);
  assert.ok(settleH(Object.assign(nw, { stat: Object.assign(nw.stat, { hardWins: 1 }) })).includes('h-4'));
  run(nw, { diff: 'hard', rk: 'forest', mk: 'wolf', star: 1 });
  assert.deepEqual([nw.hard.k, nw.hard.sf], [9, 1]);
  run(nw, { diff: 'hard', dodgeOk: 2000 });
  assert.equal(nw.hard.d, 999);
});

test('循環：每週前 3 條給灰材料＋10 字元、第 4 條起不給；跨週歸 0、時鐘調回不重置', () => {
  open();
  const nw = save();
  HL.settleHardLoop(nw, MAIN_QUESTS, '甲');
  /* 一場全部條件都滿足：打什麼都算（除了指定魔物／區域的，下面直接放符合的題目） */
  const finish = (now = T0) => { nw.loop.cur = 'L4:::'; return run(nw, { dodgeOk: 5 }, now); };
  const coins0 = nw.coins;
  const a = finish(), b = finish(), c = finish(), d = finish();
  assert.deepEqual([a, b, c, d].map(x => [x.n, x.paid, x.coins]), [[1, true, 10], [2, true, 10], [3, true, 10], [4, false, 0]]);
  assert.equal(nw.coins - coins0, 30);
  assert.equal(Object.values(nw.mats).reduce((x, y) => x + y, 0), 3);
  assert.equal(HL.loopRewardText(nw, T0), '這週的獎勵拿滿了');
  assert.equal(HL.loopRewardText(nw, T0 + WEEK), `灰色材料 ×1、字元 ×${LOOP.coins}`);
  assert.equal(finish(T0 + WEEK).paid, true); assert.deepEqual([nw.loop.wk, nw.loop.wn], [twWeek(T0 + WEEK), 1]);
  assert.equal(finish(T0).paid, true); assert.deepEqual([nw.loop.wk, nw.loop.wn], [twWeek(T0 + WEEK), 2], '調回上週不歸 0');
  finish(T0); assert.equal(finish(T0).paid, false);
  assert.equal(finish(T0 + WEEK).paid, false, '撥回去再撥回來，不多給');
});

test('循環：抽題規則、換一條、兩個分頁抽到同一條、壞字串重抽', () => {
  open();
  const mk = (over = {}) => { const nw = save(over); HL.settleHardLoop(nw, MAIN_QUESTS, '甲'); return nw; };
  const a = mk(), b = mk();
  assert.equal(a.loop.cur, b.loop.cur);
  /* 沒打贏過困難：30 條沒有困難題、星級不超過打贏過的最高星、不連續出同一個樣板或魔物 */
  let prev = null;
  for (let i = 0; i < 30; i++) {
    const t = HL.loopTask(a); assert.ok(t && !t.hard);
    if (t.rk) assert.ok(t.star >= 1 && t.star <= a.zone[t.rk]);
    if (prev) { assert.notEqual(t.t, prev.t); if (t.mk && prev.mk) assert.notEqual(t.mk, prev.mk); }
    assert.ok(HL.taskText(t).length > 4);
    prev = t;
    const q = res({ rk: t.rk || 'grass', mk: t.mk || (t.rk === 'forest' ? 'wolf' : 'coo'), star: 5, accuracy: 1, dodgeOk: 5 });
    assert.equal(HL.afterHardLoop(a, q, true, false, T0, '甲').n, i + 1);
  }
  /* 打贏過困難：第 3 條是困難題；換一條一定變一般題、n 不變 */
  const h = mk({ stat: { hardWins: 2 } });
  h.loop.n = 2; h.loop.cur = ''; HL.ensureLoop(h, MAIN_QUESTS, '甲');
  const hardTask = HL.loopTask(h); assert.ok(hardTask.hard);
  const before = h.loop.cur;
  assert.equal(HL.swapLoop(h, '甲'), true);
  assert.ok(!HL.loopTask(h).hard); assert.notEqual(h.loop.cur, before); assert.deepEqual([h.loop.n, h.loop.sk], [2, 1]);
  for (let i = 0; i < 8; i++) { const c = h.loop.cur.split(':')[0]; HL.swapLoop(h, '甲'); assert.notEqual(h.loop.cur.split(':')[0], c); assert.ok(!HL.loopTask(h).hard); }
  /* 困難題只能用困難打贏 */
  h.loop.cur = 'H2:grass:coo:';
  assert.equal(HL.afterHardLoop(h, res(), true, false, T0, '甲'), null);
  assert.equal(HL.afterHardLoop(h, res({ diff: 'hard' }), true, false, T0, '甲').n, 3);
  assert.equal(h.loop.sk, 0);
  /* 壞字串、關掉困難：重抽、n 不變 */
  h.loop.cur = '壞:掉:的'; assert.equal(HL.parseTask(h, h.loop.cur), null); assert.equal(HL.loopTask(h), null);
  assert.equal(HL.ensureLoop(h, MAIN_QUESTS, '甲'), true); assert.ok(HL.loopTask(h)); assert.equal(h.loop.n, 3);
  h.loop.cur = 'H1:grass::'; open(true, { __NW_DIFFICULTY__: false });
  assert.equal(HL.ensureLoop(h, MAIN_QUESTS, '甲'), true); assert.ok(!HL.loopTask(h).hard); open();
});

test('循環完成的條件：指定區域／魔物／星級、正確率、擋閃；輸、菁英不算', () => {
  open();
  const nw = save(); HL.settleHardLoop(nw, MAIN_QUESTS, '甲');
  const tryOne = (cur, o, elite) => { nw.loop.cur = cur; return !!run(nw, o, T0, '甲', elite); };
  assert.equal(tryOne('L1:grass:coo:3', { star: 2 }), false);
  assert.equal(tryOne('L1:grass:coo:3', { mk: 'frog' }), false);
  assert.equal(tryOne('L1:grass:coo:3', { win: false }), false);
  assert.equal(tryOne('L1:grass:coo:3', {}, true), false);
  assert.equal(tryOne('L1:grass:coo:3', {}), true);
  assert.equal(tryOne('L2:forest::2', {}), false);
  assert.equal(tryOne('L2:forest::2', { rk: 'forest', mk: 'wolf', star: 2 }), true);
  assert.equal(tryOne('L3:::', { accuracy: 0.94 }), false);
  assert.equal(tryOne('L3:::', { accuracy: 0.95 }), true);
  assert.equal(tryOne('L4:::', { dodgeOk: 2, defOk: 2 }), false);
  assert.equal(tryOne('L4:::', { dodgeOk: 2, defOk: 3 }), true);
  assert.equal(tryOne('L4:::', { react: [900, -1, 400, 700, 1200] }), false, '沒按的不算');
  assert.equal(tryOne('L4:::', { react: [900, 300, -1, 400, 700, 1200] }), true, '有按就算，沒成功也算');
});

test('稱號：硬派、熱心獵人 10、可靠獵人 30、百戰委託 100 各拿一次', () => {
  open();
  const nw = save({ words: [] }); nw.quest.done.push('h-7');
  const got = n => { nw.loop.n = n; return checkWords(nw).filter(w => ['硬派', '熱心獵人', '可靠獵人', '百戰委託'].includes(w)); };
  assert.deepEqual(got(9), ['硬派']); assert.deepEqual(got(10), ['熱心獵人']); assert.deepEqual(got(10), []);
  assert.deepEqual(got(30), ['可靠獵人']); assert.deepEqual(got(100), ['百戰委託']);
  open(false);
  assert.deepEqual(checkWords(save({ words: [], loop: { n: 100 } })).filter(w => w === '百戰委託'), []);
});

test('目標單與目前任務：主線、第 4 章、循環，最多 2 張；主線做完換成第 4 章／循環', () => {
  open();
  const nw = save({ quest: { done: MAIN_QUESTS.filter(q => !q.side4 && q.id !== '3-0u').map(q => q.id) }, zone: { grass: 5, forest: 3 } });
  nw.quest.done.push('h-1', 'h-2', 'h-3');
  HL.settleHardLoop(nw, MAIN_QUESTS, '甲');
  nw.loop.cur = 'L1:forest:wolf:2';
  const ctx = ctxOf(nw, {}, T0, [], 480), goals = goalCards(nw, [], ctx);
  /* 循環不當目標單（不參與整板打完），它的單子由 core/board/loop-card.js 放 */
  assert.deepEqual(goals.map(g => [g.kind, g.id.split(':')[0], g.diff]), [['hard', 'grass', 'hard']]);
  /* 委託板上方跟村莊任務條一致：主行是循環、第 4 章是第二個 */
  assert.equal(goalOf(nw).text, '打贏炎牙狼（★2 以上）'); assert.equal(goalOf(nw).sub, '🔥 困難挑戰 3／7'); assert.equal(goalOf(nw).building, 'board');
  nw.quest.done.push('h-4', 'h-5', 'h-6', 'h-7');
  assert.match(HL.extraGoalOf(nw).text, /打贏炎牙狼/);
  assert.equal(HL.extraGoalOf(nw).match({ rk: 'forest', mk: 'wolf', star: 2 }), true);
  /* 兩格被占滿時，板上符合循環的單子照樣掛標籤 */
  const cards = [{ rk: 'forest', mk: 'wolf', star: 3, tag: '' }, { rk: 'forest', mk: 'coo', star: 3, tag: '' }];
  HL.markLoopCards(nw, cards, []);
  assert.deepEqual(cards.map(c => c.tag), ['quest', '']);
  assert.equal(HL.teacherQuestText(nw), '循環任務（做完 0 條）・困難挑戰 7／7');
});

test('normalizeHardLoop：段開著才整理；同一份重讀不變', () => {
  open();
  const o = HL.normalizeHardLoop({ stat: { hardWins: 0 }, zone: {}, dex: {} }, {});
  assert.deepEqual(HL.normalizeHardLoop(o, JSON.parse(JSON.stringify(o))), o);
});

test('雙分頁：同一份存檔各打完同一場，合併寫入後條數與獎勵不會加倍', () => {
  open();
  const nw = save(); HL.settleHardLoop(nw, MAIN_QUESTS, '甲'); nw.loop.cur = 'L3:::';
  const a = JSON.parse(JSON.stringify(nw)), b = JSON.parse(JSON.stringify(nw));
  run(a, { accuracy: 1 }); run(b, { accuracy: 1 });
  assert.deepEqual(a.loop, b.loop);
  const merged = Object.assign({}, a, b);
  assert.deepEqual([merged.loop.n, merged.coins - nw.coins], [1, 10]);
  assert.deepEqual(Object.keys(a.loop), Object.keys(nw.loop), 'merge 寫入不會掉鍵');
});

test('3-3：紫、橙、金也算「綠色以上」，灰色不算', () => {
  open(false);
  const q = MAIN_QUESTS.find(x => x.id === '3-3');
  const wear = (...colors) => {
    const slots = ['helm', 'armor', 'gloves', 'boots'], keys = ['cloth_hat', 'cloth_vest', 'cloth_gloves', 'cloth_shoes'];
    const gear = colors.map((c, i) => ({ id: 'e' + i, k: keys[i], c, p: 0, t: i + 2 }));
    return normalizeNw({ v: 1, gearV: 1, gear, eq: Object.fromEntries(gear.map((g, i) => [slots[i], g.id])), unlV: 1 });
  };
  for (const colors of [['purple', 'purple', 'purple'], ['orange', 'orange', 'orange'], ['gold', 'gold', 'gold'], ['green', 'purple', 'gold']]) {
    const nw = wear(...colors); assert.equal(q.test(nw), true, colors.join()); assert.equal(q.prog(nw), '3／3 格');
  }
  assert.equal(q.test(wear('gray', 'purple', 'orange')), false);
});

test('存檔的週在未來：改回這週並算領滿，下週照常', () => {
  open();
  const NOW = Date.UTC(2026, 11, 28, 4), wk = twWeek(NOW);
  const nw = normalizeNw({ v: 1, loop: { on: 1, n: 3, cur: 'L3:::', wk: wk + 4, wn: 1 }, questV: 1 });
  assert.equal(settleHardLoop(nw, MAIN_QUESTS, 'u', NOW), true);
  assert.deepEqual([nw.loop.wk, nw.loop.wn], [wk, LOOP.perWeek]);
  settleHardLoop(nw, MAIN_QUESTS, 'u', NOW + 7 * 86400000);
  assert.equal(nw.loop.wk, wk, '往後的週不用在這裡改，打完一場才換週');
});

/* withLoopCard 經由 ensureRegionBoard 呼叫 */
test('已經排好的委託板沒有符合的單子：免費補一張、只換同一格、不碰刷新次數', () => {
  open();
  const NOW = Date.UTC(2026, 11, 28, 4), nw = normalizeNw({ v: 1, zone: { grass: 5, forest: 5 }, questV: 1, loop: { on: 1, cur: 'L3:::' } });
  setRegionBoard(nw, 'grass', ensureRegionBoard(nw, 'grass', NOW, [], 480, 7).board);
  const has = mk => Object.values(nw.boards.grass.slots).filter(s => s.id.startsWith(`grass:${mk}:`) && +s.id.split(':')[2] >= 4);
  const changedSlots = new Set();
  for (let i = 0; i < 12; i++) {
    const mk = ['coo', 'frog', 'shroom'][i % 3], before = JSON.stringify(nw.boards.grass.slots);
    nw.loop.cur = `L1:grass:${mk}:4`;
    const e = ensureRegionBoard(nw, 'grass', NOW, [], 480, 7);
    setRegionBoard(nw, 'grass', e.board);
    assert.ok(has(mk).length >= 1, mk);
    const old = JSON.parse(before);
    for (const [k, s] of Object.entries(e.board.slots)) if (s.id !== old[k].id) changedSlots.add(k);
    assert.equal(e.board.swapN, 0);
  }
  assert.ok(changedSlots.size <= 1, `只有一格會變（${[...changedSlots]}）`);
});

test('標籤：一定有一張任務目標；一般難度時困難目標改成「選困難才算」', () => {
  open();
  assert.equal(HL.loopCardMatch({ t: 'L3', rk: '' }, { rk: 'grass' }), true);
  const nw = { loop: { on: 1, cur: 'L1:grass:coo:4' }, zone: { grass: 5 }, quest: { done: [] }, stat: {} };
  const cards = [{ rk: 'grass', mk: 'coo', star: 4, tag: 'hard' }, { rk: 'grass', mk: 'frog', star: 4, tag: '' }];
  markLoopCards(nw, cards, [], 'normal');
  assert.deepEqual(cards.map(c => c.tag), ['quest', '']);
  const other = [{ rk: 'grass', mk: 'frog', star: 4, tag: 'hard' }, { rk: 'grass', mk: 'coo', star: 5, tag: '' }];
  markLoopCards(nw, other, [], 'normal');
  assert.deepEqual(other.map(c => c.tag), ['hardoff', 'quest']);
});

test('很舊的存檔 stat 缺鍵：補 0（任務 1-3 不顯示 NaN）', () => {
  const s = normalizeNw({ v: 1, stat: { wins: 3 } }).stat;
  assert.deepEqual([s.wins, s.dodgeAll, s.defAll], [3, 0, 0]);
});

test('兩區輪流打、有困難題、有活動：每區最多一格變動，活動單不動', () => {
  open();
  const NOW = Date.UTC(2026, 11, 28, 4), events = [{ id: 'e1', mk: 'frog', minStar: 1, title: '活動' }];
  const nw = normalizeNw({ v: 1, zone: { grass: 5, forest: 5 }, questV: 1, stat: { hardWins: 3 }, quest: { done: MAIN_QUESTS.filter(q => q.ch <= 3 && !q.side4).map(q => q.id) }, hard: { d: 0, sg: 2, sf: 2, seen: 1 }, loop: { on: 1, cur: 'L3:::' } });
  const see = rk => { const e = ensureRegionBoard(nw, rk, NOW, events, 480, 7); setRegionBoard(nw, rk, e.board); return e.board.slots; };
  const first = { grass: JSON.stringify(see('grass')), forest: JSON.stringify(see('forest')) }, moved = { grass: new Set(), forest: new Set() };
  const tasks = [['grass', 'L1:grass:coo:4'], ['forest', 'L1:forest:wolf:4'], ['grass', 'L1:grass:shroom:4'], ['forest', 'H1:forest::'], ['grass', 'H2:grass:coo:'], ['forest', 'L2:forest::5']];
  for (let i = 0; i < 12; i++) {
    const [rk, cur] = tasks[i % tasks.length]; nw.loop.cur = cur;
    const slots = see(rk), task = HL.loopTask(nw), old = JSON.parse(first[rk]);
    assert.ok(Object.values(slots).some(s => s.id && HL.loopCardMatch(task, { rk: s.id.split(':')[0], mk: s.id.split(':')[1], star: +s.id.split(':')[2] })), cur);
    for (const [k, s] of Object.entries(slots)) { if (s.id !== old[k].id) moved[rk].add(k); if (old[k].id.includes(':frog:')) assert.equal(s.id, old[k].id, '活動單不動'); }
  }
  assert.ok(moved.grass.size <= 1 && moved.forest.size <= 1, JSON.stringify([...moved.grass, '|', ...moved.forest]));
});

test('贏了不看打多快；自己一個字都沒打對不算；輸的照舊要有在打字', () => {
  open();
  const nw = save(); HL.settleHardLoop(nw, MAIN_QUESTS, '甲'); nw.loop.cur = 'L3:::';
  const fast = { secs: 10, live: 10, accuracy: 1 };
  assert.equal(run(nw, { ...fast, cor: 0 }), null);
  assert.equal(run(nw, { ...fast, cor: 1 }).n, 1);
  assert.equal(run(nw, { diff: 'hard', win: false, secs: 10, live: 10, dodgeOk: 3 }), null);
  assert.equal(nw.hard.d, 0);
  run(nw, { ...fast, diff: 'hard', cor: 1, dodgeOk: 2, rk: 'grass', mk: 'coo' });
  assert.equal(nw.hard.d, 2);
  assert.ok(nw.hard.k > 0);
});

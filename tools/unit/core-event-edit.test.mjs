/* 活動開始後改要求（老師 2026-12-28）：已累積的進度保留、已領不重領、調低目標下次檢查就領得到、舊活動資料相容。
   學生端用 createEvents（假的 Firestore 與 grant）跑真的領獎流程。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEvents } from '../../svc/events-io.js';
import { normalizeEvent, applyRun } from '../../core/ranking/events.js';
import { sportsState } from '../../core/ranking/sports.js';
import { rankingRows } from '../../core/ranking/ev-calc.js';
import { scoreOf, scoreKey, viewOf, addRankRun, refreshScore } from '../../core/ranking/ev-score.js';
import { settleEvents, progressOf } from '../../core/ranking/ev-settle.js';
import { addStage, editChanges, editImpact, editPatch, keyedStages, reviewEdit } from '../../teacher/ev-edit.js';

const DAY = 86400000, T = Date.UTC(2026, 11, 28, 2), CLS = '五年級3班', ME = CLS + '_5號';
const coins = n => [{ type: 'coins', n }];
const base = (o = {}) => Object.assign({ title: '活動', desc: '', startAt: T - DAY, endAt: T + 5 * DAY, cls: [] }, o);
const hunt = o => base(Object.assign({ type: 'hunt', mk: 'coo', minStar: 1, goal: 5, items: coins(100) }, o));
const war = o => base(Object.assign({ type: 'classwar', mk: 'coo', minStar: 1, per: 3, goalPct: 50, items: coins(50) }, o));
const sports = (stages, o) => base(Object.assign({ type: 'sports', stages }, o));
const rank = (metric, o) => base(Object.assign({ type: 'ranking', metric, mk: 'coo', minStar: 1, minRuns: 3 }, o));
const st3 = ns => ns.map((n, i) => ({ n, items: coins(10 * (i + 1)) }));
const win = (o = {}) => Object.assign({ result: 'win', mk: 'coo', star: 1, secs: 10, accuracy: 0.9 }, o);

/* 一位學生：docs＝mg_events；nw 是存檔。count 查詢回「全班都算自己一個」 */
function student(docs, ev = {}, o = {}) {
  const nw = { ev, evDone: o.evDone || [] }, got = [], saves = [];
  const C = {
    online: () => true, db: {}, withTimeout: p => p, classNames: () => ['3班'],
    fb: {
      list: async () => ({ forEach: f => Object.entries(docs).forEach(([id, d]) => f({ id, data: () => d })) }),
      where: () => null, get: async () => ({ exists: () => false }),
      count: async (db, col, w) => ({ data: () => ({ count: nw.evDone.length ? 1 : 0 }) })
    }
  };
  const EV = createEvents(C, {
    now: () => o.now || T, me: () => ({ className: CLS, docId: ME, seat: 5 }), nw: () => nw, save: () => saves.push(1), saveNow: async () => saves.push(1),
    myName: () => '小明', grant: items => { if (o.full) return null; got.push(...items.map(i => i.n)); return items.map(i => Object.assign({}, i)); }
  });
  return { EV, nw, got, saves, load: async () => { await EV.load(true); return EV; }, check: async () => { await EV.load(true); EV.sweep(); return EV.claimClassWar(); } };
}

/* ── hunt ── */
test('hunt 調低目標：下次檢查活動就領獎，不用再打一場；只領一次', async () => {
  const docs = { h: hunt({ goal: 10 }) }, s = student(docs, { h: { n: 4, e: T + 5 * DAY } });
  assert.equal((await s.check()).length, 0);
  docs.h = hunt({ goal: 3 });
  assert.equal((await s.check()).length, 1); assert.equal(s.nw.ev.h.done, 1); assert.ok(s.saves.length);
  assert.equal((await s.check()).length, 0); assert.deepEqual(s.got, [100]);
});
test('hunt 調低目標：打完一場（打的是別種魔物）也會領到', async () => {
  const s = student({ h: hunt({ goal: 3 }) }, { h: { n: 4 } });
  await s.load();
  assert.equal(s.EV.onRun(win({ mk: 'frog' }), undefined, T - 1000, T).gifts.length, 1);
});
test('hunt 調高目標：沒領的照新的；已領的不重領、獎勵加碼也不補', async () => {
  const s = student({ h: hunt({ goal: 8 }) }, { h: { n: 5 } });
  assert.equal((await s.check()).length, 0); assert.equal(s.EV.eventProgress(s.EV.byId('h')).text, '5 / 8 隻');
  const s2 = student({ h: hunt({ goal: 2, items: coins(999) }) }, { h: { n: 9, done: 1 } });
  assert.equal((await s2.check()).length, 0);
});
test('hunt 換魔物、星級：已打的場數保留，之後照新魔物累加', async () => {
  const s = student({ h: hunt({ mk: 'frog', minStar: 2, goal: 5 }) }, { h: { n: 4 } });
  await s.load();
  s.EV.onRun(win({ mk: 'coo' }), undefined, T - 1000, T); assert.equal(s.nw.ev.h.n, 4);
  assert.equal(s.EV.onRun(win({ mk: 'frog', star: 2 }), undefined, T - 1000, T).gifts.length, 1); assert.equal(s.nw.ev.h.n, 5);
});
test('補領：背包滿了、還沒開始、別班、沒參加都不領', async () => {
  assert.equal((await student({ h: hunt({ goal: 1 }) }, { h: { n: 4 } }, { full: true }).check()).length, 0);
  assert.equal((await student({ h: hunt({ goal: 1, startAt: T + DAY }) }, { h: { n: 4 } }).check()).length, 0);
  assert.equal((await student({ h: hunt({ goal: 1, cls: ['五年級4班'] }) }, { h: { n: 4 } }).check()).length, 0);
  assert.equal((await student({ h: hunt({ goal: 1 }) }, {}).check()).length, 0);
});

/* ── classwar ── */
test('classwar 調低每人隻數：補記進 evDone，全班達標就領全班獎，只領一次', async () => {
  const s = student({ c: war({ per: 2 }) }, { c: { n: 2 } });
  assert.equal((await s.check()).length, 1);
  assert.deepEqual(s.nw.evDone, ['c|' + CLS]); assert.equal(s.nw.ev.c.cw, 1);
  assert.equal((await s.check()).length, 0); assert.deepEqual(s.nw.evDone, ['c|' + CLS]);
});
test('classwar 調高每人隻數：已經達標的保留達標；還沒達標的照新的', async () => {
  const done = student({ c: war({ per: 9 }) }, { c: { n: 3, cw: 1 } }, { evDone: ['c|' + CLS] });
  await done.check();
  const p = done.EV.eventProgress(done.EV.byId('c'));
  assert.equal(p.mineReached, true); assert.equal(p.text, '你已經達標了'); assert.equal(done.got.length, 0);
  const not = student({ c: war({ per: 9 }) }, { c: { n: 3 } });
  await not.check();
  assert.equal(not.EV.eventProgress(not.EV.byId('c')).mineReached, false); assert.deepEqual(not.nw.evDone, []);
});

/* ── sports ── */
test('sports 舊資料（階段沒有 k、got 是索引）：不重領', async () => {
  const s = student({ s: sports(st3([5, 10, 15])) }, { s: { n: 11, got: [0, 1] } });
  assert.equal((await s.check()).length, 0); assert.equal(s.got.length, 0);
});
test('sports 改場數（5→3）不重領；調低後達標的下次檢查就領', async () => {
  const docs = { s: sports(st3([5, 10, 15])) }, s = student(docs, { s: { n: 8, got: [0] } });
  assert.equal((await s.check()).length, 0);
  docs.s = sports(keyedStages(st3([3, 7, 15])));
  assert.equal((await s.check()).length, 1); assert.deepEqual(s.got, [20]); assert.deepEqual(s.nw.ev.s.got, [0, 1]);
});
test('sports 中間插一階、刪中間一階：已領的不重領、沒領的不漏', async () => {
  let stages = keyedStages(st3([5, 10, 15]));
  addStage(stages, 0); stages[1].items = coins(77);
  assert.deepEqual(stages.map(x => x.n), [5, 7, 10, 15]);
  const s = student({ s: sports(stages) }, { s: { n: 11, got: [0, 1] } });
  assert.equal((await s.check()).length, 1); assert.deepEqual(s.got, [77]);
  assert.equal((await s.check()).length, 0);
  const del = keyedStages(st3([5, 10, 15])); del.splice(1, 1);   // 刪掉第 2 階：第 3 階的 k 還是 2
  const s2 = student({ s: sports(del) }, { s: { n: 15, got: [0, 1] } });
  assert.equal((await s2.check()).length, 1); assert.deepEqual(s2.got, [30]);
});
test('sports 刪掉的階不重用鍵：新加的階不會被當成領過', () => {
  const stages = keyedStages(st3([5, 10])); stages.splice(1, 1); addStage(stages, 0);
  assert.notEqual(stages[1].k, 1);
  const ev = normalizeEvent('s', sports(stages));
  assert.equal(sportsState(ev, { n: 99, got: [0, 1] }).pending.length, 1);
});
test('sports 調高場數：已領的顯示已領，下一階提示跳過已領的', () => {
  const ev = normalizeEvent('s', sports(keyedStages(st3([20, 30]))));
  const ss = sportsState(ev, { n: 8, got: [0] });
  assert.equal(ss.rows[0].got, true); assert.equal(ss.next.n, 30); assert.equal(ss.left, 22); assert.deepEqual(ss.pending, []);
});

/* ── ranking ── */
const play = (ev, runs, st, prevBest) => runs.reduce((a, r) => applyRun(ev, a, win(r), prevBest).st, st);
test('ranking 舊活動（沒有 sv）：分數欄位還是 s，算法不變', () => {
  const ev = normalizeEvent('r', rank('acc'));
  const st = play(ev, [{ accuracy: 0.9 }, { accuracy: 0.8 }, { accuracy: 1 }]);
  assert.equal(scoreKey(ev), 's'); assert.equal(st.s, 90);
  assert.equal(scoreOf(ev, { n: 4, s: 7.5 }), 7.5);
});
test('ranking 神準手調至少場數：調低用累積的算出分數、調高沒分數（沒上線的人老師端也照新的算）', async () => {
  const old = { n: 2, accSum: 180 };
  assert.equal(scoreOf(normalizeEvent('r', rank('acc', { minRuns: 2 })), old), 90);
  const hi = normalizeEvent('r', rank('acc', { minRuns: 5 }));
  assert.equal(scoreOf(hi, { n: 3, accSum: 270, s: 90 }), null);
  assert.equal(rankingRows(hi, [{ id: ME, raw: { nw: { ev: { r: { n: 3, accSum: 270, s: 90 } } } } }])[0].s, null);
  const s = student({ r: rank('acc', { minRuns: 2 }) }, { r: { n: 2, accSum: 180 } });
  await s.check(); assert.equal(s.nw.ev.r.s, 90);
});
test('ranking 換指標 kills→fastest：舊分數不能當秒數，不上榜、不進發獎；重新打才有分', () => {
  const ev = normalizeEvent('r', rank('fastest', { sv: 1 }));
  const st = { n: 7, s: 7 };
  assert.equal(scoreOf(ev, st), null); assert.equal(scoreKey(ev), 's1');
  assert.equal(rankingRows(ev, [{ id: ME, raw: { nw: { ev: { r: st } } } }])[0].s, null);
  const after = play(ev, [{ secs: 12 }], st);
  assert.equal(after.s1, 12); assert.equal(after.n, 8); assert.equal(after.s, 7);
});
test('ranking 換成 kills：已打的場數全部保留', async () => {
  const ev = normalizeEvent('r', rank('kills', { sv: 2 }));
  assert.equal(scoreOf(ev, { n: 7, s: 12.5 }), 7);
  const s = student({ r: rank('kills', { sv: 2 }) }, { r: { n: 7, s: 12.5 } });
  await s.check(); assert.equal(s.nw.ev.r.s2, 7);
});
test('ranking 神準手換魔物：累積的正確率保留', () => {
  const ev = normalizeEvent('r', rank('acc', { mk: 'frog', sv: 1 }));
  assert.equal(scoreOf(ev, { n: 4, accSum: 360, s: 90 }), 90);
  const st = play(ev, [{ mk: 'frog', accuracy: 0.8 }], { n: 4, accSum: 360, s: 90 });
  assert.equal(st.an, 5); assert.equal(st.s1, 88);
});
test('ranking 別的指標換到神準手：從現在開始累積；換走再換回來不灌水', () => {
  const acc = normalizeEvent('r', rank('acc', { sv: 1 }));
  assert.equal(play(acc, [{ accuracy: 0.9 }, { accuracy: 0.9 }, { accuracy: 0.9 }], { n: 10, s: 10 }).s1, 90);
  const kills = normalizeEvent('r', rank('kills', { sv: 2 }));
  const st = play(kills, [{}, {}], { n: 3, accSum: 270, s: 90 });
  assert.equal(scoreOf(normalizeEvent('r', rank('acc', { sv: 3 })), st), 90);
});
test('ranking 進步獎換魔物：舊魔物的基準不沿用，要重新打 2 場', () => {
  const ev = normalizeEvent('r', rank('improve', { mk: 'frog', sv: 1 }));
  const old = { n: 5, base: 20, best: 10, s: 50 };
  assert.equal(scoreOf(ev, old), null); assert.equal(viewOf(ev, old).n, 0);
  let st = play(ev, [{ mk: 'frog', secs: 30 }], old, 40);
  assert.equal(st.s1, undefined); assert.equal(st.base, 40); assert.equal(viewOf(ev, st).n, 1);
  st = play(ev, [{ mk: 'frog', secs: 20 }], st, 40);
  assert.equal(st.s1, 50);
});

test('addRankRun／refreshScore：沒改過規則的活動不多寫欄位', () => {
  const ev = normalizeEvent('r', rank('acc')), st = { n: 1 };
  addRankRun(ev, st, win(), undefined);
  assert.deepEqual(Object.keys(st).sort(), ['accSum', 'n', 'runs']); assert.equal(refreshScore(ev, st), false);
});
test('settleEvents／progressOf：別班不領；排行榜只在分數有變時回報 changed', () => {
  const ev = normalizeEvent('r', rank('kills', { sv: 1 })), all = { r: { n: 3, s: 3 } }, o = { cls: CLS, t: T, evDone: [], grant: () => [] };
  assert.equal(settleEvents([ev], all, o).changed, true); assert.equal(settleEvents([ev], all, o).changed, false);
  assert.equal(progressOf(ev, all.r, false).text, '3 隻');
});

test('換過指標的活動文件留著舊的 minRuns：只改標題不算改條件（已有名次存檔也能存）', () => {
  const old = rank('kills', { minRuns: 4, result: { rows: [] } }), d = rank('kills', { title: '新' });
  delete d.minRuns;
  const r = reviewEdit(old, normalizeEvent('r', old), Object.assign({}, d), x => normalizeEvent('r', x), [], L, T);
  assert.equal(r.error, ''); assert.deepEqual(r.changes, ['標題：活動 → 新']);
});

/* ── 時間 ── */
test('延長結束時間後：很久沒打的人進度不會被當成舊紀錄清掉', async () => {
  const s = student({ h: hunt({ endAt: T + DAY }) }, { h: { n: 2, e: T - 40 * DAY } });
  await s.check(); assert.equal(s.nw.ev.h.n, 2); assert.equal(s.nw.ev.h.e, T + DAY);
});

/* ── 教師端 ── */
const L = { mkName: k => ({ coo: '咕咕鳥', frog: '泡泡蛙' }[k] || k), itemLabel: i => i.n + ' 字元', fmtT: t => 'T' + Math.round((t - T) / DAY), clsShort: c => c, metricName: { kills: '討伐王' } };
const score = (id, ev, o = {}) => ({ id, className: CLS, raw: Object.assign({ nw: { ev } }, o) });
test('editChanges：只列改過的，格式「舊 → 新」', () => {
  const a = normalizeEvent('h', hunt()), b = normalizeEvent('h', hunt({ mk: 'frog', goal: 3, items: coins(200) }));
  const t = editChanges(a, b, L);
  assert.deepEqual(t, ['魔物：咕咕鳥 → 泡泡蛙', '要打倒：5 → 3', '獎勵：100 字元 → 200 字元']);
  assert.deepEqual(editChanges(a, a, L), []);
  const x = normalizeEvent('s', sports(st3([5, 10]))), y = normalizeEvent('s', sports(keyedStages(st3([3, 10]))));
  assert.equal(editChanges(x, y, L).length, 1);
});
test('editImpact：列已領人數與改完直接達標人數', () => {
  const a = normalizeEvent('h', hunt()), b = normalizeEvent('h', hunt({ goal: 3 }));
  const scores = [score('a', { h: { n: 6, done: 1 } }), score('b', { h: { n: 4 } }), score('c', { h: { n: 1 } })];
  const t = editImpact(a, b, scores).join('');
  assert.ok(t.includes('1 人已經領過') && t.includes('1 人改完就達標'), t);
  const x = normalizeEvent('s', sports(st3([5, 10]))), y = normalizeEvent('s', sports(keyedStages(st3([3, 10]))));
  const u = editImpact(x, y, [score('a', { s: { n: 4 } }), score('b', { s: { n: 6, got: [0] } })]).join('');
  assert.ok(u.includes('第 1 階（3 場）：已領 1 人、改完可領 1 人'), u);
});
test('editPatch：不寫類型；換指標、魔物、星級才換分數版次；不指定魔物要清掉', () => {
  const doc = rank('kills'), a = normalizeEvent('r', doc);
  const d = rank('kills'); delete d.mk;
  const p = editPatch(doc, a, d);
  assert.equal(p.type, undefined); assert.equal(p.mk, ''); assert.equal(p.sv, 1);
  assert.equal(editPatch(rank('kills', { sv: 1 }), a, rank('kills', { title: '新' })).sv, undefined);
  const acc = normalizeEvent('r', rank('acc'));
  assert.equal(editPatch(rank('acc'), acc, rank('acc', { minRuns: 5 })).sv, 1);
  assert.equal(editPatch(rank('acc'), acc, rank('acc', { minRuns: 2 })).sv, undefined);
  assert.ok(editImpact(acc, normalizeEvent('r', rank('acc', { minRuns: 5 })), []).join('').includes('上線'));
  assert.ok(!('mk' in editPatch(sports(st3([5])), normalizeEvent('s', sports(st3([5]))), sports(st3([5])))));
});

/* 活動開始後改時間與門檻（老師 2026-12-28）：已累積的進度保留、已領不重領、調低目標下次檢查就領得到、舊活動資料相容、
   不能改的東西資料層也擋、舊網頁混用不灌水。
   學生端用 createEvents（假的 Firestore 與 grant）跑真的領獎流程。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createEvents } from '../../svc/events-io.js';
import { normalizeEvent, applyRun } from '../../core/ranking/events.js';
import { sportsState } from '../../core/ranking/sports.js';
import { rankingRows } from '../../core/ranking/ev-calc.js';
import { scoreOf, scoreKey, viewOf, addRankRun, refreshScore } from '../../core/ranking/ev-score.js';
import { settleEvents, progressOf } from '../../core/ranking/ev-settle.js';
import { addStage, editChanges, editImpact, editPatch, hasStarted, keyedStages, recheck, reviewEdit, within, SLOW } from '../../teacher/ev-edit.js';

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
test('sports 階段有鍵 k 的活動文件：照鍵認已領，沒領的不漏', async () => {
  const stages = [{ n: 5, items: coins(10), k: 0 }, { n: 7, items: coins(77), k: 'x' }, { n: 10, items: coins(20), k: 1 }];
  const s = student({ s: sports(stages) }, { s: { n: 11, got: [0, 1] } });
  assert.equal((await s.check()).length, 1); assert.deepEqual(s.got, [77]);
  assert.equal((await s.check()).length, 0);
  assert.equal(sportsState(normalizeEvent('s', sports(stages)), { n: 99, got: [0, 'x'] }).pending.length, 1);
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
/* 舊網頁（5f1a151）打贏一場只做這些事：n 加 1、accSum／best 照舊欄位寫 */
const oldPage = (st, { secs = 10, accuracy = 0.9 } = {}) => Object.assign(st, { n: st.n + 1, runs: st.n + 1, accSum: (st.accSum || 0) + accuracy * 100, best: Math.min(st.best || Infinity, secs) });
test('ranking 神準手：調高場數後新舊網頁交替打，平均＝全部場次的平均，不超過 100', () => {
  const ev = normalizeEvent('r', rank('acc', { minRuns: 3, sv: 1 }));
  let st = play(normalizeEvent('r', rank('acc', { minRuns: 2 })), [{ accuracy: 0.9 }, { accuracy: 0.9 }], undefined);
  st = play(ev, [{ accuracy: 0.9 }], st);
  for (let i = 0; i < 3; i++) oldPage(st, { accuracy: 1 });
  st = play(ev, [{ accuracy: 1 }], st);
  assert.equal(st.s1, 96); assert.equal(scoreOf(ev, st), 96); assert.equal(st.an, undefined);
  assert.equal(scoreOf(ev, { n: 3, accSum: 900 }), 100);
});
test('ranking 最快討伐調高星級：舊秒數不算；舊網頁寫的秒數蓋不進新版次的紀錄', () => {
  const ev = normalizeEvent('r', rank('fastest', { minStar: 2, sv: 1 }));
  const st = { n: 2, best: 8, s: 8 };
  assert.equal(scoreOf(ev, st), null); assert.equal(scoreKey(ev), 's1'); assert.equal(viewOf(ev, st).n, 0);
  let after = play(ev, [{ star: 2, secs: 30 }], st);
  oldPage(after, { secs: 3 });   // 舊網頁記的是舊欄位（合併存檔也只蓋得到 best／s）
  assert.equal(scoreOf(ev, after), 30); assert.equal(after.s1, 30); assert.equal(viewOf(ev, after).n, 1);
  assert.equal(rankingRows(ev, [{ id: ME, raw: { nw: { ev: { r: after } } } }])[0].runs, 1);
});
test('ranking 進步獎調高星級：基準重新抓、要再打 2 場；場次欄顯示算分的場數', () => {
  const ev = normalizeEvent('r', rank('improve', { minStar: 2, sv: 1 }));
  let st = play(ev, [{ star: 2, secs: 30 }], { n: 5, base: 20, best: 10, s: 50 }, 40);
  assert.equal(st.s1, undefined); assert.equal(st.bb1, 40); assert.equal(viewOf(ev, st).n, 1);
  st = play(ev, [{ star: 2, secs: 20 }], st, 40);
  assert.equal(st.s1, 50); assert.equal(st.base, 20);
  const row = rankingRows(ev, [{ id: ME, raw: { nw: { ev: { r: st } } } }])[0];
  assert.equal(row.n, 7); assert.equal(row.runs, 2);   // n 留著給參加獎用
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
const L = { itemLabel: i => i.n + ' 字元', fmtT: t => 'T' + Math.round((t - T) / DAY) };
const score = (id, ev, o = {}) => ({ id, className: CLS, raw: Object.assign({ nw: { ev } }, o) });
test('editChanges：只列改過的，格式「舊 → 新」', () => {
  const a = normalizeEvent('h', hunt()), b = normalizeEvent('h', hunt({ goal: 3, items: coins(200) }));
  assert.deepEqual(editChanges(a, b, L), ['要打倒：5 → 3', '獎勵：100 字元 → 200 字元']);
  assert.deepEqual(editChanges(a, a, L), []);
  const x = normalizeEvent('s', sports(st3([5, 10]))), y = normalizeEvent('s', sports(st3([3, 10])));
  assert.deepEqual(editChanges(x, y, L), ['第 1 階：5 場（10 字元） → 3 場（10 字元）']);
});
test('editImpact：列已領人數與改完直接達標人數', () => {
  const a = normalizeEvent('h', hunt()), b = normalizeEvent('h', hunt({ goal: 3 }));
  const scores = [score('a', { h: { n: 6, done: 1 } }), score('b', { h: { n: 4 } }), score('c', { h: { n: 1 } })];
  const t = editImpact(a, b, scores, T).join('');
  assert.ok(t.includes('1 人已經領過') && t.includes('1 人改完就達標'), t);
  const x = normalizeEvent('s', sports(st3([5, 10]))), y = normalizeEvent('s', sports(st3([3, 10])));
  const all = [score('a', { s: { n: 4 } }), score('b', { s: { n: 6, got: [0] } })], before = JSON.stringify(all);
  const u = editImpact(x, y, all, T).join('');
  assert.ok(u.includes('第 1 階（3 場）：已領 1 人、改完可領 1 人'), u);
  assert.equal(JSON.stringify(all), before);   // 試算不能改到讀進來的存檔
});
test('editImpact：開始時間在未來、結束超過 7 天、被取消的紀錄、別班 → 跟學生端一樣是 0 人', async () => {
  const a = normalizeEvent('h', hunt({ goal: 10 })), scores = [score('b', { h: { n: 4 } })];
  const soon = editImpact(a, normalizeEvent('h', hunt({ goal: 3, startAt: T + DAY })), scores, T).join('');
  assert.ok(soon.includes('活動開始後才領得到') && soon.includes('0 人改完就達標'), soon);
  const old = hunt({ goal: 3, startAt: T - 20 * DAY, endAt: T - 9 * DAY });
  const gone = editImpact(a, normalizeEvent('h', old), scores, T).join('');
  assert.ok(gone.includes('學生已經看不到') && gone.includes('0 人改完就達標'), gone);
  const recent = editImpact(a, normalizeEvent('h', hunt({ goal: 3, endAt: T - 3 * DAY, startAt: T - 9 * DAY })), scores, T).join('');
  assert.ok(recent.includes('1 人改完就達標'), recent);
  const b = normalizeEvent('h', hunt({ goal: 3 }));
  assert.ok(editImpact(a, b, [score('b', { h: { n: 4, gone: 1 } })], T).join('').includes('0 人改完就達標'));
  assert.ok(editImpact(a, normalizeEvent('h', hunt({ goal: 3, cls: ['五年級4班'] })), scores, T).join('').includes('0 人改完就達標'));
});
/* 教師頁存檔那條路：reviewEdit 擋 → editPatch 寫 */
const form = (doc, o) => Object.assign(structuredClone(doc), o);
const review = (doc, o) => reviewEdit(doc, normalizeEvent('x', doc), form(doc, o), x => normalizeEvent('x', x), [], L, T);
test('開始後不能改的：種類、班級、魔物、指標、加倍什麼、加減階，資料層都擋', () => {
  const s = sports(st3([5, 10]));
  const cases = [[hunt(), { mk: 'frog' }, '魔物'], [hunt(), { cls: ['五年級4班'] }, '對象班級'], [hunt(), { type: 'classwar', per: 3, goalPct: 50 }, '活動種類'],
    [rank('kills'), { metric: 'fastest' }, '指標'], [rank('kills'), { mk: '' }, '魔物'], [base({ type: 'boost', mul: 2, what: 'exp' }), { what: 'coins' }, '加倍什麼'],
    [s, { stages: st3([10]) }, '加減階段'], [s, { stages: st3([3, 5, 10]) }, '加減階段'], [s, { stages: st3([10, 5]) }, '一階比一階多']];
  for (const [doc, o, word] of cases) assert.ok(review(doc, o).error.includes(word), word + '：' + review(doc, o).error);
  /* 刪掉第一階存檔被擋，就沒有「下次再加回來重領」這回事 */
  assert.ok(review(s, { stages: [s.stages[1]] }).error);
});
test('開始後可以改的：時間、門檻、獎品、倍數、標題', () => {
  const cases = [[hunt(), { goal: 2, minStar: 2, items: coins(1), title: '新', startAt: T - 2 * DAY, endAt: T + DAY }], [war(), { per: 1, goalPct: 10 }],
    [rank('acc'), { minRuns: 9, minStar: 2 }], [base({ type: 'boost', mul: 2, what: 'exp' }), { mul: 3 }], [sports(st3([5, 10])), { stages: st3([1, 2]) }]];
  for (const [doc, o] of cases) assert.equal(review(doc, o).error, '');
});
test('editPatch：不寫鎖住的欄位；只有調高星級（時間類）與調高至少場數才換分數版次', () => {
  const patch = (doc, o) => editPatch(doc, normalizeEvent('r', doc), form(doc, o));
  const p = patch(rank('fastest'), { minStar: 2 });
  assert.equal(p.sv, 1); for (const k of ['type', 'cls', 'mk', 'metric']) assert.ok(!(k in p), k);
  assert.equal(patch(rank('improve', { sv: 1, minStar: 2 }), { minStar: 3 }).sv, 2);
  assert.equal(patch(rank('fastest', { minStar: 2 }), { minStar: 1 }).sv, undefined);
  assert.equal(patch(rank('kills'), { minStar: 3 }).sv, undefined);
  assert.equal(patch(rank('acc'), { minStar: 3 }).sv, undefined);
  assert.equal(patch(rank('acc'), { minRuns: 5 }).sv, 1);
  assert.equal(patch(rank('acc'), { minRuns: 2 }).sv, undefined);
  const impact = o => editImpact(normalizeEvent('r', rank('acc')), normalizeEvent('r', rank('acc', o)), [], T).join('');
  assert.ok(impact({ minRuns: 2 }).includes('打下一場才會更新'));
});
test('運動會階段的鍵：開始後沿用原文件的 k；沒有 k 的不寫', () => {
  const keyed = sports([{ n: 5, items: coins(1), k: 0 }, { n: 7, items: coins(2), k: 'x' }]), bare = { stages: st3([3, 8]) };
  assert.deepEqual(editPatch(keyed, normalizeEvent('s', keyed), form(keyed, bare)).stages.map(x => x.k), [0, 'x']);
  const plain = sports(st3([5, 7]));
  assert.ok(editPatch(plain, normalizeEvent('s', plain), form(plain, bare)).stages.every(x => !('k' in x)));
});
test('開始前插階、刪階：插進去的階不帶鍵（存檔時整份重編），舊網頁與新網頁記的已領記號一樣', () => {
  const stages = keyedStages(st3([5, 10])); addStage(stages, 0);
  assert.deepEqual(stages.map(x => x.n), [5, 7, 10]); assert.ok(!('k' in stages[1]));
});

test('教師表的場數：存檔裡不是數字的值不會原樣帶出去；nwEvDone 壞掉不會讓確認框出錯', () => {
  const row = (ev, st) => rankingRows(normalizeEvent('r', ev), [{ id: ME, raw: { nw: { ev: { r: st } } } }])[0];
  const a = row(rank('kills'), { n: '<img src=x>', s: 9 });
  assert.equal(a.n, 0); assert.ok(!('runs' in a));
  const b = row(rank('fastest', { sv: 1 }), { n: 3, m1: '<img src=x>', b1: 9, s1: 9 });
  assert.equal(typeof b.runs, 'number');
  const w = normalizeEvent('c', war()), v = normalizeEvent('c', war({ goalPct: 10 }));
  assert.ok(editImpact(w, v, [score('a', { c: { n: 1 } }, { nwEvDone: 5 })], T).join('').includes('改完後會有'));
});

test('班級挑戰確認框：領全班獎的人數＝比例跨過後打過 1 隻以上、還沒領的人', () => {
  const who = (n, o = {}, extra = {}) => ({ id: 'x', className: CLS, raw: Object.assign({ nwCls: CLS, nw: { ev: n ? { c: Object.assign({ n }, o) } : {} } }, extra) });
  const all = [who(3), who(3), who(1), who(0)];
  const text = (x, y, rows = all, sizes) => editImpact(normalizeEvent('c', war(x)), normalizeEvent('c', war(y)), rows, T, sizes).join('');
  assert.ok(text({ goalPct: 100 }, { goalPct: 50 }).includes('改完後會有 3 人領到全班獎'));
  assert.ok(text({ per: 5, goalPct: 50 }, { per: 2, goalPct: 50 }).includes('改完後會有 3 人領到全班獎'));
  assert.ok(text({ goalPct: 100 }, { goalPct: 90 }).includes('改完後會有 0 人領到全班獎'));
  /* 分母：活動自己的 clsSize > 設定的班級人數 > 進過新世界的人數 */
  assert.ok(text({ goalPct: 100 }, { goalPct: 50 }, all, { [CLS]: 10 }).includes('會有 0 人'));
  assert.ok(text({ goalPct: 100, clsSize: { [CLS]: 4 } }, { goalPct: 50 }, all, { [CLS]: 10 }).includes('會有 3 人'));
  assert.ok(text({ goalPct: 100 }, { goalPct: 50 }, [who(3, { cw: 1 }, { nwEvDone: ['c|' + CLS] }), who(1)]).includes('會有 1 人'));
  assert.ok(text({ goalPct: 100 }, { goalPct: 50, startAt: T + DAY }).includes('會有 0 人'));
});
test('開始過的記號：存檔就寫 started；開始時間改到未來仍算開始過', () => {
  const doc = hunt(), moved = form(doc, { startAt: T + 2 * DAY });
  const p = editPatch(doc, normalizeEvent('h', doc), moved);
  assert.equal(p.started, true);
  const saved = Object.assign({}, doc, p);
  assert.equal(hasStarted(saved, saved.startAt, 0, T), true);
  assert.ok(review(saved, { mk: 'frog' }).error.includes('魔物'));
  assert.equal(hasStarted(hunt({ startAt: T + DAY }), T + DAY, 0, T), false);   // 沒開始過、沒人參加
  assert.equal(hasStarted(hunt(), T - DAY, 0, T), true);   // 舊資料沒有記號：照時間
  assert.equal(hasStarted(hunt({ startAt: T + DAY }), T + DAY, 1, T), true);
});
test('直接呼叫 editPatch 也擋加減階段與鎖住的欄位', () => {
  const s = sports(st3([5, 10])), ev = normalizeEvent('s', s);
  assert.throws(() => editPatch(s, ev, form(s, { stages: st3([10]) })), /加減階段/);
  assert.throws(() => editPatch(s, ev, form(s, { stages: st3([3, 5, 10]) })), /加減階段/);
  assert.throws(() => editPatch(hunt(), normalizeEvent('h', hunt()), form(hunt(), { mk: 'frog' })), /魔物/);
});
test('結束超過 30 天（學生端紀錄已清掉）不能延長；30 天內可以', async () => {
  const at = days => hunt({ startAt: T - 60 * DAY, endAt: T - days * DAY });
  assert.ok(review(at(31), { endAt: T + DAY }).error.includes('超過 30 天'));
  assert.equal(review(at(31), { title: '新' }).error, '');
  assert.equal(review(at(29), { endAt: T + DAY }).error, '');
  const s = student({ h: at(31) }, { h: { n: 9, done: 1, e: T - 31 * DAY } });   // 為什麼要擋：紀錄真的會被清
  await s.check(); assert.equal(s.nw.ev.h, undefined);
});

test('按確認後再看一次：時間到了、別處改過、被刪掉 → 不寫；沒變 → 可以寫', () => {
  const doc = base({ type: 'boost', mul: 2, what: 'exp', startAt: T + 1000 }), d = form(doc, { what: 'coins' });
  const o = { startedAt: T + 1000, joined: 0, d, norm: x => normalizeEvent('b', x), scores: [], L };
  assert.equal(recheck(doc, structuredClone(doc), false, o, T), '');
  assert.ok(recheck(doc, structuredClone(doc), false, o, T + 2000).includes('重新打開'));   // 只是時間走到了
  assert.ok(recheck(doc, Object.assign({}, doc, { title: '別處改的' }), false, o, T).includes('重新打開'));
  assert.ok(recheck(doc, undefined, false, o, T).includes('重新打開'));
  const live = hunt(), l = { startedAt: live.startAt, joined: 0, d: form(live, { goal: 3 }), norm: x => normalizeEvent('h', x), scores: [], L };
  assert.equal(recheck(live, structuredClone(live), true, l, T), '');
  assert.ok(recheck(live, structuredClone(live), true, l, T + 6 * DAY).includes('結束時間') === false);
});

const stamp = ms => ({ seconds: Math.floor(ms / 1000), nanoseconds: (ms % 1000) * 1e6, toMillis: () => ms });
test('重讀的文件欄位順序不同、內容相同：不擋；內容不同才擋', () => {
  const doc = hunt(), flip = o => Array.isArray(o) ? o.map(flip) : o && typeof o === 'object' ? Object.fromEntries(Object.keys(o).reverse().map(k => [k, flip(o[k])])) : o;
  const o = { startedAt: doc.startAt, joined: 0, d: form(doc, { goal: 3 }), norm: x => normalizeEvent('h', x), scores: [], L };
  assert.notEqual(JSON.stringify(flip(doc)), JSON.stringify(doc));
  assert.equal(recheck(doc, flip(doc), true, o, T), '');
  assert.ok(recheck(doc, flip(Object.assign({}, doc, { items: coins(101) })), true, o, T).includes('重新打開'));
});
test('時間戳記：同一個時間（新物件、只有 seconds／nanoseconds、毫秒數字）不擋，時間不同才擋', () => {
  const doc = hunt({ t: stamp(T + 123) });
  const o = { startedAt: doc.startAt, joined: 0, d: form(hunt(), { goal: 3 }), norm: x => normalizeEvent('h', x), scores: [], L };
  for (const t of [stamp(T + 123), { nanoseconds: 123e6, seconds: T / 1000 }, T + 123]) assert.equal(recheck(doc, Object.assign({}, doc, { t }), true, o, T), '');
  assert.ok(recheck(doc, Object.assign({}, doc, { t: stamp(T + 124) }), true, o, T).includes('重新打開'));
});
test('讀寫沒回應：時間到就丟「網路很慢」；有回應就照原樣', async () => {
  await assert.rejects(within(new Promise(() => {}), 10), { message: SLOW });
  assert.equal(await within(Promise.resolve(1), 10), 1);
  await assert.rejects(within(Promise.reject(new Error('x')), 10), { message: 'x' });
});

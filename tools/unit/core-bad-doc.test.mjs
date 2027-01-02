/* 成績文件外層、組隊隊員文件、第 4 章與循環任務的存檔：型別不對的值不讓畫面或戰鬥中斷；正常值原樣。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeNw } from '../../core/save/normalize.js';
import * as HL from '../../core/progress/hard-loop.js';
import { MAIN_QUESTS, currentQuest } from '../../core/progress/quests.js';
import { toMs } from '../../core/ranking/events.js';

const ODD = () => ({ toString: 1, valueOf: 1 });
const VALUES = () => [null, 5, -1, 1e308, 'x', 'L1:constructor:constructor:9', 'constructor', true, [null], [ODD()], {}, ODD(), { a: ODD() }];

test('toMs：時間欄位形狀不對回 0，不丟錯', () => {
  for (const v of [{ toMillis: 1 }, { toDate: 1 }, { seconds: 'x' }, 'x', true, {}]) assert.equal(toMs(v), 0);
  assert.deepEqual([toMs(5), toMs({ toMillis: () => 7 }), toMs({ seconds: 2 })], [5, 7, 2000]);
});

test('scoreDoc：壞的外層欄位歸空值；正常文件回傳原物件', async () => {
  const { scoreDoc } = await import('../../core/util/score-doc.js');
  const ok = { name: '甲', bestScore: 12.5, plays: 3, nwTitle: '新手', nwTitleN: 1, lastPlayedAt: { toDate: () => new Date(0), toMillis: () => 0 }, nw: { v: 1 }, talents: { a: 1 } };
  assert.equal(scoreDoc(ok), ok);
  const o = scoreDoc({ name: ODD(), bestScore: 'x', plays: ODD(), nwTitle: {}, nwTitleN: [1], lastPlayedAt: { toDate: 1 }, timestamp: { toDate: 'x' } });
  assert.deepEqual([o.name, o.bestScore, o.plays, o.nwTitle, o.nwTitleN], ['', 0, 0, '', 0]);
  assert.ok(!(o.lastPlayedAt && o.lastPlayedAt.toDate) && !(o.timestamp && o.timestamp.toDate));
  assert.deepEqual(scoreDoc(null), {});
});

test('cleanMember：名字不是字串就叫獵人；數字欄位是有限數字；正常隊員不變', async () => {
  const { cleanMember } = await import('../../core/board/member.js');
  const ok = { name: '甲', t: 5, j: 1, hp: 80, max: 100, dmg: 12.5, down: 0, over: '', acc: 90, ok: 2, act: { k: 'atk', n: 1 }, emo: { k: 1, n: 5 }, chibi: { style: 1 }, title: '', tn: 0, wk: 'bow' };
  assert.deepEqual(cleanMember('a', ok), { ...ok, id: 'a' });
  const m = cleanMember('a', { id: 'b', name: ODD(), title: {}, wk: ODD(), j: ODD(), hp: 'x', max: ODD(), dmg: {}, tn: ODD(), emo: { k: 'constructor', n: ODD() }, act: 'x', chibi: 'x' });
  assert.deepEqual([m.id, m.name, m.title, m.wk, m.j, m.hp, m.max, m.dmg, m.tn, m.act, m.chibi], ['a', '獵人', '', '', 0, 0, 0, 0, 0, null, null]);
  assert.deepEqual(m.emo, { k: -1, n: 0 });
  assert.equal(cleanMember('a', undefined).name, '獵人');
});

test('段 3q 開著：hard／loop 是壞資料時，整理、任務判定、打完一場、教師頁用的字都不丟錯', () => {
  globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_STAGES__: ['1', '2a', '2b', '3a', '3s', '3q'] };
  const base = { v: 1, savedAt: 1, starter: 'dagger', hr: 20, gearV: 1, gear: [], quest: { done: MAIN_QUESTS.filter(q => q.ch <= 3).map(q => q.id) }, zone: { grass: 5, forest: 3 }, stat: { hardWins: 3 }, questV: 1, unlV: 1 };
  const failed = [];
  const run = (label, patch) => {
    try {
      const nw = normalizeNw({ ...structuredClone(base), ...patch });
      HL.settleHardLoop(nw, MAIN_QUESTS, '甲');
      for (const diff of ['normal', 'hard']) HL.afterHardLoop(nw, { valid: true, win: true, rk: 'grass', mk: 'coo', star: 3, diff, live: 100, secs: 100, cor: 30, accuracy: 1, dodgeOk: 9, defOk: 9 }, true, false, Date.UTC(2026, 11, 28), '甲');
      HL.swapLoop(nw, '甲'); currentQuest(nw); MAIN_QUESTS.forEach(q => q.prog && q.prog(nw));
      const g = HL.extraGoalOf(nw);
      const s = `${HL.teacherQuestText(nw)}${HL.questTotal(nw, MAIN_QUESTS)}${g ? g.text + g.sub : ''}${HL.taskText(HL.loopTask(nw))}${HL.loopRewardText(nw, Date.UTC(2026, 11, 28))}`;
      assert.ok(!/NaN|undefined|\[object/.test(s), s);
    } catch (e) { failed.push(label + ' ' + e.message.slice(0, 80)); }
  };
  VALUES().forEach((v, i) => {
    run('hard#' + i, { hard: v }); run('loop#' + i, { loop: v });
    for (const k of ['d', 'k', 'sg', 'sf', 'seen']) run(`hard.${k}#${i}`, { hard: { [k]: structuredClone(v) } });
    for (const k of ['on', 'n', 'sk', 'cur', 'last', 'wk', 'wn']) run(`loop.${k}#${i}`, { loop: { on: 1, [k]: structuredClone(v) } });
  });
  assert.deepEqual(failed.slice(0, 5), []);
});

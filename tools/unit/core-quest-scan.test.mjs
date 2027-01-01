import test from 'node:test';
import assert from 'node:assert/strict';
import { scanMain } from '../../core/progress/quest-scan.js';
import { MAIN_QUESTS, currentQuest } from '../../core/progress/quests.js';
import { defaultNw } from '../../core/save/normalize.js';

const ids = m => MAIN_QUESTS.slice(0, MAIN_QUESTS.findIndex(q => q.id === m)).map(q => q.id);
const run = nw => { const got = []; scanMain(nw, MAIN_QUESTS, () => {}, q => { got.push(q.id); nw.quest.done.push(q.id); }); return got; };
/* 停在 1-4（草原還沒到 ★3）、鐵匠鋪開了、已經強化過一次 */
const at14 = () => {
  const nw = defaultNw();
  Object.assign(nw, { starter: 'dagger', hr: 5, unl: { forge: 1, shop: 1 } });
  nw.quest.done = ids('1-4').filter(id => id !== '1-5');
  nw.forge = Object.assign({}, nw.forge, { ups: 1 });
  return nw;
};

test('1-6 不用等 1-4 打完，做完當下就算；不跳過主線、不重複給', () => {
  const nw = at14();
  assert.deepEqual(run(nw), ['1-6']);
  assert.equal(currentQuest(nw).id, '1-4');
  assert.deepEqual(run(nw), []);
});

test('被 1-4 擋住時，後面章節的任務不會先完成（就算條件已經達成）', () => {
  const nw = at14();
  Object.assign(nw, { wwin: { staff: 1, bow: 1, dagger: 1, crossbow: 1 }, shop: { n: 3 }, elite: Object.assign({}, nw.elite, { won: 5 }) });
  nw.zone = { grass: 2, forest: 5 };
  const got = run(nw);
  assert.ok(got.every(id => id.startsWith('1-')), got.join());
  assert.ok(!got.includes('1-7'));
});

test('2-8 擋著時，面板列出的 3-1（強化到 +5）做完就算；更後面的 3-3、3-5 不算', () => {
  const nw = defaultNw();
  Object.assign(nw, { starter: 'dagger', hr: 30, unl: { forge: 1, shop: 1 }, zone: { grass: 5, forest: 4 }, wwin: { staff: 1, bow: 1, dagger: 1, crossbow: 1 } });
  nw.quest.done = ids('2-8');
  nw.gear = [{ id: 'a', c: 'green', p: 5 }];
  const got = run(nw);
  assert.ok(got.includes('3-1'), got.join());
  assert.ok(!got.includes('3-5') && !got.includes('3-3'), got.join());
});

test('3-4 擋著時，第 4 章（困難）的任務不會被順便發掉', () => {
  const nw = defaultNw();
  Object.assign(nw, { starter: 'dagger', hr: 40, zone: { grass: 5, forest: 5 }, stat: Object.assign({}, nw.stat, { hardWins: 9 }) });
  nw.quest.done = ids('3-4');
  assert.ok(run(nw).every(id => !id.startsWith('h-')));
});

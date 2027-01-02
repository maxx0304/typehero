import test from 'node:test';
import assert from 'node:assert/strict';
import { newStarLocked } from '../../core/progress/zones.js';
import { boardQuests } from '../../core/board/quests.js';
import { dayStep } from '../../core/economy/rewards.js';

const D = 100;
const locked = (nw, rk, star, d = D) => newStarLocked(nw, rk, star, d, true);
/* 打贏一個新星：跟結算一樣，開了照舊計數 */
const win = (nw, rk, star, d = D) => { nw.day = dayStep(nw.day, d, { live: 60, newStar: true }).day; nw.zone[rk] = star; };

test('新同學第一天：草原 ★1→★2→★3 都能打（主線 1-4），★4 鎖住', () => {
  const nw = { zone: { grass: 0, forest: 0 }, dex: {}, day: null };
  for (const star of [1, 2, 3]) { assert.equal(locked(nw, 'grass', star), false, '★' + star); win(nw, 'grass', star); }
  assert.equal(nw.day.st, 3, '照舊計數');
  assert.equal(locked(nw, 'grass', 4), true);
  assert.deepEqual([...new Set(boardQuests(nw, D, true).filter(q => q.wait).map(q => q.rk + q.star))], ['grass4']);
});

test('第二天照舊 2 顆', () => {
  const nw = { zone: { grass: 3 }, dex: {}, day: { d: D, n: 3, work: 0, st: 3, ws: 0 } };
  assert.equal(locked(nw, 'grass', 4, D + 1), false);
  win(nw, 'grass', 4, D + 1);
  assert.equal(locked(nw, 'grass', 5, D + 1), false);
  win(nw, 'grass', 5, D + 1);
  assert.equal(locked(nw, 'forest', 1, D + 1), true);
});

test('森林不受影響：今天開滿 2 顆，森林 ★1～★3 都鎖', () => {
  for (const star of [1, 2, 3]) assert.equal(locked({ zone: { grass: 5, forest: star - 1 }, day: { d: D, st: 2 } }, 'forest', star), true);
});

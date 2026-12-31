import test from 'node:test';
import assert from 'node:assert/strict';
import { reachable, noReachNote, dailyLocked } from '../../core/progress/reach.js';

const nw = (grass, forest) => ({ zone: { grass, forest }, day: { d: 100, st: 9 } });

test('reachable：區域開了而且最多比最高紀錄高一星', () => {
  assert.equal(reachable(nw(3, 0), 'grass', 4), true);
  assert.equal(reachable(nw(3, 0), 'grass', 5), false);
  assert.equal(reachable(nw(4, 0), 'forest', 1), false);
  assert.equal(reachable(nw(5, 0), 'forest', 1), true);
});

test('noReachNote：分「區域沒開」跟「星級太高」兩種講法', () => {
  assert.equal(noReachNote(nw(3, 0), 'grass', 4), '');
  assert.match(noReachNote(nw(3, 0), 'grass', 5), /先打贏 ★4/);
  assert.equal(noReachNote(nw(3, 0), 'forest', 3), '迷霧森林還沒開，這場獎勵照拿，不算開新星。');
});

test('dailyLocked：打不到的房間不受今天新星次數限制', () => {
  assert.equal(dailyLocked(nw(3, 0), 'grass', 5, 100), false);
});

/* 組隊全隊照房主的難度（core/board/room-diff.js）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roomDiff, battleDiff, diffBlocked } from '../../core/board/room-diff.js';

test('roomDiff：只認 hard／normal；舊房間沒欄位或亂寫＝空字串', () => {
  assert.equal(roomDiff('hard'), 'hard');
  assert.equal(roomDiff('normal'), 'normal');
  for (const v of [undefined, null, '', 'HARD', 1, {}]) assert.equal(roomDiff(v), '');
});

test('battleDiff：有房間難度就照房間，不看自己選的', () => {
  assert.equal(battleDiff('hard', true, true, 'normal'), 'hard');
  assert.equal(battleDiff('normal', true, true, 'hard'), 'normal');
});

test('battleDiff：舊房間照自己選的；沒解鎖或旗標關一律一般', () => {
  assert.equal(battleDiff('', true, true, 'hard'), 'hard');
  assert.equal(battleDiff('', true, false, 'hard'), 'normal');
  assert.equal(battleDiff('hard', false, true, 'hard'), 'normal');
});

test('diffBlocked：只擋「困難房＋自己沒解鎖」', () => {
  assert.equal(diffBlocked('hard', true, false), true);
  assert.equal(diffBlocked('hard', true, true), false);
  assert.equal(diffBlocked('normal', true, false), false);
  assert.equal(diffBlocked('', true, false), false);
  assert.equal(diffBlocked('hard', false, false), false);
});

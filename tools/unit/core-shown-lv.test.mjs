import test from 'node:test';
import assert from 'node:assert/strict';
import { shownLv } from '../../core/combat/shown-lv.js';
import { recPower } from '../../core/combat/rec-power.js';
import { regionLv } from '../../core/combat/monsters.js';
import { hardTempoOn } from '../../core/util/flags.js';

const q = { rk: 'forest', star: 5, lv: regionLv('forest', 5) };

test('單人困難顯示 +10，建議戰力跟著用 +10 後的等級（SPEC-HARD-TEMPO §8.1 第 12 列）', () => {
  assert.equal(hardTempoOn(), true);
  assert.equal(shownLv(q, 'hard'), 32);
  assert.equal(recPower(shownLv(q, 'hard')), 170);
});

test('一般、菁英、組隊的戰鬥沒有 +10，畫面也不能加', () => {
  assert.equal(shownLv(q, 'normal'), 22);
  assert.equal(shownLv(q, undefined), 22);
  assert.equal(shownLv({ ...q, elite: true }, 'hard'), 22);
  assert.equal(shownLv(q, 'hard', true), 22);
});

/* 困難模式說明要跟戰鬥實際行為一致：多 10 級、出招變快只算「一個人打一般魔物」（core/combat/tempo.js 的 hardActive 排除組隊與菁英）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { HARD_HELP } = await import('../../screens/guild-diff-help.js');
const { hardActive } = await import('../../core/combat/tempo.js');

test('說明講清楚哪些只有一個人打一般魔物才算，組隊和菁英是怎樣', () => {
  assert.equal(hardActive('hard', true, { name: '菁英' }, null, 'grass'), false);
  assert.equal(hardActive('hard', true, null, { n: 2 }, 'grass'), false);
  const tempo = HARD_HELP.filter(t => /10 級|更快/.test(t));
  assert.ok(tempo.length && tempo.every(t => /一個人打一般魔物|組隊/.test(t)), tempo.join('｜'));
  assert.ok(HARD_HELP.some(t => /組隊/.test(t) && /菁英/.test(t) && /不/.test(t)), HARD_HELP.join('｜'));
  assert.ok(!HARD_HELP.some(t => /機率/.test(t)));
});

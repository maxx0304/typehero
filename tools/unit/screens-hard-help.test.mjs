/* 困難模式說明要跟戰鬥實際行為一致：多 10 級、出招變快只算「一個人打一般魔物」（core/combat/tempo.js 的 hardActive 排除組隊與菁英）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { HARD_HELP } = await import('../../screens/guild-diff-help.js');
const { hardActive } = await import('../../core/combat/tempo.js');

test('短說明不把只有單人才有的事講成全部都會', () => {
  assert.equal(hardActive('hard', true, { name: '菁英' }, null, 'grass'), false);
  assert.equal(hardActive('hard', true, null, { n: 2 }, 'grass'), false);
  // 說明只留短句，沒寫「哪種情況」就不可以提只有單人一般魔物才有的 +10 級、出招變快
  assert.ok(HARD_HELP.length <= 3, HARD_HELP.join('｜'));
  assert.ok(!HARD_HELP.some(t => /10 級|更快|變快|機率/.test(t)), HARD_HELP.join('｜'));
  for (const re of [/魔物更強/, /經驗.*字元.*材料/, /裝備更容易掉/]) assert.ok(HARD_HELP.some(t => re.test(t)), String(re));
});

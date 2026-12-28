/* 困難模式說明要跟戰鬥實際行為一致：多 10 級、出招變快只算「一個人打一般魔物」（core/combat/tempo.js 的 hardActive 排除組隊與菁英）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
const { HARD_HELP } = await import('../../screens/guild-diff-help.js');
const { hardActive } = await import('../../core/combat/tempo.js');
const { HARD_GROUPS } = await import('../../screens/guild-diff-icons.js');
const { DIFFICULTIES } = await import('../../data/difficulty.js');
const { HARD_TEMPO } = await import('../../data/hard-tempo.js');

test('多幾級、出招變快只寫在「一個人打一般魔物」那一組', () => {
  assert.equal(hardActive('hard', true, { name: '菁英' }, null, 'grass'), false);
  assert.equal(hardActive('hard', true, null, { n: 2 }, 'grass'), false);
  for (const g of HARD_GROUPS) for (const [, text] of g.items) if (/級|更快|變快/.test(text)) assert.equal(g.only, '一個人打一般魔物', text);
  assert.ok(HARD_HELP.includes(`多 ${HARD_TEMPO.lvPlus} 級`) && HARD_HELP.includes('出招更快'), HARD_HELP.join('｜'));
});

test('短字、倍率跟資料表一致，單人與組隊不同的經驗字元不寫倍率', () => {
  assert.ok(HARD_GROUPS.every(g => g.items.every(([, t]) => t.length <= 10)), HARD_HELP.join('｜'));
  assert.ok(HARD_HELP.includes(`材料 ×${DIFFICULTIES.hard.matMul}`), HARD_HELP.join('｜'));
  assert.ok(!HARD_HELP.some(t => /(經驗|字元|血|打人).*×/.test(t)), HARD_HELP.join('｜'));
  for (const w of ['血更多', '打人更痛', '經驗', '字元', '裝備更容易掉', '通用材料 可能掉']) assert.ok(HARD_HELP.includes(w), w);
});

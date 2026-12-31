/* SPEC-CLEANUP-1 §1：打造拿掉後，三個稱號改用現在做得到的條件 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { wordById } from '../../core/progress/words.js';

const forge = ups => ({ forge: { made: 0, ups } });
const gear = keys => ({ gear: keys.map((k, i) => ({ id: 'g' + i, k })) });

test('見習鐵匠／鐵匠看強化成功次數', () => {
  assert.equal(wordById('smith1').test(forge(1)), true);
  assert.equal(wordById('smith5').test(forge(4)), false);
  assert.equal(wordById('smith5').test(forge(5)), true);
});

test('收藏家：10 種不同裝備，同款只算 1 種', () => {
  const nine = Array.from({ length: 9 }, (_, i) => 'k' + i);
  assert.equal(wordById('collector').test(gear([...nine, 'k0'])), false);
  assert.equal(wordById('collector').test(gear([...nine, 'k9'])), true);
});

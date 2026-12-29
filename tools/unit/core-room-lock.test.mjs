/* 組隊房間上鎖的數字：格式與壞資料。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { roomPin, newPin } from '../../core/board/room-lock.js';

test('newPin：一定是 4 個數字、不從 0 開頭', () => {
  assert.equal(newPin(() => 0), '1000'); assert.equal(newPin(() => 0.999999), '9999');
});
test('roomPin：沒鎖、舊房間、亂寫的都當沒鎖', () => {
  assert.equal(roomPin({ pin: '4821' }), '4821');
  for (const d of [null, {}, { pin: '' }, { pin: 4821 }, { pin: '12' }, { pin: '<b>1' }]) assert.equal(roomPin(d), '');
});

/* 調亮曲線：黑框和透明格不能動，其他顏色只能變亮、色相不跑掉。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lift } from '../../art/hd/lift.js';

test('黑框與透明格不變，顏色變亮而且比例不變', () => {
  const { data } = lift({ w: 3, h: 1, data: [8, 6, 12, 255, 0, 0, 0, 0, 100, 50, 50, 255] });
  assert.deepEqual([...data.slice(0, 8)], [8, 6, 12, 255, 0, 0, 0, 0]);
  assert.ok(data[8] > 100 && Math.abs(data[8] / data[9] - 2) < .05);
});

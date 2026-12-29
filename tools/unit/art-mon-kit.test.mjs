/* 畫怪工具要能重現老師定案的泡泡蛙：工具改壞了，之後畫的怪物會悄悄走樣。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { draw, pal } from '../art/mon/frog.mjs';
import { MONPX_B } from '../../art/hd/mon-px-b.js';

test('用工具重算泡泡蛙，跟定案圖一格不差', () => {
  const paint = (rows, p) => rows.map(r => [...r].map(c => p[c] || '').join());
  assert.deepEqual(paint(draw().toRows(), pal), paint(MONPX_B.frog.rows, MONPX_B.frog.pal));
});

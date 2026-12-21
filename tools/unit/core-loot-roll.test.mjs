/* 通用轉輪開獎的排程：序列一定落在結果上、跳格節奏單調遞減（等待越來越久）。跑法：node --test tools/unit/core-loot-roll.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rollDelays, rollStrip, ROLL_TICKS } from '../../core/util/loot-roll.js';

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

test('落點：準星停的那格一定是結果，序列只含池內東西，兩側格不跟結果重複', () => {
  const pool = ['a', 'b', 'c', 'd', 'e'], rnd = mulberry(3);
  for (let i = 0; i < 2000; i++) {
    const res = pool[i % pool.length], { strip, stop } = rollStrip(pool, res, rnd);
    assert.equal(strip[stop], res); assert.equal(stop, ROLL_TICKS);
    assert.ok(strip.every(k => pool.includes(k))); assert.notEqual(strip[stop - 1], res); assert.notEqual(strip[stop + 1], res);
    assert.ok(strip.length > stop + 1);
  }
  assert.equal(rollStrip(['x'], 'x', rnd).strip[ROLL_TICKS], 'x');
  assert.equal(rollStrip([], 'y', rnd).strip[ROLL_TICKS], 'y');
});

test('節奏：每格等待嚴格遞增（越來越慢）、總時間約等於設定、最後 3 格明顯一格一格跳', () => {
  for (const total of [2000, 3400, 4000]) {
    const d = rollDelays(total);
    assert.equal(d.length, ROLL_TICKS);
    for (let i = 1; i < d.length; i++) assert.ok(d[i] > d[i - 1], `${i}`);
    const sum = d.reduce((a, b) => a + b, 0); assert.ok(Math.abs(sum - total) < 60, `${total} → ${sum}`);
    assert.ok(d[0] < 80 && d.at(-1) > 5 * d[0] && d.at(-1) - d.at(-3) > 30, JSON.stringify([d[0], d.at(-3), d.at(-1)]));
  }
});

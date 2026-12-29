/* 時鐘：改電腦時間往前撥不算數；睡眠喚醒（performance 沒走）重新對時後恢復，不卡住。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { makeClock } from '../../app/clock.js';

const tick = () => new Promise(r => setTimeout(r, 0));
test('往前撥：取較小值並重新對時一次', async () => {
  let w = 1e12, m = 0, skew = 0, calls = 0;
  const c = makeClock(() => { calls++; skew = -7 * 86400000; c.anchor(skew); }, () => w, () => m);
  m += 1000; w += 1000; assert.equal(c.now(skew), w);
  w += 7 * 86400000;
  assert.equal(c.now(skew), 1e12 + 1000); await tick();   // 照 performance 走
  assert.equal(c.now(skew), 1e12 + 1000); assert.equal(calls, 1);
});
test('睡眠喚醒：對時後回到真正的時間；對不到就照 performance 走、隔一陣子再試', async () => {
  let w = 1e12, m = 0, online = false, calls = 0;
  const c = makeClock(() => { calls++; if (online) c.anchor(0); else throw new Error('offline'); }, () => w, () => m);
  w += 3600000;
  assert.equal(c.now(0), 1e12); await tick();
  m += 40000; w += 40000; online = true;
  assert.equal(c.now(0), 1e12 + 40000); await tick();
  assert.equal(c.now(0), w); assert.equal(calls, 2);
});
test('可信：對過伺服器且本機時間沒跑掉才算', () => {
  let w = 1e12, m = 0;
  const c = makeClock(() => {}, () => w, () => m);
  assert.equal(c.trusted(0), false);
  c.anchor(0, false); assert.equal(c.trusted(0), false);
  c.anchor(0, true); assert.equal(c.trusted(0), true);
  w -= 7 * 86400000; assert.equal(c.trusted(0), false);
});
test('往後撥：不回舊日期（照 performance 走）', async () => {
  let w = 1e12, m = 0;
  const c = makeClock(() => { throw new Error('offline'); }, () => w, () => m);
  m += 5000; w += 5000 - 2 * 86400000;
  assert.equal(c.now(0), 1e12 + 5000);
});

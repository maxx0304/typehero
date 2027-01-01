/* 每日／每週的帳：只有「現在比紀錄新」才歸零（往回撥再撥回來不多一份）；對過伺服器時間時把停在未來的紀錄改回今天並算領滿。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { isNewer, periodOf } from '../../core/util/period.js';
import { healFuture } from '../../core/save/heal-future.js';
import { dayStep } from '../../core/economy/rewards.js';
import { eliteDay } from '../../core/combat/elite.js';
import { usedToday } from '../../core/gear/reforge.js';
import { hiUsed } from '../../core/gear/enhance.js';
import { newStarLocked } from '../../core/progress/zones.js';
import { sideRoll } from '../../core/progress/side.js';
import { normalizeNw } from '../../core/save/normalize.js';
import { twDay, twWeek } from '../../core/util/time.js';
import { NW_V2 } from '../../core/util/flags.js';

globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_STAGES__: ['1', '2a', '2b', '3a', '3s'] };
const DAY = 86400000, NOW = Date.UTC(2026, 11, 28, 4);   // 台灣時間週一中午
const step = (prev, ms) => dayStep(prev, twDay(ms), { live: 60, fastWin: false, newStar: false });

test('共用判斷', () => {
  assert.deepEqual([isNewer(5, 4), isNewer(4, 4), isNewer(3, 4), isNewer(1, undefined)], [true, false, false, true]);
  assert.deepEqual([periodOf(4, 5), periodOf(5, 4), periodOf(undefined, 4)], [5, 5, 4]);
});

test('一天的帳：跨午夜、跨年歸零；往回撥、再撥回來都不歸零', () => {
  let d = step(null, NOW).day;
  for (let i = 0; i < 3; i++) d = step(d, NOW).day;
  assert.equal(step(d, NOW).full, false, '同一天第 5 場減半');
  const back = step(d, NOW - 2 * DAY);
  assert.deepEqual([back.full, back.day.d, back.day.n], [false, twDay(NOW), 5]);
  assert.equal(step(back.day, NOW).full, false, '撥回來也沒有多一份');
  assert.equal(step(d, NOW + DAY).day.n, 1);
  const eve = Date.UTC(2026, 11, 31, 15, 59), e = step(null, eve).day;   // 台灣時間 12/31 23:59
  assert.equal(step(e, eve + 2 * 60000).day.n, 1, '開著跨年照常換日');
});

test('菁英、每週任務、重新打磨、衝裝、新星級：往回撥不歸零', () => {
  const nw = normalizeNw({ v: 1 }); const d = twDay(NOW);
  eliteDay(nw, NOW); nw.elite.wn = 3; nw.elite.n = 2;
  eliteDay(nw, NOW - 7 * DAY); eliteDay(nw, NOW);
  assert.deepEqual([nw.elite.wn, nw.elite.n], [3, 2]);
  sideRoll(nw, NOW); nw.side.wd = 7;
  assert.equal(sideRoll(nw, NOW - 7 * DAY), false); assert.equal(sideRoll(nw, NOW), false);
  assert.equal(nw.side.wd, 7);
  assert.equal(sideRoll(nw, NOW + 7 * DAY), true, '下週照常換');
  nw.forge.rd = d; nw.forge.rn = 2; nw.forge.hd = d; nw.forge.hn = 3;
  assert.deepEqual([usedToday(nw, NOW - DAY), hiUsed(nw, NOW - DAY), usedToday(nw, NOW + DAY), hiUsed(nw, NOW + DAY)], [2, 3, 0, 0]);
  const locked = { zone: { grass: 1 }, day: { d, st: 9 } };
  assert.equal(newStarLocked(locked, 'forest', 1, d - 1, true), true);
  assert.equal(newStarLocked(locked, 'forest', 1, d + 1, true), false);
});

test('紀錄停在未來：對過時改成今天並算領滿，隔天恢復；沒對過時什麼都不動；正常存檔不動', () => {
  const d = twDay(NOW), wk = twWeek(NOW);
  const make = (off, woff) => {
    const nw = normalizeNw({ v: 1, day: { d: d + off, n: 1, work: 0, st: 0, ws: 0 }, shop: { day: d + off, buy: { coo_feather: 1 }, spent: 5, n: 1 }, forge: { hd: d + off, hn: 1, rd: d + off, rn: 1 } });
    Object.assign(nw.elite, { d: d + off, wk: wk + woff, wn: 1 }); Object.assign(nw.side, { wk: wk + woff, wq: 'a', wd: 1 });
    nw.boards = { grass: { v: 1, day: d + off, swap: d + off, swapN: 1 } };
    return nw;
  };
  const late = make(30, 4), copy = JSON.stringify(late);
  assert.equal(healFuture(late, 0), false); assert.equal(JSON.stringify(late), copy);
  assert.equal(healFuture(late, NOW), true);
  assert.equal(step(late.day, NOW).full, false); assert.equal(late.day.st, NW_V2.starsPerDay);
  assert.equal(late.shop.day, d); assert.equal(late.shop.buy.coo_feather, 99); assert.ok(late.shop.buy.renameCard === 99 && late.shop.buy.ust_green === 99);
  assert.deepEqual([late.elite.d, late.elite.wk, late.elite.wn > 1, late.side.wk, late.side.wb], [d, wk, true, wk, 1]);
  assert.deepEqual([late.boards.grass.day, late.boards.grass.swap, usedToday(late, NOW) >= 3, hiUsed(late, NOW) >= 3], [d, d, true, true]);
  assert.equal(healFuture(late, NOW), false, '改過就不再改');
  assert.equal(step(late.day, NOW + DAY).day.n, 1, '不會永久卡住'); assert.equal(usedToday(late, NOW + DAY), 0);
  for (const [off, woff] of [[0, 0], [-1, -1], [-400, -53]]) assert.equal(healFuture(make(off, woff), NOW), false);
});

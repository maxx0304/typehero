/* 星圖台（GDD §19.2）：只能沿鏈往外點、花 1 顆、免費重置全退、段沒開效果全 0。 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanStarLit, canLight, lightStar, resetStars, starFx } from '../../core/progress/starchart.js';
import { STAR_BRANCHES, STAR_NODES } from '../../data/starchart.js';
import { normalizeNw } from '../../core/save/normalize.js';

test('六區各一條鏈，id 不重複', () => {
  assert.equal(STAR_BRANCHES.length, 6);
  assert.equal(Object.keys(STAR_NODES).length, 24);
});
test('只能從第一顆往外點，點一顆扣一顆', () => {
  const nw = { stars: 2, starLit: [] };
  assert.equal(canLight(nw, 'power2'), false);
  assert.equal(lightStar(nw, 'power2'), false);
  assert.equal(lightStar(nw, 'power1'), true);
  assert.equal(nw.stars, 1);
  assert.equal(lightStar(nw, 'power1'), false);
  assert.equal(lightStar(nw, 'power2'), true);
  assert.equal(lightStar(nw, 'power3'), false);   // 星星花完了
  assert.deepEqual(nw.starLit, ['power1', 'power2']);
});
test('免費重置全額退回', () => {
  const nw = { stars: 0, starLit: ['dodge1', 'dodge2', 'def1'] };
  assert.equal(resetStars(nw), 3);
  assert.equal(nw.stars, 3); assert.deepEqual(nw.starLit, []);
});
test('存檔整理：不認得的、跳著亮的都丟掉', () => {
  assert.deepEqual(cleanStarLit(['power2', 'nope', 'def1', 'def3']), ['def1']);
  assert.deepEqual(normalizeNw({ starLit: ['treasure1', 'treasure3'] }).starLit, ['treasure1']);
  assert.deepEqual(normalizeNw({}).starLit, []);
});
test('效果加總；段沒開一律全 0', () => {
  const nw = { stars: 0, starLit: ['power1', 'power2', 'treasure1', 'def1', 'dodge1', 'focus1'] };
  const fx = starFx(nw, true);
  assert.ok(Math.abs(fx.dmg - .06) < 1e-9); assert.ok(Math.abs(fx.coin - .05) < 1e-9);
  assert.equal(fx.defHeal, 5); assert.ok(Math.abs(fx.dodgeNext - .10) < 1e-9);
  assert.deepEqual(starFx(nw, false), { dmg: 0, perfect: 0, dodgeNext: 0, defHeal: 0, coin: 0 });
});

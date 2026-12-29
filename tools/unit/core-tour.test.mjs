/* 圖片導覽：領取紀錄、內容與圖片對得起來 */
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { tourKey, tourState, topUpKey, topUpDue } from '../../core/progress/tour.js'; import { normalizeNw } from '../../core/save/normalize.js';
import { tourAutoOn } from '../../core/util/flags.js'; import { TOUR } from '../../data/tour.js'; import { MAT_INFO } from '../../data/mats.js'; import { RINGS } from '../../data/tour-rings.js';
const root = new URL('../../', import.meta.url);

test('tour：0 沒看過、1 看過、2 領過；存檔整理後還在，換一輪重新算', () => {
  assert.equal(tourState(null, 'a'), 0); assert.equal(tourState({ intro: {} }, 'a'), 0);
  assert.equal(tourState({ intro: { [tourKey('a')]: 1 } }, 'a'), 1);
  const nw = normalizeNw({ v: 1, intro: { [tourKey('a')]: 2 } });
  assert.equal(tourState(nw, 'a'), 2); assert.equal(tourState(nw, 'b'), 0);
});
test('tour：補發只給領過舊禮物、還沒補的人', () => {
  assert.equal(topUpDue({ intro: {} }, 'a'), false); assert.equal(topUpDue({ intro: { [tourKey('a')]: 1 } }, 'a'), false);
  assert.equal(topUpDue({ intro: { [tourKey('a')]: 2 } }, 'a'), true); assert.equal(topUpDue({ intro: { [tourKey('a')]: 2, [topUpKey('a')]: 1 } }, 'a'), false);
});
test('tour：進村自動跳預設是開的', () => { assert.equal(tourAutoOn(), true); });
test('tour：每頁都有圖和圈圈、字夠短、整輪圖片 400KB 內、禮物量小', () => {
  let sum = 0;
  for (const p of TOUR.pages) {
    sum += fs.statSync(new URL(`img/tour/${p.id}.webp`, root)).size;
    assert.equal(RINGS[p.id].length, 4, p.id); assert.ok(p.big.length <= 12, p.big); assert.ok(p.small.length <= 18, p.small);
  }
  assert.ok(sum < 400 * 1024); assert.ok(TOUR.gift.every(g => (g.type === 'coins' && g.n <= 100) || (g.type === 'mat' && MAT_INFO[g.key][1] !== 'blue' && g.n <= 3)));
});

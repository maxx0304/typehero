/* 新世界預告「新」標記的判斷：沒記過＝有新；記的版本跟現在一樣＝沒有；舊版＝有新。 */
import test from 'node:test'; import assert from 'node:assert/strict';
import { previewIsNew } from '../../screens/preview-news.js';
import { PREVIEW_REV, SOON, OPENED, STATUS } from '../../data/preview-soon.js';
test('預告有沒有新內容', () => {
  assert.equal(previewIsNew(null), true);
  assert.equal(previewIsNew(PREVIEW_REV), false);
  assert.equal(previewIsNew('2020-01-01-a'), true);
});
test('預告資料：每項都有說明與「對你有用」，狀態合法，不寫日期、不出現「素材」', () => {
  for (const o of SOON) { assert.ok(o.n && o.t && o.why, o.n); assert.ok(STATUS[o.s], o.n); }
  assert.ok(OPENED.length >= 4);
  const all = JSON.stringify([SOON, OPENED]);
  assert.ok(!all.includes('素材')); assert.ok(!/\d+\s*月\s*\d+\s*日|20\d\d/.test(all));
});

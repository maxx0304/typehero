/* 商店稱號（docs/SPEC-SHOP-V2.md §9 第 1、10 條）：買法只改 coins／words／shop.spent、不改傳入物件；
   階段 '3t' 沒開時買不到、checkWords 不發。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = { hostname: 'localhost' }; globalThis.window = {};
const { titleBuy } = await import('../../core/economy/shop-title.js');
const { WORD_ROWS_SHOP } = await import('../../data/words-shop.js');
const { wordById, wordOpen, checkWords } = await import('../../core/progress/words.js');
const { normalizeNw } = await import('../../core/save/normalize.js');
const open = on => { window.__NW_STAGES__ = on ? ['1', '2a', '2b', '3s', '3t'] : ['1', '2a', '2b', '3s']; };
const P = Object.fromEntries(WORD_ROWS_SHOP.map(r => [r.id, r.price]));
const COINS = P.shop_cat + P.shop_dog - 1;   // 買得起一個、買不起第二個
const nwOf = o => Object.assign(normalizeNw({}), { coins: COINS }, o);

test('沒開：買不到、不發、不露出', () => {
  open(false);
  assert.deepEqual(titleBuy(nwOf(), 'shop_cat'), { ok: false, why: 'locked' });
  assert.equal(WORD_ROWS_SHOP.some(r => wordOpen(wordById(r.id))), false);
  const nw = nwOf(); checkWords(nw);
  assert.equal(nw.words.some(id => id.startsWith('shop_')), false);
});

test('開了：扣字元、記詞、記花費，不改傳入的物件', () => {
  open(true);
  const nw = nwOf({ shop: { day: 5, buy: { renameCard: 1 }, spent: 40, n: 2 } }), before = JSON.stringify(nw);
  const r = titleBuy(nw, 'shop_cat');
  assert.equal(JSON.stringify(nw), before);
  assert.equal(r.nw.coins, COINS - P.shop_cat);
  assert.ok(r.nw.words.includes('shop_cat'));
  assert.deepEqual(r.nw.shop, { day: 5, buy: { renameCard: 1 }, spent: 40 + P.shop_cat, n: 2 });
  assert.equal(titleBuy(r.nw, 'shop_cat').why, 'owned');
  assert.equal(titleBuy(r.nw, 'shop_dog').why, 'coins');
  assert.equal(titleBuy(nw, 'nope').why, 'locked');
  checkWords(r.nw);
  assert.equal(r.nw.words.filter(id => id.startsWith('shop_')).length, 1);
});

test('沙盒帳號：新版商店開著、稱號 6 個都還沒買', async () => {
  const { ALL_STAGES } = await import('../../config/sandbox.js');
  const { buildSandboxNw } = await import('../../app/sandbox-seed.js');
  assert.ok(ALL_STAGES.includes('3t'));
  const nw = buildSandboxNw('測試版帳號');
  assert.ok(nw.words.length > 20);
  assert.equal(nw.words.some(id => id.startsWith('shop_')), false);
});

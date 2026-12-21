import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareToWorn } from '../../core/gear/compare.js';
import { gearCardHtml } from '../../screens/gear-card.js';

const nw = () => ({ gear: [{ id: 'a', k: 'cloth_hat', c: 'gray', p: 0, t: 0 }, { id: 'b', k: 'coo_hat', c: 'green', p: 0, t: 0 }, { id: 'c', k: 'cloth_hat', c: 'gray', p: 0, t: 1 }, { id: 'w', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }],
  eq: { weapon: 'w', helm: 'a', armor: null, gloves: null, boots: null } });

test('比身上的：變好＝1、一樣＝0、身上那件自己＝null、身上沒有那一格＝null', () => {
  assert.equal(compareToWorn(nw(), { id: 'b', k: 'coo_hat', c: 'green', p: 0 }).value.dir, 1);
  assert.equal(compareToWorn(nw(), { id: 'c', k: 'cloth_hat', c: 'gray', p: 0 }).value.dir, 0);
  assert.equal(compareToWorn(nw(), { id: 'a', k: 'cloth_hat', c: 'gray', p: 0 }), null);
  assert.equal(compareToWorn(nw(), { id: 'x', k: 'cloth_vest', c: 'gray', p: 0 }), null);
});
test('變差：身上綠、換灰＝-1', () => {
  const n = nw(); n.eq.helm = 'b';
  const r = compareToWorn(n, { id: 'c', k: 'cloth_hat', c: 'gray', p: 0 });
  assert.equal(r.value.dir, -1); assert.equal(r.power.dir, -1);
});
test('裝備卡：變好綠 ▲、變差紅 ▼、身上那件寫「目前穿在身上」（老師 2026-12-21 定案 A+C，取代原本的紅升綠降說明面板）', () => {
  const n = nw(); const e = s => s;
  assert.match(gearCardHtml(n, { id: 'b', k: 'coo_hat', c: 'green', p: 0 }, e), /data-gc-power="up"[\s\S]*▲ \+/);
  n.eq.helm = 'b';
  assert.match(gearCardHtml(n, { id: 'c', k: 'cloth_hat', c: 'gray', p: 0 }, e), /data-gc-power="dn"[\s\S]*▼ −/);
  assert.match(gearCardHtml(n, { id: 'b', k: 'coo_hat', c: 'green', p: 0 }, e), /data-gc-power="worn"[\s\S]*目前穿在身上/);
});

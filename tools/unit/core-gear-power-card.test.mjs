import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gearCardHtml, GEAR_CARD_CSS } from '../../screens/gear-card.js';

const nw = () => ({ gear: [{ id: 'a', k: 'cloth_hat', c: 'gray', p: 0, t: 0 }, { id: 'b', k: 'coo_hat', c: 'green', p: 0, t: 0 }, { id: 'c', k: 'cloth_hat', c: 'gray', p: 0, t: 1 }, { id: 'w', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }],
  eq: { weapon: 'w', helm: 'a', armor: null, gloves: null, boots: null } });

test('裝備卡：戰力在圖示右邊資訊欄、紅升綠降（變強紅 ▲、變弱綠 ▼）、穿著中不畫箭頭、頂端那條拿掉', () => {
  const n = nw(); const e = s => s;
  assert.match(GEAR_CARD_CSS, /\.gc-pwr\.up \.ar\{color:#ff6b5e\}/); assert.match(GEAR_CARD_CSS, /\.gc-pwr\.dn \.ar\{color:#6fcf6f\}/);
  const up = gearCardHtml(n, { id: 'b', k: 'coo_hat', c: 'green', p: 0 }, e);
  assert.match(up, /data-gc-power="up"[\s\S]*▲＋/); assert.ok(up.indexOf('gc-req') < up.indexOf('data-gc-power'), '戰力在資訊欄裡'); assert.ok(!up.includes('gc-pw '), '頂端戰力條已拿掉'); assert.ok(!up.includes('目前穿在身上'));
  n.eq.helm = 'b';
  assert.match(gearCardHtml(n, { id: 'c', k: 'cloth_hat', c: 'gray', p: 0 }, e), /data-gc-power="dn"[\s\S]*▼－/);
  const w = gearCardHtml(n, { id: 'b', k: 'coo_hat', c: 'green', p: 0 }, e);
  assert.match(w, /data-gc-power="worn"[\s\S]*（穿著中）/); assert.ok(!w.includes('data-gc-arrow'));
});

/* 裝備卡要寫的數字（core/gear/card.js）：戰力升降、詞條槽數與分子、星星數、人物欄的 Lv 字 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gearCardModel, affixSlots, cardStars, slotLvText, AFFIX_CAP, statNum, affixText } from '../../core/gear/card.js';
import { itemPower } from '../../core/gear/items.js';
import { gearShowLv } from '../../core/gear/show-lv.js';
import { gearCardHtml } from '../../screens/gear-card.js';
globalThis.location = { hostname: 'localhost' }; globalThis.window = Object.assign(globalThis.window || {}, { __NW_AFFIX__: false });   // 詞條系統 2026-12-22 起預設開；這份測舊行為，所以強制關（詞條新行為見 core-affix.test.mjs）

const nw = () => ({ gear: [{ id: 'a', k: 'cloth_hat', c: 'gray', p: 0, t: 0, lv: 1 }, { id: 'b', k: 'coo_hat', c: 'blue', p: 4, t: 0, lv: 6 }, { id: 'w', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }],
  eq: { weapon: 'w', helm: 'a', armor: null, gloves: null, boots: null } });

test('戰力：比身上同一格，差＝這件 itemPower − 身上那件 itemPower；身上那件＝worn；沒穿的部位＝new', () => {
  const n = nw(), b = n.gear[1], a = n.gear[0];
  const m = gearCardModel(n, b);
  assert.equal(m.power.mode, 'cmp'); assert.equal(m.power.from, itemPower(a)); assert.equal(m.power.to, itemPower(b)); assert.equal(m.power.delta, itemPower(b) - itemPower(a)); assert.ok(m.power.delta > 0);
  n.eq.helm = 'b';
  assert.ok(gearCardModel(n, a).power.delta < 0, '身上換成藍 +4，看灰 +0 是下降');
  assert.equal(gearCardModel(n, b).power.mode, 'worn'); assert.equal(gearCardModel(n, b).isWorn, true);
  assert.equal(gearCardModel(n, { id: 'v', k: 'cloth_vest', c: 'green', p: 0 }).power.mode, 'new');
  assert.equal(gearCardModel(n, { id: 'z', k: '沒有這件', c: 'gray', p: 0 }), null);
});
test('詞條槽數依品質：橙 4、紫 3、藍 2、綠 1、灰 0；前綴先填、最多 2', () => {
  assert.deepEqual(['orange', 'purple', 'blue', 'green', 'gray'].map(c => AFFIX_CAP[c]), [4, 3, 2, 1, 0]);
  const o = affixSlots('orange');
  assert.deepEqual([o.have, o.cap, o.pre.have, o.pre.slots, o.suf.have, o.suf.slots], [0, 4, 0, 2, 0, 2]);
  const p = affixSlots('purple', [{ k: 'x', v: 1 }, { k: 'y', v: 2 }, { k: 'z', v: 3 }]);
  assert.deepEqual([p.have, p.cap, p.pre.have, p.pre.slots, p.suf.have, p.suf.slots], [3, 3, 2, 2, 1, 1]);
  const g = affixSlots('green', [{ k: 'x', v: 1 }, { k: 'y', v: 2 }]);
  assert.deepEqual([g.have, g.cap, g.pre.slots, g.suf.slots], [1, 1, 1, 0], '超過槽數的不算');
  assert.deepEqual([affixSlots('gray').cap, affixSlots('gray').pre.slots, affixSlots('gray').suf.slots], [0, 0, 0]);
  const m = gearCardModel(nw(), { id: 'q', k: 'coo_hat', c: 'blue', p: 0, af: [{ k: 'x', v: 5 }] });
  assert.equal(m.affix.have, 1); assert.equal(m.affix.cap, 2);
});
test('星星＝強化等級（0～10）', () => {
  assert.deepEqual([0, 3, 10, 12, -1].map(cardStars), [0, 3, 10, 10, 0]);
  assert.equal(gearCardModel(nw(), nw().gear[1]).stars, 4);
});
test('人物欄 Lv：Lv＋強化，等級跟背包格子同一個 gearShowLv', () => {
  const b = nw().gear[1];
  assert.equal(slotLvText(b), `Lv${gearShowLv(b)} +4`);
  assert.equal(slotLvText({ lv: 1, p: 0 }), `Lv${gearShowLv({ lv: 1 })}`);
  assert.equal(gearCardModel(nw(), b).lv, gearShowLv(b));
});
test('基底＋強化＝合計（武器）', () => {
  const m = gearCardModel(nw(), { id: 'q', k: 'w_dagger', c: 'gray', p: 5 });
  assert.equal(+m.stat.base + +m.stat.enh, +m.stat.total); assert.ok(+m.stat.enh > 0); assert.equal(m.stat.label, '攻擊力');
});
test('卡片畫面：詞條 n/N 徽章、前綴／後綴 n/N、空槽畫「尚未開放」、星星 10 格', () => {
  const e = s => s, n = nw();
  const h = gearCardHtml(n, { id: 'q', k: 'coo_hat', c: 'blue', p: 4, af: [{ k: 'x', v: 5 }] }, e);
  assert.match(h, /data-gc-cap>詞條 1\/2</); assert.match(h, /前綴 1\/2/); assert.match(h, /後綴 0\/0/);
  assert.equal((h.match(/尚未開放/g) || []).length, 3); assert.equal((h.match(/class="gi-st/g) || []).length, 10); assert.equal((h.match(/class="gi-st on/g) || []).length, 4);
  const o = gearCardHtml(n, { id: 'r', k: 'coo_hat', c: 'orange', p: 0 }, e);
  assert.match(o, /詞條 0\/4/); assert.equal((o.match(/尚未開放/g) || []).length, 4);
  assert.doesNotMatch(gearCardHtml(n, n.gear[0], e), /data-gc-wear/, '說明面板（沒帶 buttons）沒有按鈕');
  assert.match(gearCardHtml(n, n.gear[0], e, { buttons: true }), /data-gc-wear="a" disabled>已穿上/);
});
test('數字寫法：statNum（盔甲 %、護手護腳秒、其他整數）、affixText（鍵＋正負號）', () => {
  assert.deepEqual([statNum('weapon', 170.4), statNum('armor', 0.123), statNum('gloves', 0.256), statNum('helm', 52)], ['170', '12%', '0.26 秒', '52']);
  assert.equal(affixText({ k: 'atk', v: 8 }), 'atk +8'); assert.equal(affixText({ k: 'atk', v: -2 }), 'atk -2');
});
test('盔甲：基底％＋強化％＝合計％（先取整再相減）', () => {
  const m = gearCardModel({ gear: [], eq: {} }, { id: 'q', k: 'wolf_mail', c: 'purple', p: 6, lv: 8 });
  assert.equal(parseInt(m.stat.base) + parseInt(m.stat.enh), parseInt(m.stat.total));
});

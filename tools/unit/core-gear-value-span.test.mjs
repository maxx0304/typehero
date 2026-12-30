/* 圖鑑的裝備數字要跟真的掉出來的裝備一致（以前查打造時代的舊表，防具差很多） */
import test from 'node:test';
import assert from 'node:assert/strict';
const { spanColors, spanLv, spanText, valueSpan } = await import('../../core/gear/value-span.js');
const { LOOT_TABLE } = await import('../../core/gear/loot-table.js');
const { itemValue } = await import('../../core/gear/items.js');
const { REGIONS } = await import('../../data/regions.js');
const { gearLv, lootPool } = await import('../../core/gear/loot.js');

test('圖鑑範圍：每一區每一星、骰 0～100 掉出來的數字都落在範圍內，而且兩頭碰得到', () => {
  let n = 0;
  for (const [k, d] of Object.entries(LOOT_TABLE)) {
    for (const c of spanColors(k)) {
      const seen = [];
      for (const [rk, r] of Object.entries(REGIONS)) {
        if (!(r.mons || []).includes(d.mk) || !lootPool(d.mk, rk).includes(k)) continue;
        for (let star = 1; star <= 5; star++) for (const roll of [0, 50, 100]) seen.push(itemValue({ k, c, p: 0, lv: gearLv(rk, star), r: roll }));
      }
      if (!seen.length) continue;
      n++;
      assert.deepEqual(valueSpan(k, c), [Math.min(...seen), Math.max(...seen)], `${k} ${c}`);
    }
  }
  assert.ok(n > 100);
});

test('圖鑑範圍：等級照掉的區域、顏色含灰、文字格式', () => {
  assert.deepEqual(spanLv('shroom_f_hat'), [6, 10]);
  assert.equal(spanColors('shroom_f_hat')[0], 'gray');
  assert.equal(spanLv('staff'), null);
  assert.match(spanText('shroom_f_hat', 'blue'), /^生命 \+\d+～\+\d+$/);
  assert.match(spanText('shroom_f_vest', 'blue'), /^防禦 \d+～\d+$/);
});

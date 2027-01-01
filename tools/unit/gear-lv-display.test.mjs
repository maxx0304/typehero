/* 同一件裝備在結算、開箱、信箱、背包要是同一個 Lv（存檔的 lv 是 1～10 的內部值，畫面一律經 gearShowLv）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { lootSlot } from '../../screens/result-loot.js';
import { boxTag } from '../../screens/box-roll.js';
import { stashCard } from '../../screens/mail-stash.js';
import { slotLvText } from '../../core/gear/card.js';
import { gearShowLv } from '../../core/gear/show-lv.js';
import { LV_BY_COLOR } from '../../data/gear-loot.js';
import { GIFT_KINDS } from '../../data/rewards.js';

const ROOT = new URL('../../', import.meta.url);

test('森林 ★5（內部 lv 10）四個畫面都寫 22', () => {
  const it = { k: 'coo_f_hat', c: 'purple', lv: 10, r: 50, p: 0, id: 'g1', full: false, n: 1 };
  const shown = {
    結算: lootSlot({ loot: [it] }, h => h),
    開箱: boxTag({ color: 'purple', k: it.k, lv: it.lv }),
    信箱: stashCard({ nw: { stash: [it], gear: [] } }),
    背包: slotLvText(it)
  };
  for (const [where, html] of Object.entries(shown)) assert.equal((/Lv ?(\d+)/.exec(html) || [])[1], '22', where);
});

test('老師看到的裝備箱說明跟學生看到的等級一樣', () => {
  const note = GIFT_KINDS.find(g => g.type === 'gearbox').note;
  for (const [name, c] of [['綠', 'green'], ['藍', 'blue'], ['紫', 'purple'], ['橙', 'orange']]) assert.ok(note.includes(`${name} Lv${gearShowLv({ lv: LV_BY_COLOR[c] })}`), name);
});

/* 會拿到裝備資料的畫面檔，不准把 .lv 直接接在「Lv」後面印出來；m.lv 是裝備卡已經換算好的（core/gear/card.js） */
test('裝備畫面不直接印內部 lv', () => {
  const bad = [];
  for (const dir of ['screens', 'app', 'teacher']) for (const f of readdirSync(new URL(dir + '/', ROOT)).filter(f => f.endsWith('.js'))) {
    const src = readFileSync(new URL(`${dir}/${f}`, ROOT), 'utf8');
    if (!/gearDef|boxLabel|BOX_NAME/.test(src)) continue;
    for (const m of src.matchAll(/[Ll][Vv]\.? ?\$\{\s*([\w.?]*\.lv)\b/g)) if (m[1] !== 'm.lv') bad.push(`${dir}/${f}: ${m[1]}`);
  }
  assert.deepEqual(bad, []);
});

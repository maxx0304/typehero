import { test } from 'node:test';
import assert from 'node:assert/strict';
import { rollUstDrop } from '../../core/gear/ust-drop.js';
import { DIFFICULTIES } from '../../data/difficulty.js';
import { UST_DROP_ODDS, UST_DROP_MAX } from '../../data/ust-drop.js';
import { salvageGain } from '../../core/gear/salvage.js'; import { salvageRefund, enhanceSpent } from '../../core/gear/salvage-refund.js';
import { upCost } from '../../core/gear/enhance.js';
import { GEAR_COLORS } from '../../data/gear.js';

const seeded = s => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
const H = DIFFICULTIES.hard, N = DIFFICULTIES.normal;

function sim(rk, star, elite, n, diff = H) {
  const rnd = seeded(12345), nw = { mats: {} }, by = { gray: 0, green: 0, blue: 0 }; let total = 0;
  for (let i = 0; i < n; i++) { const r = rollUstDrop(nw, { win: true, rk, star, elite }, rnd, diff); if (r) { by[r.color] += r.n; total += r.n; } }
  return { by, total, nw };
}

test('強化石掉落：一般不掉、輸不掉、困難掉', () => {
  assert.equal(sim('grass', 5, false, 3000, N).total, 0);
  assert.equal(rollUstDrop({ mats: {} }, { win: false, rk: 'grass', star: 5 }, () => 0, H), null);
  assert.ok(sim('grass', 3, false, 3000).total > 0);
});
test('強化石掉落：寫進 nw.mats、一場不超過上限', () => {
  const nw = { mats: {} }, r = rollUstDrop(nw, { win: true, rk: 'forest', star: 3 }, () => 0, H);
  assert.ok(r && r.n === UST_DROP_MAX && nw.mats[r.id] === UST_DROP_MAX);
});
test('強化石掉落：顏色對應區域（草原無藍、森林綠為主、菁英無灰）', () => {
  const g = sim('grass', 2, false, 20000).by, f = sim('forest', 2, false, 20000).by, e = sim('grass', 3, true, 5000).by;
  assert.equal(g.blue, 0); assert.ok(g.gray > g.green * 2);
  assert.ok(f.green > f.gray && f.green > f.blue * 3 && f.blue > 0);
  assert.equal(e.gray, 0); assert.ok(e.green > 0);
  assert.ok(UST_DROP_ODDS.late.blue > UST_DROP_ODDS.forest.blue);
});
test('強化石掉落：期望每場 0.3～0.5 顆，打 30 場約 10～15 顆', () => {
  for (const rk of ['grass', 'forest']) {
    let tot = 0, runs = 0;
    for (let star = 1; star <= 5; star++) { tot += sim(rk, star, false, 20000).total; runs += 20000; }
    const per = tot / runs; assert.ok(per >= 0.3 && per <= 0.5, `${rk} 每場 ${per}`); assert.ok(per * 30 >= 9 && per * 30 <= 15);
  }
});

test('分解退款：+0 不變；各色各 +p＝已投入名目字元的 80% 無條件捨去，與 upCost 同源', () => {
  for (const c of GEAR_COLORS) {
    assert.equal(salvageRefund({ k: 'cloth_hat', c, p: 0 }), 0);
    let spent = 0;
    for (let p = 1; p <= 10; p++) {
      spent += upCost({ c, p: p - 1 }).coins;
      assert.equal(enhanceSpent({ c, p }), spent);
      assert.equal(salvageRefund({ c, p }), Math.floor(spent * 0.8));
    }
  }
  const base = salvageGain({ k: 'cloth_hat', c: 'green' });
  const g = salvageGain({ k: 'cloth_hat', c: 'green', p: 6 });   // 綠 +1～+6：(20+35+55+80+110+110)×2＝820 → 656
  assert.equal(g.refund, 656); assert.equal(g.coins, base.coins + 656); assert.deepEqual(g.mats, base.mats);
  assert.equal(salvageRefund({ c: 'gray', p: 1 }), 16);   // 20×0.8
});

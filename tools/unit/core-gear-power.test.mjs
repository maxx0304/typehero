/* 戰力新算法（老師 2026-12-22）：無詞條＝舊值、等級係數 L、各類詞條折算的算術、全身上限、升降一致、經濟 0.3、powerLine。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { itemPower, gearPowerOf } from '../../core/gear/items.js';
import { levelMul, foldAffix, affixStrength, strengthSum, affixPoints, onePoints, affixScore } from '../../core/gear/power.js';
import { bodyPower, wornItems, totalPower, swapDelta, powerLine, arrowOf, legacyTotalPower } from '../../core/gear/power-view.js';
import { affixPower } from '../../core/gear/affix-sum.js';
import { POWER as P } from '../../data/power.js';
import { AFFIX } from '../../data/affixes.js';
import { gearStats } from '../../core/gear/stats.js';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ≠ ${b}`);
const nw = () => ({ gear: [
  { id: 'w', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }, { id: 'h0', k: 'cloth_hat', c: 'gray', p: 0, t: 0 },
  { id: 'h1', k: 'cloth_hat', c: 'gray', p: 0, t: 1, af: [{ k: 'hp', v: 3 }] }, { id: 'h2', k: 'cloth_hat', c: 'gray', p: 0, t: 2, af: [{ k: 'coin', v: 1 }] }],
  eq: { weapon: 'w', helm: 'h0', armor: null, gloves: null, boots: null } });

test('沒詞條的裝備戰力＝舊值（沒有 lv／r 的舊件 L＝1）', () => {
  assert.equal(itemPower({ k: 'cloth_hat', c: 'orange', p: 4 }), 66); assert.equal(itemPower({ k: 'cloth_hat', c: 'blue', p: 5 }), gearPowerOf('blue', 5));
  assert.equal(levelMul({ c: 'orange', p: 4 }), 1);
  assert.equal(itemPower({ k: 'cloth_hat', c: 'orange', p: 4, lv: 10, r: 50 }), 66);   // 預設等級、骰 50＝1
  assert.equal(bodyPower([{ c: 'blue', p: 0 }, { c: 'gray', p: 5 }]), 34 + 20);
});
test('L 係數：uOf(這件) ÷ uOf(同品質同強化、預設等級、骰 50)', () => {
  near(levelMul({ c: 'orange', p: 0, lv: 5, r: 50 }), (97 + 15) / (97 + 30));
  assert.equal(itemPower({ k: 'cloth_hat', c: 'orange', p: 0, lv: 5, r: 50 }), Math.round(58 * 112 / 127));
  assert.ok(levelMul({ c: 'orange', p: 0, lv: 10, r: 100 }) > 1 && levelMul({ c: 'orange', p: 0, lv: 10, r: 0 }) < 1);
});
test('各類詞條折算：傷害類、效果類、防禦類（算術例）', () => {
  const e = (m, ctx) => affixStrength(m, ctx);
  near(e({ atk: 4 }, { atk: 150 }).atk, 4); near(e({ atk: 4 }, { atk: 220 }).atk, 4);   // 2026-12-30：有武器就固定除以 100，武器變強鋒利不會變不值錢
  near(e({ atk_pct: 2 }).atk_pct, 2);
  near(e({ crit: 1 }).crit, .5); near(e({ critd: 4 }).critd, .2); near(e({ first: 25 }).first, 25 / P.NQ); near(e({ execute: 3 }).execute, 1.5);
  near(e({ dodge: 2, guard: 3 }).bonus, 3 * P.BONUS_RATIO);   // 借力、盾勢共用一格取較大值
  near(foldAffix([{ k: 'godly', v: 2 }]).atk_pct, 2); near(foldAffix([{ k: 'godly', v: 2 }]).crit, 2 * AFFIX.godly.wm); assert.equal(foldAffix([{ k: 'godly', v: 2 }]).godly, 0);
  assert.ok(e({ burn: 10, burn_dmg: 20 }).burn > e({ burn: 10 }).burn && e({ burn_dmg: 20 }).burn === 0, '烈焰加深乘在燒傷上，沒燒傷沒用');
  assert.ok(e({ stun: 40, stun_time: .2 }).stun > e({ stun: 40 }).stun && e({ stun_time: .2 }).stun === 0);
  near(e({ hp: 12.4 }).hp, 10 * P.DEF_W); near(e({ hp_pct: 4 }).hp_pct, 4 * P.DEF_W); near(e({ dr: 4 }).dr, 4 * P.DEF_W); near(e({ avoid_hit: 2 }).avoid_hit, 2 * P.DEF_W);
  assert.ok(e({ freeze: 6 }).freeze > 0 && e({ slow: 22 }).slow > 0 && e({ leech: 2 }).leech > 0 && e({ recoup: 5 }).recoup > 0 && e({ counter: 18 }).counter > 0 && e({ def: 4 }).def > 0 && e({ shield: .1 }).shield > 0);
  near(strengthSum({ atk_pct: 2, crit: 1 }), 2.5); near(affixPoints({ atk_pct: 2 }), P.K * 2); assert.equal(affixScore({ af: [{ k: 'atk_pct', v: 2 }] }), Math.round(P.K * 2));
});
test('經濟類（財富、求知、幸運、藥師）權重＝戰鬥類的 0.3', () => {
  for (const k of ['coin', 'exp', 'drop', 'potion']) near(affixStrength({ [k]: 10 })[k], 10 * .3);
  near(P.ECON_W, .3); near(affixStrength({ coin: 10 }).coin / affixStrength({ atk_pct: 10 }).atk_pct, .3);
});
test('詞條平均每條約 2.5 戰力點（T1～T4 中位值、全部 33 種）', () => {
  let t = 0, n = 0; for (const [k, a] of Object.entries(AFFIX)) for (const [lo, hi] of a.t) { t += onePoints(k, (lo + hi) / 2); n++; }
  assert.ok(Math.abs(t / n - 2.5) < .15, `平均 ${t / n}`);
});
test('全身上限：整身 sumAffix 重算，超過上限的部分不加分', () => {
  const mk = k => ({ c: 'gray', p: 0, k, af: [{ k: 'atk_pct', v: 3 }] }), two = [mk('w_dagger'), mk('cloth_hat')];   // 強襲上限 4，兩件各 3＝6 只算 4
  assert.equal(bodyPower(two), 20 + Math.round(P.K * 4));
  assert.ok(bodyPower(two) < 20 + 2 * affixScore(two[0]), '比單件各自加總少');
  assert.equal(bodyPower([mk('w_dagger')]), 10 + Math.round(P.K * 3));
});
test('升降一致：箭頭＝換上去之後的總戰力 − 現在的總戰力；穿著中不畫箭頭；持平不畫', () => {
  const n = nw(), h1 = n.gear[2], h2 = n.gear[3], h0 = n.gear[1];
  const base = totalPower(n);
  assert.equal(base, 20); assert.equal(gearStats(n).pw, base);
  assert.equal(swapDelta(n, h1), totalPower(n, { helm: h1 }) - base); assert.equal(totalPower(n, { helm: h1 }), 20 + Math.round(P.K * 3 / 124 * 100 * P.DEF_W));
  const up = powerLine(n, h1);
  assert.equal(up.arrow, 'up'); assert.equal(up.deltaTotal, swapDelta(n, h1)); assert.equal(up.power, itemPower(h1)); assert.match(up.text, /^▲＋\d+$/);
  n.eq.helm = 'h1';
  const dn = powerLine(n, h0); assert.equal(dn.arrow, 'down'); assert.equal(dn.deltaTotal, totalPower(n, { helm: h0 }) - totalPower(n)); assert.match(dn.text, /^▼－\d+$/);
  const on = powerLine(n, h1); assert.equal(on.worn, true); assert.equal(on.arrow, ''); assert.equal(on.text, '');
  assert.equal(powerLine(nw(), { id: 'x', k: 'cloth_hat', c: 'gray', p: 0 }).arrow, '', '同分＝持平不畫');
  assert.equal(wornItems(nw()).length, 2); assert.equal(wornItems(nw(), { helm: null }).length, 1);
  assert.equal(h2 && powerLine(nw(), h2).deltaTotal, Math.round(P.K * 1 * P.ECON_W));
});
test('arrowOf 與舊戰力', () => {
  assert.deepEqual(arrowOf(10, 14), { delta: 4, arrow: 'up', text: '▲＋4' }); assert.deepEqual(arrowOf(14, 10), { delta: -4, arrow: 'down', text: '▼－4' }); assert.equal(arrowOf(5, 5).arrow, '');
  const n = nw(); n.eq.helm = 'h1'; assert.equal(legacyTotalPower(n), 10 + 10 + affixPower(n.gear[2]));
});

test('帶「鋒利」的武器每強化一級戰力都上升（以前鋒利除以武器攻擊力，有些級會不動）', () => {
  for (const k of ['flame_dagger', 'wolf_bow', 'coo_dagger']) for (const c of ['green', 'blue', 'purple', 'orange']) for (const lv of [6, 9, 10]) for (const v of [1, 2, 3, 4]) for (let p = 1; p <= 10; p++) {
    const at = q => itemPower({ k, c, lv, r: 50, p: q, af: [{ k: 'atk', v }] });
    assert.ok(at(p) > at(p - 1), `${k} ${c} Lv${lv} 鋒利${v} +${p}`);
  }
});

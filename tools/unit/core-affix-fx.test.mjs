/* 詞條第二階段：戰鬥效果純函式（rnd 注入、固定值）與經濟類。docs/GEAR-SPEC.md §5.5、§5.6、§5.7、§6.1 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_AFFIX__: true, __NW_LOOT__: true };
const F = await import('../../core/combat/affix-fx.js');
const { sumAffix } = await import('../../core/gear/affix-sum.js');
const { ecoOf, coinMulOf } = await import('../../core/gear/affix-eco.js');
const { rollLoot } = await import('../../core/gear/loot.js');
const { gearStats } = await import('../../core/gear/stats.js');
const AF = (...a) => sumAffix([{ af: a.map(([k, v]) => ({ k, v })) }]);
const always = () => 0, never = () => .999;
const atk = (fx, af, o = {}) => F.attackFx(fx, af, { T: 100, dmg: 100, angry: false, gm: 1, monMax: 1000, boss: false, rnd: never, ...o });

test('暴擊：機率 min(15%, 5%+會心)、倍率 min(1.6, 1.5+致命)', () => {
  assert.equal(F.critRate(AF()), .05); assert.equal(F.critMul(AF()), 1.5);
  assert.ok(Math.abs(F.critRate(AF(['crit', 3])) - .08) < 1e-9);
  assert.equal(F.critRate(AF(['crit', 10], ['godly', 3])), .15);   // 會心封頂 10＋神聖折進，總率 ≤ 15%
  assert.equal(F.critMul(AF(['critd', 5])), 1.55); assert.equal(F.critMul(AF(['critd', 10])), 1.6);
});
test('暴擊：每次攻擊各擲一次；擲中 ×1.5；沒擲中原傷害', () => {
  const af = AF(), fx = F.newFx(); let n = 0;
  const r = x => () => { n++; return x; };
  assert.equal(atk(fx, af, { rnd: r(.04) }).dmg, 150); assert.equal(atk(fx, af, { rnd: r(.06) }).dmg, 100);
  assert.equal(n, 2);   // 兩次攻擊各擲一次（沒有其他詞條就沒有其他擲骰）
});
test('暴擊：額外傷害累計 ≤ 魔物最大血 12%（含 gearMul）', () => {
  const af = AF(['critd', 10]), fx = F.newFx(); let tot = 0;
  for (let i = 0; i < 20; i++) { const r = atk(fx, af, { rnd: always, dmg: 100, gm: 2, monMax: 1000, T: 100 + i }); tot += (r.dmg - 100) * 2; }
  assert.ok(Math.abs(tot - 120) < 1e-6, String(tot)); assert.ok(Math.abs(fx.critExtra - 120) < 1e-6);
});
test('先手：只有第一題', () => {
  const af = AF(['first', 50]), fx = F.newFx();
  assert.equal(atk(fx, af).dmg, 150); assert.equal(atk(fx, af).dmg, 100);
});
test('終結：魔物生氣（血 ≤ 50%）才加', () => {
  const af = AF(['execute', 5]);
  assert.equal(atk(F.newFx(), af).dmg, 100); assert.equal(atk(F.newFx(), af, { angry: true }).dmg, 105);
});
test('借力與盾勢：共用一格、取較大、刷新不疊加、10 秒沒題消失、用掉就清', () => {
  const af = AF(['dodge', 4], ['guard', 5]), fx = F.newFx();
  F.setBonus(fx, af, 'dodge', 10); F.setBonus(fx, af, 'guard', 12); F.setBonus(fx, af, 'dodge', 13);
  assert.equal(fx.bonus.v, 5); assert.equal(fx.bonus.until, 23);
  assert.equal(atk(fx, af, { T: 15 }).dmg, 105); assert.equal(fx.bonus, null); assert.equal(atk(fx, af, { T: 16 }).dmg, 100);
  F.setBonus(fx, af, 'dodge', 10); assert.equal(atk(fx, af, { T: 21 }).dmg, 100);   // 過期
});
test('條件式傷害群組：借力＋盾勢＋終結合計 ≤ 12%', () => {
  const af = AF(['dodge', 6], ['guard', 6], ['execute', 5]);
  assert.equal(af.dmg, 12);
  const fx = F.newFx(); F.setBonus(fx, af, 'dodge', 1); const r = atk(fx, af, { angry: true });
  assert.ok(r.dmg <= 112, String(r.dmg));
});
test('借力／盾勢觸發：真的躲開才算；擋下（含擋一半）才算', () => {
  const af = AF(['dodge', 4], ['guard', 5]), L = (o) => F.laneFx(F.newFx(), af, { T: 5, kind: 'single', hurt: false, real: false, blocked: false, boss: false, active: true, monMax: 1000, nq: 30, rnd: never, ...o });
  const run = o => { const fx = F.newFx(); F.laneFx(fx, af, { T: 5, kind: 'single', hurt: false, real: false, blocked: false, boss: false, active: true, monMax: 1000, nq: 30, rnd: never, ...o }); return fx.bonus && fx.bonus.v; };
  assert.equal(run({ real: true }), 4); assert.equal(run({}), null); assert.equal(run({ real: true, hurt: true }), null);
  assert.equal(run({ blocked: true, hurt: true }), 5); assert.equal(run({ kind: 'slam', blocked: true }), 5); assert.ok(L({}));
});
test('反擊：魔物血÷題數×v%，需要在打字，一場 ≤ 8 次，追加傷害 ≤ 8% 血', () => {
  const af = AF(['counter', 20]), fx = F.newFx(), o = { T: 5, kind: 'slam', hurt: false, real: false, blocked: true, boss: false, active: true, monMax: 3000, nq: 30, rnd: never };
  assert.equal(F.laneFx(fx, af, o).counter, 20);   // 3000/30×20%
  assert.equal(F.laneFx(F.newFx(), af, { ...o, active: false }).counter, 0);
  let n = 0; for (let i = 0; i < 20; i++) if (F.laneFx(fx, af, o).counter) n++;
  assert.equal(fx.counters, 8); assert.equal(n, 7);
  const fx2 = F.newFx(); let tot = 0; for (let i = 0; i < 8; i++) tot += F.laneFx(fx2, AF(['counter', 30]), { ...o, monMax: 300, nq: 3 }).counter;
  assert.ok(tot <= 24, String(tot));
});
test('吸血：每次攻擊 v 點、5 秒冷卻、一場 ≤ 6 次、與傷口癒合合計 ≤ 20 點', () => {
  const af = AF(['leech', 2]), fx = F.newFx();
  assert.equal(atk(fx, af, { T: 10 }).heal, 2); assert.equal(atk(fx, af, { T: 12 }).heal, 0); assert.equal(atk(fx, af, { T: 15 }).heal, 2);
  let h = 4; for (let i = 1; i < 30; i++) h += atk(fx, af, { T: 15 + i * 6 }).heal;
  assert.equal(fx.leechN, 6); assert.equal(h, 12);
  const f2 = F.newFx(); f2.healed = 19; assert.equal(atk(f2, AF(['leech', 2])).heal, 1); f2.healed = 20; assert.equal(atk(f2, AF(['leech', 2]), { T: 200 }).heal, 0);
});
test('傷口癒合：3 秒內分次回 dmg×v%、再受傷待回復相加時間重算、合計 ≤ 20、倒下清掉', () => {
  const af = AF(['recoup', 10]), fx = F.newFx();
  F.onHurt(fx, af, 10, 50); assert.ok(Math.abs(fx.recoupAmt - 5) < 1e-9);
  F.tickFx(fx, af, 10, 1000, false);
  let h = F.tickFx(fx, af, 11.5, 1000, false).heal; assert.equal(h, 2);   // 5×(1.5/3)=2.5→2
  F.onHurt(fx, af, 11.5, 20); assert.equal(fx.recoupUntil, 14.5);
  h += F.tickFx(fx, af, 20, 1000, false).heal; assert.equal(fx.healed, 7);   // (50+20)×10%＝7 點，分次回完
   assert.equal(fx.recoupAmt, 0);
  const f2 = F.newFx(); f2.healed = 19; F.onHurt(f2, af, 0, 500); F.tickFx(f2, af, 0, 1, false); F.tickFx(f2, af, 9, 1, false); assert.equal(f2.healed, 20);
  const f3 = F.newFx(); F.onHurt(f3, af, 0, 50); F.clearPlayer(f3); assert.equal(f3.recoupAmt, 0);
});
test('燒傷：每次攻擊擲、3 秒、10 秒冷卻；每秒 0.05% 最大血×(1+烈焰加深)；首領減半；追加 ≤ 8% 血', () => {
  const af = AF(['burn', 10], ['burn_dmg', 40]), fx = F.newFx();
  assert.equal(atk(fx, af, { rnd: never, T: 10 }).say, ''); assert.equal(fx.burnUntil, 0);
  assert.equal(atk(fx, af, { rnd: always, T: 10 }).say, '燃燒'); assert.equal(fx.burnUntil, 13);
  assert.equal(atk(fx, af, { rnd: always, T: 12 }).say, '');   // 冷卻
  fx.tickT = 10; let n = 0; for (let t = 11; t <= 14; t += 1) n += F.tickFx(fx, af, t, 10000, false).burn;
  assert.equal(n, 21);   // 3 秒×(10000×.0005×1.4=7)
  const fb = F.newFx(); atk(fb, af, { rnd: always, T: 10 }); fb.tickT = 10; let nb = 0; for (let t = 11; t <= 14; t++) nb += F.tickFx(fb, af, t, 10000, true).burn; assert.equal(nb, 10);   // 10.5→取整累計
  const fc = F.newFx(); fc.extra = 790; atk(fc, af, { rnd: always, T: 10 }); fc.tickT = 10; let nc = 0; for (let t = 11; t <= 14; t++) nc += F.tickFx(fc, af, t, 10000, false).burn; assert.ok(fc.extra <= 800 && nc <= 10, `${fc.extra}`);
  assert.equal(F.tickFx(F.newFx(), AF(['burn_dmg', 40]), 5, 1000, false).burn, 0);   // 沒有燒傷時烈焰加深沒用
});
test('冰凍：機率、1.5 秒、25 秒共用冷卻、首領減半；凍住期間緩速無效', () => {
  const af = AF(['freeze', 10], ['slow', 40]), fx = F.newFx();
  let r = atk(fx, AF(['freeze', 10]), { rnd: never }); assert.equal(r.shift, 0);
  r = atk(fx, AF(['freeze', 10]), { rnd: always, T: 50 }); assert.equal(r.shift, 1.5); assert.equal(fx.ccCd, 75);
  assert.equal(atk(fx, AF(['freeze', 10]), { rnd: always, T: 60 }).shift, 0); assert.equal(atk(fx, AF(['freeze', 10]), { rnd: always, T: 75 }).shift, 1.5);
  assert.equal(atk(F.newFx(), AF(['freeze', 10]), { rnd: always, boss: true }).shift, .75);
  const fz = F.newFx(); fz.tickT = 100; atk(fz, af, { rnd: always, T: 100 });   // 同一擊冰凍＋緩速
  assert.equal(fz.frozenUntil, 101.5); const s1 = F.tickFx(fz, af, 101, 1000, false).shift; assert.equal(s1, 0);
  const s2 = F.tickFx(fz, af, 103, 1000, false).shift; assert.ok(Math.abs(s2 - (103 - 101.5) * (1 - 1 / 1.4)) < 1e-9);
});
test('緩速：15% 機率、v%、8 秒、12 秒冷卻、首領強度減半', () => {
  const af = AF(['slow', 40]), fx = F.newFx();
  assert.equal(atk(fx, af, { rnd: () => .2 }).say, ''); assert.equal(atk(fx, af, { rnd: () => .1, T: 20 }).say, '緩速');
  assert.equal(fx.slowV, .4); assert.equal(fx.slowUntil, 28); assert.equal(atk(fx, af, { rnd: () => .1, T: 25 }).say, '');   // 冷卻 12 秒
  fx.tickT = 20; assert.ok(Math.abs(F.tickFx(fx, af, 24, 1000, false).shift - 4 * (1 - 1 / 1.4)) < 1e-9);
  assert.ok(Math.abs(F.tickFx(fx, af, 40, 1000, false).shift - 4 * (1 - 1 / 1.4)) < 1e-9);   // 只算到 28 秒
  const fb = F.newFx(); atk(fb, af, { rnd: () => .1, boss: true }); assert.equal(fb.slowV, .2);
});
test('暈眩：只在擋下重壓；機率；2.5＋重擊秒；與冰凍共用 25 秒冷卻；首領減半', () => {
  const af = AF(['stun', 50], ['stun_time', .4], ['freeze', 10]), fx = F.newFx(), o = { T: 5, kind: 'slam', hurt: false, real: false, blocked: true, boss: false, active: false, monMax: 1000, nq: 30, rnd: always };
  assert.equal(F.laneFx(F.newFx(), af, { ...o, kind: 'single' }).shift, 0); assert.equal(F.laneFx(F.newFx(), af, { ...o, blocked: false }).shift, 0);
  assert.equal(F.laneFx(F.newFx(), af, { ...o, rnd: never }).shift, 0);
  assert.ok(Math.abs(F.laneFx(fx, af, o).shift - 2.9) < 1e-9); assert.equal(fx.ccCd, 30);
  assert.equal(F.laneFx(fx, af, { ...o, T: 20 }).shift, 0); assert.equal(atk(fx, af, { rnd: always, T: 20 }).shift, 0);   // 冰凍也被冷卻擋住
  assert.ok(F.laneFx(fx, af, { ...o, T: 30, boss: true }).shift > 1.4);
  assert.equal(F.laneFx(F.newFx(), AF(['stun_time', .4]), o).shift, 0);   // 沒有暈眩時重擊沒用
});
test('見招拆招、復原、淨化', () => {
  assert.equal(F.avoidHit(AF(['avoid_hit', 3]), () => .029), true); assert.equal(F.avoidHit(AF(['avoid_hit', 3]), () => .031), false); assert.equal(F.avoidHit(AF(), always), false);
  assert.equal(F.downRestOf(AF(['recover', 1.5]), 10), 8.5); assert.equal(F.downRestOf(AF(['recover', 2]), 10), 8); assert.equal(F.downRestOf(AF(), 10), 10);
  assert.equal(F.cleanseMul(AF(['cleanse', 15])), .85); assert.equal(F.cleanseMul(AF()), 1);
});
test('財富／求知／幸運：加總上限、字元與星圖合計 ≤ +30%、幸運只乘起點', () => {
  assert.equal(AF(['coin', 5]).cap.coin, 5);
  assert.equal(coinMulOf(.25, .1), 1.3); assert.equal(coinMulOf(.25, .03), 1.28); assert.equal(coinMulOf(0, .1), 1.1); assert.equal(coinMulOf(.4, 0), 1.4); assert.equal(coinMulOf(.4, .05), 1.4);
  const nw = (k, v) => ({ eq: { helm: 'h1' }, bpDry: {}, gear: [{ id: 'h1', k: 'cloth_hat', c: 'blue', lv: 5, af: [{ k, v }] }] });
  assert.deepEqual(ecoOf({}), { coin: 0, exp: 0, drop: 0 });
  assert.deepEqual(ecoOf(nw('coin', 5)), { coin: .05, exp: 0, drop: 0 }); assert.equal(ecoOf(nw('coin', 50)).coin, .1); assert.equal(ecoOf(nw('exp', 9)).exp, .03); assert.equal(ecoOf(nw('drop', 99)).drop, .06);
  // 幸運：起點 .22×1.06＝.2332；rnd=.23 → 有幸運會掉（dry 歸 0）、沒幸運不掉（dry+1）
  const run = { rk: 'grass', mk: 'coo', star: 1 }, dryOf = n => rollLoot(n, run, () => .23).dry;
  assert.equal(dryOf(nw('drop', 6)), 0); assert.equal(dryOf(nw('coin', 5)), 1);
  // 只乘起點：保底項不乘（dry=2 → .22×1.06＋.1×2；rnd=.4331 掉、.4333 不掉）
  const n2 = nw('drop', 6); n2.bpDry['g:coo'] = 2; assert.equal(rollLoot(n2, run, () => .4331).dry, 0); assert.equal(rollLoot(n2, run, () => .4333).dry, 3);
});
test('旗標關：gearStats 沒有 af（戰鬥端不接線）、經濟全 0', () => {
  globalThis.window.__NW_AFFIX__ = false;
  try { assert.equal(gearStats({ eq: {}, gear: [] }).af, undefined); assert.deepEqual(ecoOf({ eq: { helm: 'x' }, gear: [] }), { coin: 0, exp: 0, drop: 0 }); } finally { globalThis.window.__NW_AFFIX__ = true; }
  assert.ok(gearStats({ eq: {}, gear: [] }).af);
});
test('rollCrit／condScale 直接呼叫', () => {
  const fx = F.newFx(), r = F.rollCrit(fx, AF(['critd', 10]), 100, 1, 1000, always);
  assert.deepEqual(r, { dmg: 160, crit: true }); assert.equal(F.rollCrit(fx, AF(), 100, 1, 1000, never).crit, false);
  assert.equal(F.condScale(AF(['dodge', 6], ['guard', 6], ['execute', 5])), 12 / 17); assert.equal(F.condScale(AF(['dodge', 3])), 1);
});

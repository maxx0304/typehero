/* 一鍵穿最強（core/gear/best.js）：跟暴力全列舉比對、同分不換、全身上限、武器種類、空格、還原、壞資料、計算量。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bestSet, applyEq } from '../../core/gear/best.js';
import { bodyPower, totalPower } from '../../core/gear/power-view.js';
import { gearDef, itemName } from '../../core/gear/items.js';
import { weaponBase } from '../../core/gear/weapons.js';
import { AFFIX } from '../../data/affixes.js';

const SLOTS = ['weapon', 'helm', 'armor', 'gloves', 'boots'];
const KEYS = { weapon: ['w_dagger', 'flame_dagger', 'coo_dagger', 'frog_dagger'], helm: ['cloth_hat', 'coo_hat'], armor: ['cloth_vest', 'frog_vest'], gloves: ['cloth_gloves', 'coo_gloves'], boots: ['cloth_shoes', 'frog_boots'] };
/* 刻意塞會互相牽動的詞條：成對才有用的（燒傷＋加深、暈眩＋重擊）、會撞群組上限的、隨武器攻擊力變值的鋒利 */
const AFS = ['atk', 'burn', 'burn_dmg', 'stun', 'stun_time', 'dodge', 'guard', 'execute', 'hp', 'hp_pct', 'barrier', 'def', 'def_pct', 'freeze', 'crit', 'godly', 'leech', 'recoup', 'coin'];
function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const pick = (r, a) => a[Math.floor(r() * a.length)];
function randomItem(r, slot, id, weapons) {
  const af = [];
  const n = Math.floor(r() * 5);
  for (let i = 0; i < n; i++) { const k = pick(r, AFS), t = AFFIX[k].t[3]; af.push({ k, v: r() < .5 ? t[1] : t[0] }); }
  return { id, k: pick(r, slot === 'weapon' && weapons || KEYS[slot]), c: pick(r, ['gray', 'blue', 'purple', 'orange']), p: Math.floor(r() * 4), t: 0, ...(af.length ? { af } : {}) };
}
function randomNw(seed, perSlot, weapons) {
  const r = rng(seed), gear = [], eq = { weapon: null, helm: null, armor: null, gloves: null, boots: null };
  for (const s of SLOTS) { for (let i = 0; i < perSlot; i++) gear.push(randomItem(r, s, `${s}${i}`, weapons)); eq[s] = r() < .8 ? `${s}${Math.floor(r() * perSlot)}` : null; }
  if (!eq.weapon) eq.weapon = 'weapon0';
  return { gearV: 1, gear, eq, starter: 'dagger' };
}
/* 獨立的暴力法：每格每件都試（有東西的格子不留空） */
function brute(nw) {
  const lists = SLOTS.map(s => nw.gear.filter(g => gearDef(g.k).slot === s));
  let best = 0; const cur = [];
  (function go(i) {
    if (i === 5) { const v = bodyPower(cur.filter(Boolean)); if (v > best) best = v; return; }
    if (!lists[i].length) { cur[i] = null; go(i + 1); return; }
    for (const it of lists[i]) { cur[i] = it; go(i + 1); }
  })(0);
  return best;
}
const applied = (nw, r) => { const n = structuredClone(nw); applyEq(n, r.eq); return n; };

test('跟暴力法比對：600 個小背包（每格 3～5 件，詞條會撞上限、要成對）', () => {
  const bad = [];
  for (let seed = 1; seed <= 600; seed++) {
    const nw = randomNw(seed, 3 + seed % 3), r = bestSet(nw), want = brute(nw);
    if (r.to !== want) bad.push(`seed ${seed}: ${r.to} ≠ ${want}`);
    assert.equal(totalPower(applied(nw, r)), r.to, `seed ${seed}：回報的戰力跟穿上去不一樣`);
  }
  assert.deepEqual(bad, []);
});
test('套用後再算一次：要換 0 件', () => {
  for (let seed = 1; seed <= 200; seed++) {
    const nw = randomNw(seed, 6), r = bestSet(nw), again = bestSet(applied(nw, r));
    assert.deepEqual(again.changes, [], `seed ${seed}`); assert.equal(again.to, r.to);
  }
});
test('戰力相同就留現在穿的', () => {
  const nw = { gear: [{ id: 'a', k: 'cloth_hat', c: 'blue', p: 0 }, { id: 'b', k: 'cloth_hat', c: 'blue', p: 0 }, { id: 'w', k: 'w_dagger', c: 'gray', p: 0 }], eq: { weapon: 'w', helm: 'b' } };
  const r = bestSet(nw);
  assert.equal(r.eq.helm, 'b'); assert.deepEqual(r.changes, []); assert.equal(r.from, r.to); assert.equal(r.other, null);
});
test('空格子有東西就穿；沒東西的格子不動', () => {
  const nw = { gear: [{ id: 'w', k: 'w_dagger', c: 'gray', p: 0 }, { id: 'h', k: 'cloth_hat', c: 'gray', p: 0 }], eq: { weapon: 'w', helm: null, armor: null } };
  const r = bestSet(nw);
  assert.equal(r.eq.helm, 'h'); assert.equal(r.eq.armor, null); assert.deepEqual(r.changes, ['helm']); assert.ok(r.to > r.from);
});
test('全身上限：超過上限的詞條不重複算，會挑另一種詞條', () => {
  const hat = (id, k, v) => ({ id, k: 'cloth_hat', c: 'purple', p: 0, af: [{ k, v }] });
  const nw = { gear: [{ id: 'a', k: 'cloth_vest', c: 'purple', p: 0, af: [{ k: 'def', v: 16 }, { k: 'def_pct', v: 8 }] }, hat('d', 'def', 5), hat('h', 'dr', 2)], eq: { armor: 'a', helm: 'd' } };
  const r = bestSet(nw);
  assert.equal(r.eq.helm, 'h');
});
test('武器只在同一種玩法裡挑（刀換刀）；別種更強另外回傳', () => {
  const nw = { gear: [{ id: 'd1', k: 'w_dagger', c: 'gray', p: 0 }, { id: 'd2', k: 'coo_dagger', c: 'blue', p: 0 }, { id: 'bw', k: 'frog_bow', c: 'orange', p: 5 }, { id: 'st', k: 'w_staff', c: 'gray', p: 0 }], eq: { weapon: 'd1' } };
  const r = bestSet(nw);
  assert.equal(r.eq.weapon, 'd2');
  assert.equal(r.other.id, 'bw'); assert.equal(r.other.name, itemName(nw.gear[2])); assert.ok(r.other.pw > r.to);
  assert.equal(weaponBase(gearDef(nw.gear.find(g => g.id === r.eq.weapon).k).wk), 'dagger');
});
test('別種武器的提示不誤報：300 個混合武器的小背包，提示的戰力真的穿得出來、比同一種最高的還高', () => {
  const MIX = ['w_dagger', 'coo_dagger', 'frog_bow', 'w_bow', 'w_staff', 'frog_staff', 'w_crossbow', 'frog_crossbow'];
  const kind = g => weaponBase(gearDef(g.k).wk);
  for (let seed = 1; seed <= 300; seed++) {
    const nw = randomNw(seed, 4 + seed % 2, MIX), r = bestSet(nw);
    if (!r.other) continue;
    const it = nw.gear.find(g => g.id === r.other.id), mine = kind(nw.gear.find(g => g.id === nw.eq.weapon));
    assert.notEqual(kind(it), mine, `seed ${seed}`);
    const only = { ...nw, gear: nw.gear.filter(g => gearDef(g.k).slot !== 'weapon' || kind(g) === kind(it)) };
    assert.ok(r.other.pw > r.to && r.other.pw <= brute(only), `seed ${seed}：提示 ${r.other.pw}，同一種最高 ${r.to}，那一種真正最高 ${brute(only)}`);
  }
});
test('別種武器沒有比較強：不提示', () => {
  const nw = { gear: [{ id: 'd', k: 'coo_dagger', c: 'orange', p: 0 }, { id: 'b', k: 'w_bow', c: 'gray', p: 0 }], eq: { weapon: 'd' } };
  assert.equal(bestSet(nw).other, null);
});
test('沒拿武器：從全部挑', () => {
  const r = bestSet({ gear: [{ id: 'd', k: 'w_dagger', c: 'gray', p: 0 }, { id: 'b', k: 'frog_bow', c: 'orange', p: 0 }], eq: {} });
  assert.equal(r.eq.weapon, 'b'); assert.equal(r.other, null);
});
test('applyEq：穿上、還原到原本空著的格子、原裝備不見就保留現在那格', () => {
  const nw = { gear: [{ id: 'w', k: 'w_dagger', c: 'gray', p: 0 }, { id: 'h', k: 'cloth_hat', c: 'gray', p: 0 }, { id: 'v', k: 'cloth_vest', c: 'gray', p: 0 }], eq: { weapon: 'w', helm: 'h', armor: 'v' } };
  applyEq(nw, { helm: null }); assert.equal(nw.eq.helm, null); assert.ok('helm' in nw.eq);
  applyEq(nw, { armor: 'gone', weapon: 'h' }); assert.equal(nw.eq.armor, 'v'); assert.equal(nw.eq.weapon, 'w');
  applyEq(nw, { helm: 'h' }); assert.equal(nw.eq.helm, 'h');
});
test('壞資料不丟錯', () => {
  for (const nw of [null, undefined, {}, { gear: null }, { gear: 5, eq: 3 }, { gear: [null, 1, 'x', {}, { id: 'z', k: 'nope' }], eq: { helm: 'z' } }]) assert.doesNotThrow(() => bestSet(nw));
  const r = bestSet({ gear: [null, { id: 'h', k: 'cloth_hat', c: 'gray', p: 0, af: 5 }, { id: 'h2', k: 'cloth_hat', c: 'blue', p: 'x' }, { id: 'h3', k: 'cloth_hat', c: 'gray', p: 0, af: [null, { k: 'hp' }, { k: 'zzz', v: 1 }] }], eq: null });
  assert.ok(Number.isFinite(r.to)); assert.ok(['h', 'h3'].includes(r.eq.helm));
});
/* 速度盯「算了幾組戰力」，不量時間：量時間的斷言在忙碌的機器上時好時壞。現在的實際值：60 件最多約 2300 組、80 件最多約 4000 組；
   全部列舉是 60 件約 25 萬組。超過上限代表搜尋變笨了（例如起點或兩格同換的範圍變大），要量實際時間再決定 */
test('速度：60 件、80 件算的組數有上限', () => {
  for (const [per, limit] of [[12, 3500], [16, 6000]]) {
    for (let seed = 1; seed <= 40; seed++) { const n = bestSet(randomNw(seed, per)).evals; assert.ok(n > 0 && n <= limit, `${per * 5} 件 seed ${seed}：${n} 組`); }
  }
});

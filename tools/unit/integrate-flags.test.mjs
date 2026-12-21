/* v3.18.29 整合探針：困難模式（fix）＋ +10 強化（ENH）＋ 運動會裝備箱（sports）三條分支合在一起之後，
   旗標全關＝跟 origin/muse/batch-4 一致；各自打開都正常；運動會發獎在困難／強化旗標開著時也正常。
   ENH 用 window.__NW_ENH__ 強制（localhost 才讀）；困難模式是傳 DIFFICULTIES.hard 進掉落（旗標 DIFFICULTY_ON 本身不影響純函式）。 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DIFFICULTY_ON, CACHE_ON } from '../../config/flags.js';
import { ENH, upMax } from '../../data/enhance.js';
import { rollStone, upCost } from '../../core/gear/enhance.js';
import { DIFFICULTIES } from '../../data/difficulty.js';
import { lootAfterWin, lootOn } from '../../core/gear/loot.js';
import { openBox, BOX_COLORS } from '../../core/gear/gearbox.js';
import { addLoot } from '../../core/gear/loot.js';
import { normalizeEvent, applyRun } from '../../core/ranking/events.js';
import { sportsState, claimSports } from '../../core/ranking/sports.js';
import { EVENT_TEMPLATES } from '../../data/events.js';

const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const setFlags = o => { globalThis.location = { hostname: 'localhost' }; globalThis.window = { ...o }; };
const clearFlags = () => { delete globalThis.location; delete globalThis.window; };
const T0 = Date.UTC(2026, 11, 21), DAY = 86400000;
const tpl = EVENT_TEMPLATES.find(t => t.id === 'sports');
const mkEv = () => normalizeEvent('sp1', Object.assign({}, tpl.fields, { startAt: T0, endAt: T0 + 14 * DAY }));
const nwNew = () => ({ gear: [], items: {}, mats: {}, bp: [], bpDry: {}, forge: {}, coins: 0 });
const win = () => ({ result: 'win', mk: 'coo', star: 3, rk: 'grass', secs: 10, accuracy: 1 });

/** 打 n 場、領運動會獎勵（箱子用 openBox＋addLoot，跟 app/reward-gearbox.js 一樣），回 { nw, gifts } */
function playSports(n, rnd) {
  const ev = mkEv(), nw = nwNew(); let st;
  for (let i = 0; i < n; i++) st = applyRun(ev, st, win(), undefined).st;
  const gifts = claimSports(ev, st, items => items.map(r => {
    const drop = openBox(r.key, new Set(nw.gear.map(g => g.k)), rnd), it = drop && addLoot(nw, drop, T0);
    return it && it !== 'full' ? { type: 'gearbox', key: r.key, got: it } : null;
  }).filter(Boolean));
  return { nw, gifts, st, ev };
}

test('ENH 強制關（__NW_ENH__=false）：強化上限 5、保護石不掉、不動背包道具（與 batch-4 一致）；困難開、快取關', () => {
  setFlags({ __NW_ENH__: false });
  assert.equal(DIFFICULTY_ON, true); assert.equal(CACHE_ON, false); assert.equal(ENH.on, false);
  assert.equal(upMax(), 5);
  const nw = nwNew();
  assert.equal(rollStone(nw, { win: true, star: 5, elite: true }, () => 0), false);
  assert.deepEqual(nw.items, {});
  assert.equal(lootOn(), true);
  clearFlags();
});

test('3.18.30：ENH 預設開（不覆寫）：上限 10、強化字元曲線 110／115／150／210／300', () => {
  clearFlags();
  assert.equal(ENH.on, true); assert.equal(upMax(), 10);
  assert.deepEqual([5, 6, 7, 8, 9].map(p => upCost({ p, c: 'green' }).coins), [220, 230, 300, 420, 600]);
});

test('旗標關著時運動會照常發：5／10／15／30 場各一個綠／藍／紫／橙箱，開出來的顏色對', () => {
  clearFlags();
  const r = playSports(30, mulberry(7));
  assert.deepEqual(r.gifts.map(g => g.key), BOX_COLORS);
  assert.deepEqual(r.gifts.map(g => g.got.c), BOX_COLORS);
  assert.equal(r.nw.gear.length, 4);
  assert.deepEqual(sportsState(r.ev, r.st).pending, []);
});

test('只開 ENH：上限 10、保護石會掉（★3 以上 2%、菁英 20%）、三階強化費用算得出來；關掉又回 5', () => {
  setFlags({ __NW_ENH__: true });
  try {
    assert.equal(ENH.on, true); assert.equal(upMax(), 10);
    const nw = nwNew();
    assert.equal(rollStone(nw, { win: true, star: 3, elite: false }, () => 0), true);
    assert.equal(nw.items.protectStone, 1);
    assert.equal(rollStone(nw, { win: true, star: 1, elite: false }, () => 0), false, '★1 不掉');
    assert.equal(rollStone(nw, { win: false, star: 5, elite: true }, () => 0), false, '輸了不掉');
    assert.ok(upCost({ k: 'grass_hat', c: 'blue', p: 0, lv: 6, r: 50 }) !== undefined);
  } finally { clearFlags(); }
  setFlags({ __NW_ENH__: false }); try { assert.equal(upMax(), 5); } finally { clearFlags(); }
});

test('困難模式掉落：dropBase／dropPity 讓掉裝備機率高於一般；ENH 開著也一樣能掉', () => {
  const rate = (diff, flags) => {
    setFlags(flags); try {
      const rnd = mulberry(11); let n = 0; const N = 4000, nw = nwNew();
      for (let i = 0; i < N; i++) { nw.gear = []; if (lootAfterWin(nw, { mk: 'coo', star: 1, rk: 'grass' }, rnd, diff)) n++; }
      return n / N;
    } finally { clearFlags(); }
  };
  const normal = rate(DIFFICULTIES.normal, {}), hard = rate(DIFFICULTIES.hard, {}), hardEnh = rate(DIFFICULTIES.hard, { __NW_ENH__: true });
  assert.ok(hard > normal * 1.2, `${normal} → ${hard}`);
  assert.ok(Math.abs(hardEnh - hard) < 0.03, `ENH 開關不該改掉落率：${hard} vs ${hardEnh}`);
});

test('運動會發獎：ENH 開著（含掉落走舊路徑）時，裝備箱照樣各階發一次、不重複領、不被強化旗標影響', () => {
  for (const flags of [{ __NW_ENH__: true }, { __NW_ENH__: true, __NW_LOOT__: false }]) {
    setFlags(flags);
    try {
      const a = playSports(30, mulberry(5));
      assert.deepEqual(a.gifts.map(g => g.key), BOX_COLORS);
      assert.deepEqual(a.nw.gear.map(g => g.c), BOX_COLORS);
      assert.deepEqual(a.nw.gear.map(g => g.p), [0, 0, 0, 0], '新裝備 +0');
      assert.deepEqual(claimSports(a.ev, a.st, () => [{}]), [], '已領的不再發');
      /* 同一隻亂數種子，旗標關著開出來的裝備一樣（箱子不讀 ENH） */
      clearFlags(); const b = playSports(30, mulberry(5));
      assert.deepEqual(b.nw.gear.map(g => [g.k, g.c, g.lv, g.r]), a.nw.gear.map(g => [g.k, g.c, g.lv, g.r]));
    } finally { clearFlags(); }
  }
});

/* v3.18.31 整合探針（不覆寫任何旗標）：loot-pity＋hard-on-purple＋release/3.18.30 合在一起之後的預設狀態 */
test('3.18.31 預設（不覆寫旗標）：困難開、ENH 開、快取關；草原防具到橙；保底計數寫進存檔；運動會箱子照常領', async () => {
  clearFlags();
  const { LOOT_DEFS } = await import('../../data/gear-loot.js');
  const { normalizeNw } = await import('../../core/save/normalize.js');
  assert.equal(DIFFICULTY_ON, true); assert.equal(ENH.on, true); assert.equal(CACHE_ON, false); assert.equal(upMax(), 10);
  const grass = Object.entries(LOOT_DEFS).filter(([, d]) => /^(coo|shroom|frog)_g$/.test(d.set));
  assert.ok(grass.length >= 7, `草原套件 ${grass.length}`);
  for (const [k, d] of grass) assert.deepEqual(d.q, ['gray', 'orange'], k);
  assert.deepEqual(normalizeNw({}).lootPity, { purple: 0, orange: 0 }, '舊存檔補 0');
  const nw = normalizeNw({}), rnd = mulberry(3); let drops = 0;
  for (let i = 0; i < 200; i++) { nw.gear = []; if (lootAfterWin(nw, { mk: 'coo', star: 3, rk: 'grass' }, rnd, DIFFICULTIES.hard)) drops++; }
  assert.ok(drops > 0); assert.ok(nw.lootPity && Number.isInteger(nw.lootPity.purple) && Number.isInteger(nw.lootPity.orange), JSON.stringify(nw.lootPity));
  const kept = normalizeNw(JSON.parse(JSON.stringify(nw))).lootPity;
  assert.deepEqual(kept, nw.lootPity, '保底計數存讀不掉');
  const r = playSports(30, mulberry(9));
  assert.deepEqual(r.gifts.map(g => g.key), BOX_COLORS);
  assert.deepEqual(r.nw.gear.map(g => g.c), BOX_COLORS);
  assert.deepEqual(sportsState(r.ev, r.st).pending, []);
});

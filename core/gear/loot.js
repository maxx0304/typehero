/* 掉裝備（SPEC-GEAR-LOOP §3.2）：骰件數 → 每件各自骰品質 → 骰裝備 → 骰數值。純函式，亂數（rnd，回 0～1）由呼叫端傳進來，tools/nw-sim 與單元測試共用。
   件數與顏色機率在 data/loot-drop.js。
   裝備表＝新掉落的 29 件（data/gear-loot.js 的 LOOT_DEFS）＋已上線的 7 件（鍵不能改，品質區間照 docs/research/GEAR-KEY-MAP.md）。 */
import { GEAR_COLORS, GEAR_MAX } from '../../data/gear.js';
import { lootOn } from './formula.js'; import { lootAf } from './affix-migrate.js'; import { ecoOf } from './affix-eco.js';
import { newGearId } from './forge.js';
import { gearFields } from './fields.js';
import { LOOT_TABLE } from './loot-table.js';
import { applyPity, nextPity, pityOf } from './pity.js'; import { stashPut, stashTrim } from './stash.js';
import { COLOR_ODDS } from '../../data/loot-drop.js'; import { rollCount, preferNew, PREFER_NEW } from './loot-count.js';
export { COLOR_ODDS, rollCount, PREFER_NEW };

export const DROP_BASE = 0.22;      // 舊制（0 或 1 件）的起點與保底；現在件數看 data/loot-drop.js。名稱留著不刪（快取規則 R6）
export const DROP_PITY = 0.10;
export { LOOT_TABLE };   // 表搬到 loot-table.js（forge.js 的強化材料也要查，而 loot.js import forge.js，放這裡會循環）
const idx = c => GEAR_COLORS.indexOf(c);
/** 套裝在哪一區掉（沒有套裝＝主題武器，哪一區都掉） */
const setRegion = set => (set ? (set.endsWith('_f') ? 'forest' : 'grass') : null);

/** 裝備等級（SPEC §2.4）：草原 1～5、森林 6～10；區域起點之後的區域另表，這裡先照每區 5 級往後排 */
const REGION_BASE = { grass: 0, forest: 5, coast: 10, volcano: 10, snow: 15, sky: 15, abyss: 15 };
export const gearLv = (rk, star) => (REGION_BASE[rk] ?? 0) + Math.max(1, Math.min(5, star | 0));

/**
 * 骰品質。
 * @param {number|'elite'} star
 * @param {() => number} rnd
 * @returns {string}
 */
export function rollColor(star, rnd) {
  const t = COLOR_ODDS[star] || COLOR_ODDS[1], total = Object.values(t).reduce((a, b) => a + b, 0);
  let x = rnd() * total;
  for (const [c, w] of Object.entries(t)) { if ((x -= w) < 0) return c; }
  return Object.keys(t)[0];
}
/**
 * 這隻魔物在這一區會掉的裝備（套裝照區域，主題武器哪一區都掉）。
 * @param {string} mk
 * @param {string} rk
 * @returns {string[]}
 */
export const lootPool = (mk, rk) => Object.keys(LOOT_TABLE).filter(k => { const d = LOOT_TABLE[k]; return d.mk === mk && (!d.set || setRegion(d.set) === rk); });

/**
 * 骰裝備：挑品質區間包含這個顏色的；沒有就往下降一級再找，降到底還沒有就往上找最近的（BALANCE-GEAR-LOOP §8-4，不然會掉空）。
 * 還沒有的優先 PREFER_NEW。
 * @param {string[]} pool
 * @param {string} color
 * @param {Set<string>|string[]} owned  已經有的裝備鍵
 * @param {() => number} rnd
 * @returns {{ k: string, c: string } | null}
 */
export function pickLoot(pool, color, owned, rnd) {
  if (!pool.length) return null;
  const have = owned instanceof Set ? owned : new Set(owned), start = Math.max(0, idx(color));
  const order = []; for (let i = start; i >= 0; i--) order.push(i); for (let i = start + 1; i < GEAR_COLORS.length; i++) order.push(i);
  for (const ci of order) {
    const fit = pool.filter(k => LOOT_TABLE[k].lo <= ci && ci <= LOOT_TABLE[k].hi);
    if (!fit.length) continue;
    return { k: preferNew(fit, have, rnd), c: GEAR_COLORS[ci] };
  }
  return null;
}
/** 骰數值：0～100 的整數（存 `r`），範圍照品質換算成倍率是公式的事（步驟 D 的數值那版） */
export const rollR = rnd => Math.floor(rnd() * 101);

/**
 * 打贏一場：先骰掉幾件，每件各自骰顏色（骰到灰就是灰，不因那件裝備平常最低是綠而升級）。不改存檔。
 * 同一場先挑還沒有的（剛掉的也算有了）；結果顏色高的排前面。
 * @param {{ gear?: { k: string }[], lootPity?: any }} nw
 * @param {{ rk: string, mk: string, star: number, elite?: boolean }} run  打贏的那一場
 * @param {() => number} rnd
 * @param {{ id?: string }} [diff]  data/difficulty.js 的難度；沒給＝一般
 * @returns {{ drops: { k: string, c: string, lv: number, r: number }[], pity: { purple: number, orange: number } }}  pity＝新的 nw.lootPity（pity.js）
 */
export function rollLoot(nw, run, rnd, diff = /** @type {{ id?: string }} */ ({})) {
  const pool = lootPool(run.mk, run.rk), have = new Set((nw.gear || []).map(g => g.k)), drops = [];
  let pity = pityOf(nw);
  const n = pool.length ? rollCount(run.elite ? 'elite' : diff.id === 'hard' ? 'hard' : 'normal', ecoOf(nw).drop, rnd) : 0;
  for (let i = 0; i < n; i++) {
    const color = applyPity(pool, rollColor(run.elite ? 'elite' : run.star, rnd), pity, rnd);   // 隱性保底（pity.js）
    const picked = color === 'gray' ? { k: preferNew(pool, have, rnd), c: color } : pickLoot(pool, color, have, rnd);
    if (!picked) continue;
    have.add(picked.k); pity = nextPity(pity, picked.c);
    drops.push({ k: picked.k, c: picked.c, lv: gearLv(run.rk, run.star), r: rollR(rnd) });
  }
  return { drops: drops.sort((a, b) => idx(b.c) - idx(a.c)), pity };
}

export { lootOn };   // 旗標在 formula.js（items.js 也要讀，放這裡會循環引用）

/**
 * 把掉到的裝備放進背包。背包滿了回 'full'；toStash＝true 時改收到信箱（stash.js），整件照樣做好、回傳它。
 * @param {any} nw
 * @param {{ k: string, c: string, lv: number, r: number }} drop
 * @param {number} [now]
 * @param {boolean} [toStash]
 * @returns {any | 'full'}
 */
export function addLoot(nw, drop, now = Date.now(), rnd = Math.random, toStash = false) {
  const full = (nw.gear || []).length >= GEAR_MAX;
  if (full && !toStash) return 'full';
  const it = gearFields(Object.assign({ id: newGearId(nw, now), k: drop.k, c: drop.c, p: 0, t: now, lv: drop.lv, r: drop.r }, lootAf(drop, rnd)));
  if (full) return stashPut(nw, it);
  nw.gear.push(it);
  return it;
}

/**
 * 打贏一場之後的掉裝備整套：骰、寫隱性保底、放進背包（顏色高的先放，背包快滿時留下好的）。輸、逃走不呼叫。
 * @param {any} nw
 * @param {any} res  結算的結果（rk／mk／star／elite）
 * @param {() => number} [rnd]
 * @param {{ id?: string }} [diff]
 * @returns {{ k: string, c: string, lv: number, r: number, full: boolean, n: number, sent?: boolean, id?: string, broke?: any[] }[]}  n：放完這件背包幾件；sent＝收到信箱了；broke＝信箱太滿、自動分解掉的
 */
export function lootAfterWin(nw, res, rnd = Math.random, diff = /** @type {{ id?: string }} */ ({})) {
  const lo = rollLoot(nw, res, rnd, diff); nw.lootPity = lo.pity;
  const out = lo.drops.map(drop => {
    const full = (nw.gear || []).length >= GEAR_MAX, it = addLoot(nw, drop, undefined, rnd, true), broke = full ? stashTrim(nw) : [];
    return { ...drop, full, n: (nw.gear || []).length, ...(full ? { id: it.id, sent: true, broke } : {}) };
  }); const gone = new Set(out.flatMap(d => d.broke || []).map(b => b.id)); out.forEach(d => { if (d.sent && gone.has(d.id)) d.sent = false; }); return out;   // 同一場後面的整理可能拆掉前面收的
}

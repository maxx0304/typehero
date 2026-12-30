/* 既有裝備補詞條（老師 2026-12-22：現在學生的裝備全部更新）。只在客戶端載入存檔時跑（normalizeNw 尾端），不碰伺服器、不批次改寫雲端。
   用「裝備 id＋固定字串」當種子做確定性亂數：同一件每次載入骰出一樣的詞條；已經補滿的直接略過，所以跑幾次結果都相同（冪等）。
   略過：初心武器（s＝1，灰色本來就 0 槽）、老師送的武器（fixed／gift，數字固定）。
   存檔標記 nw.afV＝1：記「這份存檔套用過詞條遷移」，給教師頁／之後版本辨認；補骰本身不看它（旗標關了再開、或旗標關時掉的裝備，都能補到）。 */
import { gearDef } from './items.js';
import { affixOn } from './affix-flag.js'; import { leanOf } from './affix-pool.js'; import { rollAffixes, seededRng, SLOTS_BY_COLOR } from './affix-roll.js';
export const AF_V = 1;
/**
 * @param {any} nw
 * @returns {number} 這次補了幾件
 */
export function backfillAffixes(nw) {
  if (!affixOn() || !nw || !Array.isArray(nw.gear)) return 0;
  let n = 0;
  for (const it of nw.gear) {
    const d = gearDef(it.k); if (!d || d.fixed || d.gift || it.s) continue;
    const cap = /** @type {any} */ (SLOTS_BY_COLOR)[it.c] || 0, have = Array.isArray(it.af) ? it.af : [];
    if (have.length >= cap) continue;
    const add = rollAffixes(d.slot, it.c, it.lv || 1, seededRng(`${it.id}:af${AF_V}`), have);
    if (add.length) { it.af = have.concat(add); n++; }
  }
  nw.afV = AF_V;
  return n;
}
/**
 * 新掉落的裝備：旗標開就依 SOP 骰詞條（寫進 af），關了回 {}（不骰、存檔跟以前一樣）。
 * @param {{ k: string, c: string, lv: number }} drop @param {() => number} rnd
 * @returns {{ af?: { k: string, v: number }[] }}
 */
export function lootAf(drop, rnd) {
  const d = affixOn() && gearDef(drop.k); if (!d) return {};
  const af = rollAffixes(d.slot, drop.c, drop.lv || 1, rnd, [], leanOf(drop.k)); return af.length ? { af } : {};
}

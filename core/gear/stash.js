/* 背包滿了的收件匣（nw.stash，老師 2026-12-31：掉的裝備要送信箱，不能不見）。
   放在自己的存檔裡、和 gear 同一份文件一起寫：任何一版存檔裡每件裝備只會在其中一邊，重整、換電腦、兩個分頁都不會多出或少掉。
   用陣列不用物件：整個陣列一起蓋掉，不靠刪鍵。第一次滿了才建立這個欄位，沒滿的人存檔跟以前一樣。 */
import { GEAR_COLORS, GEAR_MAX, GEAR_MAX_P } from '../../data/gear.js';
import { COLOR_NAME } from '../../data/mats.js';
import { GIFT_WEAPONS } from '../../data/weapons.js';
import { gearFields } from './fields.js';
import { gearDef } from './items.js';
import { salvageGain } from './salvage.js';

/** 信箱最多收幾件：一件約 200 位元組，50 件約 10KB，離單一文件 1MB 很遠；學生清一次背包就領得完 */
export const STASH_MAX = 50;

/** @param {any} nw @param {any} it  已經做好的整件裝備（不重骰） */
export function stashPut(nw, it) { (nw.stash = nw.stash || []).push(it); return it; }

const worth = g => [GEAR_COLORS.indexOf(g.c), g.p, g.lv, g.r];
const cmp = (a, b) => { const x = worth(a), y = worth(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };

/**
 * 超過上限：最差的那件自動分解（跟鐵匠鋪分解拿一樣多）。老師送的武器與初心武器換不回來，不拆。
 * @param {any} nw
 * @returns {any[]}  被分解的裝備，附 mats、coins 給畫面講清楚
 */
export function stashTrim(nw) {
  const broke = [];
  while ((nw.stash || []).length > STASH_MAX) {
    const can = nw.stash.filter(g => !g.s && !Object.prototype.hasOwnProperty.call(GIFT_WEAPONS, g.k)).sort(cmp)[0];
    if (!can) break;
    nw.stash.splice(nw.stash.indexOf(can), 1);
    const r = salvageGain(can);
    for (const [k, n] of Object.entries(r.mats)) nw.mats[k] = (nw.mats[k] || 0) + n;
    nw.coins += r.coins;
    broke.push({ ...can, mats: r.mats, coins: r.coins });
  }
  return broke;
}

/** 被自動分解的要講出來（結算畫面以外的入口用）；沒有回 '' */
export const brokeNote = broke => (broke.length ? `信箱滿了（${STASH_MAX} 件），最差的 ${broke.length} 件自動分解了：${broke.map(b => `${gearDef(b.k).name}（${COLOR_NAME[b.c]}）`).join('、')}。拿到 ${broke.reduce((s, b) => s + b.coins, 0)} 字元和材料。` : '');

/**
 * 背包有幾格就領幾件（品質高的先），其餘留著。
 * @param {any} nw
 * @returns {any[]}  這次領到的
 */
export function stashTake(nw) {
  const free = GEAR_MAX - (nw.gear || []).length;
  if (free <= 0 || !(nw.stash || []).length) return [];
  const got = [...nw.stash].sort((a, b) => cmp(b, a)).slice(0, free);
  nw.stash = nw.stash.filter(g => !got.includes(g));
  nw.gear.push(...got);   // 舊欄位（nw.gw／equip）由畫面接著呼叫 syncLegacy：legacy.js 要 import 這檔，這檔不能回頭 import 它
  return got;
}

/** 讀檔整理：跟背包用同一套檢查；背包已經有同一個 id 就丟掉（舊分頁亂蓋時不能變成兩件） */
export function cleanStash(list, gear) {
  const ok = g => !!g && typeof g.id === 'string' && !!gearDef(g.k) && GEAR_COLORS.includes(g.c) && Number.isInteger(g.p) && g.p >= 0 && g.p <= GEAR_MAX_P;
  const have = new Set((gear || []).map(g => g.id));
  return (Array.isArray(list) ? list : []).filter(g => ok(g) && !have.has(g.id) && have.add(g.id)).map(gearFields);
}

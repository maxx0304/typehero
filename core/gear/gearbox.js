/* 隨機裝備箱（運動會活動、老師信箱的獎勵種類 type:'gearbox'，key＝'green'|'blue'|'purple'|'orange'）。
   開箱＝從「這個顏色會出現的裝備」裡抽一件：裝備池、品質區間、PREFER_NEW 都沿用 core/gear/loot.js，
   等級照該顏色的現有規則（data/gear-loot.js 的 LV_BY_COLOR：綠 3、藍 6、紫 8、橙 10；藍紫橙＝掉落公式 gearLv 的上限，綠 3 低於上限），
   數值 r 骰法同掉落（rollR）。不發明新數值；不開出 wip（暫代）的裝備或魔物。
   純函式：亂數由呼叫端傳進來（測試與 tools/nw-sim 共用）；不改存檔、不 import 存檔相關的東西。 */
import { GEAR_COLORS } from '../../data/gear.js';
import { LV_BY_COLOR } from '../../data/gear-loot.js';
import { MONSTERS } from '../../data/monsters.js'; import { COAST_MONS } from '../../data/coast.js';
import { gearDef } from './items.js';
import { LOOT_TABLE, PREFER_NEW, rollR } from './loot.js';

export const BOX_COLORS = ['green', 'blue', 'purple', 'orange'];
export const BOX_NAME = { green: '綠色', blue: '藍色', purple: '紫色', orange: '橙色' };
export const boxLabel = c => `${BOX_NAME[c] || ''}隨機裝備箱`;
export const boxOk = c => typeof c === 'string' && BOX_COLORS.includes(c);

/**
 * 這個顏色的箱子抽得到的裝備鍵（品質區間包含這個顏色、定義存在、不是 wip、掉牠的魔物不是 wip）。
 * @param {string} color
 * @returns {string[]}
 */
export function boxPool(color) {
  const ci = GEAR_COLORS.indexOf(color);
  if (ci < 0) return [];
  return Object.keys(LOOT_TABLE).filter(k => {
    const t = LOOT_TABLE[k], d = /** @type {any} */ (gearDef(k)), m = MONSTERS[t.mk];
    return t.lo <= ci && ci <= t.hi && !!d && !d.wip && !!m && !m.wip && !COAST_MONS.includes(t.mk);   // 海岸裝備不進箱：草原學生會抽到
  });
}

/**
 * 開箱：回 { k, c, lv, r, p:0 }；裝備池是空的（不該發生）回 null。
 * @param {string} color
 * @param {Set<string>|string[]} owned  已經有的裝備鍵（還沒有的優先，跟掉落同一個 PREFER_NEW）
 * @param {() => number} rnd  回 0～1
 * @returns {{ k: string, c: string, lv: number, r: number, p: number } | null}
 */
export function openBox(color, owned, rnd) {
  if (!boxOk(color)) return null;
  const pool = boxPool(color); if (!pool.length) return null;
  const have = owned instanceof Set ? owned : new Set(owned), fresh = pool.filter(k => !have.has(k));
  const from = fresh.length && (fresh.length === pool.length || rnd() < PREFER_NEW) ? fresh : pool;
  const k = from[Math.floor(rnd() * from.length) % from.length];
  return { k, c: color, lv: LV_BY_COLOR[color], r: rollR(rnd), p: 0 };
}

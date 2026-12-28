/* 測試版帳號的預設存檔（docs/TEACHER-SANDBOX.md）：HR 50、星星 60、字元 999999、每種材料與強化石 ×99、圖紙全會、
   主線全完成、一整包裝備（每部位六色各一件、+0～+10、老師武器）。只回傳物件，不連網路、不寫任何地方。 */
import { normalizeNw } from '../core/save/normalize.js';
import { giveGear } from '../core/gear/forge.js';
import { GEAR_DEFS, defColors } from '../data/gear.js';
import { LOOT_GEAR } from '../data/gear-loot.js';
import { MAT_INFO } from '../data/mats.js';
import { ITEM_DEFS } from '../data/shop.js';
import { MAIN_QUEST_ROWS } from '../data/quests.js';
import { WORD_ROWS } from '../data/words.js';
import { MONSTERS } from '../data/monsters.js';
import { REGIONS, ZONE_STAR_MAX } from '../data/regions.js';
import { GIFT_WEAPONS } from '../data/weapons.js';
import { gearDef } from '../core/gear/items.js';
import { syncLegacy } from '../core/gear/legacy.js';

const KEEP = 50;   // 背包上限 60：留 10 格，打贏魔物才掉得進來
const WEAR = /** @type {Record<string, string>} */ ({ weapon: 'orange', helm: 'purple', armor: 'orange', gloves: 'blue', boots: 'purple' });

/** @param {string} name 角色名（固定「測試版帳號」） @param {number} [now] */
export function buildSandboxNw(name, now = Date.now()) {
  const nw = normalizeNw({ v: 1, questV: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 99, hr: 50, hrExp: 0, stars: 60, coins: 999999 });
  nw.name0 = name;
  nw.tut = { dodge: 1, defend: 1, attack: 1 }; nw.intro = { hub: 1, notice: 1 }; nw.nameSet = 1; nw.nameNote = 1; nw.starterPack = 1; nw.giftedEarly = true;
  nw.tm = { m_dodge: 1, m_defend: 1, m_attack: 1 };
  for (const [rk, r] of Object.entries(REGIONS)) if (!r.wip) nw.zone[rk] = ZONE_STAR_MAX;
  nw.dex = Object.fromEntries(Object.keys(MONSTERS).map(k => [k, 5]));
  nw.quest = { done: MAIN_QUEST_ROWS.filter(q => !q.side4).map(q => q.id) };   // 第 4 章留著沒做，老師才試得到
  for (const id of Object.keys(MAT_INFO)) { if (id.startsWith('bp_')) nw.bp.push(id); else nw.mats[id] = 99; }   // 材料與強化石（ust_）各 99
  for (const k of Object.keys(ITEM_DEFS)) nw.items[k] = 99;
  nw.words = WORD_ROWS.filter(w => !w.price && w.wip !== '3q').map(w => w.id);   // 商店稱號留著沒買，老師才試得到
  /* 跟本地全開測試存檔一樣的排法（老師 2026-12-22「網路的老師帳號沒有跟本地一樣」）：每部位六種品質各一件、強化 +0～+10 都看得到，詞條在載入時自動補 */
  const SLOTS = ['weapon', 'helm', 'armor', 'gloves', 'boots'], COLORS = ['gray', 'green', 'blue', 'purple', 'orange', 'gold'], PLUS = [0, 3, 5, 7, 10, 2, 6, 8, 4, 9, 1];
  const defs = [...Object.entries(GEAR_DEFS), ...Object.entries(LOOT_GEAR)], used = new Set();
  const add = (/** @type {string} */ k, /** @type {string} */ c, /** @type {number} */ p) => {
    if (nw.gear.length >= KEEP) return null;
    const it = giveGear(nw, k, c, p, now - 1000, now, /** @type {any} */ ({}));   // 最後的 {}＝指定顏色照給（跟老師送禮同一條路）
    if (!it || typeof it !== 'object') return null;
    used.add(k); return it;
  };
  SLOTS.forEach((slot, si) => COLORS.forEach((c, n) => {
    const mine = defs.filter(([, d]) => d.slot === slot), fit = mine.filter(([, d]) => defColors(d).includes(c));
    const hit = fit.find(([k]) => !used.has(k)) || fit[0] || mine.find(([k]) => !used.has(k)) || mine[0];
    if (!hit) return;
    const it = add(hit[0], c, PLUS[(n + si * 2) % PLUS.length]);
    if (it && c === WEAR[slot]) nw.eq[slot] = it.id;
  }));
  for (const k of Object.keys(GIFT_WEAPONS)) add(k, 'green', 5);
  for (const [k, d] of defs) if (!used.has(k)) { const cs = defColors(d); add(k, cs[cs.length - 1] || 'gray', 5); }
  syncLegacy(nw);
  return nw;
}

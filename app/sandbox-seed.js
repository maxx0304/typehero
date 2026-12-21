/* 測試版帳號的預設存檔（docs/TEACHER-SANDBOX.md）：HR 50、星星 60、字元 999999、每種材料與強化石 ×99、圖紙全會、
   主線全完成、一整包裝備（每種配方最高色 +5、只掉落的藍色、老師武器）。只回傳物件，不連網路、不寫任何地方。 */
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

/** @param {string} name 角色名（固定「測試版帳號」） @param {number} [now] */
export function buildSandboxNw(name, now = Date.now()) {
  const nw = normalizeNw({ v: 1, questV: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 99, hr: 50, hrExp: 0, stars: 60, coins: 999999 });
  nw.name0 = name;
  nw.tut = { dodge: 1, defend: 1, attack: 1 }; nw.intro = { hub: 1, notice: 1 }; nw.nameSet = 1; nw.nameNote = 1; nw.starterPack = 1; nw.giftedEarly = true;
  nw.tm = { m_dodge: 1, m_defend: 1, m_attack: 1 };
  for (const [rk, r] of Object.entries(REGIONS)) if (!r.wip) nw.zone[rk] = ZONE_STAR_MAX;
  nw.dex = Object.fromEntries(Object.keys(MONSTERS).map(k => [k, 5]));
  nw.quest = { done: MAIN_QUEST_ROWS.map(q => q.id) };
  for (const id of Object.keys(MAT_INFO)) { if (id.startsWith('bp_')) nw.bp.push(id); else nw.mats[id] = 99; }   // 材料與強化石（ust_）各 99
  for (const k of Object.keys(ITEM_DEFS)) nw.items[k] = 99;
  nw.words = WORD_ROWS.map(w => w.id);
  const seen = new Set();
  const add = (/** @type {string} */ k, /** @type {string} */ c) => { if (seen.has(k) || nw.gear.length >= 60) return; const it = giveGear(nw, k, c, 5, now - 1000, now); if (it && typeof it === 'object') seen.add(k); };
  for (const [k, d] of Object.entries(GEAR_DEFS)) { const cs = defColors(d); add(k, cs[cs.length - 1] || 'gray'); }
  for (const k of Object.keys(LOOT_GEAR)) add(k, 'blue');
  for (const k of Object.keys(GIFT_WEAPONS)) add(k, 'green');
  for (const slot of ['weapon', 'helm', 'armor', 'gloves', 'boots']) { const l = nw.gear.filter((/** @type {any} */ g) => { const d = gearDef(g.k); return d && d.slot === slot; }); if (l.length) nw.eq[slot] = l[l.length - 1].id; }
  syncLegacy(nw);
  return nw;
}

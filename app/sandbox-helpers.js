/* 測試版帳號的 console 輔助：give(...)／giveList(...)／giveHelp()（docs/TEACHER-SANDBOX.md 指令表）。
   只有 app/sandbox.js 在測試模式才呼叫 installGive；改的是記憶體裡的存檔（寫入全被 svc/fb.js 擋掉）。 */
import { MAT_INFO } from '../data/mats.js';
import { GEAR_DEFS } from '../data/gear.js';
import { LOOT_GEAR } from '../data/gear-loot.js';
import { GIFT_WEAPONS } from '../data/weapons.js';
import { WORD_ROWS } from '../data/words.js';
import { MAIN_QUEST_ROWS } from '../data/quests.js';
import { HR_MAX } from '../data/balance.js';
import { addHrExp } from '../core/progress/hr.js';
import { grantUnlock } from '../core/progress/unlocks.js';
import { giveGear } from '../core/gear/forge.js';
import { syncLegacy } from '../core/gear/legacy.js';

export const GIVE_HELP = [
  "give('coins', '', 5000)            字元", "give('stars', '', 10)              星圖台星星（沒花的）", "give('hr', '', 30)                 直接設獵人等級（1～" + HR_MAX + "）",
  "give('exp', '', 500)               獵人經驗", "give('mat', 'ust_blue', 20)        材料（含通用材料 ust_*）；全部 id：giveList('mat')",
  "give('item', 'protectStone', 5)    道具（保護石、改名卡…）", "give('potion', '', 5)              回復藥", "give('bp', 'bp_wolf_mail')         圖紙",
  "give('gear', 'wolf_mail', 1, {c:'blue', p:7})  裝備（c＝顏色、p＝強化；giveList('gear')）", "give('weapon', '<鍵>')              老師武器（giveList('weapon')）",
  "give('word', '<詞條 id>')           稱號詞條（giveList('word')）", "give('zone', 'grass', 5)           區域進度到 ★5", "give('dex', 'wolf')                圖鑑標成打過",
  "give('unl', '*')                   解鎖所有建築", "give('quest', '<任務 id>')          任務標完成（不給獎勵）", "give('tut', 'dodge')               教學課標成學會",
  "sandbox.win(10)                    快進打贏 10 場", "sandbox.blocked()                  這個分頁擋下了哪些寫入"
];

/** @param {string} kind */
export function giveList(kind) {
  if (kind === 'mat') return Object.keys(MAT_INFO);
  if (kind === 'gear') return Object.keys(GEAR_DEFS).concat(Object.keys(LOOT_GEAR));
  if (kind === 'weapon') return Object.keys(GIFT_WEAPONS);
  if (kind === 'word') return WORD_ROWS.map(w => w.id);
  if (kind === 'quest') return MAIN_QUEST_ROWS.map(q => q.id);
  return '種類：mat gear weapon word quest';
}

/** 改存檔（純函式，回一句說明；不認得回 null）
 * @param {any} nw @param {string} type @param {string} key @param {number} n @param {any} [extra] @param {number} [now] */
export function applyGive(nw, type, key, n = 1, extra = {}, now = Date.now()) {
  n = Math.max(1, Math.floor(+n) || 1);
  switch (type) {
    case 'coins': nw.coins += n; return `字元 +${n}`;
    case 'stars': nw.stars = (nw.stars || 0) + n; return `星星 +${n}（現有 ${nw.stars}）`;
    case 'potion': nw.items.potion = (nw.items.potion || 0) + n; return `回復藥 +${n}`;
    case 'item': nw.items[key] = (nw.items[key] || 0) + n; return `${key} +${n}`;
    case 'mat': nw.mats[key] = (nw.mats[key] || 0) + n; return `${key} +${n}`;
    case 'bp': if (!nw.bp.includes(key)) nw.bp.push(key); return `圖紙 ${key}`;
    case 'exp': addHrExp(nw, n); return `經驗 +${n}（HR ${nw.hr}）`;
    case 'hr': { const to = Math.min(HR_MAX, n); if (to > nw.hr) nw.stars += to - nw.hr; nw.hr = to; nw.hrExp = 0; return `HR ${nw.hr}`; }
    case 'zone': { const k = key || 'grass'; nw.zone[k] = Math.max(nw.zone[k] || 0, Math.min(5, n)); return `${k} ★${nw.zone[k]}`; }
    case 'dex': nw.dex[key] = Math.max(1, nw.dex[key] || 0); return `圖鑑 ${key}`;
    case 'tut': nw.tut[key] = 1; return `教學 ${key}`;
    case 'quest': if (!nw.quest.done.includes(key)) nw.quest.done.push(key); return `任務 ${key} 標成完成`;
    case 'word': if (!nw.words.includes(key)) nw.words.push(key); return `詞條 ${key}`;
    case 'unl': return '解鎖：' + (grantUnlock(nw, key || '*').join('、') || '（沒有新的）');
    case 'weapon': case 'gear': {
      const r = giveGear(nw, key, extra.c || 'green', extra.p == null ? 0 : extra.p, now, now, type === 'weapon' || extra.c ? { lv: extra.lv } : undefined);
      syncLegacy(nw);
      return r && typeof r === 'object' ? `${type} ${key}（背包裝備 ${nw.gear.length} 件）` : `失敗：${r || '找不到 ' + key}`;
    }
    default: return null;
  }
}

/** 掛到 window：give／giveList／giveHelp
 * @param {any} w window @param {() => any} getNw @param {() => void} after 改完要做的事（存記憶體、重畫） */
export function installGive(w, getNw, after) {
  w.giveHelp = () => { console.log(GIVE_HELP.join('\n')); return GIVE_HELP.length + ' 項'; };
  w.giveList = giveList;
  w.give = (/** @type {string} */ type, /** @type {string} */ key = '', /** @type {number} */ n = 1, extra = {}) => {
    const nw = getNw(); if (!nw) return '還沒進新世界';
    const msg = applyGive(nw, type, key, n, extra);
    if (msg === null) return '不認得的種類。giveHelp() 看用法';
    after(); console.log('✅ ' + msg); return msg;
  };
}

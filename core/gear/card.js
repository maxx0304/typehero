/* 裝備卡（老師 2026-12-21 定案 A+C：A 的星列／框／分段上色＋C 的圖示白話＋戰力升降）要顯示的資料，全部是純函式。
   畫面（screens/gear-card.js）只管怎麼畫；這裡決定「要寫什麼數字」，node 測得到（tools/unit/core-gear-card.test.mjs）。
   不新增任何數值規則：
   - 戰力＝itemPower（品質底數×等級係數＋全部詞條，core/gear/power.js）；升降＝powerLine 的 deltaTotal（總戰力差）。
   - 基底＝同一件 +0 時的數字（itemValue 帶 p:0），強化＝現在的數字減基底；都是 itemValue 現有算法。
   - 詞條槽數依品質（橙 4、紫 3、藍 2、綠 1、灰 0；金比照橙），只是顯示；分子＝存檔 af 實際有幾條。
     詞條還沒有任何效果（core/save/types.js 的 af 註解），所以卡片上的空槽一律寫「尚未開放」。 */
import { equippedItem, gearDef, itemValue, valueText } from './items.js'; import { powerLine } from './power-view.js';
import { affixOn } from './affix-flag.js'; import { affixModel } from './affix-card.js'; import { defOf } from './def2.js';
import { gearShowLv } from './show-lv.js'; import { upMax } from '../../data/enhance.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */
/** @typedef {import('../save/types.js').GearItem} GearItem */

/** 各品質的詞條槽數（前綴最多 2、後綴最多 2） */
export const AFFIX_CAP = { gray: 0, green: 1, blue: 2, purple: 3, orange: 4, gold: 4 };
/** 星星列固定 10 格（強化上限 +10） */
export const STAR_TOTAL = 10;
export const SLOT_NAME = { weapon: '武器', helm: '頭盔', armor: '盔甲', gloves: '護手', boots: '護腳' };

/**
 * 槽數拆成前綴／後綴，已有的詞條先填前綴再填後綴。
 * @param {string} c
 * @param {{ k: string, v: number }[]|undefined} af
 */
export function affixSlots(c, af) {
  const cap = AFFIX_CAP[c] || 0, list = (Array.isArray(af) ? af : []).slice(0, cap);
  const preN = Math.min(2, cap), sufN = Math.min(2, Math.max(0, cap - 2));
  const pre = list.slice(0, preN), suf = list.slice(preN, preN + sufN);
  return { cap, have: list.length, pre: { have: pre.length, slots: preN, list: pre }, suf: { have: suf.length, slots: sufN, list: suf } };
}

/** @param {number} p 星星亮幾顆（＝強化等級，0～10） */
export const cardStars = p => Math.max(0, Math.min(STAR_TOTAL, p | 0));

/** 人物欄格子下方第一行：「Lv12 +4」（沒強化就只寫 Lv）。等級跟背包格子同一個 gearShowLv */
/** @param {GearItem} it */
export const slotLvText = it => 'Lv' + gearShowLv(it) + (it.p ? ` +${it.p}` : '');

/* 卡片上「攻擊力 170／基底 150／強化 +20」那一列的名稱與數字（字跟 items.js 的 valueText 同一套說法） */
export const STAT_LABEL = { weapon: '攻擊力', helm: '生命', armor: '受傷少', gloves: '舉盾多', boots: '紅線早' };
/* 先照顯示的精度取整（盔甲百分比整數、護手護腳 2 位、其他整數），強化＝取整後相減，基底＋強化才會剛好等於合計 */
const rnd = (slot, v) => slot === 'armor' && !affixOn() ? Math.round(v * 100) : slot === 'gloves' || (slot === 'boots' && !affixOn()) ? Math.round(v * 100) / 100 : Math.round(v);
const fmt = (slot, n) => slot === 'armor' && !affixOn() ? n + '%' : slot === 'gloves' || (slot === 'boots' && !affixOn()) ? (Math.round(n * 100) / 100) + ' 秒' : String(n);
/** @param {string} slot @param {number} v */
export const statNum = (slot, v) => fmt(slot, rnd(slot, v));

/** 詞條的白話（還沒有詞條表；照實寫鍵與數字） */
/** @param {{ k: string, v: number }} a */
export const affixText = a => `${a.k} ${a.v >= 0 ? '+' : ''}${a.v}`;

/**
 * 一張卡要的全部資料。
 * @param {NwSave} nw
 * @param {GearItem} it
 */
export function gearCardModel(nw, it) {
  const d = gearDef(it.k); if (!d) return null;
  const slot = d.slot, worn = equippedItem(nw, slot), isWorn = !!(worn && worn.id === it.id);
  const total = itemValue(it), base = itemValue(Object.assign({}, it, { p: 0 }));
  const pl = powerLine(nw, it), power = { mode: isWorn ? 'worn' : worn ? 'cmp' : 'new', to: pl.power, delta: pl.deltaTotal, arrow: pl.arrow, text: pl.text, worn };   // 升降＝換上去之後的總戰力 − 現在的總戰力（含全部詞條，power-view.js）
  return {
    name: d.name, p: it.p | 0, c: it.c, slot, slotName: SLOT_NAME[slot] || '', lv: gearShowLv(it), stars: cardStars(it.p), upMax: upMax(),
    stat: { text: valueText(slot, total), label: affixOn() && (slot === 'armor' || slot === 'boots') ? '防禦' : STAT_LABEL[slot] || '', def: affixOn() && slot !== 'weapon' && slot !== 'armor' && slot !== 'boots' ? defOf(slot, it) : null, total: statNum(slot, total), base: statNum(slot, base), enh: fmt(slot, rnd(slot, total) - rnd(slot, base)) },
    power, isWorn, affix: affixOn() ? affixModel(it) : affixSlots(it.c, it.af)
  };
}

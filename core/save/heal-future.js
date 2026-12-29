/* 為什麼有這個檔：存檔的日／週可能停在未來（以前用過快轉的時鐘）。「只有比紀錄新才歸零」的話要等真實時間追上才歸零，會卡很久。
   對過伺服器時間時把它改回今天／這週，並視為今天／這週已經領滿：不會永久卡住，也不補發。循環任務的那一份在 core/progress/hard-loop.js settleHardLoop。 */
import { twDay, twWeek } from '../util/time.js';
import { NW_V2 } from '../util/flags.js';
import { ELITE } from '../../data/side.js';
import { ENH } from '../../data/enhance.js';
import { REFORGE } from '../../data/reforge.js';
import { BOARD } from '../../data/board.js';
import { MAT_INFO } from '../../data/mats.js';
import { UST_ID } from '../../data/ust.js';

/* 商店上限是「同顏色合計」，所以每種顏色只要有一個鍵記滿就整色買完；99 是 normalizeShop 收的最大值 */
const soldOut = () => {
  const ids = ['renameCard', 'protectStone', UST_ID.gray, UST_ID.green];
  for (const c of ['gray', 'green']) ids.push(Object.keys(MAT_INFO).find(id => MAT_INFO[id][1] === c && !id.startsWith('bp_') && !id.startsWith('ust_')));
  return Object.fromEntries(ids.filter(Boolean).map(id => [id, 99]));
};

/**
 * @param {any} nw
 * @param {number} now 對過伺服器的時間；0＝時鐘不可信，什麼都不做
 * @returns {boolean} 有沒有改
 */
export function healFuture(nw, now) {
  if (!now) return false;
  const d = twDay(now), wk = twWeek(now);
  let ch = false;
  const late = (v, cur) => (+v || 0) > cur && (ch = true);
  if (nw.day && late(nw.day.d, d)) nw.day = Object.assign({}, nw.day, { d, n: NW_V2.dayFull, work: NW_V2.workMax, st: NW_V2.starsPerDay, ws: 0 });
  if (nw.shop && late(nw.shop.day, d)) nw.shop = Object.assign({}, nw.shop, { day: d, buy: Object.assign({}, nw.shop.buy, soldOut()) });
  const e = nw.elite;
  if (e && late(e.d, d)) Object.assign(e, { d, on: 0, ent: 1, b: '' });
  if (e && late(e.wk, wk)) Object.assign(e, { wk, wn: ELITE.perWeek });
  if (nw.side && late(nw.side.wk, wk)) Object.assign(nw.side, { wk, wd: 255, wb: 1 });
  for (const b of [nw.board, ...Object.values(nw.boards || {})]) {
    if (!b) continue;
    if (late(b.day, d)) b.day = d;
    if (late(b.swap, d)) Object.assign(b, { swap: d, swapN: BOARD.swapCost.length });
  }
  const f = nw.forge;
  if (f && late(f.hd, d)) Object.assign(f, { hd: d, hn: ENH.hiDay });
  if (f && late(f.rd, d)) Object.assign(f, { rd: d, rn: REFORGE.perDay });
  return ch;
}

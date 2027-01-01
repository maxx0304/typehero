/* 為什麼有這個檔：新帳號曾經一直存成 gearV 0，裡面已經有裝備；那種存檔整理就好，不能當舊格式重搬（會整包洗掉）。
   獨立成檔：legacy.js 有行數上限。 */
import { GEAR_COLORS, GEAR_MAX_P } from '../../data/gear.js';
import { gearDef } from './items.js';

export const okGear = g => g && typeof g.id === 'string' && gearDef(g.k) && GEAR_COLORS.includes(g.c) && Number.isInteger(g.p) && g.p >= 0 && g.p <= GEAR_MAX_P;

/** 救回的存檔：初心武器與老師送的武器缺的補上，有的不再給 @param {any} o @param {any} starter 初心武器（沒選過是 null） */
export function fillOwned(o, starter) {
  if (starter && !o.gear.some(g => g.s)) { if (o.gear.some(g => g.id === starter.id)) starter.id = 'g0s'; o.gear.push(starter); }
  for (const k of o.gw) if (gearDef(k) && !o.gear.some(g => g.k === k)) o.gear.push({ id: 'gw_' + k, k, c: 'green', p: 0, t: 0 });
}

/* 掉落裝備表：每件裝備由哪隻魔物掉、屬於哪個套裝、品質區間（低、高顏色的索引）。純資料整理，不 import 任何 core 檔。
   新掉落的 29 件（data/gear-loot.js 的 LOOT_DEFS）＋已上線的 7 件（鍵不能改，品質區間照 docs/research/GEAR-KEY-MAP.md）。 */
import { GEAR_COLORS } from '../../data/gear.js';
import { LOOT_DEFS, LIVE_LOOT } from '../../data/gear-loot.js';

const idx = c => GEAR_COLORS.indexOf(c);
/* 已上線 7 件在 data/gear-loot.js 的 LIVE_LOOT（跟物品索引共用） */
/** @type {Record<string, { mk: string, set: string|null, slot: string, lo: number, hi: number }>} */
export const LOOT_TABLE = Object.assign(
  Object.fromEntries(Object.entries(LIVE_LOOT).map(([k, [mk, set, slot, lo, hi]]) => [k, { mk, set, slot, lo: idx(lo), hi: idx(hi) }])),
  Object.fromEntries(Object.entries(LOOT_DEFS).map(([k, d]) => [k, { mk: d.mk, set: d.set, slot: d.slot, lo: idx(d.q[0]), hi: idx(d.q[1]) }]))
);

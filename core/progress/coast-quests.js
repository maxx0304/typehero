/* 為什麼有這個檔：主線 5-x 的題目寫在 data/coast.js（goal），這裡把 goal 換成主線要的 test／hold／prog／委託板目標，
   老師改題目（換魔物、改星數或件數）只改資料。core/progress/quests.js 併進 MAIN_FN。 */
import { COAST_MONS, COAST_QUEST_ROWS } from '../../data/coast.js';
import { GEAR_SLOTS } from '../../data/gear.js';
import { LOOT_TABLE } from '../gear/loot-table.js';
import { equippedItem } from '../gear/items.js';
import { stageOpen } from '../util/flags.js';

/** 身上穿著幾件海岸魔物掉的裝備（含海岸武器） */
export const coastWorn = nw => GEAR_SLOTS.filter(([s]) => { const it = equippedItem(nw, s), d = it && LOOT_TABLE[it.k]; return !!d && COAST_MONS.includes(d.mk); }).length;
const killed = (nw, list) => list.filter(mk => (nw.dex[mk] || 0) > 0).length;
function fnOf({ stage, goal }) {
  const hold = () => !stageOpen(stage);
  if (goal.zone) return { hold, target: { rk: 'coast', star: goal.zone }, test: nw => (nw.zone.coast || 0) >= goal.zone };
  if (goal.wear) return { hold, test: nw => coastWorn(nw) >= goal.wear, prog: nw => `${Math.min(goal.wear, coastWorn(nw))}／${goal.wear}` };
  const list = goal.kill, test = nw => killed(nw, list) === list.length;
  if (list.length === 1) return { hold, test, target: { rk: 'coast', mk: list[0], star: 1 } };
  /* 好幾隻：委託板指向第一隻還沒打倒的 */
  return { hold, test, prog: nw => `${killed(nw, list)}／${list.length}`, targetOf: nw => ({ rk: 'coast', mk: list.find(mk => !(nw.dex[mk] > 0)) || list[list.length - 1], star: 1 }) };
}
export const COAST_FN = Object.fromEntries(COAST_QUEST_ROWS.map(r => [r.id, fnOf(r)]));

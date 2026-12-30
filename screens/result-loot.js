/* 結算畫面掉到的裝備（一場可能好幾件）（掉裝備旗標開了才有 sum.loot）。獨立一檔：result.js 是行數只准降不准升的舊大檔。 */
import { COLOR_HEX, COLOR_NAME } from '../data/mats.js';
import { gearDef } from '../core/gear/items.js';
import { GEAR_MAX } from '../data/gear.js'; import { nearFull } from '../data/loot-balance.js';

/** @param {any} sum  sum.loot＝這場掉的裝備（顏色高的在前） @param {(inner: string, extra?: string) => string} slot  result.js 的格子外框 */
export function lootSlot(sum, slot) {
  const list = (sum.loot || []).filter(l => gearDef(l.k));
  if (!list.length) return '';
  const cards = list.map(l => slot(`<span style="font-size:1.3em;color:${COLOR_HEX[l.c]}">🛡</span><span style="color:${COLOR_HEX[l.c]}">${gearDef(l.k).name}（${COLOR_NAME[l.c]}）Lv ${l.lv}</span><b class="px-cursor" style="margin-left:auto;color:#ffd98a">${l.full ? '背包滿了' : '新！'}</b>`, `outline:3px solid ${COLOR_HEX[l.c]}`)).join('');
  const lost = list.filter(l => l.full).length, n = list[list.length - 1].n;
  const note = lost ? `背包滿了（${GEAR_MAX} 件），有 ${lost} 件沒拿到。去鐵匠鋪「分解」整理一下` : n >= nearFull(GEAR_MAX) ? `背包快滿了（${n}／${GEAR_MAX} 件），去鐵匠鋪「分解」整理一下` : '';
  return cards + (note ? slot(`<span style="color:#ffd98a">🎒 ${note}</span>`) : '');
}

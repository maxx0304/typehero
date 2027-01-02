/* 結算畫面掉到的裝備（一場可能好幾件）（掉裝備旗標開了才有 sum.loot）。獨立一檔：result.js 是行數只准降不准升的舊大檔。 */
import { COLOR_HEX, COLOR_NAME, MAT_INFO } from '../data/mats.js';
import { gearDef } from '../core/gear/items.js'; import { gearShowLv } from '../core/gear/show-lv.js'; import { STASH_MAX } from '../core/gear/stash.js'; 
import { GEAR_MAX } from '../data/gear.js'; import { nearFull } from '../data/loot-balance.js';

const matText = list => { const all = {}; list.forEach(b => Object.entries(b.mats).forEach(([k, n]) => { all[k] = (all[k] || 0) + n; })); return Object.entries(all).map(([k, n]) => `、${(MAT_INFO[k] || [k])[0]} ×${n}`).join(''); };
/** @param {any} sum  sum.loot＝這場掉的裝備（顏色高的在前） @param {(inner: string, extra?: string) => string} slot  result.js 的格子外框 */
export function lootSlot(sum, slot) {
  const list = (sum.loot || []).filter(l => gearDef(l.k));
  if (!list.length) return '';
  const cards = list.map(l => slot(`<span style="font-size:1.3em;color:${COLOR_HEX[l.c]}">🛡</span><span style="color:${COLOR_HEX[l.c]}">${gearDef(l.k).name}（${COLOR_NAME[l.c]}）Lv ${gearShowLv(l)}</span><b class="px-cursor" style="margin-left:auto;color:#ffd98a">${!l.full ? '新！' : l.sent === false ? '自動分解' : '送到信箱'}</b>`, `outline:3px solid ${COLOR_HEX[l.c]}`)).join('');
  const full = list.some(l => l.full), sent = list.filter(l => l.sent).length, n = list[list.length - 1].n;
  const note = sent ? `背包滿了（${GEAR_MAX} 件），${sent} 件裝備幫你收到信箱了。去鐵匠鋪「分解」清出空位，再到信箱領` : !full && n >= nearFull(GEAR_MAX) ? `背包快滿了（${n}／${GEAR_MAX} 件），去鐵匠鋪「分解」整理一下` : '';
  const broke = list.flatMap(l => l.broke || []), gone = broke.length ? `信箱也放滿了（${STASH_MAX} 件），最差的 ${broke.length} 件自動分解了：${broke.map(b => `${gearDef(b.k).name}（${COLOR_NAME[b.c]}）`).join('、')}。拿到 ${broke.reduce((s, b) => s + b.coins, 0)} 字元${matText(broke)}` : '';
  return cards + [note, gone].filter(Boolean).map(t => slot(`<span style="color:#ffd98a">🎒 ${t}</span>`)).join('');
}

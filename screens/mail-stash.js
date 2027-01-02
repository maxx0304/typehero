/* 信箱裡「背包滿了，先幫你收著」的那一格（nw.stash，core/gear/stash.js）。不是老師寄的信：不寫 nw.mail，下次再滿照樣會出現。 */
import { GEAR_MAX } from '../data/gear.js';
import { COLOR_HEX, COLOR_NAME } from '../data/mats.js';
import { gearDef } from '../core/gear/items.js'; import { gearShowLv } from '../core/gear/show-lv.js';
import { stashTake } from '../core/gear/stash.js';
import { syncLegacy } from '../core/gear/legacy.js';
import { hold } from '../svc/hold.js';

/** @param {import('../app/ctx.js').NwContext} X  沒有收著的東西回 '' */
export function stashCard(X) {
  const list = X.nw.stash || [];
  if (!list.length) return '';
  const free = Math.max(0, GEAR_MAX - X.nw.gear.length);
  return `<div class="px-panel in" data-stash-card style="padding:10px 12px">
    <div class="flex items-start gap-2"><span style="font-size:26px">🎒</span>
      <div class="flex-1"><b class="px-text" style="color:#ffd98a;font-size:1.05em">背包滿了，先幫你收著（${list.length} 件）</b>
        <div class="text-xs" style="color:#aab0d8">${free ? `背包還有 ${free} 格` : '背包沒有空位。到鐵匠鋪「分解」清出空位再來領'}</div></div>
      <button class="px-btn gold" data-stash ${free ? '' : 'disabled'}>領回背包</button></div>
    <div class="flex gap-2 flex-wrap mt-1">${list.map(g => `<span class="px-chip" style="color:${COLOR_HEX[g.c]}">${gearDef(g.k).name}（${COLOR_NAME[g.c]}）Lv ${gearShowLv(g)}${g.p ? ' +' + g.p : ''}</span>`).join('')}</div></div>`;
}

/** 領回背包：先換成雲端比較新的存檔（別台電腦可能領過、分解過），再搬、馬上存。回傳畫面要不要重畫
 * @param {import('../app/ctx.js').NwContext} X */
export async function takeStash(X) {
  const still = hold(X);
  try {
    const cloud = await X.save.readCloud(5000, 'nw-stash-read');
    if (!still()) return false;
    if (cloud && (cloud.savedAt || 0) > (X.nw.savedAt || 0)) X.nw = X.save.adopt(cloud);
  } catch (e) { if (still()) X.toast('現在連不上網路，等一下再來領', 3000); return false; }
  const got = stashTake(X.nw);
  if (!got.length) { if ((X.nw.stash || []).length) X.toast('背包沒有空位，先去鐵匠鋪「分解」', 3000); return true; }
  syncLegacy(X.nw);
  const r = await X.saveNwNow();   // 別的分頁接手了就沒寫進去，不能說領到了（離線、逾時會留在本機、之後補寫）
  if (r && (r.code === 'other-tab' || r.code === 'unread')) return true;
  if (still()) X.toast(`領回 ${got.length} 件裝備，在背包裡了`, 3000);
  return true;
}

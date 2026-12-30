/* 背包「道具」「材料」分頁：跟裝備分頁同一套格子（fg-grid），說明用同一個跟著游標的框（gear-card.js mountGearTip）。
   老師 2026-12-22：「材料的放置也是和裝備一樣，不要兩套系統，也是一樣的預覽資訊窗格」。格子樣式在 forge.js 的 css()，呼叫端要先叫一次 gearTab 注入。 */
import { GEAR_MAX } from '../data/gear.js';
import { matSources } from './forge.js';
import { matIco } from './mat-icon.js';
import { stageOpen } from '../core/util/flags.js';
import { lootOn } from '../core/gear/formula.js';
import { colorRank } from '../core/gear/items.js';
import { ITEM_DEFS } from '../data/shop.js';
import { COLOR_NAME, COLOR_HEX, MAT_INFO } from '../data/mats.js';
import { isUst } from '../core/gear/ust.js';

const SLOTS = GEAR_MAX;   // 跟裝備背包一樣的格子數
const matOf = id => MAT_INFO[id] || [id, 'gray'];
const itemOf = id => ITEM_DEFS[id] || { name: id, icon: '📦', desc: '' };
const itemIco = d => d.pixel ? `<span class="px-img" data-sprite="item:${d.pixel}:3"></span>` : `<span style="font-size:30px;line-height:1">${d.icon}</span>`;
const grid = (kind, cells, n) => `<div class="fg-wrap"><div class="fg-grid" data-${kind}-cells>${cells}${'<div class="fg-empty" aria-hidden="true"></div>'.repeat(Math.max(0, SLOTS - n))}</div></div>`;

/** @param {any} nw @param {(s: string) => string} esc */
export function matsTabHtml(nw, esc) {
  const rows = Object.entries(nw.mats).filter(([, n]) => n > 0).sort((a, b) => colorRank(matOf(b[0])[1]) - colorRank(matOf(a[0])[1]));
  const cells = rows.map(([id, n]) => { const [nm, c] = matOf(id); return `<button class="fg-cell fg-mat" data-mat="${esc(id)}" aria-label="${esc(nm)} ×${n}" style="border-color:${COLOR_HEX[c] || '#6a5ab0'}">${matIco(id, c, 3)}<i class="fg-up">×${n}</i></button>`; }).join('');
  const tail = !stageOpen('2b') ? (lootOn() ? '鐵匠鋪開張就能用來強化裝備。' : '鐵匠鋪開張就能用來打造武器和裝備。') : '材料沒有上限。' + (lootOn() ? '到鐵匠鋪用它們強化裝備。' : '到鐵匠鋪用它們打造、強化裝備。');
  return `<h3 class="text-lg mb-2">材料</h3>${grid('mat', cells, rows.length)}${rows.length ? '' : '<p class="px-text">還沒有材料。打倒魔物就會掉。</p>'}
    <p class="text-xs mt-3" style="color:#aab0d8">${tail}</p>`;
}
/** @param {any} nw @param {(s: string) => string} esc */
export function itemsTabHtml(nw, esc) {
  const list = Object.entries(nw.items).filter(([, n]) => n > 0 && Number.isFinite(+n));
  const cells = list.map(([id, n]) => { const d = itemOf(id); return `<button class="fg-cell" data-item="${esc(id)}"${id === 'weaponVoucher' ? ' data-voucher' : ''} aria-label="${esc(d.name)} ×${n}" style="border-color:#6a5ab0">${itemIco(d)}<i class="fg-up">×${n}</i></button>`; }).join('');
  return `<h3 class="text-lg mb-2">道具</h3>${grid('item', cells, list.length)}
    ${list.length ? '' : '<p class="px-text mt-2">還沒有道具。</p>'}
    <p class="text-xs mt-3" style="color:#aab0d8">指著道具看說明；改名卡、兌換券點一下就能用。</p>`;
}
const box = (attr, body) => `<div class="px-panel in" ${attr} style="width:300px;max-width:calc(100vw - 8px);margin:0;box-shadow:0 0 0 3px #aab0d8,0 6px 0 rgba(0,0,0,.45)">${body}</div>`;
/** 材料／道具格子的說明框內容（裝備格回 null，交給裝備卡） @param {any} nw @param {HTMLElement} cell @param {(s: string) => string} esc @returns {string|null} */
export function bagTipHtml(nw, cell, esc) {
  const { mat, item } = cell.dataset;
  if (mat) {
    const [nm, c] = matOf(mat), s = stageOpen('2b') && MAT_INFO[mat] ? matSources(mat) : null;   // 2b 沒開：不透露鐵匠鋪的配方
    return box('data-mat-info', `<b class="px-title">${matIco(mat, c, 3)} ${esc(nm)}</b> <span class="px-chip">×${nw.mats[mat] || 0}</span><br><span class="px-text">${COLOR_NAME[c] || ''}色材料</span>${s ? `<br>
      <span class="text-sm px-text">哪裡掉：${isUst(mat) ? '商店（灰、綠）、分解綠色以上的裝備、困難模式打贏會掉' : s.from.length ? esc(s.from.join('、')) : '老師的禮物'}</span><br>
      <span class="text-sm px-text">${isUst(mat) ? '強化時可以代替一部分材料（同色以上的裝備；+5 那一步不行）' : lootOn() ? '強化裝備時會用到（同色以上的材料可以互相代替）' : `可以做：${s.uses.length ? esc(s.uses.join('、')) : '強化裝備'}（強化用同色以上的任何材料）`}</span>` : ''}`);
  }
  if (item) {
    const d = itemOf(item), use = item === 'renameCard' || item === 'weaponVoucher';
    return box('data-item-info', `<b class="px-title">${esc(d.name)}</b> <span class="px-chip">×${nw.items[item] || 0}</span><br><span class="px-text" style="font-weight:800">${esc(d.desc || '')}</span><br><span class="text-sm" style="color:#aab0d8">${use ? '點一下就使用' : '這個道具現在還不能用，先幫你存著。'}</span>`);
  }
  return null;
}

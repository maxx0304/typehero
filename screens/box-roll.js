/* 裝備箱轉輪：把通用的 playLootRoll 接上裝備箱（圖示用現有的裝備畫法，顏色照箱子）。結果 b.k 早就抽好存好，這裡只演出。 */
import { PX } from '../art/px.js';
import { playLootRoll } from './loot-roll.js';
import { boxIconHtml } from './box-icon.js';
import { gearDef } from '../core/gear/items.js';
import { BOX_NAME } from '../core/gear/gearbox.js';
import { lvTag } from '../core/gear/show-lv.js';

/* 裝備箱轉輪：圖示用現有的裝備畫法（武器看 wk），顏色照箱子 */
const BOX_GLOW = { green: '#6fd36a', blue: '#5aa9ff', purple: '#b57bff', orange: '#ffa23a' };
const gearIcon = (k, sc) => () => { const d = gearDef(k); return d && d.slot === 'weapon' ? PX.canvas('weapon', d.wk, sc ? 4 : 2, false) : PX.canvas('gear', k, sc || 3, false); };
/* b.lv 是裝備存的內部值（app/reward-gearbox.js），這裡才換算 */
export const boxTag = b => `${BOX_NAME[b.color] || ''} ${lvTag(b)}${b.fresh ? '　新裝備' : ''}`;
export const playBox = b => playLootRoll({
  title: `${BOX_NAME[b.color] || ''}隨機裝備箱`, titleHtml: `${boxIconHtml(b.color, 32)} ${BOX_NAME[b.color] || ''}隨機裝備箱`, openLabel: '開箱', openIcon: boxIconHtml(b.color, 120), theme: { color: BOX_GLOW[b.color] },
  pool: b.pool.concat(b.pool.includes(b.k) ? [] : [b.k]).map(k => ({ id: k, icon: gearIcon(k), bigIcon: gearIcon(k, 6), label: (gearDef(k) || {}).name || k, color: BOX_GLOW[b.color] })),
  result: b.k, tag: boxTag(b), badge: b.fresh ? 'NEW' : undefined, resultNote: '到背包的裝備格點一下就能穿上。'
});


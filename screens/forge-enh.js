/* 鐵匠鋪「強化」分頁裡 +6～+10 的那一塊畫面（SPEC-ENHANCE-10 §B.3）：成功機會條、失敗後果、保護石開關、今天還能挑戰幾次、結果提示與動畫。
   從 forge.js 拆出來（forge.js 有行數上限）。純字串／class，不碰存檔；擲骰與扣東西在 core/gear/enhance.js。 */
import { ENH } from '../data/enhance.js';
import { equippedItem, itemName } from '../core/gear/items.js';
import { GEAR_SLOTS } from '../data/gear.js';

const CSS = `
.fg-big.shield{animation:fgShield .9s steps(6)}
.fg-big.sad{animation:fgSad .9s steps(6)}
@keyframes fgShield{0%,100%{background:#0e0b16}30%,70%{background:#3a7ad8}50%{background:#9cc4f4}}
@keyframes fgSad{0%,100%{background:#0e0b16}40%{background:#3a3a44}}
.fg-rate{margin:8px 0 2px;text-align:left}
@media (prefers-reduced-motion:reduce){.fg-big.shield,.fg-big.sad,.fg-big.hit,.fg-big.flash,.fg-big.gold{animation:none}}`;
export function ensureEnhCss() {
  if (document.getElementById('nw-enh-css')) return;
  const st = document.createElement('style'); st.id = 'nw-enh-css'; st.textContent = CSS; document.head.appendChild(st);
}
/** 要不要用保護石（預設開；沒有石頭就一定是關） */
export const stoneOn = (st, have) => have > 0 && st.useStone !== false;

/** 按鈕上面那一塊。r＝1 的級（+1～+5）旗標關時回舊的一句話 */
export function enhPanel(nw, ck, st, esc) {
  const c = ck.cost; if (!c) return '';
  if (!(c.r < 1)) return '<p class="text-xs mt-2" style="color:#aab0d8">強化一定會成功，不會壞掉、不會掉等級。</p>';
  const pct = Math.round(c.r * 100), have = ck.stoneHave | 0;
  const result = c.drop > 0 ? '沒成功的話，有一半機會掉一級（最低 +6）。' : '沒成功也不會變差，還是原來的等級。';
  const stone = c.drop > 0 ? `<div style="margin-top:6px"><button class="fg-chip ${stoneOn(st, have) ? 'on' : ''}" data-stone-toggle aria-pressed="${stoneOn(st, have)}" ${have ? '' : 'disabled'}><span class="px-img" data-sprite="item:protectStone:2" style="display:inline-flex;vertical-align:middle;margin-right:4px"></span>使用保護石 × 1（有 ${have} 顆）</button>
      <p class="text-xs" style="color:#aab0d8">${have ? '只有真的要掉級的時候，才會用掉 1 顆。' : '保護石：商店、每週任務、菁英魔物有機會拿到。'}</p></div>` : '';
  const left = c.hi ? `<p class="text-xs" style="color:#aab0d8" data-hi-left>今天還能挑戰 ${ck.hiLeft} 次（+8 以上每天最多 ${ENH.hiDay} 次）</p>` : '';
  const weak = GEAR_SLOTS.some(([s]) => { const w = equippedItem(nw, s); return w && w.p < 5; }) ? '<p class="text-xs" style="color:#ffd98a">先把其他裝備強化到 +5 比較划算喔。</p>' : '';
  return `<div class="fg-rate" data-rate><div class="px-text" style="font-weight:800">成功機會 ${pct}%</div>
    <div class="px-bar ok"><i style="width:${pct}%"></i></div>
    <p class="text-xs mt-1" style="color:#ffb0a0">${result}</p>${stone}${left}${weak}</div>`;
}
/** 結果提示（白話，不用「失敗」）與大圖動畫 class */
export function enhResult(r) {
  const nm = itemName(r.it);
  if (r.out === 'ok') return { cls: r.it.p >= 5 ? 'gold' : 'flash', text: `強化成功！變成 +${r.it.p} 了！` };
  if (r.out === 'saved') return { cls: 'shield', text: `🛡 保護石碎掉了，幫你擋住！還是 +${r.it.p}。` };
  if (r.out === 'drop') return { cls: 'sad', text: `沒成功，掉回 +${r.it.p} 了。再衝一次就回來了！` };
  return { cls: 'hit', text: `這次沒成功，還是 +${r.it.p}。再試一次吧！`, nm };
}

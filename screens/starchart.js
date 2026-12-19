/* 星圖台畫面（GDD §19，建築 wip:'5'）：六區各一列星星，亮著的、能點的（閃）、還點不到的（暗）一眼分得出來；
   規則全在 core/progress/starchart.js，這裡只畫與接點擊。重置免費、全額退回（§19.2）。 */
import { STAR_BRANCHES } from '../data/starchart.js';
import { cleanStarLit, canLight, lightStar, resetStars } from '../core/progress/starchart.js';

/** @param {{NW: () => any, save: () => void, toast: (m: string) => void, esc: (s: string) => string}} ctx */
export function openStarChart(ctx, opts = {}) {
  const old = document.getElementById('nw-starchart'); if (old) old.remove();
  const sheet = document.createElement('div');
  sheet.id = 'nw-starchart'; sheet.className = 'nw-sheet fixed inset-0 z-[80] grid place-items-center p-4';
  sheet.style.background = 'rgba(9,8,18,.88)';
  document.body.appendChild(sheet);
  const close = () => { sheet.remove(); removeEventListener('keydown', kd); if (opts.onClose) opts.onClose(); };
  const kd = e => { if (e.key === 'Escape') close(); };
  addEventListener('keydown', kd);
  function draw() {
    const nw = ctx.NW(), lit = new Set(cleanStarLit(nw.starLit));
    sheet.innerHTML = `<div class="px-panel" style="max-width:min(720px,100%);width:100%;max-height:92vh;overflow:auto">
      <div class="px-title" style="font-size:1.4em">⭐ 星圖台</div>
      <p class="px-text mt-2">你有 <b style="color:#ffd98a">${nw.stars || 0}</b> 顆沒花的星星。點一顆亮著旁邊的星星，就能把它點亮；隨時可以免費重置，星星全部退回來。</p>
      ${STAR_BRANCHES.map(b => `<div class="mt-3"><div class="px-text" style="font-weight:900">${b.name}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:4px">${b.nodes.map(n => {
          const on = lit.has(n.id), can = canLight(nw, n.id);
          return `<button class="px-btn${on ? ' gold' : ''}" data-star="${n.id}" ${can ? '' : 'disabled'} title="${ctx.esc(n.text)}" style="opacity:${on || can ? 1 : .45}">${on ? '★' : can ? '☆' : '·'} ${ctx.esc(n.name)}<br><span style="font-size:.82em">${ctx.esc(n.text)}</span></button>`;
        }).join('')}</div></div>`).join('')}
      <div class="flex gap-3 justify-center flex-wrap mt-4">
        <button class="px-btn" data-reset ${lit.size ? '' : 'disabled'}>免費重置（退回 ${lit.size} 顆）</button>
        <button class="px-btn gold" data-close>好</button></div></div>`;
  }
  sheet.addEventListener('click', e => {
    if (e.target === sheet || e.target.closest('[data-close]')) { close(); return; }
    const nw = ctx.NW();
    const btn = e.target.closest('[data-star]');
    if (btn && lightStar(nw, btn.dataset.star)) { ctx.save(); draw(); return; }
    if (e.target.closest('[data-reset]')) { const n = resetStars(nw); if (n) { ctx.save(); ctx.toast(`星星全部退回來了（${n} 顆）`); draw(); } }
  });
  draw();
  return { close };
}

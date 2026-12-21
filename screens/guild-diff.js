/* 困難模式選擇列（batch-1 A 建置、2026-12-19 完整版）：旗標關時回空字串，公會畫面跟以前一樣。
   解鎖＝主線 1-7（草原 ★5）完成；選了困難就顯示獎勵說明，讓孩子知道為什麼值得打。 */
import { DIFFICULTIES, HARD_UNLOCK_QUEST, hardUnlocked } from '../data/difficulty.js';
export const diffUnlocked = nw => hardUnlocked(nw.quest && nw.quest.done, [HARD_UNLOCK_QUEST]);
export const diffBar = (on, sel, unlocked) => on ? `<div class="px-panel in" style="margin-bottom:8px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span class="px-text">難度：</span>${Object.values(DIFFICULTIES).map(d => `<button class="px-btn${sel === d.id ? ' gold' : ''}" data-diff="${d.id}" ${d.id === 'hard' && !unlocked ? 'disabled title="打倒草原 ★5 的魔物後解鎖"' : ''}>${d.name}</button>`).join('')}${unlocked ? `<span class="px-text" style="opacity:.85">${(DIFFICULTIES[sel] || DIFFICULTIES.normal).desc}</span>` : '<span class="px-text" style="opacity:.7">困難：打倒草原 ★5 的魔物後解鎖，獎勵 ×1.5、裝備更容易掉，打贏還會掉通用材料</span>'}</div>` : '';
export const diffBind = (el, pick) => el.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => pick(b.dataset.diff)));

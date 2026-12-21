/* 困難模式選擇列（旗標關時回空字串）。解鎖＝主線 1-7；選到困難時看板變深色。說明見 guild-diff-help.js（第一次跳一次，之後只留「?」）。 */
import { DIFFICULTIES, HARD_UNLOCK_QUEST, hardUnlocked } from '../data/difficulty.js'; import { skullUrl, ensureHardCss } from './guild-diff-art.js';
export { diffBind } from './guild-diff-help.js';
export const diffUnlocked = nw => hardUnlocked(nw.quest && nw.quest.done, [HARD_UNLOCK_QUEST]);
export const diffBar = (on, sel, unlocked) => { if (!on) return ''; ensureHardCss(); const hard = unlocked && sel === 'hard';
  return `<div class="px-panel in hd-bar${hard ? ' on' : ''}"><span class="px-text">難度：</span>${Object.values(DIFFICULTIES).map(d => `<button class="px-btn${sel === d.id ? ' gold' : ''}" data-diff="${d.id}" ${d.id === 'hard' && !unlocked ? 'disabled title="打倒草原 ★5 的魔物後解鎖"' : ''}>${d.name}</button>`).join('')}${hard ? `<img class="hd-skull" alt="" src="${skullUrl()}">` : ''}${unlocked ? '<button class="hd-q" data-hd-help title="困難模式說明" aria-label="困難模式說明">?</button>' : ''}</div>`; };

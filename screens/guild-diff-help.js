/* 困難模式說明：第一次選困難跳一次（nw.intro.hardDiff 記已看過，沿用既有 intro 欄位），之後靠難度列的小「?」。 */
import { skullUrl, ensureHardCss } from './guild-diff-art.js';
export const HARD_HELP = ['魔物血量 ×1.5、出招更痛（傷害 ×1.3）', '打贏的經驗、字元、魔物掉落都是 ×1.5', '裝備更容易掉', '打贏還有機會掉通用材料（強化用）'];
export function hardHelp(onClose) {
  ensureHardCss();
  const m = document.createElement('div'); m.id = 'hd-help'; m.setAttribute('role', 'dialog');
  m.innerHTML = `<div class="hd-win"><h3><img class="hd-skull" alt="" src="${skullUrl()}">困難模式</h3><ul>${HARD_HELP.map(t => `<li>${t}</li>`).join('')}</ul><button data-hd-ok>知道了</button></div>`;
  const shut = () => { m.remove(); if (onClose) onClose(); };
  m.addEventListener('click', e => { if (e.target === m || e.target.closest('[data-hd-ok]')) shut(); });
  document.body.appendChild(m);
  return m;
}
/** nw：存檔物件；save：存檔函式。第一次選困難時回 true 並跳說明 */
export function diffBind(el, pick, nw, save) {
  el.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => {
    const first = b.dataset.diff === 'hard' && nw && !(nw.intro && nw.intro.hardDiff);
    if (first) { nw.intro = nw.intro || {}; nw.intro.hardDiff = 1; if (save) save(); }
    pick(b.dataset.diff);
    if (first) hardHelp();
  }));
  el.querySelectorAll('[data-hd-help]').forEach(b => b.addEventListener('click', () => hardHelp()));
}

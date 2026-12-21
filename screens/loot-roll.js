/* 通用「轉輪開獎」動畫（老虎機式）：任何隨機獎勵（裝備箱、材料抽獎、保底、之後的新箱子）都能套。
   結果一定由呼叫端先抽好、先存好再傳進來；這裡只負責演出，不碰存檔、不抽獎，所以中途關頁面也不會重複領或遺失。排程在 core/util/loot-roll.js。
   用法：
     await playLootRoll({
       title: '藍色隨機裝備箱', titleHtml: '…',          // 開箱前與轉動時的標題（titleHtml 選填：可放小圖示 HTML，優先於 title）
       pool: [{ id: 'k1', icon: () => PX.canvas('gear', 'k1', 3, false), bigIcon: () => PX.canvas('gear', 'k1', 6, false), label: '帽子', color: '#5aa9ff' }, …],  // bigIcon＝結果卡用的放大圖（選填，至少 3 倍整數放大）  // 轉輪上會出現的東西；icon 回 DOM 節點或 HTML 字串
       result: 'k1',                                    // pool 裡的 id＝實際抽到的那個
       theme: { color: '#5aa9ff' },                     // 邊框、光暈顏色
       durationMs: 3400, skippable: true,               // 約幾毫秒轉完；右上「略過」
       openLabel: '開箱', openIcon: '<html>',            // 有給 openLabel 才要先點一下按鈕；openIcon＝開箱前顯示的圖（HTML）
       resultNote: '到背包點一下就能穿上',                 // 結果卡的小字；tag（小標籤文字）、badge（像素小徽章，例如 'NEW'；選填）
     });                                                // 按「收下」才 resolve
   尊重 prefers-reduced-motion：直接淡入結果卡。不用聲音。 */
import { rollDelays, rollStrip } from '../core/util/loot-roll.js';
import { boxIconHtml } from './box-icon.js';

const CSS = `@keyframes lrPop{0%{transform:scale(1)}100%{transform:scale(1.25)}}
@keyframes lrShake{0%,100%{transform:translate(0,0)}25%{transform:translate(-4px,0)}50%{transform:translate(4px,0)}75%{transform:translate(-2px,0)}}
@keyframes lrBlink{0%{outline-color:var(--lr)}50%{outline-color:#ffffff}}
@keyframes lrStar{0%{opacity:1}50%{opacity:0}}
@keyframes lrBob{50%{transform:translateY(-4px)}}
#nw-lootroll .lr-star{position:absolute;width:6px;height:6px;background:#fff;animation:lrStar .4s steps(1) infinite}
#nw-lootroll .lr-fade{animation:lrIn .3s steps(3) both}
@keyframes lrIn{from{opacity:0}to{opacity:1}}
@media (prefers-reduced-motion:reduce){#nw-lootroll *{animation:none!important;transition:none!important}}`;

const BD = '#1a1209';
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const mount = (el, icon) => { const v = typeof icon === 'function' ? icon() : icon; if (v instanceof Node) el.appendChild(v); else el.innerHTML = String(v == null ? '' : v); };

/**
 * @param {{ title?: string, pool: { id: string, icon: (() => Node|string)|Node|string, label?: string, color?: string }[], result: string,
 *   theme?: { color?: string }, durationMs?: number, skippable?: boolean, openLabel?: string, resultNote?: string, tag?: string, rnd?: () => number }} o
 * @returns {Promise<void>}
 */
export function playLootRoll(o) {
  return new Promise(done => {
    const color = (o.theme && o.theme.color) || '#ffd98a', byId = new Map(o.pool.map(p => [p.id, p])), res = byId.get(o.result);
    if (!res) { done(); return; }   // 結果不在池裡＝呼叫端寫錯；不擋領獎，直接略過演出
    const reduced = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
    const sheet = document.createElement('div');
    sheet.id = 'nw-lootroll'; sheet.className = 'nw-sheet fixed inset-0 z-[97] grid place-items-center p-3'; sheet.style.cssText = 'z-index:97;background:rgba(9,8,18,.94);--lr:' + color;
    sheet.innerHTML = `<style>${CSS}</style><div class="px-panel nw-small text-center" data-lrpanel style="position:relative;width:100%;max-width:380px;box-sizing:border-box">
      ${o.skippable !== false ? '<button class="px-btn" data-lrskip style="position:absolute;right:8px;top:8px;padding:2px 10px;font-size:.8em;display:none">略過</button>' : ''}
      <div class="px-title" data-lrtitle style="font-size:1.25em;margin-top:6px">${o.titleHtml || esc(o.title || '開獎')}</div>
      <div data-lrbody style="min-height:150px;display:grid;place-items:center;margin-top:10px"></div>
      <div class="mt-3" data-lrfoot></div></div>`;
    const body = sheet.querySelector('[data-lrbody]'), foot = sheet.querySelector('[data-lrfoot]'), skip = sheet.querySelector('[data-lrskip]');
    let timer = 0, finished = false;
    const close = () => { clearTimeout(timer); sheet.remove(); done(); };
    const showResult = () => {
      if (finished) return; finished = true; clearTimeout(timer); if (skip) skip.style.display = 'none';
      const c = res.color || color;
      body.innerHTML = `<div class="lr-fade" data-lrresult style="display:grid;gap:6px;place-items:center"><div data-ico style="position:relative;min-width:110px;min-height:110px;padding:10px;display:grid;place-items:center;background:#100e20;border:4px solid ${esc(c)};outline:3px solid ${BD};box-sizing:border-box"><i class="lr-star" style="left:3px;top:3px;background:${esc(c)}"></i><i class="lr-star" style="right:3px;top:3px;background:#fff"></i><i class="lr-star" style="left:3px;bottom:3px;background:#fff"></i><i class="lr-star" style="right:3px;bottom:3px;background:${esc(c)}"></i></div></div>`;
      const card = body.firstChild; mount(card.querySelector('[data-ico]'), res.bigIcon || res.icon);
      card.insertAdjacentHTML('beforeend', `<div class="px-title" data-lrname style="font-size:1.6em;color:${esc(c)}">${esc(res.label || '')}</div>${o.tag || o.badge ? `<div class="px-chip" data-lrtag style="color:#ffd98a;font-size:1.05em;border:2px solid ${esc(c)}">${o.badge ? `<b data-lrbadge style="background:#ffd98a;color:${BD};padding:0 5px;margin-right:6px;letter-spacing:1px">${esc(o.badge)}</b>` : ''}${esc(o.tag || '')}</div>` : ''}${o.resultNote ? `<p class="px-text" style="font-size:.9em;margin:4px 0 0">${esc(o.resultNote)}</p>` : ''}`);
      foot.innerHTML = '<button class="px-btn gold lr-fade" style="padding:8px 30px" data-lrok>收下</button>';
    };
    const cell = (p, hl) => { const d = document.createElement('div'); d.style.cssText = 'flex:0 0 64px;height:64px;overflow:hidden;display:grid;place-items:center;box-sizing:border-box;background:#1b1930'; d.dataset.lrcell = p.id; mount(d, p.icon); return d; };
    const spin = () => {
      foot.innerHTML = ''; if (skip) skip.style.display = '';
      const { strip, stop } = rollStrip(o.pool.map(p => p.id), o.result, o.rnd || Math.random), delays = rollDelays(o.durationMs || 3400);
      body.innerHTML = `<div data-lrwin style="position:relative;width:100%;overflow:hidden;height:76px;border:4px solid ${esc(color)};background:#100e20;box-sizing:border-box"><div data-lrreel style="display:flex;gap:4px;position:absolute;left:0;top:5px;will-change:transform"></div><div style="position:absolute;left:50%;top:0;bottom:0;width:64px;margin-left:-32px;border:3px solid #fff;box-sizing:border-box;pointer-events:none"></div></div>`;
      const win = body.querySelector('[data-lrwin]'), reel = body.querySelector('[data-lrreel]');
      strip.forEach(id => reel.appendChild(cell(byId.get(id))));
      const x = i => win.clientWidth / 2 - 32 - i * 68;   // 第 i 格置中時的位移（每格 64＋間隔 4）
      reel.style.transform = `translateX(${x(0)}px)`;
      let i = 0;
      const step = () => {
        if (finished) return;
        if (i >= stop) { land(); return; }
        const d = delays[i]; i++;
        reel.style.transition = `transform ${Math.min(d, 140)}ms ${d > 140 ? 'cubic-bezier(.3,1.4,.5,1)' : 'linear'}`;
        reel.style.transform = `translateX(${x(i)}px)`;
        timer = setTimeout(step, d);
      };
      const land = () => {
        const mid = reel.children[stop]; mid.style.cssText += `;background:${esc(res.color || color)};outline:4px solid ${esc(color)};outline-offset:-2px;animation:lrPop .4s steps(3) both,lrBlink .3s steps(1) 6;z-index:2`;
        win.style.animation = 'lrShake .3s steps(4)';
        for (const [x, y] of [[4, 4], [92, 6], [8, 60], [88, 58]]) { const st = document.createElement('i'); st.className = 'lr-star'; st.style.cssText = `left:${x}%;top:${y}px;background:${esc(color)}`; win.appendChild(st); }
        timer = setTimeout(showResult, 1200);
      };
      timer = setTimeout(step, 250);
    };
    sheet.addEventListener('click', e => {
      if (e.target.closest('[data-lrok]')) close();
      else if (e.target.closest('[data-lrskip]')) showResult();
      else if (e.target.closest('[data-lropen]')) spin();
    });
    document.body.appendChild(sheet);
    if (reduced) showResult();
    else if (o.openLabel) {
      body.innerHTML = `<div style="animation:lrBob 1s steps(2) infinite">${o.openIcon || boxIconHtml('blue', 68)}</div>`;
      foot.innerHTML = `<button class="px-btn gold" style="padding:8px 30px" data-lropen>${esc(o.openLabel)}</button>`;
    } else spin();
  });
}

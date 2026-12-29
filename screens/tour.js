/* 圖片導覽：橫向翻頁，一頁一張真的遊戲畫面，翻到最後有禮物箱可以點。
   為什麼：學生常常跳過字，所以圖占大半、字只有兩句，重點用會閃的框圈起來；「往後翻有禮物」讓他想翻完。
   只管畫面：內容由 data/tour.js 給，禮物怎麼發、有沒有領過由呼叫端決定（onGift 回 false＝沒發成功）。 */
import { boxIconHtml } from './box-icon.js'; import { PX } from '../art/px.js'; import { mountSprites } from '../art/card.js';

const CSS = `#nw-pictour{position:fixed;inset:0;z-index:98;background:rgba(9,8,18,.94);display:grid;place-items:center;padding:8px;overflow:hidden}
#nw-pictour .tr{width:min(760px,100%,calc((100dvh - 268px)*1.6 + 40px));min-width:min(340px,100%);padding:12px 14px;box-sizing:border-box}
#nw-pictour .hd{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;color:#ffd98a;font-weight:900}
#nw-pictour .view{overflow:hidden;touch-action:pan-y}
#nw-pictour .rail{display:flex;transition:transform .32s cubic-bezier(.2,.8,.3,1)}
#nw-pictour .pg{flex:0 0 100%;min-width:0;visibility:hidden;transition:visibility 0s .32s}
#nw-pictour .pg.on{visibility:visible;transition:none}
#nw-pictour .pic{position:relative;aspect-ratio:16/10;background:#12081e;border:3px solid #5a4a9a;overflow:hidden}
#nw-pictour .pic img{width:100%;height:100%;object-fit:cover;display:block}
#nw-pictour .ring{position:absolute;border:4px solid #ffe04a;outline:3px solid #1a0f2e;box-shadow:0 0 0 999px rgba(8,4,20,.32);animation:trRing 1s steps(2) infinite}
#nw-pictour .hand{position:absolute;font-size:clamp(26px,6vw,44px);line-height:1;transform:translate(-50%,0);animation:trHand .9s steps(4) infinite alternate}
#nw-pictour .big{font-size:clamp(1.35rem,4.6vw,1.9rem);font-weight:900;color:#fff;text-align:center;margin-top:10px;line-height:1.3}
#nw-pictour .sm{font-size:clamp(1rem,3.2vw,1.15rem);color:#d8d4f4;text-align:center;margin-top:2px;min-height:1.6em}
#nw-pictour .nav{display:grid;grid-template-columns:1fr auto 1fr;align-items:end;gap:8px;margin-top:4px}
#nw-pictour .dots{display:flex;gap:clamp(3px,1vw,6px);padding-bottom:8px;align-items:center}
#nw-pictour .dots i{width:clamp(6px,2vw,10px);height:10px;background:#3a3266}#nw-pictour .dots i.on{background:#ffd98a}#nw-pictour .dots i:last-child{background:none;width:auto;height:auto}
#nw-pictour .nx{justify-self:end;display:flex;flex-direction:column;align-items:flex-end}
#nw-pictour .nav button{min-height:46px;padding:8px clamp(8px,2.4vw,20px);font-size:clamp(.95rem,3.4vw,1.1rem);white-space:nowrap}
#nw-pictour .float{color:#ffd98a;font-weight:900;font-size:clamp(.88rem,3vw,.98rem);white-space:nowrap;height:36px;animation:trFloat 1.5s ease-in-out infinite}
#nw-pictour .gift{aspect-ratio:16/10;display:grid;place-items:center;align-content:center;gap:8px;border:3px solid #5a4a9a;background:#1a1040}
#nw-pictour .box{background:none;border:0;cursor:pointer;padding:6px;animation:trShake 1.4s steps(6) infinite}
#nw-pictour .box:focus-visible{outline:4px solid #ffe04a}
#nw-pictour .got{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}
#nw-pictour .got div{padding:10px 18px;font-size:1.3rem;font-weight:900;color:#fff;animation:trPop .35s steps(5) both}#nw-pictour .got div span{display:block;text-align:center;font-size:2rem;height:48px;line-height:48px}#nw-pictour .got canvas{display:inline-block;height:48px;width:auto;image-rendering:pixelated}
@keyframes trRing{50%{border-color:#ff8a3a}}@keyframes trHand{to{margin-top:10px}}@keyframes trFloat{50%{transform:translateY(-6px)}}
@keyframes trShake{0%,60%,100%{transform:none}70%{transform:rotate(-7deg)}80%{transform:rotate(7deg)}90%{transform:rotate(-4deg)}}@keyframes trPop{from{transform:scale(0)}}
@media (prefers-reduced-motion:reduce){#nw-pictour *{animation:none!important;transition:none!important}}`;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

/**
 * @param {{ tour: any, rings: Record<string, number[]>, img: (id: string) => string, got?: boolean, onGift: () => any, onClose?: () => void }} o  got＝禮物已經領過
 */
export function openTour(o) {
  const { pages, gift } = o.tour, last = pages.length; let at = 0, got = !!o.got, busy = false, x0 = null;
  if (!document.getElementById('nw-pictour-css')) { const st = document.createElement('style'); st.id = 'nw-pictour-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'), back = document.activeElement; el.id = 'nw-pictour'; el.className = 'nw-sheet'; el.tabIndex = -1;
  const pic = p => {
    const r = o.rings[p.id]; if (!r) return '';
    const under = r[1] + r[3] < 78;   // 手指放圈圈下面，放不下就改放上面往下指
    return `<div class="ring" style="left:${r[0]}%;top:${r[1]}%;width:${r[2]}%;height:${r[3]}%"></div><div class="hand" style="left:${r[0] + r[2] / 2}%;${under ? `top:${r[1] + r[3] + 1}%` : `bottom:${100 - r[1] + 3}%`}">${under ? '👆' : '👇'}</div>`;
  };
  el.innerHTML = `<div class="px-panel tr" role="dialog" aria-modal="true" aria-label="看圖學新功能"><div class="hd"><span>✨ 看圖學新功能</span><button class="px-btn" data-x aria-label="關掉">✕</button></div>
    <div class="view"><div class="rail">${pages.map(p => `<section class="pg"><div class="pic"><img src="${esc(o.img(p.id))}" alt="${esc(p.big)}" draggable="false">${pic(p)}</div><div class="big">${esc(p.big)}</div><div class="sm">${esc(p.small)}</div></section>`).join('')}
      <section class="pg"><div class="gift" data-gift></div><div class="big" data-gbig aria-live="polite"></div><div class="sm" data-gsm></div></section></div></div>
    <div class="nav"><button class="px-btn" data-prev style="justify-self:start">◀ 上一頁</button><div class="dots" aria-hidden="true">${pages.map(() => '<i></i>').join('')}<i>${boxIconHtml('orange', 32, 'gift')}</i></div>
      <div class="nx"><div class="float" data-float>${boxIconHtml('orange', 32, 'gift')} 往後翻有禮物</div><button class="px-btn gold" data-next>下一頁 ▶</button></div></div></div>`;
  const $ = s => el.querySelector(s), close = () => { el.remove(); if (back && back.isConnected && back.focus) back.focus(); if (o.onClose) o.onClose(); };
  function paintGift() {
    $('[data-gift]').innerHTML = got ? `${boxIconHtml('orange', 136, 'giftopen')}<div class="got">${gift.map((g, i) => `<div class="px-panel in" style="animation-delay:${i * .15}s"><span${g.sprite ? ` data-sprite="${esc(g.sprite)}"` : ''}>${g.ic || ''}</span>${esc(g.text)}</div>`).join('')}</div>` : `<button class="box" data-open aria-label="打開禮物">${boxIconHtml('orange', 204, 'gift')}</button>`;
    mountSprites(PX, $('[data-gift]')); $('[data-gbig]').textContent = got ? '拿到了！' : '點一下禮物箱！'; $('[data-gsm]').textContent = got ? o.tour.after || '快去試試新功能吧。' : '看完了，這是送你的。';
  }
  function go(n) {
    at = Math.max(0, Math.min(last, n)); $('.rail').style.transform = `translateX(${-100 * at}%)`;
    el.querySelectorAll('.pg').forEach((p, i) => p.classList.toggle('on', i === at)); el.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i === at));
    $('[data-prev]').style.visibility = at ? '' : 'hidden'; $('[data-float]').style.visibility = at < last && !got ? '' : 'hidden';
    const nx = $('[data-next]'); nx.textContent = at < last ? '下一頁 ▶' : '去玩囉！'; nx.style.visibility = at === last && !got ? 'hidden' : '';
  }
  async function open() {
    if (got || busy) return; busy = true;
    const okd = await Promise.resolve().then(o.onGift).catch(() => false); busy = false;
    if (okd === false) { $('[data-gsm]').textContent = '沒有拿到，再點一次。'; return; }
    got = true; paintGift(); go(at); $('[data-next]').focus();
  }
  el.addEventListener('click', e => {
    const t = e.target instanceof Element ? e.target : null; if (!t) return;
    if (t.closest('[data-x]')) close(); else if (t.closest('[data-prev]')) go(at - 1); else if (t.closest('[data-open]')) open(); else if (t.closest('[data-next]')) { if (at < last) go(at + 1); else close(); }
  });
  /* 村莊有自己的快捷鍵，翻頁時不能讓人物跟著走；按住方向鍵不連翻，免得一下衝到最後 */
  el.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Tab') { const f = [...el.querySelectorAll('button')].filter(b => b.offsetParent && getComputedStyle(b).visibility !== 'hidden'), i = f.indexOf(document.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); return; } if (e.repeat) { e.preventDefault(); return; } if (e.key === 'ArrowRight') go(at + 1); else if (e.key === 'ArrowLeft') go(at - 1); else if (e.key === 'Escape') close(); });
  $('.view').addEventListener('pointerdown', e => { x0 = e.clientX; });
  $('.view').addEventListener('pointerup', e => { if (x0 !== null && Math.abs(e.clientX - x0) > 50) go(at + (e.clientX < x0 ? 1 : -1)); x0 = null; });
  $('.view').addEventListener('pointercancel', () => { x0 = null; });
  el._esc = close;
  document.body.appendChild(el); paintGift(); go(0); $('[data-next]').focus();
  return { close, go };
}

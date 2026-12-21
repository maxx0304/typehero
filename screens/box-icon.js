/* 箱子圖示（所有出現隨機裝備箱的地方共用：活動進度條、轉輪開箱前、信件卡、教師頁預覽）。
   圖在 art/chest.js（半開、露出箱內東西、品質配色、像素風光暈）；光暈是兩張錯開的像素畫格，用 steps() 輪流顯示＝像素閃爍，
   沒有模糊、漸層或 box-shadow；減少動態效果時只顯示第一張。boxIconHtml(color, size, kind) 回 HTML 字串；kind＝箱內露出什麼（'any'｜'weapon'｜'armor'）。 */
import { grid } from '../art/grid.js';
import { blit } from '../art/core.js';

const CSS = `.bxi{position:relative;display:inline-block;vertical-align:middle;line-height:0}
.bxi img{image-rendering:pixelated;display:block;max-width:100%;height:auto}
.bxi img+img{position:absolute;left:0;top:0;animation:bxBlink 1.2s steps(1) infinite}
@keyframes bxBlink{0%{opacity:1}50%{opacity:0}}
@media (prefers-reduced-motion:reduce){.bxi img+img{display:none}}`;
const urls = {};
function ensureCss() { if (typeof document !== 'undefined' && !document.getElementById('nw-box-css')) { const st = document.createElement('style'); st.id = 'nw-box-css'; st.textContent = CSS; document.head.appendChild(st); } }
const url = (kind, color, f) => { const id = `${kind}-${color}-${f}`; return urls[id] || (urls[id] = blit(grid('chest', id), 1, false).toDataURL()); };

/**
 * @param {string} color  green｜blue｜purple｜orange
 * @param {number} [size]  整張圖（含光暈）的顯示寬度 px；≤40 用小尺寸（原圖 32×30），其他用大尺寸（原圖 68×60），都取整數倍
 * @param {string} [kind]
 * @returns {string}
 */
export function boxIconHtml(color, size = 68, kind = 'any') {
  ensureCss();
  const small = size <= 40, base = small ? 32 : 68, w = base * Math.max(1, Math.round(size / base)), p = small ? 's' : '';   // 整數倍才不會糊掉；小尺寸是另外畫的，不是縮放
  return `<span class="bxi" data-boxic="${kind}-${color}" style="width:${w}px"><img src="${url(kind, color, p + 0)}" width="${w}" alt=""><img src="${url(kind, color, p + 1)}" width="${w}" alt=""></span>`;
}

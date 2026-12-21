/* 強化 +N 數字的顏色與特效（老師 2026-12-21）：只作用在「+N」這幾個字，不是整件裝備的光暈。
   三階用同一套動畫（柔光呼吸＋微微放大），只是越高越明顯：+1～+4 沒有特效；+5～+6 金色、柔光；+7～+9 青藍、光更大更快；+10 紅橘、最大最快。
   強度用 CSS 變數控制（--pl-c 顏色、--pl-r 光暈半徑、--pl-a 週期、--pl-s 放大倍率）。背包、鐵匠鋪、人物卡、教師頁共用這一支，不要各畫各的。
   只用 CSS 動畫（手機順）；「減少動態效果」時關掉動畫、留靜態光暈。深色字外框讓淡底、深底都讀得到。 */
import { gearDef } from '../core/gear/items.js';

/** 0＝+1～+4（一般）、1＝+5～+6、2＝+7～+9、3＝+10 */
export const plusTier = p => (p >= 10 ? 3 : p >= 7 ? 2 : p >= 5 ? 1 : 0);
export const PLUS_TIERS = [
  { c: '', r: 0, a: 0, s: 1 },
  { c: '#ffd24a', r: 4, a: 2.4, s: 1.04 },   // +5：金
  { c: '#4de3ff', r: 8, a: 1.5, s: 1.08 },   // +7：青藍
  { c: '#ff4d4d', r: 13, a: .8, s: 1.14 }    // +10：紅橘
];
export const plusCss = () => `
.pl{display:inline-block;font-weight:900;font-style:normal}
${PLUS_TIERS.slice(1).map((t, i) => `.pl-t${i + 1}{--pl-c:${t.c};--pl-r:${t.r}px;--pl-a:${t.a}s;--pl-s:${t.s};color:${t.c};-webkit-text-stroke:.14em rgba(10,7,20,.6);paint-order:stroke fill;text-shadow:0 0 calc(var(--pl-r)*.5) var(--pl-c);animation:plGlow var(--pl-a) ease-in-out infinite}`).join('\n')}
.pl-t3{color:#ff7a3c;text-shadow:0 0 calc(var(--pl-r)*.5) #ff4d4d}
@keyframes plGlow{0%,100%{transform:scale(1);text-shadow:0 0 calc(var(--pl-r)*.4) var(--pl-c)}50%{transform:scale(var(--pl-s));text-shadow:0 0 var(--pl-r) var(--pl-c),0 0 calc(var(--pl-r)*2) var(--pl-c)}}
@media (prefers-reduced-motion:reduce){.pl{animation:none!important}}`;
/** 只注入一次（沒有 document 的 node 直接略過） */
export function ensurePlusCss() {
  if (typeof document === 'undefined' || document.getElementById('nw-plus-css')) return;
  const st = document.createElement('style'); st.id = 'nw-plus-css'; st.textContent = plusCss(); document.head.appendChild(st);
}
/** +N 的 HTML（p 是 0 回空字串）。到處共用這一個 */
export function plusHtml(p) {
  p = p | 0; if (p <= 0) return '';
  ensurePlusCss();
  return `<span class="pl pl-t${plusTier(p)}" data-pl-tier="${plusTier(p)}">+${p}</span>`;
}
/** 「名字 +N」的 HTML（名字先 esc） */
export function itemNameHtml(it, esc = s => s) {
  const d = gearDef(it.k);
  return esc(d ? d.name : '？？？') + (it.p ? ' ' + plusHtml(it.p) : '');
}

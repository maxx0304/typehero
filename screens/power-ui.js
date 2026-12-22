/* 戰力的畫法（全遊戲同一個）：金色數字＋升降箭頭。紅＝變強（▲）、綠＝變弱（▼），持平不畫（老師 2026-12-22）。
   數字從 core/gear/power-view.js 來（powerLine／arrowOf），這裡只管字與顏色。用行內樣式，任何畫面直接插得進去。 */
export const PW_UP = '#ff6b5e', PW_DN = '#6fcf6f', PW_GOLD = '#ffd24a';
/** 升降箭頭。 @param {''|'up'|'down'} arrow @param {string} text 例：▲＋12 @param {number} [px] */
export const arrowHtml = (arrow, text, px = 14) => arrow ? `<b data-pw-arrow="${arrow}" style="color:${arrow === 'up' ? PW_UP : PW_DN};font-size:${px}px;white-space:nowrap">${text}</b>` : '';
/** 金色戰力數字。 @param {number|string} n @param {number} [px] */
export const powerNumHtml = (n, px = 14) => `<b data-pw-num style="color:${PW_GOLD};font-size:${px}px;text-shadow:1px 1px 0 #000;white-space:nowrap">${n}</b>`;
/** 「戰力 N ▲＋D」一整段。 @param {number} n @param {''|'up'|'down'} arrow @param {string} text @param {number} [px] */
export const powerSpanHtml = (n, arrow, text, px = 14) => `戰力 ${powerNumHtml(n, px)} ${arrowHtml(arrow, text, Math.round(px * .8))}`;

/* 商店稱號的小圖（16×16，一個詞一張，要一眼分得出來）。獨立一檔：只有新版商店用。 */
import { mk, put, rect, disc, ell, poly, line, outline, blit, OL } from './core.js';

const ICONS = {
  /* 悠閒：一杯冒熱氣的茶 */
  shop_calm: s => { rect(s, 3, 7, 8, 7, '#7ec8a8'); rect(s, 3, 7, 8, 2, '#c8f0dc'); rect(s, 11, 8, 3, 1, '#7ec8a8'); rect(s, 13, 9, 1, 3, '#7ec8a8'); rect(s, 11, 12, 3, 1, '#7ec8a8'); [[5, 5], [6, 4], [5, 3], [6, 2], [9, 5], [10, 4], [9, 3]].forEach(([x, y]) => put(s, x, y, '#f4f4ff')); },
  /* 元氣：閃電 */
  shop_vigor: s => { poly(s, [[9, 1], [3, 9], [7, 9], [6, 14], [12, 6], [8, 6]], '#ffd24a'); line(s, 8, 3, 5, 7, '#fff2a8'); },
  shop_cat: s => { poly(s, [[2, 2], [6, 6], [2, 8]], '#e8904c'); poly(s, [[13, 2], [9, 6], [13, 8]], '#e8904c'); ell(s, 8, 9, 6, 5, '#e8904c'); [[5, 8], [10, 8]].forEach(([x, y]) => rect(s, x, y, 1, 2, OL)); rect(s, 7, 11, 2, 1, '#ff9ab0'); },
  shop_dog: s => { ell(s, 8, 8, 5, 6, '#d8b888'); ell(s, 2, 7, 1, 4, '#8a5a34'); ell(s, 13, 7, 1, 4, '#8a5a34'); [[5, 7], [10, 7]].forEach(([x, y]) => rect(s, x, y, 1, 2, OL)); rect(s, 7, 10, 2, 2, OL); rect(s, 7, 13, 2, 1, '#ff7a8a'); },
  /* 星空：深藍圓裡一大一小兩顆星 */
  shop_star: s => { disc(s, 7, 7, 7, '#2a3a8a'); poly(s, [[7, 3], [9, 7], [7, 11], [5, 7]], '#ffe88a'); line(s, 3, 7, 11, 7, '#ffe88a'); put(s, 11, 3, '#ffffff'); put(s, 3, 11, '#ffffff'); put(s, 11, 11, '#c8d8ff'); },
  shop_rainbow: s => { const C = ['#e8504c', '#f0a040', '#f8e050', '#60c060', '#4a90e8', '#9a6ae0']; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) { const d = Math.floor(Math.hypot(x - 7.5, y - 12) - 2); if (y <= 12 && d >= 0 && d < 6) put(s, x, y, C[5 - d]); } }
};
export function titleIcon(id, scale) {
  const s = mk(16, 16); (ICONS[id] || ICONS.shop_star)(s);
  return blit(outline(s, OL), scale, false);
}

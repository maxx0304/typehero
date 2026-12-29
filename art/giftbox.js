/* 禮物箱（圖片導覽最後一頁等「送你的小禮物」用）。跟裝備箱（art/chest.js）同一套規範：3/4 斜視、左上光源、黑外框、3～4 階明暗、腳下像素陰影。
   為什麼另外畫：裝備箱露出武器防具，學生會以為打開是裝備。這個是蓋著的紅盒子＋金緞帶，看不到裡面；掀開（open）時裡面只有光。 */
import { mk, put, rect, line, poly, outline, OL, lt, dk } from './core.js';

const RED = '#c8323c', GOLD = '#e8b64c', GLOW = '#ffe9a8';
const R = [lt(RED, .4), lt(RED, .15), RED, dk(RED, .28), dk(RED, .5)], G = [lt(GOLD, .6), lt(GOLD, .22), GOLD, dk(GOLD, .28), dk(GOLD, .5)];

/** 正面＋右側面的一節盒子：正面左上角 (x,y)、寬 w 高 h，側面往右上退 dep 格 */
function block(s, x, y, w, h, dep, rise) {
  rect(s, x, y, w, h, R[2]); rect(s, x, y, w, 1, R[0]); rect(s, x, y, 1, h, R[1]); rect(s, x, y + h - 2, w, 2, R[3]);
  for (let i = 0; i < dep; i++) { const d = Math.round((i + 1) * rise / dep); for (let j = 0; j < h; j++) put(s, x + w + i, y + j - d, j >= h - 2 ? R[4] : R[3]); }
}
/** 緞帶直條：正面一條、側面一條 */
function band(s, x, y, w, h, dep, rise) {
  const cx = x + Math.floor(w / 2) - 3; rect(s, cx, y, 6, h, G[2]); rect(s, cx, y, 2, h, G[1]); rect(s, cx + 5, y, 1, h, G[3]);
  const a = Math.floor(dep / 2) - 1; for (let i = a; i < a + 3; i++) { const d = Math.round((i + 1) * rise / dep); for (let j = 0; j < h; j++) put(s, x + w + i, y + j - d, i === a ? G[3] : G[4]); }
}
/** 蓋子（含頂面、緞帶、蝴蝶結）；y＝蓋子正面上緣 */
function lid(s, y) {
  poly(s, [[3, y], [38, y], [50, y - 7], [15, y - 7]], R[1]); line(s, 15, y - 7, 50, y - 7, R[0]);
  poly(s, [[18, y], [23, y], [35, y - 7], [30, y - 7]], G[1]); line(s, 18, y, 30, y - 7, G[0]);
  poly(s, [[9, y - 3], [44, y - 3], [46, y - 5], [12, y - 5]], G[2]); line(s, 12, y - 5, 46, y - 5, G[0]);
  block(s, 3, y, 36, 7, 12, 7); band(s, 3, y, 36, 7, 12, 7);
  const b = mk(s.w, s.h), k = y - 5;   // 蝴蝶結：兩個有洞的圈＋中間的結＋兩條尾巴
  poly(b, [[26, k], [18, k - 10], [11, k - 9], [11, k - 2], [17, k + 1]], G[2]); poly(b, [[28, k], [36, k - 10], [43, k - 9], [43, k - 2], [37, k + 1]], G[2]);
  line(b, 12, k - 9, 18, k - 10, G[0]); line(b, 19, k - 9, 24, k - 3, G[0]); line(b, 36, k - 10, 42, k - 9, G[1]); line(b, 12, k - 8, 12, k - 3, G[1]);
  rect(b, 12, k - 1, 6, 2, G[3]); rect(b, 37, k - 1, 6, 2, G[3]); line(b, 42, k - 8, 42, k - 2, G[3]);
  poly(b, [[22, k - 2], [17, k - 7], [14, k - 6], [15, k - 3]], G[4]); poly(b, [[32, k - 2], [37, k - 7], [40, k - 6], [39, k - 3]], G[4]);
  poly(b, [[24, k + 1], [17, k + 6], [21, k + 7], [27, k + 2]], G[2]); poly(b, [[30, k + 1], [35, k + 5], [31, k + 6], [27, k + 2]], G[3]);
  rect(b, 24, k - 4, 6, 6, G[1]); rect(b, 24, k - 4, 5, 1, G[0]); rect(b, 24, k - 4, 1, 5, G[0]); rect(b, 29, k - 3, 1, 5, G[3]); rect(b, 25, k + 1, 5, 1, G[3]);
  outline(b, OL); b.d.forEach((v, i) => { if (v) s.d[i] = v; });
}
function star(s, x, y, r) { put(s, x, y, '#ffffff'); for (let i = 1; i <= r; i++) for (const [a, b] of [[i, 0], [-i, 0], [0, i], [0, -i]]) put(s, x + a, y + b, GLOW); }

/** 大圖 56×48（跟裝備箱同尺寸，光暈共用）；open＝蓋子飛起來、裡面透出光 */
export function giftBig(open) {
  const s = mk(56, 48);
  block(s, 5, 25, 32, 20, 11, 6); band(s, 5, 25, 32, 20, 11, 6);
  if (!open) { rect(s, 5, 25, 32, 2, R[4]); lid(s, 19); }
  else {
    poly(s, [[5, 25], [36, 25], [47, 19], [16, 19]], GLOW); poly(s, [[9, 24], [34, 24], [43, 20], [18, 20]], '#ffffff');
    line(s, 5, 25, 36, 25, R[0]); line(s, 5, 25, 16, 19, R[1]); line(s, 16, 19, 47, 19, R[3]); line(s, 36, 25, 47, 19, R[1]);
  }
  const o = mk(56, 48); o.d = s.d.slice(); outline(o, OL); s.d = o.d;
  if (open) { star(s, 27, 8, 4); star(s, 12, 11, 2); star(s, 44, 10, 3); for (const [x, y] of [[20, 14], [34, 13], [38, 4], [18, 4], [27, 15]]) rect(s, x, y, 2, 2, G[1]); }
  else { star(s, 52, 24, 2); star(s, 4, 8, 3); }
  rect(s, 7, 46, 38, 1, '#0e0a06'); for (let x = 10; x < 43; x += 2) put(s, x, 47, '#0e0a06');
  return s;
}
/** 小圖 26×24：另外畫，不是縮小大圖（按鈕上方的小標籤用） */
export function giftSmall() {
  const s = mk(26, 24);
  rect(s, 3, 13, 14, 8, R[2]); rect(s, 3, 13, 1, 8, R[1]); rect(s, 3, 19, 14, 2, R[3]);
  for (let i = 0; i < 5; i++) { const d = Math.round((i + 1) * 3 / 5); rect(s, 17 + i, 13 - d, 1, 8, R[3]); }
  poly(s, [[2, 9], [17, 9], [23, 6], [8, 6]], R[1]); rect(s, 2, 9, 16, 4, R[2]); rect(s, 2, 9, 16, 1, R[0]); rect(s, 2, 12, 16, 1, R[4]);
  for (let i = 0; i < 5; i++) { const d = Math.round((i + 1) * 3 / 5); rect(s, 18 + i, 9 - d, 1, 4, R[3]); }
  rect(s, 8, 9, 3, 12, G[2]); rect(s, 8, 9, 1, 12, G[1]); poly(s, [[8, 9], [10, 9], [16, 6], [14, 6]], G[1]);
  const b = mk(26, 24); poly(b, [[12, 6], [8, 2], [5, 3], [6, 6]], G[2]); poly(b, [[13, 6], [17, 2], [20, 3], [19, 6]], G[2]); line(b, 6, 2, 8, 2, G[0]); line(b, 17, 2, 19, 2, G[0]); put(b, 8, 4, G[4]); put(b, 9, 5, G[4]); put(b, 17, 4, G[4]); put(b, 16, 5, G[4]); rect(b, 11, 4, 4, 4, G[1]); rect(b, 11, 4, 3, 1, G[0]);
  outline(b, OL); b.d.forEach((v, i) => { if (v) s.d[i] = v; }); outline(s, OL);
  rect(s, 4, 22, 17, 1, '#0e0a06');
  return s;
}

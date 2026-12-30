/* 為什麼有這個檔：珊瑚海岸的魔物與裝備圖示登記。art/grid.js 載入它，名字對得上 GRIDS 就畫得出來，不用改呼叫端。
   這裡只接現成的圖、不畫新圖（圖在 art/hd/）。 */
import { mk, put } from './core.js';
import { M } from './monsters.js';
import { W } from './weapons.js';
import { crab } from './hd/mon/crab.js';
import { mudskipper } from './hd/mon/mudskipper.js';
import { gull } from './hd/mon/gull.js';
import { turtle } from './hd/mon/turtle.js';
import { mantis } from './hd/mon/mantis.js';
import { GEAR_COAST } from './hd/gear-coast.js';
import { GR } from './icons.js';
import { COAST_WEAPONS } from '../data/coast.js';

/* HD 圖的格子是舊魔物（40×32）的兩倍細：放在 80×64、靠下置中，標 px＝.5 讓 blit 用一半倍率，畫面上佔的大小跟舊魔物一樣 */
const hd = ({ pal, rows }) => () => {
  const s = Object.assign(mk(80, 64), { px: .5 }), ox = (80 - rows[0].length) >> 1, oy = 64 - rows.length;
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (pal[c]) put(s, ox + x, oy + y, pal[c]); }));
  return s;
};
Object.entries({ crab, mudskipper, gull, turtle, mantis }).forEach(([k, v]) => { M[k] = hd(v); });

/* 裝備圖示的格子比舊圖細（舊：防具 16、武器 28）：放進正方形，px 讓 blit 用較小倍率，畫面上跟舊圖差不多大。倍率取整數，像素才不會糊 */
const icon = ({ pal, rows }, px) => () => {
  const n = Math.max(rows.length, rows[0].length), s = Object.assign(mk(n, n), { px }), ox = (n - rows[0].length) >> 1, oy = (n - rows.length) >> 1;
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (pal[c]) put(s, ox + x, oy + y, pal[c]); }));
  return s;
};
Object.entries(GEAR_COAST).forEach(([k, v]) => { if (k in COAST_WEAPONS) W[k] = icon(v, .8); else GR[k] = icon(v, .5); });

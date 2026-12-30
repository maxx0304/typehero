/* 為什麼有這個檔：珊瑚海岸先把圖接上（裝備圖在美術分支、素材圖與背景還沒畫）。art/grid.js 載入它，名字對得上 GRIDS 就畫得出來，不用改呼叫端。
   這裡只接現成的圖、不畫新圖；美術併進來後，把對應的借用行拿掉。 */
import { mk, put } from './core.js';
import { M } from './monsters.js';
import { W } from './weapons.js';
import { crab } from './hd/mon/crab.js';
import { mudskipper } from './hd/mon/mudskipper.js';
import { gull } from './hd/mon/gull.js';
import { turtle } from './hd/mon/turtle.js';
import { mantis } from './hd/mon/mantis.js';

/* HD 圖的格子是舊魔物（40×32）的兩倍細：放在 80×64、靠下置中，標 px＝.5 讓 blit 用一半倍率，畫面上佔的大小跟舊魔物一樣 */
const hd = ({ pal, rows }) => () => {
  const s = Object.assign(mk(80, 64), { px: .5 }), ox = (80 - rows[0].length) >> 1, oy = 64 - rows.length;
  rows.forEach((r, y) => [...r].forEach((c, x) => { if (pal[c]) put(s, ox + x, oy + y, pal[c]); }));
  return s;
};
Object.entries({ crab, mudskipper, gull, turtle, mantis }).forEach(([k, v]) => { M[k] = hd(v); });

/* 海岸武器借同類型的基本圖（沒有圖會直接報錯）。素材的暫代圖在 art/mats-extra.js */
Object.assign(W, { tide_bow: W.bow, tide_dagger: W.dagger, tide_crossbow: W.crossbow });

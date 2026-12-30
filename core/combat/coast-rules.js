/* 為什麼有這個檔：戰鬥畫面要套海岸的菁英上限；放新檔是因為 Pages 快取下，舊檔新增 export 又被 import 會讓整頁載入失敗（R6）。 */
import { COAST_ELITE_AM_MAX, COAST_MONS } from '../../data/coast.js';

/** 菁英招式倍率：海岸最多 COAST_ELITE_AM_MAX，其他照舊 */
export const eliteAmCap = (mk, am) => (COAST_MONS.includes(mk) ? Math.min(am, COAST_ELITE_AM_MAX) : am);

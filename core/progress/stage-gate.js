/* 為什麼有這個檔：區域與魔物平常用寫死的 wip 藏內容，但珊瑚海岸要跟段 '3b' 一起開關（測試用 __NW_STAGES__、測試版帳號可以中途切）。
   data/ 不能問旗標，所以在這裡把海岸那幾筆的 wip 換成 getter：'3b' 沒開＝原本的 wip，開了＝沒有 wip。
   用 import 就生效；core/combat/monsters.js 與三個入口（學生、教師、圖鑑）都載入。沒載到時資料本身寫的是沒開放，不會外洩。 */
import { stageOpen } from '../util/flags.js';
import { REGIONS } from '../../data/regions.js';
import { MONSTERS } from '../../data/monsters.js';
import { LOOT_GEAR } from '../../data/gear-loot.js';
import { COAST_GEAR, COAST_MONS, COAST_STAGE } from '../../data/coast.js';

const gate = (obj, closed) => Object.defineProperty(obj, 'wip', { get: () => (stageOpen(COAST_STAGE) ? undefined : closed), enumerable: true, configurable: true });
gate(REGIONS.coast, COAST_STAGE);
COAST_MONS.forEach(k => gate(MONSTERS[k], true));
Object.keys(COAST_GEAR).forEach(k => gate(LOOT_GEAR[k], true));

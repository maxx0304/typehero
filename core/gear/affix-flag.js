/* 詞條系統與新防禦公式的旗標（老師 2026-12-22：預設全開）。放獨立小檔，items.js／stats.js／loot.js／normalize.js 都要讀，避免循環引用。
   測試與舊行為對照：localhost 設 window.__NW_AFFIX__ = false。 */
import { AFFIX_ON, flag } from '../../config/flags.js';
export const affixOn = () => flag('__NW_AFFIX__', AFFIX_ON);

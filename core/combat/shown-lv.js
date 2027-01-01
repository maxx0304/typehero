/* 畫面上寫的魔物等級要跟戰鬥一樣：困難節奏 +10 只在單人、非菁英時套用（tempo.js 的 hardActive），
   所以不能直接 +10。存檔、房間文件、紀錄與加入門檻仍用基準等級，只有「畫出來」用這裡。 */
import { hardActive, monLv } from './tempo.js';
import { hardTempoOn } from '../util/flags.js';

/** @param {{ rk: string, star: number, lv: number, elite?: boolean }} q @param {string} [diff] @param {boolean} [party] @returns {number} */
export const shownLv = (q, diff, party = false) => (hardActive(diff, hardTempoOn(), !!q.elite, party, q.rk) ? monLv(q.rk, q.star, 'hard', true) : q.lv);

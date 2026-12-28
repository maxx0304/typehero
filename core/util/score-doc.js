/* 為什麼有這個檔：成績文件（mg_scores）是學生端寫的，最外層欄位型別不保證。登入、結算合併歷史成績前先過這裡，
   一個壞欄位只讓那一欄當作沒有，不會讓人登不進去。正常文件回傳原物件。 */
import { plain } from './plain.js';

const NUMS = ['bestDamage', 'damage', 'bestWpm', 'wpm', 'bestKills', 'kills', 'bestAcc', 'lastAcc', 'accuracy', 'bestLevel', 'lastLevel', 'bestScore', 'bestScoreWpm', 'bestScoreAcc', 'scoreVer',
  'bestCombo', 'maxCombo', 'growthPts', 'growthTotal', 'talentCount', 'bestZone', 'totalKills', 'plays', 'balanceVer', 'punctStage', 'nwTitleN'];
const TEXTS = ['name', 'nwTitle'];
const TIMES = ['lastPlayedAt', 'timestamp'];

/**
 * @param {any} data
 * @returns {any}
 */
export function scoreDoc(data) {
  const d = plain(data) || {}, fix = [];
  for (const k of NUMS) if (k in d && !(typeof d[k] === 'number' && Number.isFinite(d[k]))) fix.push([k, (typeof d[k] === 'string' && Number(d[k])) || 0]);
  for (const k of TEXTS) if (k in d && typeof d[k] !== 'string') fix.push([k, typeof d[k] === 'number' ? String(d[k]) : '']);
  for (const k of TIMES) if (d[k] && d[k].toDate !== undefined && typeof d[k].toDate !== 'function') fix.push([k, null]);
  return fix.length ? Object.assign({}, d, Object.fromEntries(fix)) : d;
}

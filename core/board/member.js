/* 為什麼有這個檔：組隊房間的隊員文件是別的同學寫的。讀進來先整理成固定型別，等待室、戰鬥中的名條與隊友動作、結算面板就不用各自防。
   正常的欄位原樣保留。 */
import { plain } from '../util/plain.js';

const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const num = v => (typeof v === 'number' && Number.isFinite(v)) ? v : (typeof v === 'string' && Number(v)) || 0;
const NUMS = ['t', 'j', 'hp', 'max', 'dmg', 'downs', 'acc', 'ok', 'tn', 'rv'];

/**
 * @param {string} id 隊員文件代號
 * @param {any} data
 * @returns {any}
 */
export function cleanMember(id, data) {
  const m = Object.assign({}, plain(data), { id });
  m.name = typeof m.name === 'string' && m.name.trim() ? m.name : '獵人';
  for (const k of ['title', 'wk', 'over']) if (k in m && typeof m[k] !== 'string') m[k] = '';
  for (const k of NUMS) if (k in m) m[k] = num(m[k]);
  for (const k of ['chibi', 'act', 'emo', 'sh']) if (k in m && !isObj(m[k])) m[k] = null;
  /* 表情是固定清單的編號，不在清單裡的不顯示 */
  if (m.emo) m.emo = { k: Number.isInteger(m.emo.k) ? m.emo.k : -1, n: num(m.emo.n) };
  if (m.act) m.act = { k: typeof m.act.k === 'string' ? m.act.k : '', n: num(m.act.n) };
  return m;
}

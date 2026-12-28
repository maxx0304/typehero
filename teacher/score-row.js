/* 為什麼有這個檔：教師頁學生列表的一列怎麼整理。一位同學的資料整理失敗時用 badRow 頂上，其他人照常。
   獨立成檔是因為 data.js 有行數上限。 */
import { toMs, normalizeNw, curWeapon, weaponInfo, gearPower } from './nw.js';
import { idParts } from './ids.js';

const text = v => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '');
export function scoreRow(id, x) {
  const p = idParts(id), played = !!(x.nw && typeof x.nw === 'object');
  const nw = played ? normalizeNw(x.nw) : null;
  const last = Math.max(toMs(x.lastPlayedAt), played ? (+x.nw.savedAt || 0) : 0);
  const w = nw ? weaponInfo(curWeapon(nw)) : null;
  return {
    id, className: text(x.className) || p.className, seat: +(x.seat !== undefined && x.seat !== '' ? x.seat : p.seat) || 0, name: text(x.name),
    played, nw, raw: x,
    nick: played ? text(x.name) : '', hr: nw ? nw.hr : 0, coins: nw ? nw.coins : 0, weapon: w ? w.name : '',
    power: nw ? gearPower(nw) : 0, hunts: nw ? (nw.hunts || 0) : 0, wins: nw ? nw.stat.wins : 0, fails: nw ? nw.stat.fails : 0,
    sent: nw ? (nw.bugsSent || 0) : 0, last, nwCls: text(x.nwCls)
  };
}
/* 整理不出來的那一位：班級座號用文件代號，其餘當作沒有資料 */
export function badRow(d) {
  const id = d.id, p = idParts(id);
  let name = '';
  try { name = text((d.data() || {}).name); } catch (e) { /* 連名字都讀不出來就留空 */ }
  return { id, className: p.className, seat: p.seat, name, played: false, bad: true, nw: null, raw: {}, nick: '', hr: 0, coins: 0, weapon: '', power: 0, hunts: 0, wins: 0, fails: 0, sent: 0, last: 0, nwCls: '' };
}

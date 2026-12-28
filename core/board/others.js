/* 為什麼有這個檔：房間（mg_rooms）與投票（mg_config/nw_vote）是別的同學寫的，型別不保證。
   讀進來的地方先過這裡，畫面就不用每一處各自防；一筆壞資料只丟掉那一筆。合法資料原樣通過。 */
import { MONSTERS } from '../../data/monsters.js';
import { REGIONS } from '../../data/regions.js';
import { eliteName } from '../combat/elite.js';
import { plain } from '../util/plain.js';

const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
const own = (t, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(t, k);
const str = v => (typeof v === 'string' ? v : '');
const toNum = v => (typeof v === 'number' || (typeof v === 'string' && v.trim()) ? Number(v) : NaN);
const clamp = (v, lo, hi, def) => { const x = toNum(v); return Number.isFinite(x) ? Math.max(lo, Math.min(hi, x)) : def; };
const int = (v, lo, hi, def) => Math.floor(clamp(v, lo, hi, def));

/**
 * 房間文件。魔物或地區查不到回 null（畫面跳過那一間）。
 * @param {any} r
 * @returns {any}
 */
export function cleanRoom(r) {
  r = plain(r);
  if (!isObj(r) || !own(MONSTERS, r.mk) || !own(REGIONS, r.rk)) return null;
  /* 房間代號與「是不是我的房」由讀的人照文件代號決定，內容自帶的 id、me 不帶出去 */
  const { id, me, ...rest } = r;
  const o = Object.assign(rest, {
    host: str(r.host), cls: str(r.cls), title: str(r.title), state: str(r.state),
    star: int(r.star, 1, 5, 1), lv: int(r.lv, 1, 999, 1), tn: int(r.tn, 0, 3, 0), t: clamp(r.t, 0, Number.MAX_SAFE_INTEGER, 0),
    n: int(r.n || (Array.isArray(r.members) ? r.members.length : 0) || 1, 1, 4, 1)
  });
  /* 菁英的數值會帶進隊友的戰鬥：範圍同 normalizeElite，名字用本機的表 */
  if (r.elite) o.elite = isObj(r.elite) ? { hm: clamp(r.elite.hm, 1, 3, 1), am: clamp(r.elite.am, 1, 4, 1), s: int(r.elite.s, 0, 6, 0), name: eliteName(r.mk) } : null;
  return o;
}

/**
 * 投票文件
 * @param {any} d
 * @returns {{ noms: any[], v: Record<string, any>, hidden: any[] }}
 */
export function cleanVote(d) {
  d = isObj(d) ? plain(d) : {};
  const noms = (Array.isArray(d.noms) ? d.noms : []).filter(n => isObj(n) && typeof n.id === 'string' && typeof n.cat === 'string' && typeof n.text === 'string'
    && ['cls', 'seat', 'name'].every(k => !isObj(n[k])));
  const v = Object.fromEntries(Object.entries(isObj(d.v) ? d.v : {}).filter(([, x]) => isObj(x)));
  return { noms, v, hidden: Array.isArray(d.hidden) ? d.hidden : [] };
}

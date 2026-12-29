/* 強化 +1～+10（docs/SPEC-ENHANCE-10.md）：成功率、失敗後果、保護石、一天高段上限。
   從 forge.js 拆出來（forge.js 有行數上限）；forge.js 把 upCost／upCheck／doUpgrade 原名再出口，舊 import 路徑不變。
   +1～+5 一定成功（UP_TABLE 前 5 列 r＝1）；旗標 ENH.on 關著時 upMax()＝5，行為與 batch-4 完全一樣。 */
import { COLOR_MUL } from '../../data/gear.js';
import { ENH, UP_TABLE, upMax } from '../../data/enhance.js';
import { COLOR_NAME } from '../../data/mats.js';
import { twDay } from '../util/time.js'; import { isNewer } from '../util/period.js';
import { colorRank, gearItem } from './items.js';
import { pickAny } from './materials.js';
import { upMaterial } from './up-mat.js';
import { ustFill } from './ust.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */
/** @typedef {import('../save/types.js').GearItem} GearItem */

/**
 * 這件下一級要花什麼。到頂回 null。+1～+5（一定成功的列）只回 { coins, mats }（跟 batch-4 一樣，golden 不動）；有機會不成功的列另外帶 r、drop、hi、mc。
 * @param {{ p: number, c: string }} it
 * @returns {{ coins: number, mats: number, r?: number, drop?: number, hi?: number, mc?: string }|null}
 */
export function upCost(it) {
  if (it.p >= upMax() || !UP_TABLE[it.p]) return null;
  const row = UP_TABLE[it.p];
  const base = { coins: row.coins * (COLOR_MUL[it.c] || 1), mats: row.mats };
  return row.r < 1 ? Object.assign(base, { r: row.r, drop: row.drop || 0, hi: row.hi || 0, mc: row.mc || '' }) : base;
}
/** 這個人今天已經衝了幾次高段（+8～+10） */
export const hiUsed = (nw, now = Date.now()) => { const f = nw.forge || {}; return isNewer(twDay(now), f.hd) ? 0 : (f.hn | 0); };
/** 保護石幾顆 */
export const stoneOf = nw => (nw.items && nw.items[ENH.stone] | 0) || 0;

/**
 * @param {NwSave} nw
 * @param {string} id
 * @param {any} [prefer]
 * @param {number} [now]
 * @returns {any}
 */
export function upCheck(nw, id, prefer, now = Date.now()) {
  const it = gearItem(nw, id), out = { ok: false, why: '', lack: [], use: {}, coins: 0, it, cost: null };
  if (!it) { out.why = '找不到這件裝備'; return out; }
  out.cost = upCost(it);   // +1～+5：{ coins, mats }（out 跟 batch-4 一模一樣）；有機會不成功的級，下面才多 stoneHave／hiLeft／limit
  if (!out.cost) { out.why = ENH.on ? '已經強化到最高 +10 了' : '現在最高強化到 +5，+6 以上之後開放'; return out; }
  out.coins = out.cost.coins;
  if (out.cost.r < 1) Object.assign(out, { stoneHave: stoneOf(nw), hiLeft: Math.max(0, ENH.hiDay - hiUsed(nw, now)), limit: false });
  if (nw.coins < out.coins) out.lack.push({ what: '字元', need: out.coins, have: nw.coins, short: out.coins - nw.coins });
  /* 材料顏色：藍色裝備 +6 起收綠色以上（mc）；其他照裝備顏色 */
  const mc = out.cost.mc || (colorRank(it.c) > colorRank('blue') ? 'blue' : ''), ec = mc && colorRank(it.c) > colorRank(mc) ? mc : it.c, mit = ec === it.c ? it : { ...it, c: ec };   // +6 起綠色以上（row.mc）；紫橙金沒有自己的材料（最高是藍），+1～+5 也封頂在藍，免得紫橙 +0 卡死
  /** @type {any} */
  const mon = upMaterial(nw, mit, out.cost.mats), pk = mon || pickAny(nw, ec, out.cost.mats, { prefer });   // 旗標 __NW_LOOT__ 開了：那隻魔物的材料；不夠的用強化石補（core/gear/ust.js）
  const u = out.ust = ustFill(nw, mit, pk, out.cost.mats, !!mon), got = Math.min(out.cost.mats, pk.have) + u.n; if (got >= out.cost.mats) Object.assign(out.use, pk.ok ? pk.use : Object.assign({}, pk.use, u.use)); out.any = pk;
  if (got < out.cost.mats) out.lack.push({ what: pk.label || `${COLOR_NAME[ec]}色以上的材料`, need: out.cost.mats, have: got, short: out.cost.mats - got });
  out.ok = !out.lack.length;
  if (!out.ok) out.why = '材料或字元還不夠';
  if (out.cost.hi && out.hiLeft <= 0) { out.ok = false; out.limit = true; out.why = '今天的高段強化用完了，明天再來'; }
  return out;
}
/**
 * 強化一次。先扣字元與材料、再擲；呼叫的人負責存檔（擲完立刻 saveNow，重整不能重擲）。
 * out：'ok' 成功、'same' 沒成功但等級不變、'drop' 掉一級、'saved' 要掉級但保護石碎掉擋住。
 * @param {NwSave} nw
 * @param {string} id
 * @param {any} [prefer]
 * @param {{ useStone?: boolean, rnd?: () => number, now?: number }} [o]
 * @returns {{ it: GearItem, out: 'ok'|'same'|'drop'|'saved', from: number }|null}
 */
export function doUpgradeX(nw, id, prefer, { useStone = true, rnd = Math.random, now = Date.now() } = {}) {
  const ck = upCheck(nw, id, prefer, now);
  if (!ck.ok) return null;
  const it = ck.it, c = Object.assign({ r: 1, drop: 0, hi: 0 }, ck.cost), f = nw.forge, from = it.p;
  nw.coins -= ck.coins;
  for (const [m, n] of Object.entries(ck.use)) { nw.mats[m] -= n; if (nw.mats[m] <= 0) delete nw.mats[m]; }
  if (c.hi) { const d = twDay(now); if (isNewer(d, f.hd)) { f.hd = d; f.hn = 0; } f.hn = (f.hn | 0) + 1; }
  if (c.r < 1) f.tries = (f.tries | 0) + 1;
  /** @type {'ok'|'same'|'drop'|'saved'} */
  let out = 'same';
  if (c.r >= 1 || rnd() < c.r) { out = 'ok'; it.p++; f.ups = (f.ups || 0) + 1; f.top = Math.max(f.top || 0, it.p); }
  else {
    f.fails = (f.fails | 0) + 1;
    if (c.drop > 0 && rnd() < c.drop) {
      if (useStone && stoneOf(nw) > 0) { nw.items[ENH.stone]--; f.saved = (f.saved | 0) + 1; out = 'saved'; }
      else { it.p--; f.drops = (f.drops | 0) + 1; out = 'drop'; }
    }
  }
  return { it, out, from };
}
/**
 * 舊介面（回強化後的那件，不夠回 null）。
 * @param {NwSave} nw
 * @param {string} id
 * @param {any} [prefer]
 * @param {any} [o]
 * @returns {GearItem|null}
 */
export function doUpgrade(nw, id, prefer, o) { const r = doUpgradeX(nw, id, prefer, o); return r ? r.it : null; }

/**
 * 保護石掉落：旗標開了才擲；一般 ★3 以上打贏 2%、菁英打贏 20%。掉到就直接放進背包道具。
 * @param {NwSave} nw
 * @param {{ win: boolean, star: number, elite?: boolean }} r
 * @param {() => number} [rnd]  mul＝困難的 stoneMul（一般 1），機率上限 1
 * @returns {boolean}
 */
export function rollStone(nw, { win, star, elite }, rnd = Math.random, mul = 1) {
  if (!ENH.on || !win || (!elite && !(star >= ENH.dropStar))) return false;
  if (rnd() >= Math.min(1, (elite ? ENH.dropElite : ENH.dropRate) * mul)) return false;
  nw.items = nw.items || {}; nw.items[ENH.stone] = Math.min(99, stoneOf(nw) + 1);
  return true;
}

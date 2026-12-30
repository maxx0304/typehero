/* 詞條「重新打磨」（docs/SPEC-REFORGE.md）：花字元和 1 顆通用材料只換一條詞條，新舊自己選。純函式。
   為什麼獨立一檔：機會表（reforgeTable）要讓抽獎和畫面用同一份，公開的機會才不會跟實際抽的不一樣。
   扣費與待選結果（nw.forge.rp）一次改完，呼叫端存檔後才顯示結果：關掉、重整、斷線都不會扣了沒東西。 */
import { REFORGE } from '../../data/reforge.js';
import { AFFIX, TIER_P } from '../../data/affixes.js';
import { COLOR_MUL } from '../../data/gear.js';
import { UST_COLORS, UST_ID, UST_NAME } from '../../data/ust.js';
import * as FLAGS from '../../config/flags.js';
import { affixOn } from './affix-flag.js';
import { affixPool } from './affix-pool.js'; import { leanOf } from './affix-lean.js';
import { seededRng, SLOTS_BY_COLOR } from './affix-roll.js';
import { maxTier, tierOf } from './affix-sum.js';
import { gearDef, gearItem } from './items.js';
import { twDay } from '../util/time.js'; import { isNewer, periodOf } from '../util/period.js';
/** @typedef {import('../save/types.js').NwSave} NwSave */

/* 用 FLAGS.xxx 讀而不是具名 import：快取裡的舊 flags.js 沒有這個名稱時當關的，不會整頁掛掉（R6） */
export const reforgeOn = () => /** @type {any} */ (FLAGS).REFORGE_ON !== undefined && FLAGS.flag('__NW_REFORGE__', /** @type {any} */ (FLAGS).REFORGE_ON) && affixOn();

/**
 * 這件裝備能不能打磨。老師送的特別武器（fixed／gift）數字固定，跟 backfillAffixes 用同一個條件。
 * @param {any} it @returns {{ ok: boolean, why: string }}
 */
export function canReforge(it) {
  const d = it && gearDef(it.k), no = (/** @type {string} */ why) => ({ ok: false, why });
  if (!d) return no('找不到這件裝備');
  if (/** @type {any} */ (d).wip) return no('這件還在準備中');
  if (it.s || d.fixed || d.gift) return no('這件裝備不能打磨');
  if (!(/** @type {any} */ (SLOTS_BY_COLOR)[it.c]) || !Array.isArray(it.af) || !it.af.length) return no('這件沒有詞條，不能打磨');
  return { ok: true, why: '' };
}
/** @param {{ c: string }} it @returns {{ coins: number, mat: string }} mat＝最低要哪個顏色的通用材料 */
export const reforgeCost = it => ({ coins: REFORGE.coinBase * (/** @type {any} */ (COLOR_MUL)[it.c] || 1), mat: /** @type {any} */ (REFORGE.mat)[it.c] || 'green' });
/* 實際會扣哪一顆：同色以上可代替，先用顏色低的 */
function pickMat(/** @type {any} */ nw, /** @type {string} */ base) {
  for (const color of UST_COLORS.slice(Math.max(0, UST_COLORS.indexOf(base)))) {
    const id = /** @type {any} */ (UST_ID)[color], have = (nw.mats && nw.mats[id]) || 0;
    if (have > 0) return { id, color, have };
  }
  return { id: null, color: base, have: 0 };
}
/** 這個台灣日已經打磨幾次（全部裝備合計）。 @param {any} nw @param {number} now */
export const usedToday = (nw, now) => { const f = nw.forge || {}; return isNewer(twDay(now), f.rd) ? 0 : Math.max(0, f.rn | 0); };

/**
 * 換掉第 i 條時每一個可能的結果與機會（加起來 1，已拿掉和原本一模一樣的那一個）。
 * 值的機會照 rollAffixes 的算法：區間內均勻取值再四捨五入，所以兩端的值只有中間值的一半。
 * @param {any} it @param {number} i @returns {{ k: string, v: number, p: number }[]}
 */
export function reforgeTable(it, i) {
  const cur = it && Array.isArray(it.af) ? it.af[i] : null, d = it && gearDef(it.k);
  if (!cur || !d || !/** @type {any} */ (AFFIX)[cur.k]) return [];
  const pool = affixPool(d.slot, it.c, it.af.filter((/** @type {any} */ _, /** @type {number} */ j) => j !== i), leanOf(it.k)).filter(([, a]) => a.on === 1);   // 還沒開放的效果不讓學生付錢抽
  const tot = pool.reduce((s, p) => s + p[2], 0), m = maxTier(it.lv || 1);
  const [pa, pb] = /** @type {any} */ (TIER_P)[it.c === 'gold' ? 'orange' : it.c] || TIER_P.green;
  const rows = new Map();
  const add = (/** @type {string} */ k, /** @type {number} */ v, /** @type {number} */ p) => { const key = `${k}|${v}`, r = rows.get(key); if (r) r.p += p; else rows.set(key, { k, v, p }); };
  for (const [k, a, w] of pool) {
    [[m, pa], [m - 1, pb], [m - 2, 1 - pa - pb]].forEach(([tier, pt]) => {
      const [lo, hi] = a.t[Math.max(1, tier) - 1], p = w / tot * pt, f = 10 ** a.dec, a0 = Math.round(lo * f), n = Math.round(hi * f) - a0;
      if (a.int || n <= 0) { add(k, lo, p); return; }
      for (let j = 0; j <= n; j++) add(k, (a0 + j) / f, p * (j === 0 || j === n ? 0.5 : 1) / n);
    });
  }
  rows.delete(`${cur.k}|${cur.v}`);
  const list = [...rows.values()], sum = list.reduce((s, r) => s + r.p, 0);
  return list.map(r => ({ k: r.k, v: r.v, p: r.p / sum }));
}
/** 只會變差或不變（或根本抽不到東西）就不讓學生花錢。 @param {{ k: string, v: number }[]} rows @param {{ k: string, v: number }} cur */
const canGain = (rows, cur) => rows.some(r => r.k !== cur.k || r.v > cur.v);
/**
 * 把機會換成整數百分比，加起來剛好 100（最大餘數法）；不到 1% 的回 0（畫面寫「不到 1%」），不分給它。
 * @param {number[]} ps @returns {number[]}
 */
export function pctInts(ps) {
  const out = ps.map(p => p < 0.01 ? 0 : Math.floor(p * 100 + 1e-9));
  const order = ps.map((p, i) => i).filter(i => ps[i] >= 0.01).sort((a, b) => (ps[b] * 100 - out[b]) - (ps[a] * 100 - out[a]) || a - b);
  for (let left = 100 - out.reduce((s, x) => s + x, 0), j = 0; left > 0 && order.length; left--, j++) out[order[j % order.length]]++;
  return out;
}
/**
 * 畫面公開的機會：每一種詞條的機會、數值範圍、各階（在這一種裡面佔多少）。全部由 reforgeTable 加總。
 * @param {any} it @param {number} i
 */
export function reforgeOdds(it, i) {
  const by = new Map(), lv = it.lv || 1;
  for (const r of reforgeTable(it, i)) {
    const g = by.get(r.k) || { k: r.k, p: 0, min: r.v, max: r.v, tiers: new Map() };
    const tier = tierOf(r.k, r.v, lv), t = g.tiers.get(tier) || { t: tier, p: 0, min: r.v, max: r.v };
    for (const x of [g, t]) { x.p += r.p; x.min = Math.min(x.min, r.v); x.max = Math.max(x.max, r.v); }
    g.tiers.set(tier, t); by.set(r.k, g);
  }
  const list = [...by.values()].sort((a, b) => b.p - a.p), pc = pctInts(list.map(g => g.p));
  return list.map((g, n) => {
    const tiers = [...g.tiers.values()].sort((a, b) => b.t - a.t), tp = pctInts(tiers.map(t => t.p / g.p));
    return { k: g.k, p: g.p, pct: pc[n], min: g.min, max: g.max, tiers: tiers.map((t, j) => ({ t: t.t, p: t.p / g.p, pct: tp[j], min: t.min, max: t.max })) };
  });
}
/**
 * 等學生選的那一次打磨。裝備不見了、詞條對不起來、認不得的詞條 → 當作沒有（下次打磨會蓋掉）。
 * @param {any} nw @returns {{ id: string, i: number, k0: string, v0: number, k: string, v: number }|null}
 */
export function pendingOf(nw) {
  const r = nw && nw.forge && nw.forge.rp;
  if (!r || typeof r !== 'object') return null;
  const it = gearItem(nw, r.id), a = it && Array.isArray(it.af) ? it.af[r.i] : null;
  return a && a.k === r.k0 && a.v === r.v0 && /** @type {any} */ (AFFIX)[r.k0] && /** @type {any} */ (AFFIX)[r.k] && Number.isFinite(r.v) ? r : null;
}
/**
 * 打磨前檢查。why 直接給學生看（按鈕上的字）。
 * @param {any} nw @param {string} id @param {number} i @param {number} now
 */
export function reforgeCheck(nw, id, i, now) {
  const it = gearItem(nw, id), left = Math.max(0, REFORGE.perDay - usedToday(nw, now));
  const cost = it ? reforgeCost(it) : null, mat = cost ? pickMat(nw, cost.mat) : null;
  const res = (/** @type {string} */ why) => ({ ok: !why, why, it, cost, mat, left });
  if (pendingOf(nw)) return res('先選好上一次打磨的結果');
  const can = canReforge(it);
  if (!can.ok) return res(can.why);
  const cur = /** @type {any} */ (it).af[i];
  if (!cur || !/** @type {any} */ (AFFIX)[cur.k]) return res('這一條不能打磨');
  if (!canGain(reforgeTable(it, i), cur)) return res('這一條已經是最好的了');
  if (left <= 0) return res('今天打磨完了，明天再來');
  const lack = [];
  if (nw.coins < /** @type {any} */ (cost).coins) lack.push(`${/** @type {any} */ (cost).coins - nw.coins} 字元`);
  if (!(/** @type {any} */ (mat).id)) lack.push(`1 個${/** @type {any} */ (UST_NAME)[/** @type {any} */ (cost).mat]}`);
  return res(lack.length ? '還差 ' + lack.join('、') : '');
}
/**
 * 打磨一次：扣字元、扣材料、記次數、寫入待選結果（it.af 不動）。不能打磨回 null、什麼都不動。
 * 亂數種子用裝備、第幾條、累計次數：離線沒存到雲端、換電腦重做，結果也一樣，不能靠重整重抽。
 * @param {any} nw @param {string} id @param {number} i @param {{ now: number, rnd?: () => number }} o
 */
export function doReforge(nw, id, i, { now, rnd }) {
  const ck = reforgeCheck(nw, id, i, now);
  if (!ck.ok) return null;
  const it = /** @type {any} */ (ck.it), cost = /** @type {any} */ (ck.cost), matId = /** @type {string} */ (/** @type {any} */ (ck.mat).id), cur = it.af[i];
  const f = nw.forge, rt = f.rt | 0, rows = reforgeTable(it, i);
  let x = (rnd || seededRng(`${it.id}:rf:${i}:${rt}`))(), pick = rows[rows.length - 1];
  for (const r of rows) { x -= r.p; if (x < 0) { pick = r; break; } }
  const used = usedToday(nw, now);
  nw.coins -= cost.coins;
  nw.mats[matId] -= 1;   // 扣到 0 留著鍵（存檔不刪鍵）
  Object.assign(f, { rd: periodOf(f.rd, twDay(now)), rn: used + 1, rt: rt + 1, rp: { id: it.id, i, k0: cur.k, v0: cur.v, k: pick.k, v: pick.v } });
  return f.rp;
}
/** 一次待選的識別字串（含累計次數）：畫面記下來，選的時候比對。沒有待選＝''。 @param {any} nw */
export function pendingKey(nw) { const r = pendingOf(nw); return r ? [nw.forge.rt | 0, r.id, r.i, r.k0, r.v0, r.k, r.v].join('|') : ''; }
/**
 * 學生選好了：keepNew 換成新的那一條（位置不變），否則原樣。
 * seen＝學生畫面上那一筆的 pendingKey：沒有待選、或已經是另一筆（別的分頁選完又打磨）回 null、什麼都不動。
 * @param {any} nw @param {boolean} keepNew @param {string} [seen]
 */
export function chooseReforge(nw, keepNew, seen) {
  const r = pendingOf(nw);
  if (!r || seen !== pendingKey(nw)) return null;
  const it = /** @type {any} */ (gearItem(nw, r.id));
  if (keepNew) it.af[r.i] = { k: r.k, v: r.v };
  nw.forge.rp = null;
  return { it, i: r.i, changed: !!keepNew };
}

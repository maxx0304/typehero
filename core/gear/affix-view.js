/* 一條詞條要給學生看的樣子（卡片用，純函式）：四階名稱、白話說明、數值、階、顏色。階不存檔，由 k＋v＋裝備等級反查（tierOf）。 */
import { AFFIX, TIER_COLOR } from '../../data/affixes.js';
import { tierOf } from './affix-sum.js'; import { FXC } from '../combat/affix-fx.js';
const num = (/** @type {number} */ v, /** @type {number} */ d) => String(Number(v.toFixed(d)));
/**
 * @param {{ k: string, v: number }} a @param {number} lv 裝備等級
 * @returns {{ k: string, v: number, lv: number, name: string, tier: number, color: string, pre: string, val: string, post: string, on: boolean, text: string, short: string }}
 */
export function affixView(a, lv) {
  const d = /** @type {any} */ (AFFIX)[a.k];
  if (!d) return { k: a.k, v: a.v, lv, name: a.k, tier: 1, color: TIER_COLOR[0], pre: '', val: String(a.v), post: '', on: false, text: `${a.k} ${a.v}`, short: String(a.v) };
  const T = tierOf(a.k, a.v, lv), v = num(a.v, d.dec), w = num(a.v * (d.wm || 0), d.dec);
  const name = d.tn ? d.tn[T - 1] : `${d.name}＋${T}`;
  const t = String(d.txt).replace('{w}', w), i = t.indexOf('{v}');
  const pre = t.slice(0, i), post = t.slice(i + 3);
  return { k: a.k, v: a.v, lv, name, tier: T, color: TIER_COLOR[T - 1], pre, val: v, post, on: !!d.on, text: t.replace('{v}', v), short: signOf(pre) + v + unitOf(post) };
}
/* 卡片上那一行的數值摘要：{v} 前面是＋／−就帶符號，後面接 %、秒、點就帶單位 */
const signOf = (/** @type {string} */ pre) => /[+＋]\s*$/.test(pre) ? '+' : /[−-]\s*$/.test(pre) ? '−' : '';
const unitOf = (/** @type {string} */ post) => post[0] === '%' ? '%' : /^\s*秒/.test(post) ? ' 秒' : /^\s*點/.test(post) ? ' 點' : '';
const U = (/** @type {any} */ d) => unitOf(String(d.txt).slice(String(d.txt).indexOf('{v}') + 3));
const S = (/** @type {number} */ n) => `${num(n, 2)} 秒`;
/* 說明窗用的短句（換掉資料裡偏長的說明；機率、秒數、冷卻、上限另放 FACT，數字全來自 FXC，不手寫第二套） */
const SHORT = /** @type {Record<string, string>} */ ({
  dr: '先扣掉防禦，剩下的傷害再少 {v}%', counter: '擋下攻擊時反擊，傷害是你一題平均傷害的 {v}%', leech: '每次攻擊回復 {v} 點生命',
  burn: '每次攻擊有 {v}% 的機會讓魔物燃燒', freeze: '每次攻擊有 {v}% 的機會凍住魔物，牠要晚一點才出招', slow: '每次攻擊有機會讓魔物出招變慢 {v}%',
  stun: '擋下重壓後有 {v}% 的機會擊暈魔物，牠要晚一點才出招', barrier: '每場一開始有 {v} 點護盾，先幫你擋傷害，用完不會再補', execute: '魔物血量剩一半以下後，傷害 +{v}%',
  dodge: '閃開魔物的攻擊後，下一題傷害 +{v}%', guard: '舉盾擋下後，下一題傷害 +{v}%', recoup: '受傷後，回復那次傷害的 {v}%', crit: '每次攻擊的暴擊率 +{v}%', critd: '暴擊的傷害 +{v}%'
});
/** @type {Record<string, () => string[]>} */
const FACT = {
  counter: () => [`一場最多反擊 ${FXC.counterMax} 次`], leech: () => [`${FXC.leechCd} 秒內只算一次`, `一場最多 ${FXC.leechMax} 次`],
  burn: () => [`燃燒 ${FXC.burnSecs} 秒`, `${FXC.burnCd} 秒內只算一次`], freeze: () => [`晚 ${S(FXC.freezeSecs)} 出招`, `${FXC.ccCd} 秒內只算一次`],
  slow: () => [`每次攻擊 ${num(FXC.slowP * 100, 0)}% 的機會`, `持續 ${FXC.slowSecs} 秒`, `${FXC.slowCd} 秒內只算一次`], stun: () => [`晚 ${S(FXC.stunSecs)} 出招`, `${FXC.ccCd} 秒內只算一次`],
  dodge: () => [`效果持續 ${FXC.bonusSecs} 秒`], guard: () => [`效果持續 ${FXC.bonusSecs} 秒`], recoup: () => [`受傷後 ${FXC.recoupSecs} 秒內`],
  crit: () => [`基礎暴擊率 ${num(FXC.critBase * 100, 0)}%`], critd: () => [`基礎暴擊傷害 ×${FXC.critMulBase}`]
};
/**
 * 指到詞條時的說明窗內容（純函式）。範圍與目前值同單位；有機率、冷卻、上限的才有 facts；on＝false 的標「還沒開放」。
 * @param {{ k: string, v: number }} a @param {number} lv 裝備等級
 */
export function affixTip(a, lv) {
  const d = /** @type {any} */ (AFFIX)[a.k], w = affixView(a, lv); if (!d) return { ...w, desc: w.text, range: '', cur: w.short, facts: /** @type {string[]} */ ([]), pending: true };
  const [lo, hi] = d.t[w.tier - 1], u = U(d), sg = signOf(w.pre), r = lo === hi ? `${sg}${num(lo, d.dec)}${u}` : `${sg}${num(lo, d.dec)}～${num(hi, d.dec)}${u}`;
  const base = SHORT[a.k] || String(d.txt), t = base.replace('{v}', w.val).replace('{w}', num(a.v * (d.wm || 0), d.dec));
  return { ...w, desc: t, range: r, cur: w.short, facts: FACT[a.k] ? FACT[a.k]() : [], pending: !d.on };
}
/** 空槽或還沒開放的格子說明。 @param {'pre'|'suf'|'closed'} kind */
export const emptyTip = kind => kind === 'closed' ? '詞條還沒開放，之後這裡會有特別的效果。' : `這格還沒有詞條，可能是${kind === 'pre' ? '前綴' : '後綴'}。`;

/* 戰力算法（老師 2026-12-22 定案）：純函式，係數全在 data/power.js。
   一件：itemPower ＝ round(B × L) ＋ round(K × Σe)。
     B＝gearPowerOf（品質底數＋強化，items.js）；L＝等級係數＝這件 +0 的 uOf ÷ 同品質 +0「預設等級、骰值 50」的 uOf（沒有 lv 也沒有 r 的舊件 L＝1，所以沒詞條的舊裝備戰力不變）。
     e＝每條詞條折成「全身有效強度 %」：傷害類＝多打幾 %；防禦、控場、回血類＝少受傷幾 % × DEF_W；經濟類（財富、求知、幸運、藥師）× ECON_W。
   人物總戰力（totalPower，power-view.js）：底數照每件加總，詞條改用整身 sumAffix（有 capEffect 與群組上限）一起算，超過上限的部分不加分。
   單件分數用單條 e 直接算、不套上限（上限是全身的事）。 */
import { AFFIX, BASE_REF } from '../../data/affixes.js';
import { DEF2 } from '../../data/gear-def2.js'; import { LV_BY_COLOR } from '../../data/gear-loot.js'; import { uOf } from './formula.js';
import { FXC } from '../combat/affix-fx.js'; import { POWER as P } from '../../data/power.js';
/** @typedef {{ k: string, v: number }} Af */

/** 等級係數 L：沒有 lv 也沒有 r 的舊件＝1；其他＝uOf(這件 +0) ÷ uOf(同品質 +0、預設等級、骰值 50)。 @param {{ c: string, p?: number, lv?: number, r?: number }} it */
export function levelMul(it) {
  if (!it || (it.lv == null && it.r == null)) return 1;
  const ref = uOf({ c: it.c, lv: /** @type {any} */ (LV_BY_COLOR)[it.c] || 1, r: 50 });
  return ref > 0 ? uOf({ ...it, p: 0 }) / ref : 1;   // 強化已經算在底數裡，這裡只看裝備原本的等級
}

/** 一件的詞條 → { k: v }（同鍵相加；神聖折成強襲＋暴擊，跟 sumAffix 一樣）。 @param {Af[]|undefined} af */
export function foldAffix(af) {
  /** @type {Record<string, number>} */ const m = {};
  for (const a of af || []) if (a && /** @type {any} */ (AFFIX)[a.k]) m[a.k] = (m[a.k] || 0) + a.v;
  if (m.godly) { m.atk_pct = (m.atk_pct || 0) + m.godly; m.crit = (m.crit || 0) + m.godly * (AFFIX.godly.wm || 0); m.godly = 0; }
  return m;
}

/* 兩次觸發之間：冷卻 ＋ 平均要打幾次才中（gap 秒一次、機率 p）。 */
const cycle = (cd, p, gap = P.ATTACK_GAP) => cd + gap / Math.max(1e-9, p);
/* 防禦點數 d 多了 v 點，少受傷的相對比例（%）：用未截頂的減傷式 d÷(d＋K×魔物等級＋C)，參考魔物 Lv10、參考防禦 BASE_REF.def。 */
const defPct = (/** @type {number} */ v) => {
  const k = DEF2.K * 10 + DEF2.C, d0 = BASE_REF.def, c0 = d0 / (d0 + k), c1 = (d0 + v) / (d0 + v + k);
  return (c1 - c0) / (1 - c0) * 100;
};

/**
 * 每條詞條折成「全身有效強度 %」（未乘 K）。m＝{ k: 數值 }（單件＝foldAffix；全身＝sumAffix 截頂後）。
 * @param {Record<string, number>} m
 * @param {{ atk?: number }} [ctx] atk＝武器攻擊力（鋒利的分母）
 * @returns {Record<string, number>}
 */
export function affixStrength(m, ctx = {}) {
  const v = (/** @type {string} */ k) => m[k] || 0, atk = ctx.atk ? 100 : P.REF_ATK,   /* 有武器時固定除以 100（空手攻擊力）：除以武器自己的攻擊力的話，武器越強鋒利越不值錢，強化一級戰力可能不動 */ D = P.DEF_W, T = P.FIGHT_SECS;
  /** @type {Record<string, number>} */ const e = {};
  e.atk = v('atk') / atk * 100;
  e.atk_pct = v('atk_pct');
  e.crit = v('crit') * (FXC.critMulBase - 1);
  e.critd = v('critd') * FXC.critBase;
  e.first = v('first') / P.NQ;
  e.execute = v('execute') * FXC.bossHalf;
  e.bonus = Math.max(v('dodge'), v('guard')) * P.BONUS_RATIO;   // 借力、盾勢共用一格
  const burnV = v('burn'), nB = burnV > 0 ? Math.min(10, T / cycle(FXC.burnCd, burnV / 100)) : 0;
  e.burn = nB * FXC.burnSecs * FXC.burnPerSec * 100 * (1 + v('burn_dmg') / 100);
  e.burn_dmg = 0;   // 烈焰加深已乘進 burn
  e.counter = v('counter') / P.NQ * FXC.counterMax * P.COUNTER_USE;
  e.freeze = v('freeze') > 0 ? FXC.freezeSecs * 100 / cycle(FXC.ccCd, v('freeze') / 100) * D : 0;
  e.slow = v('slow') > 0 ? FXC.slowSecs * (1 - 1 / (1 + v('slow') / 100)) * 100 / cycle(FXC.slowCd, FXC.slowP) * D : 0;
  const stunCy = v('stun') > 0 ? cycle(FXC.ccCd, v('stun') / 100, P.SLAM_GAP) : 0;
  e.stun = stunCy ? (FXC.stunSecs + v('stun_time')) * 100 / stunCy * D : 0;
  e.stun_time = 0;   // 重擊已加進暈眩秒數
  e.leech = Math.min(FXC.leechMax * P.LEECH_USE * v('leech'), P.HEAL_CAP) / BASE_REF.hp * 100 * D;
  e.recoup = Math.min(v('recoup'), P.HEAL_CAP / BASE_REF.hp * 100) * D;
  e.def = defPct(v('def')) * D;
  e.def_pct = defPct(v('def_pct') / 100 * BASE_REF.def) * D;
  e.hp = v('hp') / BASE_REF.hp * 100 * D;
  e.hp_pct = v('hp_pct') * D;
  e.barrier = v('barrier') / BASE_REF.hp * 100 * D;
  e.dr = v('dr') * D;
  e.shield = v('shield') / P.SHIELD_REF * 100 * D;
  e.recover = v('recover') * P.DOWN_PER_FIGHT / T * 100 * D;
  e.avoid_hit = v('avoid_hit') * D;
  e.cleanse = v('cleanse') * P.DOT_SHARE * D;
  e.coin = v('coin') * P.ECON_W; e.exp = v('exp') * P.ECON_W; e.drop = v('drop') * P.ECON_W; e.potion = v('potion') * P.ECON_W;
  return e;
}
/** Σe（全身有效強度 %）。 */
export const strengthSum = (/** @type {Record<string, number>} */ m, /** @type {{ atk?: number }} */ ctx = {}) => Object.values(affixStrength(m, ctx)).reduce((s, x) => s + x, 0);
/** 詞條帶來的戰力點（K × Σe，未取整）。 */
export const affixPoints = (/** @type {Record<string, number>} */ m, /** @type {{ atk?: number }} */ ctx = {}) => P.K * strengthSum(m, ctx);
/** 單條詞條的戰力點（顯示、校準用；單獨算，不看同身其他條）。 @param {string} k @param {number} v */
export const onePoints = (k, v) => affixPoints(foldAffix([{ k, v }]), {});
/** 單件詞條戰力點（取整後加進 itemPower）。 @param {{ af?: Af[] }} it @param {{ atk?: number }} [ctx] */
export const affixScore = (it, ctx) => Math.round(affixPoints(foldAffix(it.af), ctx));

/* 詞條戰鬥效果（GEAR-SPEC §5.5、§5.5a、§5.6、§6.1）：純函式。時間 T（秒）與亂數 rnd（() => 0..1）都由呼叫端傳入，不碰畫面、不碰全域。
   af＝sumAffix 的結果（GS.af，已過上限）；fx＝一場戰鬥的狀態（newFx）。旗標關時 GS.af 不存在，戰鬥端不呼叫這裡 → 完全沒有新效果。
   接線位置在 screens/battle.js：submit（attackFx）、laneResolve（laneFx）、resolveStrike（avoidHit）、hurt（onHurt）、goDown（clearPlayer／downRestOf）、applyStatus（cleanseMul）、tick（tickFx）。 */
export const FXC = { critBase: .05, critRateMax: .15, critMulBase: 1.5, critMulMax: 1.6, critExtraCap: .12, extraCap: .08, healCap: 20, leechCd: 5, leechMax: 6, burnSecs: 3, burnCd: 10, burnPerSec: .0005, ccCd: 25, freezeSecs: 1.5, stunSecs: 2.5, slowP: .15, slowCd: 12, slowSecs: 8, counterMax: 8, bonusSecs: 10, recoupSecs: 3, bossHalf: .5 };
/** 一場戰鬥的狀態。 */
export const newFx = () => ({ asked: 0, critExtra: 0, extra: 0, healed: 0, leechN: 0, leechAt: -99, counters: 0, bonus: /** @type {{ v: number, until: number } | null} */ (null), burnUntil: 0, burnCd: 0, burnT: 0, burnAcc: 0, ccCd: 0, frozenUntil: 0, slowCd: 0, slowUntil: 0, slowV: 0, slowFrom: 0, tickT: 0, recoupAmt: 0, recoupUntil: 0, recoupT: 0, recoupPool: 0 });
/** @param {any} af @param {string} k */
const c = (af, k) => (af && af.cap && af.cap[k]) || 0;
/** 條件式傷害群組（借力、盾勢、終結）：各自上限之後，合計超過群組上限就等比縮小。 @param {any} af */
export const condScale = af => { const s = c(af, 'dodge') + c(af, 'guard') + c(af, 'execute'); return s > af.dmg && s > 0 ? af.dmg / s : 1; };
export const critRate = (/** @type {any} */ af) => Math.min(FXC.critRateMax, FXC.critBase + c(af, 'crit') / 100);
export const critMul = (/** @type {any} */ af) => Math.min(FXC.critMulMax, FXC.critMulBase + c(af, 'critd') / 100);
const healRoom = (/** @type {any} */ fx) => Math.max(0, FXC.healCap - fx.healed);
const extraRoom = (/** @type {any} */ fx, /** @type {number} */ monMax) => Math.max(0, Math.floor(monMax * FXC.extraCap - fx.extra));

/**
 * 暴擊：每次攻擊獨立擲一次；額外傷害 ≤ 魔物最大血 12%（一場累計，以 gearMul 之後的實際傷害算）。
 * @param {any} fx @param {any} af @param {number} dmg gearMul 之前的傷害 @param {number} gm gearMul @param {number} monMax @param {() => number} rnd
 * @returns {{ dmg: number, crit: boolean }}
 */
export function rollCrit(fx, af, dmg, gm, monMax, rnd) {
  if (rnd() >= critRate(af)) return { dmg, crit: false };
  const want = dmg * (critMul(af) - 1), room = Math.max(0, (monMax * FXC.critExtraCap - fx.critExtra) / Math.max(gm, 1e-9)), ex = Math.max(0, Math.min(want, room));
  fx.critExtra += ex * gm;
  return { dmg: dmg + ex, crit: ex > 0 };
}
/** 借力／盾勢寫入「下一題加成」：兩者共用一格，已有加成只刷新、取較大值，不相加。 @param {any} fx @param {any} af @param {'dodge'|'guard'} kind @param {number} T */
export function setBonus(fx, af, kind, T) {
  const v = c(af, kind) * condScale(af); if (v <= 0) return;
  const cur = fx.bonus && fx.bonus.until > T ? fx.bonus.v : 0;
  fx.bonus = { v: Math.max(cur, v), until: T + FXC.bonusSecs };
}
/**
 * 一次攻擊（submit 送出且打對字數 > 0、dmg > 0）：先手、借力／盾勢、終結、暴擊，再擲吸血、燒傷、冰凍、緩速。
 * @param {any} fx @param {any} af
 * @param {{ T: number, dmg: number, angry: boolean, gm: number, monMax: number, boss: boolean, rnd: () => number }} o
 * @returns {{ dmg: number, note: string, heal: number, shift: number, say: string }}
 */
export function attackFx(fx, af, o) {
  const { T, angry, monMax, boss, rnd } = o, out = { dmg: o.dmg, note: '', heal: 0, shift: 0, say: '' }, say = /** @type {string[]} */ ([]);
  const first = fx.asked++ === 0 ? c(af, 'first') / 100 : 0;
  let b = 0; if (fx.bonus) { if (fx.bonus.until > T) b = fx.bonus.v; fx.bonus = null; }
  const cond = (b + (angry ? c(af, 'execute') : 0)) * condScale(af);
  out.dmg = o.dmg * (1 + first) * (1 + cond / 100);
  const r = rollCrit(fx, af, out.dmg, o.gm, monMax, rnd); out.dmg = Math.max(1, Math.round(r.dmg)); if (r.crit) out.note = '暴擊！';
  const hf = boss ? FXC.bossHalf : 1;
  if (c(af, 'leech') > 0 && T >= fx.leechAt + FXC.leechCd && fx.leechN < FXC.leechMax && healRoom(fx) > 0) {
    out.heal = Math.min(Math.round(c(af, 'leech')), healRoom(fx)); fx.healed += out.heal; fx.leechN++; fx.leechAt = T;
  }
  if (c(af, 'burn') > 0 && T >= fx.burnCd && rnd() * 100 < c(af, 'burn')) {
    if (fx.burnUntil <= T) { fx.burnT = T; } fx.burnUntil = T + FXC.burnSecs; fx.burnCd = T + FXC.burnCd; say.push('燃燒');
  }
  if (c(af, 'freeze') > 0 && T >= fx.ccCd && rnd() * 100 < c(af, 'freeze')) {
    const s = FXC.freezeSecs * hf; out.shift += s; fx.frozenUntil = T + s; fx.ccCd = T + FXC.ccCd; say.push('凍住');
  }
  if (c(af, 'slow') > 0 && T >= fx.slowCd && rnd() < FXC.slowP) {
    fx.slowV = c(af, 'slow') / 100 * hf; fx.slowUntil = T + FXC.slowSecs; fx.slowFrom = T; fx.slowCd = T + FXC.slowCd; say.push('緩速');
  }
  out.say = say.join('・'); return out;
}
/**
 * 一次出招結算完（laneResolve 結尾）：借力、盾勢、暈眩（重壓被擋下）、反擊（舉盾擋下且在打字）。
 * @param {any} fx @param {any} af
 * @param {{ T: number, kind: string, hurt: boolean, real: boolean, blocked: boolean, boss: boolean, active: boolean, monMax: number, nq: number, rnd: () => number }} o
 * @returns {{ shift: number, counter: number, say: string }}
 */
export function laneFx(fx, af, o) {
  const out = { shift: 0, counter: 0, say: '' }, { T } = o;
  if (o.kind !== 'slam' && !o.hurt && o.real) setBonus(fx, af, 'dodge', T);
  if (o.blocked) setBonus(fx, af, 'guard', T);
  if (o.kind === 'slam' && o.blocked && c(af, 'stun') > 0 && T >= fx.ccCd && o.rnd() * 100 < c(af, 'stun')) {
    out.shift = (FXC.stunSecs + c(af, 'stun_time')) * (o.boss ? FXC.bossHalf : 1); fx.ccCd = T + FXC.ccCd; out.say = '擊暈';
  }
  if (o.blocked && o.active && c(af, 'counter') > 0 && fx.counters < FXC.counterMax) {
    const d = Math.min(Math.max(1, Math.round(o.monMax / Math.max(1, o.nq) * c(af, 'counter') / 100)), extraRoom(fx, o.monMax));
    if (d >= 1) { fx.counters++; fx.extra += d; out.counter = d; }
  }
  return out;
}
/** 見招拆招：被打到時 v% 完全不扣血。 @param {any} af @param {() => number} rnd */
export const avoidHit = (af, rnd) => c(af, 'avoid_hit') > 0 && rnd() * 100 < c(af, 'avoid_hit');
/** 受傷（扣完護盾後實際扣血 dmg）：傷口癒合——待回復量相加、3 秒重算。 @param {any} fx @param {any} af @param {number} T @param {number} dmg */
export function onHurt(fx, af, T, dmg) {
  if (c(af, 'recoup') <= 0 || dmg <= 0) return;
  if (fx.recoupAmt <= 0) fx.recoupT = T;
  fx.recoupAmt += dmg * c(af, 'recoup') / 100; fx.recoupUntil = T + FXC.recoupSecs;
}
/** 倒下：清掉玩家端狀態（魔物端的燃燒、冰凍、緩速保留）。 @param {any} fx */
export const clearPlayer = fx => { fx.recoupAmt = 0; fx.recoupPool = 0; };
/** 復原：倒下後起身的等待秒數，最多少 2 秒。 @param {any} af @param {number} base */
export const downRestOf = (af, base) => Math.max(base - 2, base - c(af, 'recover'));
/** 淨化：燃燒、中毒時間的倍率（−v%，上限 30）。 @param {any} af */
export const cleanseMul = af => 1 - Math.min(30, c(af, 'cleanse')) / 100;
/**
 * 每個 tick：緩速把魔物出招倒數拉長（凍住期間無效）、燒傷每秒扣魔物最大血 0.05%×(1＋烈焰加深)（首領減半，與反擊合計 ≤ 8%）、傷口癒合分次回血（與吸血合計 ≤ 20 點）。
 * @param {any} fx @param {any} af @param {number} T @param {number} monMax @param {boolean} boss
 * @returns {{ shift: number, burn: number, heal: number }}
 */
export function tickFx(fx, af, T, monMax, boss) {
  const out = { shift: 0, burn: 0, heal: 0 }, last = fx.tickT || T; fx.tickT = T;
  if (fx.slowUntil > last && fx.slowV > 0) {
    const a = Math.max(last, fx.slowFrom, fx.frozenUntil), z = Math.min(T, fx.slowUntil);
    if (z > a) out.shift = (z - a) * (1 - 1 / (1 + fx.slowV));
  }
  if (fx.burnUntil > fx.burnT) {
    const z = Math.min(T, fx.burnUntil), dt = Math.max(0, z - fx.burnT); fx.burnT = Math.max(fx.burnT, z);
    fx.burnAcc += dt * monMax * FXC.burnPerSec * (1 + c(af, 'burn_dmg') / 100) * (boss ? FXC.bossHalf : 1);
    const n = Math.min(Math.floor(fx.burnAcc), extraRoom(fx, monMax));
    if (n > 0) { fx.burnAcc -= n; fx.extra += n; out.burn = n; }
  }
  if (fx.recoupAmt > 0) {
    const span = fx.recoupUntil - fx.recoupT, part = span <= 0 ? fx.recoupAmt : fx.recoupAmt * Math.min(1, (T - fx.recoupT) / span);
    fx.recoupAmt -= part; fx.recoupPool += part; fx.recoupT = T;
    const n = Math.min(Math.floor(fx.recoupPool), healRoom(fx)); if (n > 0) { fx.recoupPool -= n; fx.healed += n; out.heal = n; }
    if (fx.recoupAmt < 1e-9) fx.recoupAmt = 0;
  }
  return out;
}

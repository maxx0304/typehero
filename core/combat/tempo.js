/* 困難模式節奏（SPEC-HARD-TEMPO §0.00）：魔物等級 +10、縮短間隔與讀條、血傷倍率、草原連擊。純函式，不碰畫面；兩個旗標由呼叫端傳進來（flags 在 core/util/flags.js），
   旗標關、一般模式、菁英、組隊、沒有節奏表的區域都回傳原值（呼叫端用 hardActive 判斷後才走這裡）。 */
import { HARD_TEMPO as H, HARD_COMBO } from '../../data/hard-tempo.js';
import { BAL } from '../../data/balance.js';
import { regionLv, atkInterval, castTime } from './monsters.js';

/** 這場要不要套困難節奏：只限困難、旗標開、非菁英、非組隊、這個區域有節奏表 */
export const hardActive = (diff, on, elite, party, rk) => diff === 'hard' && !!on && !elite && !party && !!H.iv[rk];
/** 戰鬥與顯示用的魔物等級：基準＋10（只在 on 時）；稱號、排名、任務經驗、速度紀錄、可疑偵測一律用 regionLv（基準） */
export const monLv = (rk, star, diff, on) => regionLv(rk, star) + (diff === 'hard' && on && H.iv[rk] ? H.lvPlus : 0);
export const hardMuls = rk => ({ hpMul: H.hpMul[rk], dmgMul: H.dmgMul });
/** 讀條秒數（咕咕鳥 ×0.75 照舊）×durMul */
export const hardCastDur = (lv, tier, quick) => castTime(lv, tier) * (quick ? 0.75 : 1) * H.durMul;
/** 兩次「開始讀條」之間的秒數：max(一般間隔×iv×ivS，讀條＋minGap)；咕咕鳥 ×quickMul、炎牙狼生氣減半照舊 */
export const hardInterval = (lv, tier, rk, star, quick, rage) =>
  Math.max(atkInterval(lv, tier, rage) * (quick ? BAL.quickMul : 1) * H.iv[rk][star - 1] * H.ivS, hardCastDur(lv, tier, quick) + H.minGap);
export const comboChance = (rk, star) => (H.chainP[rk] || [])[star - 1] || 0;
/** 這一招要不要換成連擊；force＝測試強制。回傳 { ...連擊, atk } 或 null */
export function pickCombo(mk, rk, star, force, rnd = Math.random) {
  const c = HARD_COMBO[mk];
  if (!c || !(force || rnd() < comboChance(rk, star))) return null;
  return { ...c, atk: { name: c.name, type: 'dodge', mul: 1 } };
}
/** 兩下的 strikes：第 1 下固定中路紅線；第 2 下在 hit1＋comboGap，紅線（左或右）或全場重壓（預警 W×1.1）；warn＝hit−預警−裝備加成 B */
export function comboStrikes(c, Hh, W, B, rnd = Math.random) {
  const H2 = Hh + H.comboGap, s1 = { lane: 1, warn: Hh - W - B, hit: Hh, mul: c.mul[0] };
  if (c.second === 'slam') return [s1, ...[0, 1, 2].map(l => ({ lane: l, warn: H2 - W * 1.1 - B, hit: H2, slam: true, mul: c.mul[1], dim: 1 }))];
  return [s1, { lane: rnd() < 0.5 ? 0 : 2, warn: H2 - W - B, hit: H2, mul: c.mul[1], dim: 1 }];
}
/** 結算用：困難節奏開著時經驗與字元倍率（等級已含在獎勵公式裡，所以是 ×1.0） */
export const hardRewards = (diff, ht) => ht ? { ...diff, expMul: H.expMul, rewardMul: H.rewardMul } : diff;

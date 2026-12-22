/* 詞條資料（docs/GEAR-SPEC.md §5；老師 2026-12-22 定案）。純資料：怎麼骰在 core/gear/affix-roll.js、怎麼加總截斷在 affix-sum.js。
   欄位：g＝P 前綴／S 後綴；r＝稀有度 1～4；t＝T1～T4 區間 [低,高]；slots＝能出在哪些部位（經濟類財富／幸運／求知只給防具，武器不出）；
   cap＝全身上限；dec＝小數位；grp＝共用上限群組（dmg 條件式傷害）；luck＝幸運類（同件最多 1 條）；int＝整數類（取下限）；
   on＝戰鬥端已接線（第二階段：除藥師外全部；藥師要等戰鬥內能用藥水）；tn＝泰拉瑞亞式四級名（沒有就用「名稱＋階」）；
   txt＝白話說明，{v} 是數值、{w} 是 v×wm。 */
const ARM = ['helm', 'armor', 'gloves', 'boots'];
export const AFFIX = {
  atk: { name: '鋒利', tn: ['鋸齒', '尖刺', '憤怒', '威嚇'], g: 'P', r: 1, on: 1, txt: '攻擊力 +{v}', t: [[1, 1], [1, 2], [2, 3], [3, 4]], slots: ['weapon', 'gloves'], cap: 6, dec: 0 },
  def: { name: '堅固', tn: ['堅硬', '守護', '裝甲', '結界'], g: 'P', r: 1, on: 1, txt: '防禦 +{v}', t: [[1, 2], [2, 3], [3, 4], [4, 5]], slots: ARM, cap: 16, dec: 0 },
  hp: { name: '強健', g: 'P', r: 1, on: 1, txt: '生命 +{v}', t: [[1, 1], [1, 2], [2, 3], [2, 4]], slots: ARM, cap: 10, dec: 0 },
  shield: { name: '穩盾', g: 'S', r: 1, on: 1, txt: '舉盾時間 +{v} 秒', t: [[.03, .05], [.05, .08], [.08, .1], [.1, .12]], slots: ['gloves'], cap: .3, dec: 2 },
  dodge: { name: '借力', g: 'S', r: 2, on: 1, txt: '閃開魔物的攻擊後，下一題傷害 +{v}%', t: [[1, 1.5], [1.5, 2.5], [2.5, 3.5], [3.5, 5]], slots: ['weapon', 'boots'], cap: 6, dec: 1, grp: 'dmg' },
  guard: { name: '盾勢', g: 'S', r: 2, on: 1, txt: '舉盾擋下後，下一題傷害 +{v}%', t: [[1, 1.5], [1.5, 2.5], [2.5, 3.5], [3.5, 5]], slots: ['gloves', 'armor'], cap: 6, dec: 1, grp: 'dmg' },
  counter: { name: '反擊', g: 'S', r: 2, on: 1, txt: '舉盾擋下時反擊，傷害是你一題平均傷害的 {v}%（一場最多 8 次）', t: [[10, 14], [14, 18], [18, 22], [22, 25]], slots: ['gloves', 'armor'], cap: 30, dec: 0 },
  cleanse: { name: '淨化', g: 'S', r: 2, on: 1, txt: '燃燒、中毒的時間 −{v}%', t: [[4, 6], [6, 9], [9, 12], [12, 15]], slots: ['armor', 'boots'], cap: 30, dec: 0 },
  coin: { name: '財富', g: 'S', r: 2, on: 1, txt: '打完拿到的字元 +{v}%', t: [[.5, 1], [1, 2], [2, 3], [3, 5]], slots: ARM, cap: 10, dec: 1, luck: 1 },
  exp: { name: '求知', g: 'S', r: 2, on: 1, txt: '打完拿到的經驗 +{v}%', t: [[.3, .5], [.5, .8], [.8, 1.1], [1.1, 1.5]], slots: ['helm', 'armor'], cap: 3, dec: 1, luck: 1 },
  leech: { name: '吸血', g: 'S', r: 3, on: 1, txt: '每次攻擊回復 {v} 點生命（5 秒內只算一次，一場最多 6 次）', t: [[1, 1], [1, 1], [1, 2], [2, 2]], slots: ['weapon', 'armor'], cap: 3, dec: 0, int: 1 },
  burn: { name: '燒傷', g: 'S', r: 3, on: 1, txt: '每次攻擊有 {v}% 機率讓魔物燃燒 3 秒（10 秒內只算一次）', t: [[4, 6], [6, 9], [9, 12], [12, 15]], slots: ['weapon', 'gloves'], cap: 20, dec: 0 },
  drop: { name: '幸運', g: 'S', r: 3, on: 1, txt: '掉裝備的起點機率 ×(1＋{v}%)', t: [[.5, 1], [1, 1.5], [1.5, 2.5], [2.5, 4]], slots: ARM, cap: 6, dec: 1, luck: 1 },
  potion: { name: '藥師', g: 'S', r: 3, txt: '回復藥回復量 +{v}%', t: [[2, 4], [4, 6], [6, 8], [8, 10]], slots: ['helm', 'armor'], cap: 15, dec: 0 },
  crit: { name: '會心', tn: ['精確', '敏銳', '吉運', '熱忱'], g: 'P', r: 2, on: 1, txt: '每次攻擊的暴擊率 +{v}%（基礎 5%）', t: [[.5, 1], [1, 1.5], [1.5, 2], [2, 3]], slots: ['weapon', 'gloves'], cap: 10, dec: 1 },
  critd: { name: '致命', g: 'P', r: 3, on: 1, txt: '暴擊傷害 +{v}%（基礎 ×1.5）', t: [[1, 2], [2, 3], [3, 4], [4, 5]], slots: ['weapon', 'gloves'], cap: 10, dec: 1 },
  first: { name: '先手', g: 'P', r: 2, on: 1, txt: '每場第一題傷害 +{v}%', t: [[15, 20], [20, 30], [30, 40], [40, 50]], slots: ['weapon', 'helm'], cap: 50, dec: 0 },
  dr: { name: '減傷', tn: ['庇護', '屏障', '護佑', '不壞'], g: 'P', r: 2, on: 1, txt: '受到的傷害再減少 {v}%（防禦先扣固定點數，再乘這個）', t: [[1, 1.5], [1.5, 2.5], [2.5, 3.5], [3.5, 5]], slots: ARM, cap: 50, dec: 1 },
  atk_pct: { name: '強襲', tn: ['猛烈', '凶猛', '狂暴', '毀滅'], g: 'P', r: 2, on: 1, txt: '武器攻擊力 +{v}%', t: [[.5, 1], [1, 1.5], [1.5, 2], [2, 3]], slots: ['weapon'], cap: 4, dec: 1 },
  execute: { name: '終結', g: 'P', r: 2, on: 1, txt: '魔物生氣（血量 ≤ 50%）後，傷害 +{v}%', t: [[1, 1.5], [1.5, 2.5], [2.5, 3.5], [3.5, 5]], slots: ['weapon', 'helm'], cap: 5, dec: 1, grp: 'dmg' },
  def_pct: { name: '厚甲', tn: ['厚實', '堅壁', '鐵壁', '銅牆'], g: 'P', r: 2, on: 1, txt: '整身防禦 +{v}%', t: [[1, 2], [2, 3], [3, 4], [4, 5]], slots: ARM, cap: 8, dec: 1 },
  hp_pct: { name: '壯碩', g: 'P', r: 2, on: 1, txt: '最大生命 +{v}%', t: [[.5, 1], [1, 1.5], [1.5, 2], [2, 3]], slots: ARM, cap: 6, dec: 1 },
  barrier: { name: '護盾', g: 'P', r: 3, on: 1, txt: '每場開始有 {v} 點護盾，先幫你擋傷害（不會回復）', t: [[1, 2], [2, 3], [3, 4], [4, 6]], slots: ['helm', 'armor'], cap: 10, dec: 0 },
  recover: { name: '復原', g: 'S', r: 3, on: 1, txt: '倒下後起身的等待時間 −{v} 秒（基礎 10 秒）', t: [[.3, .5], [.5, .8], [.8, 1.1], [1.1, 1.5]], slots: ['helm', 'armor'], cap: 2, dec: 1 },
  freeze: { name: '冰凍', g: 'S', r: 4, on: 1, txt: '每次攻擊有 {v}% 機率凍住魔物，下次出招晚 1.5 秒（25 秒內只算一次）', t: [[3, 4], [4, 6], [6, 8], [8, 10]], slots: ['weapon', 'gloves'], cap: 15, dec: 0 },
  slow: { name: '緩速', g: 'S', r: 3, on: 1, txt: '每次攻擊有 15% 機率讓魔物出招變慢 {v}%，持續 8 秒', t: [[10, 15], [15, 22], [22, 30], [30, 40]], slots: ['weapon', 'gloves'], cap: 40, dec: 0 },
  stun: { name: '暈眩', g: 'S', r: 4, on: 1, txt: '擋下重壓後有 {v}% 機率擊暈魔物，下次出招晚 2.5 秒', t: [[30, 35], [35, 40], [40, 45], [45, 50]], slots: ['gloves', 'armor'], cap: 50, dec: 0 },
  recoup: { name: '傷口癒合', g: 'S', r: 2, on: 1, txt: '受傷後 3 秒內，回復那次傷害的 {v}%', t: [[2, 3], [3, 5], [5, 7], [7, 10]], slots: ['helm', 'armor'], cap: 10, dec: 0 },
  avoid_hit: { name: '見招拆招', g: 'S', r: 2, on: 1, txt: '被魔物打到時，有 {v}% 機率完全不扣血', t: [[.3, .5], [.5, 1], [1, 1.5], [1.5, 2]], slots: ['armor', 'boots'], cap: 3, dec: 1 },
  burn_dmg: { name: '烈焰加深', g: 'S', r: 3, on: 1, txt: '燒傷每秒傷害 +{v}%（沒有燒傷時沒用）', t: [[4, 8], [8, 14], [14, 20], [20, 30]], slots: ['weapon'], cap: 40, dec: 0 },
  stun_time: { name: '重擊', g: 'S', r: 3, on: 1, txt: '暈眩多延後 {v} 秒（沒有暈眩時沒用）', t: [[.05, .1], [.1, .15], [.15, .2], [.2, .25]], slots: ['gloves', 'armor'], cap: .4, dec: 2 },
  godly: { name: '神聖', tn: ['優越', '魔性', '神聖', '傳奇'], g: 'P', r: 4, on: 1, wm: .6, txt: '武器攻擊力 +{v}%、暴擊率 +{w}%', t: [[.5, 1], [1, 1.5], [1.5, 2], [2, 3]], slots: ['weapon'], cap: 3, dec: 1 }
};
/* 稀有度權重（越稀有越集中在高品質；0＝這個品質不會出現）；金色比照橙色 */
export const RARITY_W = { 1: { green: 100, blue: 100, purple: 90, orange: 80 }, 2: { green: 0, blue: 40, purple: 55, orange: 65 }, 3: { green: 0, blue: 0, purple: 15, orange: 30 }, 4: { green: 0, blue: 0, purple: 0, orange: 30 } };
export const RARITY_NAME = { 1: '常見', 2: '少見', 3: '稀有', 4: '罕見' };
/* 階的機率［擲到最高階, 低一階］，其餘低兩階（不低於 T1）。最高可出現階由裝備等級決定（maxTier） */
export const TIER_P = { green: [.10, .40], blue: [.20, .45], purple: [.30, .45], orange: [.40, .45] };
/* 全身群組上限：條件式傷害 +12%、生存點數 +16（強健＋壯碩×基準生命＋護盾）、防禦點數 +22（堅固＋厚甲%×基準防禦） */
/* k＝邊際效益遞減係數（預留；null＝硬截斷 min(raw, cap)）。老師 2026-12-22 想改成遞減，函式與 k 值之後由數值定案再填，只改 core/gear/affix-sum.js 的 capEffect */
export const GROUP_CAP = { g_dmg: { cap: 12, k: null }, g_hp: { cap: 16, k: null }, g_def: { cap: 22, k: null } };
export const BASE_REF = { hp: 124, def: 116 };   // 換算 % 用的基準（橙 Lv10 +10 骰滿整身，GEAR-SPEC §6.2）
export const PER_SIDE = 2;   // 前綴、後綴各最多 2 條
export const TIER_COLOR = ['#a9a5c8', '#7ed6a8', '#78c8ff', '#ffd86a'];   // T1→T4 越高越亮

/* 星圖台（GDD §19.2／§19.3，建築 wip:'5'，段沒開學生進不去）：六個打法區塊，每區一條 4 顆的鏈，
   只能從靠近中心的第一顆往外點；小星是小數值、大星是同區的加強版。皇冠星（有代價）還沒做，
   等老師定代價再加——先不把沒定的規則寫進資料表。效果欄位由 core/progress/starchart.js 的 starFx 加總，
   戰鬥（screens/battle.js）與結算（screens/hunt.js）只讀加總，不認得個別星星。 */
const chain = (branch, rows) => rows.map(([name, text, fx], i) => ({
  id: `${branch}${i + 1}`, branch, tier: i + 1, big: i === rows.length - 1,
  need: i ? `${branch}${i}` : null, name, text, fx,
}));
export const STAR_BRANCHES = [
  { id: 'dodge', name: '💨 閃避區', nodes: chain('dodge', [
    ['閃避小星一', '閃避成功後，下一題傷害 +10%', { dodgeNext: .10 }],
    ['閃避小星二', '閃避成功後，下一題傷害再 +10%', { dodgeNext: .10 }],
    ['閃避小星三', '閃避成功後，下一題傷害再 +10%', { dodgeNext: .10 }],
    ['借力', '閃避成功後，下一題傷害再 +20%', { dodgeNext: .20 }],
  ]) },
  { id: 'def', name: '🛡 防禦區', nodes: chain('def', [
    ['防禦小星一', '防禦成功，回血 5', { defHeal: 5 }],
    ['防禦小星二', '防禦成功，再多回血 5', { defHeal: 5 }],
    ['防禦小星三', '防禦成功，再多回血 5', { defHeal: 5 }],
    ['不動如山', '防禦成功，再多回血 15', { defHeal: 15 }],
  ]) },
  { id: 'power', name: '⚔ 力量區', nodes: chain('power', [
    ['力量小星一', '傷害 +3%', { dmg: .03 }],
    ['力量小星二', '傷害再 +3%', { dmg: .03 }],
    ['力量小星三', '傷害再 +3%', { dmg: .03 }],
    ['全力', '傷害再 +8%', { dmg: .08 }],
  ]) },
  { id: 'focus', name: '🎯 專注區', nodes: chain('focus', [
    ['專注小星一', '一題全對，傷害 +5%', { perfect: .05 }],
    ['專注小星二', '一題全對，傷害再 +5%', { perfect: .05 }],
    ['專注小星三', '一題全對，傷害再 +5%', { perfect: .05 }],
    ['沉穩', '一題全對，傷害再 +10%', { perfect: .10 }],
  ]) },
  { id: 'status', name: '🧪 狀態區', nodes: chain('status', [
    ['狀態小星一', '傷害 +2%', { dmg: .02 }],
    ['狀態小星二', '傷害再 +2%', { dmg: .02 }],
    ['狀態小星三', '傷害再 +2%', { dmg: .02 }],
    ['狀態專家', '傷害再 +6%', { dmg: .06 }],
  ]) },
  { id: 'treasure', name: '💰 寶藏區', nodes: chain('treasure', [
    ['寶藏小星一', '打完拿到的字元 +5%', { coin: .05 }],
    ['寶藏小星二', '字元再 +5%', { coin: .05 }],
    ['寶藏小星三', '字元再 +5%', { coin: .05 }],
    ['寶物獵人', '字元再 +10%', { coin: .10 }],
  ]) },
];
export const STAR_NODES = Object.fromEntries(STAR_BRANCHES.flatMap(b => b.nodes.map(n => [n.id, n])));

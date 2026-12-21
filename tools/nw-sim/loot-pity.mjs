/* 掉裝備「隱性保底」模擬：直接用遊戲真正的 core/gear/loot.js（lootAfterWin），比「沒保底」與「有保底」。
   用法：node tools/nw-sim/loot-pity.mjs [--reps 20000] [--region grass|forest|mix] [--elite 0.04] [--ps 6 --ph 12 --os 25 --oh 45]
   N 場＝打贏 N 場（輸了、逃走不掉）。每場挑魔物（咕咕／菇菇／泡泡蛙／炎牙狼）與星級，星級權重是假設：[15,20,25,25,15]。
   輸出：打 N 場至少 1 件紫（橙）的機率、平均第一件紫（橙）是第幾場、長期（每件掉落）各色比例、保底強制的占比。 */
import { LOOT_PITY } from '../../data/loot-pity.js';
globalThis.location = { hostname: 'localhost' }; globalThis.window = { __NW_LOOT__: true };
const { lootAfterWin, lootPool, LOOT_TABLE } = await import('../../core/gear/loot.js');

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : +args[i + 1]; };
const sopt = (k, d) => { const i = args.indexOf(k); return i < 0 ? d : args[i + 1]; };
const REPS = opt('--reps', 20000), ELITE = opt('--elite', 0.04), REGION = sopt('--region', 'mix'), HARD = args.includes('--hard');
if (args.includes('--ps')) { LOOT_PITY.purple.start = opt('--ps', 6); LOOT_PITY.purple.hard = opt('--ph', 12); LOOT_PITY.orange.start = opt('--os', 25); LOOT_PITY.orange.hard = opt('--oh', 45); }
const DIFF = HARD ? { dropBase: 0.37, dropPity: 0.16 } : {};
const mulberry = a => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const MKS_ = 0, MKS = { grass: ['coo', 'shroom', 'frog'], forest: ['coo', 'shroom', 'wolf'] }, SW = sopt('--stars', 'mid') === 'low' ? [45, 30, 15, 8, 2] : [15, 20, 25, 25, 15];   // low＝只打低星的慢熟玩家
const pickStar = r => { let x = r() * 100; for (let i = 0; i < 5; i++) if ((x -= SW[i]) < 0) return i + 1; return 5; };
const Ns = [20, 50, 100, 150], MAXN = 150;

function runMode(pity, seed0) {
  const saved = JSON.parse(JSON.stringify(LOOT_PITY));
  if (!pity) { LOOT_PITY.purple.start = LOOT_PITY.orange.start = LOOT_PITY.purple.hard = LOOT_PITY.orange.hard = 1e9; }
  const firstP = [], firstO = [], colors = { gray: 0, green: 0, blue: 0, purple: 0, orange: 0 }; let drops = 0, forced = 0;
  const hitP = Ns.map(() => 0), hitO = Ns.map(() => 0), cnt = Ns.map(() => 0);
  for (let rep = 0; rep < REPS; rep++) {
    const r = mulberry(seed0 + rep * 7919), rk = REGION === 'mix' ? (rep % 2 ? 'forest' : 'grass') : REGION, nw = { gear: [], bpDry: {}, eq: {} };
    let fp = null, fo = null;
    for (let n = 1; n <= MAXN; n++) {
      nw.gear.length = 0;   // 背包不滿：只看掉什麼
      const mk = MKS[rk][Math.floor(r() * 3)], elite = r() < ELITE;
      const d = lootAfterWin(nw, { rk, mk, star: pickStar(r), elite }, r, DIFF);
      if (d) { drops++; colors[d.c]++; if (d.c === 'purple' || d.c === 'orange') { if (fp === null) fp = n; } if (d.c === 'orange' && fo === null) fo = n; }
      Ns.forEach((N, i) => { if (n === N) { cnt[i]++; if (fp !== null) hitP[i]++; if (fo !== null) hitO[i]++; } });
    }
    firstP.push(fp ?? MAXN + 1); firstO.push(fo ?? MAXN + 1);
  }
  Object.assign(LOOT_PITY.purple, saved.purple); Object.assign(LOOT_PITY.orange, saved.orange);
  const avg = a => (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1), pct = x => (x * 100).toFixed(1) + '%';
  const worst = a => Math.max(...a);
  return { hitP: hitP.map((h, i) => h / cnt[i]), hitO: hitO.map((h, i) => h / cnt[i]), avgP: avg(firstP), avgO: avg(firstO), worstP: worst(firstP), worstO: worst(firstO), colors, drops, pct };
}
const off = runMode(false, 1), on = runMode(true, 1), pct = on.pct;
console.log(`區域 ${REGION}　菁英 ${ELITE}　${HARD ? '困難' : '一般'}　reps ${REPS}　保底 紫 ${LOOT_PITY.purple.start}→${LOOT_PITY.purple.hard}　橙 ${LOOT_PITY.orange.start}→${LOOT_PITY.orange.hard}（單位：掉落件數）`);
console.log('打 N 場（贏）至少 1 件「紫以上」：'); Ns.forEach((N, i) => console.log(`  ${N} 場　無保底 ${pct(off.hitP[i])}　有保底 ${pct(on.hitP[i])}`));
console.log('打 N 場至少 1 件「橙」：'); Ns.forEach((N, i) => console.log(`  ${N} 場　無保底 ${pct(off.hitO[i])}　有保底 ${pct(on.hitO[i])}`));
console.log(`平均第一件紫以上：無 ${off.avgP} 場／有 ${on.avgP} 場（最慢 ${off.worstP}／${on.worstP}；151＝150 場內沒出）`);
console.log(`平均第一件橙：無 ${off.avgO} 場／有 ${on.avgO} 場（最慢 ${off.worstO}／${on.worstO}）`);
for (const [name, m] of [['無保底', off], ['有保底', on]]) console.log(`長期掉落分布 ${name}：` + Object.entries(m.colors).map(([c, n]) => `${c} ${pct(n / m.drops)}`).join('　') + `　（每 ${REPS} 人×150 場共 ${m.drops} 件）`);

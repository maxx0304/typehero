/* 樣稿用：每個稱號「做到幾次／要幾次」從存檔哪一格來。沒列在這裡的，存檔只記有或沒有，算不出進度。
   為什麼獨立一檔：給程式部施工時照抄，也讓 node 能直接拿來跟 core/progress/words.js 的 test 比對（算滿＝拿到）。 */
import { MONSTERS } from '../../data/monsters.js';
import { GEAR_SLOTS } from '../../data/gear.js';
import { WORD_ROWS } from '../../data/words.js';
import { normalizeNw } from '../../core/save/normalize.js';
import { checkWords } from '../../core/progress/words.js';

const mons = Object.keys(MONSTERS).filter(k => !MONSTERS[k].wip), met = (n, L) => L.filter(k => (n.dex[k] || 0) > 0).length;
const P = {};
const add = (f, o) => Object.entries(o).forEach(([id, max]) => { P[id] = n => [Math.min(max, f(n) || 0), max]; });
add(n => n.hr, { skilled: 5, senior: 10, expert: 15, ace: 20, legend: 30, master: 40, peak: 50 });
add(n => n.stat.wins, { brave: 10, hundred: 50, wins100: 100, wins300: 300 });
add(n => n.stat.dodgeOk, { afterimage: 30, dodge100: 100, dodge300: 300 });
add(n => n.stat.defOk, { mountain: 30, def100: 100, def300: 300 });
add(n => n.stat.hardWins, { hard1: 1, hard10: 10, hard30: 30 });
add(n => n.zone.grass, { grass: 5 });
add(n => met(n, mons), { wise: mons.length });
add(n => met(n, ['coo', 'frog', 'shroom']), { tester: 3 });
add(n => Math.max(0, ...Object.values(n.dex)), { dex10: 10, dex50: 50 });
add(n => Object.values(n.fb || {}).filter(v => v === 1).length, { critic: 3 });
add(n => n.bugs, { bughunter: 1, bugmaster: 5 });
add(n => n.bugScore, { bug1: 1, bug3: 3, bug5: 5, bug10: 10 });
add(n => ['dodge', 'defend', 'attack'].filter(k => n.tut && n.tut[k]).length, { grad: 3 });
add(n => n.perfect, { exact: 1, perfect10: 10, perfect50: 50 });
add(n => n.forge && n.forge.made, { smith1: 1, smith5: 5 });
add(n => n.forge && n.forge.ups, { forgeup10: 10, forgeup50: 50 });
add(n => Math.max(0, ...(n.gear || []).map(g => g.p || 0)), { shiny: 5 });
add(n => n.elite && n.elite.won, { elite1: 1, elite3: 3, elite10: 10, elite30: 30 });
add(n => n.shop && n.shop.spent, { spend1000: 1000, spend5000: 5000 });
add(n => n.loop && n.loop.n, { loop10: 10, loop30: 30, loop100: 100 });
add(n => GEAR_SLOTS.filter(([s]) => n.eq && n.eq[s]).length, { fullset: GEAR_SLOTS.length });
WORD_ROWS.filter(r => r.wk && r.n).forEach(r => add(n => n.wwin && n.wwin[r.wk], { [r.id]: r.n }));
export const PROG = P;

/* 樣稿的假學生：數字是示範，拿到沒由遊戲自己的 checkWords 判斷 */
export const SAVE = normalizeNw({
  v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hr: 25, starterPack: 1, perfect: 7, tut: { dodge: 1, defend: 1, attack: 1 },
  stat: { wins: 73, dodgeOk: 142, defOk: 88, hardWins: 4 }, zone: { grass: 5, forest: 3 }, dex: { coo: 41, frog: 20, shroom: 12 },
  used: { staff: 1, bow: 1 }, wwin: { dagger: 46, staff: 8, bow: 3, crossbow: 0 }, forge: { ups: 18, top: 7, made: 0, gift: 0 }, quest: { done: ['1-0', '1-3'] },
  elite: { won: 2 }, shop: { spent: 640 }, loop: { n: 6 }
});
checkWords(SAVE);

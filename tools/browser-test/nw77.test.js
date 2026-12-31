/* 主線 1-7 的綠色初心武器補發（core/progress/starter-green.js）：進村補一把並跳提示、重進不會再補；背包滿先欠著 */
const { chromium } = require('playwright'); const { openGame } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const DONE = ['1-0', '1-0a', '1-1', '1-1u', '1-2', '1-2u', '1-3', '1-4', '1-6', '1-7'];
const save = async p => { await p.waitForTimeout(1500); return p.evaluate(() => { const k = Object.keys(window.__FS).find(x => x.startsWith('mg_scores/') && window.__FS[x].nw), n = window.__FS[k].nw; return { sg: n.quest.sg || 0, n: n.gear.length, coins: n.coins, green: n.gear.filter(g => g.k === 'w_' + n.starter && g.c === 'green').length }; }); };
const toastHas = (p, t) => p.waitForFunction(x => document.getElementById('toast-body').textContent.includes(x), t, { timeout: 9000 }).then(() => true, () => false);
(async () => {
  const b = await chromium.launch(); const start = [{ id: 's0', k: 'w_dagger', c: 'gray', p: 0, s: 1 }], eq = { weapon: 's0' };
  const run = async (name, gear, f) => { const c = await b.newContext({ viewport: { width: 1200, height: 800 } }); const p = await openGame(c, { events: false, unread: false, nw: { starter: 'dagger', gear, eq, quest: { done: DONE } } }); await f(p); ok(!p.errs.length, name + '：沒有錯誤 ' + p.errs.join('|')); await c.close(); };
  await Promise.all([
    run('漏發', start, async p => { const t = await toastHas(p, '綠色的初心武器放進背包了'); ok(t, '進村跳提示'); const s = await save(p); ok(s.green === 1 && s.sg === 1, '補了一把：' + JSON.stringify(s)); }),
    run('背包滿', start.concat(Array.from({ length: 99 }, (_, i) => ({ id: 'x' + i, k: 'wolf_mail', c: 'gray', p: 0, lv: 1, r: 50 }))), async p => { const t = await toastHas(p, '背包滿了'); ok(t, '背包滿：提醒去清空位'); const s = await save(p); ok(s.n === 100 && s.green === 0 && !s.sg, '先欠著：' + JSON.stringify(s)); })
  ]);
  await b.close(); console.log(fails ? fails + ' 項失敗' : '全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

/* 新同學第一天可以一路打到草原 ★3（主線 1-4），★4 起才寫「明天再來」（老師 2027-01-02）。
   鎖星是在委託板與開打時擋的，afterHunt 會繞過，所以要真的從委託板按到進戰鬥。 */
const { chromium } = require('playwright'); const OUT = process.argv[2] || require('os').tmpdir();
const { openGame } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const win = (p, star) => p.evaluate(async star => {
  window.__NWG.afterHunt({ result: 'win', rk: 'grass', mk: 'coo', star, secs: 90, live: 90, accuracy: .95, answered: 20, dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: {}, tier: 'B', weapon: 'dagger', valid: true, lvAcc: true, t0: Date.now() });
  await new Promise(r => setTimeout(r, 800));
  const el = document.getElementById('nw-result'), t = el ? el.textContent : ''; if (el) el.remove();
  return t;
}, star);

(async () => {
  const { MAIN_QUEST_ROWS } = await import('../../data/quests.js');
  const done = MAIN_QUEST_ROWS.slice(0, MAIN_QUEST_ROWS.findIndex(q => q.id === '1-4')).map(q => q.id);
  const nw = extra => Object.assign({ hr: 5, quest: { done: [...done] }, zone: { grass: 0, forest: 0 }, boards: {}, board: null, day: { d: 0, n: 0, work: 0, st: 0, ws: 0 } }, extra);
  const b = await chromium.launch(), errs = [];

  /* 預設的委託板（一次 4 張）：打贏 ★1、★2（今天 2 顆了），★3 照樣能按到進戰鬥 */
  const p = await openGame(b, { out: OUT, flags: { __BOARD_ROT__: true }, nw: nw() });
  for (const star of [1, 2]) ok(!(await win(p, star)).includes('新星開完了'), '★' + star + ' 結算不寫新星開完了');
  ok((await p.evaluate(() => window.__NWG.nw.day.st)) === 2, '今天已經開了 2 顆');
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('.qs:not(.lock)');
  const card = p.locator('.qs[data-q^="grass:"][data-q$=":3"]').first();
  ok(await card.count() === 1 && !(await card.textContent()).includes('明天再來'), '板上有草原 ★3、沒有「明天再來」');
  await card.click();
  ok(await p.$eval('[data-go]', e => !e.disabled), '「狩獵」按得下去');
  await p.click('[data-go]'); await p.click('[data-pstart], [data-act="startroom"]');
  ok(await p.waitForSelector('#nwb-root', { timeout: 20000 }).then(() => true, () => false), '★3 真的開打');
  errs.push(...p.errs); await p.close();

  /* 打贏 ★3：1-4 完成、結算寫開完了、★4 鎖住 */
  const q = await openGame(b, { out: OUT, nw: nw({ zone: { grass: 2, forest: 0 } }) });
  await q.evaluate(async () => { const T = await import('./core/util/time.js'); window.__NWG.nw.day = { d: T.twDay(Date.now()), n: 2, work: 0, st: 2, ws: 0 }; });
  ok((await win(q, 3)).includes('新星開完了'), '★3 結算寫新星開完了');
  ok((await q.evaluate(() => window.__NWG.nw.quest.done.includes('1-4'))), '主線 1-4 完成');
  await q.click('.vb[data-bld="board"]'); await q.waitForSelector('.qs:not(.lock)');
  const t4 = await q.textContent('.qs[data-q="grass:coo:4"]'), t3 = await q.textContent('.qs[data-q="grass:coo:3"]');
  ok(t4.includes('明天再來') && !t3.includes('明天再來'), '委託板：★4 明天再來、★3 不寫');
  errs.push(...q.errs);

  ok(!errs.length, '沒有頁面錯誤 ' + errs.join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();

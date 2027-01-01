/* 新同學第一天可以一路打到草原 ★3（主線 1-4），★4 起才寫「明天再來」（老師 2027-01-02）。 */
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
  const b = await chromium.launch();
  const p = await openGame(b, { out: OUT, nw: { zone: { grass: 0, forest: 0 }, boards: {}, board: null, day: { d: 0, n: 0, work: 0, st: 0, ws: 0 } } });
  for (const star of [1, 2, 3]) {
    const t = await win(p, star);
    ok((await p.evaluate(() => window.__NWG.nw.zone.grass)) === star, '草原 ★' + star + ' 打贏有記錄');
    ok(t.includes('新星開完了') === (star === 3), '★' + star + ' 結算' + (star === 3 ? '寫新星開完了' : '不寫新星開完了'));
  }
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('.qs:not(.lock)');
  const t4 = await p.textContent('.qs[data-q="grass:coo:4"]'), t3 = await p.textContent('.qs[data-q="grass:coo:3"]');
  ok(t4.includes('明天再來') && !t3.includes('明天再來'), '委託板：★4 明天再來、★3 不寫');
  ok(!p.errs.length, '沒有頁面錯誤 ' + p.errs.join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();

/* 維修 M2／M3（docs/maintenance/BUGS.md）：結算畫面的兩句話。
   M2：打贏菁英的加碼材料要寫「打倒菁英」，不能寫成「認真打字滿 10 分鐘」。
   M3：打贏草原 ★5 開了森林、但今天的新星用完了，要講「森林開了、明天能打」。 */
const { chromium } = require('playwright'); const OUT = process.argv[2] || require('os').tmpdir();
const { openGame } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const RES = { rk: 'grass', mk: 'coo', star: 5, diff: 'normal', result: 'win', secs: 100, live: 90, accuracy: 0.95, answered: 20, valid: true, lvAcc: true, fEff: 1, dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: {}, tier: 'B', weapon: 'dagger', flow: 'normal', party: 0, elite: 0 };

const finish = async (p, o) => {
  await p.evaluate(([res, o]) => {
    const nw = window.__NWG.nw;
    if (o.zone) Object.assign(nw.zone, o.zone);
    if (o.day) nw.day = { d: 999999, n: 1, work: 0, st: o.day, ws: 0 };
    window.__NWG.afterHunt(Object.assign({}, res, { t0: Date.now() }));
  }, [Object.assign({}, RES, o.res), o]);
  await p.waitForSelector('#nw-result');
  return p.textContent('#nw-result');
};

(async () => {
  const b = await chromium.launch();

  const p = await openGame(b, { out: OUT });
  const elite = await finish(p, { res: { elite: 1 } });
  ok(/打倒菁英多拿/.test(elite), 'M2 菁英加碼寫「打倒菁英多拿」');
  ok(!/認真打字滿 10 分鐘/.test(elite), 'M2 菁英加碼不寫「認真打字」');
  ok(p.errs.length === 0, '無 console error ' + p.errs.slice(0, 2).join('|'));
  await p.close();

  const q = await openGame(b, { out: OUT });
  const open = await finish(q, { zone: { grass: 4, forest: 0 }, day: 1 });
  ok(/迷霧森林開了/.test(open) && /明天/.test(open), 'M3 開了森林但新星用完：結算講森林開了、明天能打');
  await q.close();

  const r = await openGame(b, { out: OUT });
  const early = await finish(r, { zone: { grass: 2, forest: 0 }, day: 1, res: { star: 3 } });
  ok(!/迷霧森林開了/.test(early) && /今天的 2 顆新星都開完了/.test(early), 'M3 沒開新區域時照原本的話');
  await b.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

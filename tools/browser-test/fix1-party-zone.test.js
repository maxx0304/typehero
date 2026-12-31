/* 組隊不跳關（老師 2026-12-31）：打不到的區域／星級照樣可以一起打、獎勵照拿，但不寫 zone、不算新星。
   案例 1 走真的房間流程；2～5 直接餵結算（finishHunt），房主與隊友用同一段。 */
const { chromium } = require('playwright'); const OUT = process.argv[2] || require('os').tmpdir();
const { openGame, CLASS } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const FSM = 'https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js';
const HOST = CLASS + '_9號', ROOM = 'mg_rooms/' + HOST;
const member = dmg => ({ name: '同學甲', cls: CLASS, chibi: { style: 1, hair: 2, skin: 1 }, wk: 'dagger', ready: true, dmg, j: 1, t: Date.now() });
const put = (p, k, v) => p.evaluate(async a => { const m = await import(a.FSM); await m.setDoc(m.doc({ db: null }, a.k), a.v, { merge: true }); }, { FSM, k, v });
/* 一場結算：回傳結算後的森林／草原星級、今天開了幾顆新星、有沒有拿到獎勵 */
const hunt = (p, o) => p.evaluate(o => {
  const X = window.__NWG, n0 = X.nw.dex[o.mk] || 0;
  const res = Object.assign({ result: 'win', secs: 90, live: 90, accuracy: .95, answered: 20, dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: {}, tier: 'B', weapon: 'dagger', valid: true, lvAcc: true, party: 2, t0: Date.now() }, o);
  const sum = X.finishHunt(res);
  return { grass: X.nw.zone.grass || 0, forest: X.nw.zone.forest || 0, st: X.nw.day.st || 0, newStar: !!sum.newStar, exp: sum.exp, coins: sum.coins, drops: sum.drops.length, dex: (X.nw.dex[o.mk] || 0) - n0 };
}, o);
const rewarded = r => r.exp > 0 && r.coins > 0 && r.drops > 0 && r.dex === 1;

(async () => {
  const b = await chromium.launch();
  const open = nw => openGame(b, { out: OUT, nw: Object.assign({ boards: {}, board: null, day: { d: 0, n: 0, work: 0, st: 0, ws: 0 } }, nw) });
  const errs = [];

  /* 案例 1：草原 ★3 加入森林 ★3 房間（森林還沒開） */
  {
    const p = await openGame(b, { out: OUT, nw: { zone: { grass: 3, forest: 0 }, boards: {}, board: null }, seed: {
      [ROOM]: { host: '同學甲', cls: CLASS, mk: 'wolf', rk: 'forest', star: 3, lv: 16, state: 'open', n: 2, members: [HOST], diff: 'normal', t: Date.now() },
      [ROOM + '/members/' + HOST]: member(0)
    } });
    await p.click('.vb[data-bld="board"]'); await p.click('.nwbd-tab[data-tab="rooms"]'); await p.waitForTimeout(1200);
    ok(((await p.textContent('#board')) || '').includes('迷霧森林還沒開'), '房間列表寫明森林還沒開');
    const join = await p.$('[data-join]');
    ok(!!join, '照樣可以加入');
    if (join) {
      await join.evaluate(e => e.click());
      await p.waitForSelector('[data-slots]', { timeout: 8000 });
      ok((await p.textContent('body')).includes('迷霧森林還沒開，這場獎勵照拿，不算開新星。'), '等待室寫明不算開新星');
      await put(p, ROOM, { state: 'fighting', go: Date.now() + 1500, t: Date.now() });
      await p.waitForTimeout(4500);
      await put(p, ROOM + '/members/' + HOST, member(999999));
      await p.waitForSelector('#nw-result', { timeout: 20000 });
      const t = await p.textContent('#nw-result');
      ok(t.includes('討伐成功') && t.includes('不算開新星'), '結算：討伐成功，寫明不算開新星');
      const z = await p.evaluate(() => Object.assign({ st: window.__NWG.nw.day.st }, window.__NWG.nw.zone));
      ok(!z.forest && z.grass === 3 && !z.st, '沒寫 zone.forest、沒扣今天的新星 → ' + JSON.stringify(z));
    }
    errs.push(...p.errs); await p.close();
  }
  /* 案例 1b／1c：今天的新星用完了。打不到的房間照樣進得了戰鬥；打得到的下一星仍然擋 */
  for (const [star, rk, mk, allowed] of [[3, 'forest', 'wolf', true], [4, 'grass', 'coo', false]]) {
    const p = await openGame(b, { out: OUT, nw: { zone: { grass: 3, forest: 0 }, boards: {}, board: null }, seed: {
      [ROOM]: { host: '同學甲', cls: CLASS, mk, rk, star, lv: 6, state: 'open', n: 2, members: [HOST], diff: 'normal', t: Date.now() },
      [ROOM + '/members/' + HOST]: member(0)
    } });
    await p.evaluate(async () => { const T = await import('./core/util/time.js'); window.__NWG.nw.day = { d: T.twDay(Date.now()), n: 2, work: 0, st: 2, ws: 0 }; });
    await p.click('.vb[data-bld="board"]'); await p.click('.nwbd-tab[data-tab="rooms"]'); await p.waitForTimeout(1200);
    await p.$eval('[data-join]', e => e.click()); await p.waitForTimeout(1500);
    if (!allowed) { ok(!(await p.$('[data-slots]')), '新星用完、打得到的下一星：擋下'); errs.push(...p.errs); await p.close(); continue; }
    ok(!!(await p.$('[data-slots]')), '新星用完、打不到的房間：加得進去');
    await put(p, ROOM, { state: 'fighting', go: Date.now() + 1500, t: Date.now() });
    await p.waitForTimeout(4500);
    await put(p, ROOM + '/members/' + HOST, member(999999));
    const got = await p.waitForSelector('#nw-result', { timeout: 15000 }).then(() => true, () => false);
    ok(got, '新星用完、打不到的房間：真的打得到結算');
    const z = await p.evaluate(() => Object.assign({ st: window.__NWG.nw.day.st }, window.__NWG.nw.zone));
    ok(!z.forest && z.st === 2, '沒寫 zone.forest、新星次數不變 → ' + JSON.stringify(z));
    errs.push(...p.errs); await p.close();
  }
  /* 案例 2：草原 ★3 打草原 ★5 */
  {
    const p = await open({ zone: { grass: 3, forest: 0 } });
    const r = await hunt(p, { rk: 'grass', mk: 'coo', star: 5 });
    ok(r.grass === 3 && !r.st && !r.newStar, '草原 ★3 打 ★5：不寫 zone、不算新星 → ' + JSON.stringify(r));
    ok(rewarded(r), '獎勵照拿');
    errs.push(...p.errs); await p.close();
  }
  /* 案例 3：草原 ★4 打草原 ★5（下一顆星）→ 照舊開星，森林要打得開 */
  {
    const p = await open({ zone: { grass: 4, forest: 0 } });
    const r = await hunt(p, { rk: 'grass', mk: 'coo', star: 5 });
    ok(r.grass === 5 && r.st === 1 && r.newStar, '草原 ★4 打 ★5：開星、扣 1 次新星 → ' + JSON.stringify(r));
    const f = await hunt(p, { rk: 'forest', mk: 'wolf', star: 1 });
    ok(f.forest === 1 && f.st === 2, '接著打得到森林 ★1 → ' + JSON.stringify(f));
    errs.push(...p.errs); await p.close();
  }
  /* 案例 4：單人打下一顆星 */
  {
    const p = await open({ zone: { grass: 2, forest: 0 } });
    const r = await hunt(p, { rk: 'grass', mk: 'coo', star: 3, party: 0 });
    ok(r.grass === 3 && r.st === 1 && r.newStar && rewarded(r), '單人打贏下一顆星：照舊 → ' + JSON.stringify(r));
    errs.push(...p.errs); await p.close();
  }
  /* 案例 5：重打舊星 */
  {
    const p = await open({ zone: { grass: 4, forest: 0 } });
    const r = await hunt(p, { rk: 'grass', mk: 'coo', star: 2 });
    ok(r.grass === 4 && !r.st && !r.newStar && rewarded(r), '重打舊星：星級不變、獎勵照拿 → ' + JSON.stringify(r));
    errs.push(...p.errs); await p.close();
  }
  /* 案例 6：打不到的星不寫 fastMk（任務 2-2／3-2 看它）；打得到的照舊寫 */
  {
    const p = await open({ zone: { grass: 5, forest: 0 }, fastMk: {} });
    const fm = () => p.evaluate(() => Object.assign({}, window.__NWG.nw.fastMk));
    await hunt(p, { rk: 'forest', mk: 'wolf', star: 5, party: 0 });
    ok(!('wolf:5' in await fm()), '森林沒打過就打贏 ★5：不寫 fastMk → ' + JSON.stringify(await fm()));
    await hunt(p, { rk: 'forest', mk: 'wolf', star: 1, party: 0 });
    ok((await fm())['wolf:1'] === 90 && !('wolf:5' in await fm()), '打得到的森林 ★1：照舊寫 fastMk → ' + JSON.stringify(await fm()));
    errs.push(...p.errs); await p.close();
  }
  ok(errs.length === 0, '無 console error ' + errs.slice(0, 2).join('|'));
  await b.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

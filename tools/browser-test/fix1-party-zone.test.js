/* 特徵測試 KNOWN-ISSUE（docs/maintenance/BUGS.md M9）：森林還沒開的同學加入別人的森林房間。
   斷言的是「現在的行為」（進得去、打贏會寫 zone.forest）。要不要擋由老師決定；擋下來之後把斷言反過來。 */
const { chromium } = require('playwright'); const OUT = process.argv[2] || require('os').tmpdir();
const { openGame, CLASS } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const FSM = 'https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js';
const HOST = CLASS + '_9號', ROOM = 'mg_rooms/' + HOST;
const member = dmg => ({ name: '同學甲', cls: CLASS, chibi: { style: 1, hair: 2, skin: 1 }, wk: 'dagger', ready: true, dmg, j: 1, t: Date.now() });
const put = (p, k, v) => p.evaluate(async a => { const m = await import(a.FSM); await m.setDoc(m.doc({ db: null }, a.k), a.v, { merge: true }); }, { FSM, k, v });

(async () => {
  const b = await chromium.launch();
  const p = await openGame(b, { out: OUT, nw: { zone: { grass: 3, forest: 0 }, boards: {}, board: null }, seed: {
    [ROOM]: { host: '同學甲', cls: CLASS, mk: 'wolf', rk: 'forest', star: 3, lv: 16, state: 'open', n: 2, members: [HOST], diff: 'normal', t: Date.now() },
    [ROOM + '/members/' + HOST]: member(0)
  } });
  const zone = () => p.evaluate(() => Object.assign({}, window.__NWG.nw.zone));
  ok((await zone()).grass === 3 && !(await zone()).forest, '前提：草原 ★3、森林還沒開');
  await p.click('.vb[data-bld="board"]'); await p.click('.nwbd-tab[data-tab="rooms"]'); await p.waitForTimeout(1200);
  const join = await p.$('[data-join]');
  ok(!!join, 'KNOWN-ISSUE：房間列表給森林房間「加入」鈕');
  if (join) {
    await join.evaluate(e => e.click());
    await p.waitForSelector('[data-slots]', { timeout: 8000 });
    ok((await p.textContent('body')).includes('迷霧森林'), 'KNOWN-ISSUE：進得了森林房間的等待室');
    await put(p, ROOM, { state: 'fighting', go: Date.now() + 1500, t: Date.now() });
    await p.waitForTimeout(4500);
    await put(p, ROOM + '/members/' + HOST, member(999999));   // 房主把魔物打完，隊友這邊跟著贏
    await p.waitForSelector('#nw-result', { timeout: 20000 });
    ok((await p.textContent('#nw-result')).includes('討伐成功'), '隊友結算是討伐成功');
    const z = await zone();
    ok(z.forest === 3 && z.grass === 3, 'KNOWN-ISSUE：打贏直接寫 zone.forest=3（草原仍是 ★3）→ ' + JSON.stringify(z));
  }
  ok(p.errs.length === 0, '無 console error ' + p.errs.slice(0, 2).join('|'));
  await b.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

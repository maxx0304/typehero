/* SPEC-CLEANUP-1 驗收：圖鑑沒有「圖紙」、三張稱號卡沒有打造、老師補發菁英不給圖紙、一天新星提示寫幾顆。 */
const { chromium } = require('playwright'); const OUT = process.argv[2] || require('os').tmpdir();
const { openGame, BASE } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await chromium.launch();
  const w = await b.newPage(); const errs = []; w.on('pageerror', e => errs.push(e.message));
  await w.goto((process.env.TH_BASE || BASE || 'http://localhost:8765') + '/wiki.html'); await w.waitForTimeout(2500);
  const tabs = await w.$$eval('nav button, nav a, [data-tab]', els => els.map(e => e.textContent));
  ok(tabs.some(t => t.includes('材料')) && !tabs.some(t => t.includes('圖紙')), '分頁叫「材料」：' + tabs.join('｜'));
  const clickTab = t => w.evaluate(t => { const e = [...document.querySelectorAll('nav button, nav a, [data-tab]')].find(e => e.textContent.includes(t)); if (e) e.click(); }, t);
  for (const t of ['材料', '稱號', '武器']) {
    await clickTab(t); await w.waitForTimeout(500);
    const text = await w.evaluate(() => document.body.innerText);
    const bad = (text.match(/.{0,20}(圖紙|打造|怕[^，。]*比較痛).{0,20}/g) || []).filter(x => !/舊|以前/.test(x));
    ok(text.length > 100 && !bad.length, `圖鑑「${t}」沒有圖紙／打造：${bad.slice(0, 3).join('｜')}`);
  }
  ok(errs.length === 0, '圖鑑無錯誤 ' + errs.slice(0, 2).join('|'));

  const p = await openGame(b, { out: OUT });
  const r = await p.evaluate(async () => {
    const X = window.__NWG; X.nw.bp.length = 0;
    const D = await import('./core/progress/words.js');
    X.nw.words = []; X.nw.forge.ups = 1; X.nw.forge.made = 0;
    const got = D.checkWords(X.nw);
    return { got: got.join(','), words: X.nw.words.join(',') };
  });
  ok(r.words.includes('smith1') && !r.words.includes('smith5'), '強化 1 次：拿到見習鐵匠、沒有鐵匠 → ' + r.got);
  /* S9：老師補發菁英獎勵，不給圖紙也不寫圖紙 */
  await p.evaluate(() => { const nw = window.__NWG.nw; nw.bp.length = 0; const t = Date.now() - 500;
    const id = Object.keys(window.__FS).find(k => k.startsWith('mg_scores/')).split('/')[1];
    window.__FS['mg_mail/el1'] = { aud: ['id:' + id], title: 'el1', body: '', items: [{ type: 'elite', n: 3 }], from: '老師', sendAt: t, expireAt: 0, t, src: 'manual' }; });
  await p.click('.vb[data-bld="mail"]'); await p.waitForSelector('#nw-mail [data-claim="el1"]', { timeout: 8000 });
  await p.click('#nw-mail [data-claim="el1"]'); await p.waitForSelector('#nw-gift', { timeout: 6000 });
  const gift = await p.textContent('#nw-gift'), bp = await p.evaluate(() => window.__NWG.nw.bp.length);
  ok(gift.includes('菁英獎勵') && !gift.includes('圖紙') && bp === 0, `S9：補發菁英不給圖紙（bp=${bp}）`);
  ok(p.errs.length === 0, '無 console error ' + p.errs.slice(0, 2).join('|'));
  /* 組隊房間的菁英說明：房主與隊員都有，一般房間沒有 */
  const NOTE = '打贏菁英不會打開新的星；要開下一星，請打委託單。', noteOf = q => q.evaluate(() => (document.querySelector('[data-elite-note]') || {}).textContent || '');
  const host = await openGame(b, { out: OUT, viewport: { width: 1366, height: 768 } });
  await host.click('.vb[data-bld="board"]'); await host.click('[data-elite]'); await host.waitForSelector('#nw-elite-ask'); await host.keyboard.press('Enter');
  await host.waitForSelector('[data-slots]', { timeout: 8000 }); await host.waitForTimeout(800);
  ok(await noteOf(host) === NOTE, '房主：菁英房間寫著不算開新的星');
  await host.screenshot({ path: OUT + '/nw79-elite-room.png' }); errs.push(...host.errs); await host.close();
  const ROOM = 'mg_rooms/五年級3班_9號', HOST = '五年級3班_9號';
  for (const elite of [true, false]) {
    const g = await openGame(b, { out: OUT, seed: {
      [ROOM]: Object.assign({ host: '同學甲', cls: '五年級3班', mk: 'wolf', rk: 'forest', star: 3, lv: 16, state: 'open', n: 2, members: [HOST], diff: 'normal', t: Date.now() }, elite ? { elite: { s: 3 } } : {}),
      [ROOM + '/members/' + HOST]: { name: '同學甲', cls: '五年級3班', chibi: { style: 1, hair: 2, skin: 1 }, wk: 'dagger', ready: true, dmg: 0, j: 1, t: Date.now() } } });
    await g.click('.vb[data-bld="board"]'); await g.click('.nwbd-tab[data-tab="rooms"]'); await g.waitForTimeout(1200);
    await g.$eval('[data-join]', e => e.click()); await g.waitForSelector('[data-slots]', { timeout: 8000 });
    ok(await noteOf(g) === (elite ? NOTE : ''), elite ? '隊員：菁英房間寫著不算開新的星' : '一般房間沒有菁英說明');
    errs.push(...g.errs); await g.close();
  }
  ok(errs.length === 0, '房間無 console error ' + errs.slice(0, 2).join('|'));
  await b.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

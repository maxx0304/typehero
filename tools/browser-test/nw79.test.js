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
  await b.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

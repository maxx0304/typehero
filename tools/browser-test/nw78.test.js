/* 背包滿了送信箱（nw.stash）：信箱列出、紅點、有幾格領幾件、連點不重複、別台電腦領過不能再領、老師送的武器背包滿不能不見 */
const { chromium } = require('playwright'); const { openGame, ID } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const it = (id, c = 'gray', extra = {}) => ({ id, k: 'wolf_mail', c, p: 0, t: 5, lv: 3, r: 40, ...extra });
const bag = n => [{ id: 'g0', k: 'w_dagger', c: 'gray', p: 0, s: 1 }, ...Array.from({ length: n - 1 }, (_, i) => it('x' + i))];
const eq = { weapon: 'g0' };
const cloud = p => p.evaluate(k => { const n = window.__FS[k].nw; return { gear: n.gear.map(g => g.id), stash: (n.stash || []).map(g => g.id) }; }, 'mg_scores/' + ID);
const openMail = async p => { await p.keyboard.press('b'); await p.waitForSelector('#nw-bag'); await p.click('#nw-bag [data-bag-tab="mail"]'); await p.waitForSelector('#nw-mail [data-mail], #nw-mail [data-stash-card]', { timeout: 8000 }); };
(async () => {
  const b = await chromium.launch();
  const run = async (name, nw, opts, f) => { const c = await b.newContext({ viewport: { width: 1200, height: 900 } }); const { fullOpenSave } = require('./fixtures/full-open.js'); const done = (await fullOpenSave()).quest.done; const p = await openGame(c, { events: false, unread: false, ...opts, nw: { ...nw, quest: { done, sg: 1 } } });   /* sg：初心武器補發不要插進來占格子 */ await f(p); ok(!p.errs.length, name + '：沒有錯誤 ' + p.errs.join('|')); await c.close(); };
  const stash = [it('s1', 'purple', { af: [] }), it('s2', 'blue'), it('s3')];
  await run('背包滿', { gear: bag(100), eq, stash }, {}, async p => {
    ok(await p.$eval('[data-bagdot]', e => e.style.display === 'block'), '有收著的裝備：背包紅點亮');
    await openMail(p);
    ok(/背包滿了，先幫你收著（3 件）/.test(await p.$eval('[data-stash-card]', e => e.innerText)), '信箱寫「背包滿了，先幫你收著（3 件）」');
    ok(await p.$eval('[data-stash]', e => e.disabled), '沒空位：不能領');
  });
  await run('只有兩格', { gear: bag(98), eq, stash }, {}, async p => {
    await openMail(p); await p.evaluate(() => { const x = document.querySelector('[data-stash]'); x.click(); x.click(); }); await p.waitForTimeout(1500);
    const s = await cloud(p); ok(s.gear.length === 100 && s.stash.join() === 's3' && s.gear.filter(i => i === 's1').length === 1 && s.gear.includes('s2'), '連點：領兩件（品質高的先），剩一件留著 ' + JSON.stringify([s.gear.length, s.stash]));
    ok(await p.$eval('[data-stash]', e => e.disabled), '滿了：不能再領');
    ok(await p.$eval('[data-bagdot]', e => e.style.display === 'block'), '還有一件：紅點還亮');
  });
  await run('別台電腦領過', { gear: bag(90), eq, stash }, {}, async p => {
    await openMail(p);
    await p.evaluate(k => { const n = window.__FS[k].nw; n.gear = n.gear.concat(n.stash); n.stash = []; n.savedAt = Date.now() + 1000; }, 'mg_scores/' + ID);
    await p.click('[data-stash]'); await p.waitForTimeout(1500);
    const s = await cloud(p); ok(s.gear.length === 93 && !s.stash.length, '雲端已經領過：不會多三件 ' + JSON.stringify([s.gear.length, s.stash]));
  });
  const mail = { aud: ['all'], title: '送你武器', body: '', items: [{ type: 'weapon', key: 'testblade' }], from: '老師', sendAt: Date.now() - 1000, expireAt: 0, t: Date.now() - 1000 };
  await run('老師送武器但背包滿', { gear: bag(100), eq }, { seed: { 'mg_mail/w1': mail } }, async p => {
    await openMail(p); await p.click('[data-claim="w1"]'); await p.waitForTimeout(2000);
    const s = await p.evaluate(k => window.__FS[k].nw, 'mg_scores/' + ID);
    ok(s.mail.w1 && s.gear.length === 100 && (s.stash || []).some(g => g.k === 'testblade'), '信領了、武器收在信箱：' + JSON.stringify((s.stash || []).map(g => g.k)));
  });
  await b.close(); console.log(fails ? fails + ' 項失敗' : '全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

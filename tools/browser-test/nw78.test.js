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
  /* 整條路：背包滿打贏一場 → 結算寫送到信箱、紅點亮、信箱列出、雲端存檔裡有；重開（拿雲端那份開新頁面）後領回，件數對、id 不重複 */
  let carried;
  await run('背包滿打贏', { gear: bag(100), eq }, {}, async p => {
    await p.waitForFunction(() => window.__NWG);
    await p.evaluate(() => { const r = Math.random; Math.random = () => 0.7; const q = Array.from({ length: 12 }, () => [2, 5, 2400, 2]);
      window.__NWG.afterHunt({ rk: 'grass', mk: 'coo', star: 1, lv: 1, qb: '6:0', result: 'win', secs: 80, accuracy: 0.96, answered: 12, ans: 12, cor: 24, typ: 25, keys: 60, nokey: 0, act: 28.8, cpm: 50, dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: { fast: 0, paste: 0, wrong: 1 }, tier: 'B', weapon: 'dagger', wk: 'dagger', atk: 105, pw: 40, valid: true, lvAcc: true, q, live: 70, idle: 10, frac: 1, fEff: 1, flow: 'normal', guards: 0, vines: 0, dodgeReal: 0, react: [], t0: Date.now() });
      Math.random = r; });
    await p.waitForTimeout(2500);
    ok(/件裝備幫你收到信箱了/.test(await p.evaluate(() => document.body.innerText)), '結算寫「收到信箱了」');
    const s = await cloud(p); ok(s.gear.length === 100 && s.stash.length > 0, '雲端：背包 100、信箱 ' + s.stash.length);
    ok(await p.evaluate(() => [...document.querySelectorAll('[data-bagdot]')].every(e => e.style.display === 'block')), '紅點亮');
    carried = await p.evaluate(k => JSON.parse(JSON.stringify(window.__FS[k].nw)), 'mg_scores/' + ID);
  });
  const n = carried.stash.length; carried.gear.splice(-5, 5);
  let after;
  await run('換電腦領回', carried, {}, async p => {
    await openMail(p); await p.click('[data-stash]'); await p.waitForTimeout(1500);
    after = await p.evaluate(k => JSON.parse(JSON.stringify(window.__FS[k].nw)), 'mg_scores/' + ID);
    ok(after.gear.length === 95 + n && !after.stash.length, `領回 ${n} 件 ` + after.gear.length);
  });
  await run('重開', after, {}, async p => {
    const s = await cloud(p), ids = [...s.gear, ...s.stash];
    ok(s.gear.length === 95 + n && !s.stash.length && new Set(ids).size === ids.length, '重開：件數不變、id 不重複');
  });
  await run('兩個分頁', { gear: bag(90), eq, stash }, {}, async p => {
    await openMail(p);
    const writes = () => p.evaluate(k => window.__WRITES.filter(w => JSON.stringify(w).includes(k)).length, ID);   // 假資料庫會跟頁面共用陣列，所以看有沒有寫入，不比內容
    await p.evaluate(() => { const k = Object.keys(localStorage).find(x => x.endsWith('_tab')); localStorage.setItem(k, 'other'); });
    const before = await writes(); await p.click('[data-stash]'); await p.waitForTimeout(1500);
    ok(await writes() === before, '別的分頁接手了：沒有寫雲端 ' + before);
    ok(!/領回 \d+ 件/.test(await p.$eval('#toast-body', e => e.textContent)), '不能顯示領回成功');
  });
  await b.close(); console.log(fails ? fails + ' 項失敗' : '全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

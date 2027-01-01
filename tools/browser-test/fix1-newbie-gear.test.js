/* 全新帳號：選法杖 → 打贏掉裝備、穿上 → 重新登入，件數、穿戴、戰力、手上的武器都要一樣
   （曾經 gearV 一直是 0，第二次登入把裝備整包當舊格式重搬）。 */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const M = path.join(__dirname, 'mock') + '/', OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_7號';
const seed = { ['mg_scores/' + ID]: { className: '五年級3班', seat: 7, name: '新生', bestLevel: 3, plays: 2, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3 } };
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1200, height: 900 } }), errs = [];
  p.on('dialog', d => d.accept()); p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await p.addInitScript(s => { window.__FS = s; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1'); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true; window.__NW_LOOT__ = true; window.confetti = () => {}; }, seed);
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    return m ? r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') }) : r.abort();
  });
  const login = async () => {
    await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '7'); await p.waitForTimeout(900);
    await p.click('#btn-enter'); await p.waitForTimeout(1200); await p.click('#nw-door'); await p.waitForTimeout(1200);
  };
  const state = () => p.evaluate(async () => {
    const W = await import('./core/gear/weapons.js'), F = await import('./core/gear/forge.js'), nw = window.__NWG.nw;
    return { n: nw.gear.length, keys: nw.gear.map(g => g.k).sort().join(), eq: JSON.stringify(nw.eq), power: F.gearPower(nw), weapon: W.curWeapon(nw), gearV: nw.gearV };
  });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => document.querySelector('#in-seat'), null, { timeout: 15000 }); await p.waitForTimeout(800);
  await login();
  await p.click('[data-save]'); await p.click('[data-card="staff"]'); await p.click('[data-ok]'); await p.waitForTimeout(800);
  ok((await state()).weapon === 'staff', '選法杖：手上是法杖');
  await p.screenshot({ path: OUT + '/newbie-hub-first.png' });
  /* 打贏幾場到掉出防具，穿上 */
  await p.evaluate(async () => {
    const X = window.__NWG, I = await import('./core/gear/items.js'), F = await import('./core/gear/forge.js');
    const win = () => X.finishHunt({ rk: 'grass', mk: 'coo', star: 1, result: 'win', secs: 90, live: 90, accuracy: .95, answered: 20, dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: {}, tier: 'B', weapon: 'staff', valid: true, lvAcc: true, party: 0, t0: Date.now() });
    for (let i = 0; i < 40 && !X.nw.gear.some(g => I.gearDef(g.k).slot !== 'weapon'); i++) win();
    const it = X.nw.gear.find(g => I.gearDef(g.k).slot !== 'weapon'); if (it) F.doEquip(X.nw, it.id);
    win();   // 結算會存檔，穿戴跟著寫進去
  });
  await p.waitForTimeout(1500);
  const a = await state();
  ok(a.n >= 2 && /"(helm|armor|gloves|boots)":"/.test(a.eq), `打到裝備並穿上：${a.n} 件 ${a.eq}`);
  await p.click('[data-act="leave"]'); await p.waitForTimeout(400);
  await p.click('#btn-relogin'); await p.waitForTimeout(600);
  await login();
  const c = await state();
  ok(c.n === a.n && c.keys === a.keys, `重新登入後件數一樣：${a.n} → ${c.n}（${c.keys}）`);
  ok(c.eq === a.eq, '穿戴一樣 ' + c.eq);
  ok(c.power === a.power, `戰力一樣：${a.power} → ${c.power}`);
  ok(c.weapon === 'staff' && c.gearV === 1, '手上還是法杖、gearV 1');
  await p.screenshot({ path: OUT + '/newbie-hub-second.png' });
  ok(errs.length === 0, '無 console error ' + errs.slice(0, 2).join('|'));
  await b.close(); console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

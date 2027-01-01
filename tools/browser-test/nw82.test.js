/* 投票區「老師管理」：記住的登入（不是匿名）也要在 mg_admins 裡才能管理。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const BASE = process.env.TH_BASE || 'http://localhost:8765';
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function route(p) {
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
}
const errs = [];
async function newPage(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await route(p);
  return p;
}

(async () => {
  const browser = await chromium.launch();
  for (const [uid, teacher] of [['S9', false], ['T1', true]]) {
    const v = await newPage(browser);
    await v.addInitScript(u => { window.__FS = { 'mg_admins/T1': { ok: true } }; window.__RULES = true; window.__ADMIN_PRESIGNED = { uid: u, email: u + '@example.test' }; localStorage.clear(); window.confetti = () => {}; }, uid);
    await v.goto(BASE + '/index.html'); await v.waitForTimeout(2000);
    await v.click('#btn-nw'); await v.waitForTimeout(300); await v.click('#nwp-nav [data-g="vote"]'); await v.waitForTimeout(300);
    await v.click('#nw-admin'); await v.waitForTimeout(600);
    if (teacher) ok((await v.textContent('#nw-admin')) === '結束管理' && !!(await v.$('#nw-clear')), '記住的老師登入：直接進管理');
    else {
      ok((await v.textContent('#nw-admin')) === '老師管理' && !(await v.$('#nw-clear')), '不是老師：沒有管理按鈕、留在原畫面');
      ok((await v.textContent('body')).includes('這個帳號不是老師'), '有提示');
      await v.click('#nw-admin'); ok(await v.waitForSelector('#admin-login-modal #al-email', { state: 'visible', timeout: 4000 }).then(() => true, () => false), '已登出：再按可以換老師帳號登入');
    }
  }
  /* 斷線：讀 mg_admins 丟 unavailable（假 Firestore 用 `path in FS` 判斷有沒有，包一層就能讓它失敗） */
  {
    const v = await newPage(browser);
    await v.addInitScript(() => { window.__NET_DOWN = true; window.__FS = new Proxy({ 'mg_admins/T1': { ok: true } }, { has: (o, k) => { if (window.__NET_DOWN && k === 'mg_admins/T1') throw Object.assign(new Error('offline (mock)'), { code: 'unavailable' }); return k in o; } }); window.__RULES = true; window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; localStorage.clear(); window.confetti = () => {}; });
    await v.goto(BASE + '/index.html'); await v.waitForTimeout(2000);
    await v.click('#btn-nw'); await v.waitForTimeout(300); await v.click('#nwp-nav [data-g="vote"]'); await v.waitForTimeout(300);
    await v.click('#nw-admin'); await v.waitForTimeout(600);
    ok((await v.textContent('body')).includes('查不到老師身分') && !(await v.$('#nw-clear')), '斷線：有提示、不能管理');
    await v.evaluate(() => { window.__NET_DOWN = false; }); await v.click('#nw-admin'); await v.waitForTimeout(600);
    ok(!!(await v.$('#nw-clear')) && !(await v.$('#admin-login-modal')), '斷線沒有登出：恢復後再按直接進管理');
  }
  ok(!errs.length, '沒有 JS 錯誤 ' + errs.join('|'));
  await browser.close(); console.log(fails ? fails + ' 項失敗' : '全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

/* 學生密碼（docs/SPEC-ACCOUNT.md；旗標 ACCOUNT_ON，localhost 用 __NW_ACCOUNT__）。假 Firebase 開多帳號模式（__MOCK_ACCOUNTS）。
   涵蓋：旗標關跟原本一樣、設定碼打錯不多建帳號、密碼與答案不留在任何地方、打錯 3 次倒數（F5 後還在）、忘記密碼重設、
   登出清本機、「先不設」、未開放班級匿名帳號數、離線練習不寫、測試版帳號、教師頁的密碼欄／重設／設定分頁。
   真的 SDK 與規則另外用模擬器驗（規則在 tools/rules-test）。 */
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const { fullOpenSave, seedDocs, ID, CLASS } = require('./fixtures/full-open.js');
const MOCK = path.join(__dirname, 'mock') + '/', BASE = process.env.TH_BASE || 'http://localhost:8765';
const css = require('./tw.js')(process.argv[2] || os.tmpdir());
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const SEAT = ID.split('_')[1].replace('號', ''), NEW = CLASS + '_8號', PW = 'cat2468zz', PW2 = 'dog9137qq';
const ANS = ['小王子故事', '星星糖果', '阿里山上'];

async function open(browser, s, o = {}) {
  const ctx = o.ctx || await browser.newContext({ viewport: { width: 1200, height: 900 } });
  if (!o.ctx) {
    await ctx.addInitScript(a => {
      window.__RULES = true; window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true; window.__BOARD_ROT__ = false; window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
      if (a.flag) window.__NW_ACCOUNT__ = true;
      if (a.multi) window.__MOCK_ACCOUNTS = true;
      if (a.admin) window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' };
      window.__FS = JSON.parse(localStorage.getItem('mock_fs') || 'null') || a.s;
      localStorage.setItem('mg_nw_fast', '1');
      addEventListener('pagehide', () => localStorage.setItem('mock_fs', JSON.stringify(window.__FS)));
    }, { s, flag: o.flag !== false, multi: o.multi !== false, admin: !!o.admin });
    await ctx.route('**/*', r => {
      const u = r.request().url();
      if (u.startsWith('http://localhost') || u.startsWith('http://127.0.0.1')) return r.continue();
      if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
      const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
      if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(MOCK + m, 'utf8') });
      return r.abort();
    });
  }
  const p = await ctx.newPage(); p.errs = []; p.logs = [];
  p.on('dialog', d => d.accept()); p.on('pageerror', e => p.errs.push(e.message)); p.on('console', m => p.logs.push(m.text()));
  await p.goto(BASE + (o.url || '/index.html')); await p.waitForTimeout(1500);
  return p;
}
const fill = async (p, seat, name, cls = '3班') => { await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', cls); await p.fill('#in-seat', seat); await p.waitForTimeout(900); if (name) await p.fill('#in-name', name); };
const btn = (p, id) => p.click(`[data-ac="${id}"]`);
const card = (p, t) => p.waitForFunction(t => (document.querySelector('.ac-card h3') || {}).textContent === t, t, { timeout: 20000 });
const err = p => p.locator('.ac-err').textContent();
const inGame = p => p.evaluate(() => document.getElementById('screen-login').classList.contains('hidden'));
const FS = (p, k) => p.evaluate(k => window.__FS[k] || null, k);
const anon = p => p.evaluate(() => +localStorage.getItem('mock_anon_n') || 0);
const nAcct = p => p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('mock_accts') || '{}')).length);

(async () => {
  const nw = await fullOpenSave();
  const s = seedDocs(nw, { unread: false, events: false, seed: {
    'mg_config/settings': { grades: ['五年級'], classes: ['3班', '4班'], acctClasses: [CLASS], acctEnforce: true, balanceVer: 3, nwMode: 'all' },
    ['mg_account_codes/' + ID]: { code: 'ABC234', t: 1 }
  } });
  const b = await chromium.launch();

  /* 旗標關：沒有密碼畫面、不開其他 app、說明不變 */
  let p = await open(b, s, { flag: false, multi: false });
  await fill(p, SEAT); await p.click('#btn-nw-enter'); await p.waitForTimeout(2000);
  ok(await inGame(p) && !(await p.locator('.ac-card, #ac-logout').count()), '旗標關：直接進遊戲、沒有任何密碼畫面');
  ok((await p.evaluate(() => window.__AUTH_USER('lobby'))) === null && (await p.textContent('#login-name-note')).includes('之後會加密碼') && (await p.textContent('#btn-relogin')).includes('換人'), '旗標關：沒有 lobby 登入、說明與按鈕字樣不變');
  ok(!p.errs.length, '旗標關沒有 page error：' + p.errs.join('|'));
  await p.context().close();

  /* 設定 */
  p = await open(b, s);
  ok(await anon(p) === 1, '開頁只建 1 個匿名帳號');
  await fill(p, SEAT);
  ok((await p.textContent('#login-name-note')).includes('設一個密碼'), '開放班級的說明換成密碼那句');
  await p.click('#btn-nw-enter'); await card(p, '設定密碼');
  await p.fill('#ac-code', 'zzz999'); await btn(p, 'ok'); await card(p, '打兩次密碼');
  await p.fill('#ac-p1', '123456'); await p.fill('#ac-p2', '123456'); await btn(p, 'ok'); await p.waitForTimeout(200);
  ok((await err(p)).includes('連號'), '連號密碼被擋');
  await p.fill('#ac-p1', PW); await p.fill('#ac-p2', PW); await btn(p, 'ok'); await card(p, '選 3 個問題');
  for (let i = 0; i < 3; i++) { await p.selectOption('#ac-q' + i, ['a1', 'a2', 'b1'][i]); await p.fill('#ac-a' + i, ANS[i]); }
  await btn(p, 'ok'); await card(p, '設定密碼');
  ok((await err(p)).includes('設定碼不對') && !(await FS(p, 'mg_accounts/' + ID)) && await nAcct(p) === 2, '設定碼打錯：沒有歸屬文件，帳號 2 個');
  await p.fill('#ac-code', 'abc234'); await btn(p, 'ok'); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(2000);
  ok(await inGame(p) && await nAcct(p) === 2 && !!(await FS(p, 'mg_accounts/' + ID)), '打對後進遊戲，沒有多建帳號');
  const left = await p.evaluate(() => { const ls = { ...localStorage }; delete ls.mock_accts; delete ls.mock_fs; return JSON.stringify([window.__FS, ls, { ...sessionStorage }]); });
  ok([PW, ...ANS].every(x => !left.includes(x) && !p.logs.some(l => l.includes(x))), 'Firestore、本機儲存、console 都沒有密碼與答案');
  if (!(await p.locator('#nw-root:not(.hidden)').count())) await p.click('#nw-door');
  await p.waitForTimeout(1500);
  ok(await p.locator('#ac-logout').isVisible(), '新世界裡看得到登出鈕');
  await p.click('#ac-logout'); await card(p, '要登出嗎？'); await btn(p, 'ok'); await p.waitForTimeout(3000);
  ok(!(await inGame(p)) && (await p.evaluate(id => ['', '_base', '_tab'].every(x => !localStorage.getItem('mg_nw_' + id + x)), ID)) && (await p.evaluate(() => JSON.parse(localStorage.getItem('mg_me')).name)) === '', '登出：回登入頁、本機存檔與姓名清掉');

  /* 打錯、倒數、忘記密碼 */
  await fill(p, SEAT); await p.click('#btn-nw-enter'); await card(p, '密碼');
  const before = JSON.stringify(await FS(p, 'mg_scores/' + ID));
  ok(await p.locator('[data-ac="forgot"]').isVisible() && await p.locator('[data-ac="forgot"]').isEnabled(), '還沒打錯就看得到「忘記密碼」');
  for (let i = 0; i < 3; i++) { await p.fill('#ac-pw', 'wrong' + i + 'zz'); await btn(p, 'ok'); await p.waitForTimeout(300); }
  ok(/休息 \d+ 秒/.test(await err(p)) && await p.locator('[data-ac="forgot"]').isVisible() && await p.locator('[data-ac="ok"]').isDisabled(), '第 3 次打錯：倒數、忘記密碼、進入鈕按不了');
  ok(await p.locator('[data-ac="forgot"]').isEnabled(), '倒數中忘記密碼照樣能按');
  ok(JSON.stringify(await FS(p, 'mg_scores/' + ID)) === before && !(await p.evaluate(id => localStorage.getItem('mg_nw_' + id), ID)), '打錯密碼不寫成績、不載入存檔');
  await p.reload(); await p.waitForTimeout(1500); await fill(p, SEAT); await p.click('#btn-nw-enter'); await card(p, '密碼'); await p.waitForTimeout(600);
  ok(/休息 \d+ 秒/.test(await err(p)), 'F5 後倒數還在');
  await btn(p, 'forgot'); await card(p, '忘記密碼');
  await p.fill('#ac-a0', ANS[0]); await p.fill('#ac-a1', ANS[1]); await p.fill('#ac-a2', '高雄八五'); await btn(p, 'ok'); await p.waitForTimeout(1200);
  ok((await err(p)).includes('3 題都要跟當初一樣'), '錯一題就失敗，不說哪一題');
  await p.fill('#ac-a0', ' 《小王子 故事》'); await p.fill('#ac-a1', '星星　糖果！'); await p.fill('#ac-a2', '阿里山 上'); await btn(p, 'ok'); await card(p, '換新密碼');
  await p.fill('#ac-p1', PW2); await p.fill('#ac-p2', PW2); await btn(p, 'ok'); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(2000);
  const acct = await FS(p, 'mg_accounts/' + ID);
  ok(await inGame(p) && !!acct.rt, '換新密碼後進遊戲，歸屬文件有改過的時間');
  await p.click('#ac-logout').catch(async () => { await p.click('#btn-relogin'); }); await card(p, '要登出嗎？'); await btn(p, 'ok'); await p.waitForTimeout(3000);
  await fill(p, SEAT); await p.click('#btn-nw-enter'); await card(p, '密碼');
  ok((await p.textContent('.ac-card')).includes('改過'), '畫面顯示改過的時間');
  await p.fill('#ac-pw', PW); await btn(p, 'ok'); await p.waitForTimeout(400);
  ok((await err(p)).includes('密碼不對'), '舊密碼進不去');
  await p.fill('#ac-pw', PW2.toUpperCase()); await btn(p, 'ok'); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(1500);
  ok(await inGame(p), '新密碼進得去');
  await p.evaluate(() => { window.__PENDING_STUCK = true; }); await p.click('#ac-logout'); await card(p, '要登出嗎？'); await btn(p, 'ok'); await card(p, '存檔沒成功');
  ok(!!(await p.evaluate(() => window.__AUTH_USER('[DEFAULT]'))), '存檔沒成功：提示、還沒登出');
  await p.evaluate(() => { window.__PENDING_STUCK = false; }); await btn(p, 'retry'); await p.waitForTimeout(3000);
  ok(!(await inGame(p)) && !(await p.locator('#ac-logout').count()), '再試一次就登出了');

  /* 上次沒傳成功就 F5、在登入頁按登出：本機比雲端新，不可以清掉 */
  await fill(p, SEAT); await p.click('#btn-nw-enter'); await card(p, '密碼');
  await p.fill('#ac-pw', PW2); await btn(p, 'ok'); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(1500);
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(id => localStorage.setItem('mg_nw_' + id, JSON.stringify({ savedAt: 9999999999999, coins: 77 })), ID);
  await p.click('#ac-logout'); await card(p, '要登出嗎？'); await btn(p, 'ok'); await card(p, '存檔沒成功');
  ok((await p.textContent('.ac-card')).includes('還沒存到雲端') && !!(await p.evaluate(id => localStorage.getItem('mg_nw_' + id), ID)), 'F5 後本機比雲端新：提示、不清本機');
  await btn(p, 'leave'); await p.waitForTimeout(2500);
  ok(!(await p.locator('#ac-logout').count()) && (await p.evaluate(id => localStorage.getItem('mg_nw_' + id) || '', ID)).includes('"coins":77'), '還是登出：登出了，本機那份留著');
  await p.evaluate(id => localStorage.removeItem('mg_nw_' + id), ID);

  /* 換下一位：先不設 */
  const anonBefore = await anon(p);
  await fill(p, '8', '阿華'); await p.click('#btn-nw-enter'); await card(p, '設定密碼'); await btn(p, 'skip'); await p.waitForTimeout(2500);
  ok(await inGame(p) && await anon(p) === anonBefore && (await p.evaluate(() => window.__AUTH_USER('[DEFAULT]').isAnonymous)), '先不設：用原本那個匿名帳號進遊戲');
  const s8 = await FS(p, 'mg_scores/' + NEW);
  ok(!s8 || !s8.nw || s8.nw.coins !== nw.coins, '上一位的進度沒有寫到下一位');
  ok(!p.errs.length, '沒有 page error：' + p.errs.join('|'));
  await p.context().close();

  /* 未開放班級 */
  p = await open(b, s);
  await fill(p, '9', '阿美', '4班'); await p.click('#btn-nw-enter'); await p.waitForTimeout(2500);
  ok(await inGame(p) && !(await p.locator('.ac-card').count()) && await anon(p) === 1 && await nAcct(p) === 0, '未開放班級：直接進、只有 1 個匿名帳號');
  await p.context().close();

  /* 開放班級離線：只能練習 */
  p = await open(b, s);
  await p.evaluate(id => ['', '_base', '_tab'].forEach(x => localStorage.setItem('mg_nw_' + id + x, 'KEEP')), ID);
  await fill(p, SEAT);
  await p.evaluate(() => window.__SNAP_ERROR());
  const cloud = JSON.stringify(await p.evaluate(() => window.__FS));
  await p.click('#btn-nw-enter'); await p.waitForTimeout(2500);
  if (!(await p.locator('#nw-root:not(.hidden)').count())) await p.click('#nw-door');
  await p.waitForTimeout(2000);
  ok(await inGame(p) && !(await p.locator('#ac-logout').count()), '離線：直接練習');
  ok((await p.evaluate(id => ['', '_base', '_tab'].every(x => localStorage.getItem('mg_nw_' + id + x) === 'KEEP'), ID)) && JSON.stringify(await p.evaluate(() => window.__FS)) === cloud, '離線練習：本機存檔不動、雲端沒有任何寫入');
  await p.context().close();

  /* 測試版帳號 */
  p = await open(b, s, { url: '/index.html?sandbox=1' }); await p.waitForTimeout(1500);
  ok(!(await p.locator('.ac-card, #ac-logout').count()) && await nAcct(p) === 0 && await anon(p) === 0, '測試版帳號：沒有密碼畫面、沒有建帳號');
  await p.context().close();

  /* 教師頁 */
  const t = { ...s, 'mg_admins/T1': { ok: true }, ['mg_accounts/' + ID]: { v: 1, uid: 'x', h: 'h', ruid: 'r', rh: 'rh', qs: ['a1', 'a2', 'a3'], code: 'ABC234', t: 1 } };
  p = await open(b, t, { admin: true, url: '/teacher.html#/students' });
  await p.waitForSelector('[data-table] [data-pw]', { timeout: 15000 });
  ok((await p.textContent(`tr[data-id="${ID}"] [data-pw]`)) === '已設', '教師頁：密碼欄「已設」');
  await p.locator(`tr[data-id="${ID}"] td`).nth(1).click(); await p.click('[data-act="pwreset"]'); await p.locator('[data-btn="ok"]').last().click(); await p.waitForSelector('[data-newcode]');
  const code = (await p.textContent('[data-newcode]')).trim();
  ok(!(await FS(p, 'mg_accounts/' + ID)) && (await FS(p, 'mg_account_codes/' + ID)).code === code && code !== 'ABC234', '重設：刪歸屬文件、換新碼');
  ok((await p.evaluate(() => Object.entries(window.__FS).filter(([k]) => k.startsWith('mg_admin_log/')).map(([, v]) => v.act))).includes('重設密碼'), '有操作紀錄');
  await p.locator('[data-btn="ok"]').last().click(); await p.locator('[data-btn="close"]').click();
  await p.goto(BASE + '/teacher.html#/settings'); await p.waitForSelector('[data-acct-save]');
  await p.uncheck(`[data-acct-cls="${CLASS}"]`); await p.click('[data-acct-save]'); await p.waitForTimeout(400);
  ok((await FS(p, 'mg_config/settings')).acctClasses.length === 1, '收緊還開著時不能取消班級');
  await p.uncheck('[data-acct-enforce]'); await p.check(`[data-acct-cls="${CLASS}"]`); await p.click('[data-acct-save]'); await p.waitForTimeout(400);
  ok((await FS(p, 'mg_config/settings')).acctEnforce === false, '關掉收緊');
  await p.click(`[data-acct-open="${CLASS}"]`); await p.fill('[data-acct-n]', '4'); await p.press('[data-acct-n]', 'Tab'); await p.click('[data-acct-make]'); await p.waitForTimeout(600);
  ok((await p.evaluate(c => Object.keys(window.__FS).filter(k => k.startsWith('mg_account_codes/' + c)).length, CLASS)) >= 4, '按班產生設定碼');
  await p.locator('[data-btn="close"]').click();
  /* 舊控制台的「儲存設定」是 merge：新欄位留著 */
  ok(!p.errs.length, '教師頁沒有 page error：' + p.errs.join('|'));
  await p.context().close();

  p = await open(b, t, { admin: true });
  await p.evaluate(() => { location.hash = '#teacher'; }); await p.fill('#auth-pw', 'teacher'); await p.click('#auth-ok'); await p.waitForSelector('#tc-save-cfg', { state: 'visible' });
  await p.click('.tc-tab[data-tab="set"]').catch(() => {}); await p.click('#tc-save-cfg'); await p.waitForTimeout(800);
  const cfg = await FS(p, 'mg_config/settings');
  ok(cfg.duration > 0 && cfg.acctEnforce === true && cfg.acctClasses.join() === CLASS, '舊控制台儲存設定後 acctClasses、acctEnforce 不變');

  await b.close();
  console.log('FAIL ' + fails);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL 例外 ' + e.stack); process.exit(1); });

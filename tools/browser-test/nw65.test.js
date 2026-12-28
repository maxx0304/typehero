/* 學生密碼（docs/SPEC-ACCOUNT.md；旗標 ACCOUNT_ON，localhost 用 __NW_ACCOUNT__）。假 Firebase 開多帳號模式（__MOCK_ACCOUNTS）。
   涵蓋：旗標關跟原本一樣、預設密碼（年級班級座號）打錯不建帳號、註冊額度滿了也進得去、密碼與答案不留在任何地方、打錯 3 次倒數（F5 後還在）、忘記密碼重設、
   登出清本機、「先不設」、離線只有看過有密碼的座號才練習、測試版帳號、教師頁的密碼欄／重設／設定分頁。
   真的 SDK 與規則另外用模擬器驗（規則在 tools/rules-test）。 */
const { chromium } = require('playwright');
const fs = require('fs'), os = require('os'), path = require('path');
const { fullOpenSave, seedDocs, ID, CLASS } = require('./fixtures/full-open.js');
const MOCK = path.join(__dirname, 'mock') + '/', BASE = process.env.TH_BASE || 'http://localhost:8765';
const css = require('./tw.js')(process.argv[2] || os.tmpdir());
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const SHOT = (process.env.TH_SHOTS || os.tmpdir()) + '/';
const SEAT = ID.split('_')[1].replace('號', ''), NEW = CLASS + '_8號', PW = 'cat2468zz', PW2 = 'dog9137qq';
const ANS = '小王子故事';
/* 每個畫面在兩種螢幕都不可以要捲，並照流程留圖（交件的長圖就是這些） */
const FLOW = SHOT + 'flow/', shots = [];
fs.mkdirSync(FLOW, { recursive: true });
async function shot(p, group, caption) {
  const n = String(shots.length + 1).padStart(2, '0'), files = [];
  for (const [w, h] of [[1366, 768], [1093, 614], [360, 740]]) {
    await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150);
    const over = await p.evaluate(() => { const x = [...document.querySelectorAll('.ac-wrap')].pop(); return x ? x.scrollHeight - x.clientHeight : 0; });
    ok(over <= 0, `${caption}：${w}x${h} 不用捲${over > 0 ? '（多 ' + over + 'px）' : ''}`);
    if (w === 1093) continue;
    const f = `${n}-${w}.png`; await p.screenshot({ path: FLOW + f }); files.push(f);
  }
  await p.setViewportSize({ width: 1366, height: 768 });
  shots.push({ group, caption, files });
}

async function open(browser, s, o = {}) {
  const ctx = o.ctx || await browser.newContext({ viewport: { width: 1366, height: 768 } });
  if (!o.ctx) {
    await ctx.addInitScript(a => {
      window.__RULES = true; window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true; window.__BOARD_ROT__ = false; window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
      if (a.flag) window.__NW_ACCOUNT__ = true;
      if (a.busy) window.__ANON_BUSY = true;
      if (a.slow) window.__SETTINGS_DELAY = a.slow;
      if (a.multi) window.__MOCK_ACCOUNTS = true;
      if (a.admin) window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' };
      window.__FS = JSON.parse(localStorage.getItem('mock_fs') || 'null') || a.s;
      localStorage.setItem('mg_nw_fast', '1');
      addEventListener('pagehide', () => localStorage.setItem('mock_fs', JSON.stringify(window.__FS)));
    }, { s, flag: o.flag !== false, multi: o.multi !== false, admin: !!o.admin, busy: !!o.busy, slow: o.slow || 0 });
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
    'mg_config/settings': { grades: ['五年級'], classes: ['3班', '4班'], acctEnforce: true, balanceVer: 3, nwMode: 'all' }
  } });
  const R = await import('../../core/account/rules.js');
  const DF = R.defaultPw(CLASS, SEAT);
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
  await p.waitForTimeout(900);
  ok((await p.textContent('#login-name-note')) === '第一次的密碼是 ' + DF + '。' && !(await p.locator('#login-hint').isVisible()), '登入頁只有一句：他自己的號碼');
  await shot(p, '第一次設定', '登入頁');
  await p.click('#btn-nw-enter'); await card(p, '第一次登入');
  ok((await p.textContent('.ac-card')).includes('第一次的密碼是 ' + DF), '卡片直接給他自己的號碼');
  await shot(p, '第一次設定', '第一次登入');
  await p.fill('#ac-df', '11111'); await btn(p, 'ok'); await p.waitForTimeout(300);
  ok((await err(p)).includes('照著打 ' + DF) && await nAcct(p) === 0 && !(await FS(p, 'mg_accounts/' + ID)), '預設密碼打錯：不建任何帳號');
  await shot(p, '各種錯誤', '第一次的密碼打錯');
  ok(!(await p.locator('[data-ac="forgot"]').count()) && (await p.textContent('.ac-big')) === DF, '第一次登入沒有忘記密碼鈕；號碼用大字');
  await p.fill('#ac-df', DF); await btn(p, 'ok'); await card(p, '換成你的密碼');
  await shot(p, '第一次設定', '一頁設好密碼和問題');
  await p.fill('#ac-p1', PW); ok((await p.textContent('.ac-ck')).includes('✔ 6 個以上') && (await p.textContent('.ac-ck')).includes('□ 兩次'), '邊打邊打勾');
  await p.fill('#ac-p2', PW); ok((await p.textContent('.ac-ck')).includes('✔ 兩次'), '兩次一樣會打勾');
  await p.click('[data-peek]'); ok(await p.getAttribute('#ac-p1', 'type') === 'text', '看一下我打的'); await p.click('[data-peek]');
  await btn(p, 'ok'); await p.waitForTimeout(200); ok((await err(p)).includes('還沒選問題'), '沒選問題不能完成');
  await shot(p, '各種錯誤', '沒選問題');
  await p.selectOption('#ac-q', 'b1'); ok((await p.textContent('.ac-card')).includes('多寫幾個字'), '選科目：提示多寫幾個字');
  await shot(p, '第一次設定', '選了最喜歡的科目');
  await btn(p, 'ok'); await p.waitForTimeout(200); ok((await err(p)).includes('答案太短'), '沒填答案不能完成');
  await p.fill('#ac-a', DF); await btn(p, 'ok'); await p.waitForTimeout(200); ok((await err(p)).includes('太好猜'), '答案不可以是班級座號');
  await shot(p, '各種錯誤', '答案是班級座號');
  for (const [pw, pw2, want, cap] of [['123456', '123456', '連號', '密碼是連號'], ['0' + DF, '0' + DF, '班級座號', '密碼是班級座號'], ['abc', 'abc', '太短', '密碼太短'], [PW, PW + 'x', '不一樣', '兩次打的不一樣']]) {
    await p.fill('#ac-p1', pw); await p.fill('#ac-p2', pw2); await btn(p, 'ok'); await p.waitForTimeout(150);
    ok((await err(p)).includes(want), '擋下：' + cap); await shot(p, '各種錯誤', cap);
  }
  await p.selectOption('#ac-q', 'a4'); await p.fill('#ac-p1', PW); await p.fill('#ac-p2', PW); await p.fill('#ac-a', ANS);
  await btn(p, 'ok'); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(2000);
  ok(await inGame(p) && await nAcct(p) === 2 && !!(await FS(p, 'mg_accounts/' + ID)), '按一次就設好並進遊戲，帳號 2 個（主＋復原）');
  ok((await FS(p, 'mg_accounts/' + ID)).qs.join() === 'a4', '只存 1 個題號');
  const left = await p.evaluate(() => { const ls = { ...localStorage }; delete ls.mock_accts; delete ls.mock_fs; return JSON.stringify([window.__FS, ls, { ...sessionStorage }]); });
  ok([PW, ANS].every(x => !left.includes(x) && !p.logs.some(l => l.includes(x))), 'Firestore、本機儲存、console 都沒有密碼與答案');
  if (!(await p.locator('#nw-root:not(.hidden)').count())) await p.click('#nw-door');
  await p.waitForTimeout(1500);
  ok(await p.locator('#ac-logout').isVisible(), '新世界裡看得到登出鈕');
  await p.click('#ac-logout'); await card(p, '要登出嗎？'); await shot(p, '平常登入', '登出前確認'); await btn(p, 'ok'); await p.waitForTimeout(3000);
  ok(!(await inGame(p)) && (await p.evaluate(id => ['', '_base', '_tab'].every(x => !localStorage.getItem('mg_nw_' + id + x)), ID)) && (await p.evaluate(() => JSON.parse(localStorage.getItem('mg_me')).name)) === '', '登出：回登入頁、本機存檔與姓名清掉');

  /* 打錯、倒數、忘記密碼 */
  await fill(p, SEAT); await p.waitForTimeout(900);
  ok((await p.textContent('#login-name-note')).includes('再打你的密碼'), '設過的座號：登入頁提醒打密碼');
  await p.click('#btn-nw-enter'); await card(p, '打密碼');
  await shot(p, '平常登入', '打密碼');
  const before = JSON.stringify(await FS(p, 'mg_scores/' + ID));
  ok(await p.locator('[data-ac="forgot"]').isVisible() && await p.locator('[data-ac="forgot"]').isEnabled(), '還沒打錯就看得到「忘記密碼」');
  await p.fill('#ac-pw', 'wrongzz'); await btn(p, 'ok'); await p.waitForTimeout(300);
  await shot(p, '各種錯誤', '密碼打錯');
  for (let i = 1; i < 3; i++) { await p.fill('#ac-pw', 'wrong' + i + 'zz'); await btn(p, 'ok'); await p.waitForTimeout(300); }
  ok(/等 \d+ 秒/.test(await err(p)) && await p.locator('[data-ac="ok"]').isDisabled() && await p.locator('[data-ac="forgot"]').isEnabled(), '第 3 次打錯：倒數；忘記密碼照樣能按');
  await shot(p, '各種錯誤', '打錯 3 次要等');
  ok(JSON.stringify(await FS(p, 'mg_scores/' + ID)) === before && !(await p.evaluate(id => localStorage.getItem('mg_nw_' + id), ID)), '打錯密碼不寫成績、不載入存檔');
  await p.reload(); await p.waitForTimeout(1500); await fill(p, SEAT); await p.click('#btn-nw-enter'); await card(p, '打密碼'); await p.waitForTimeout(600);
  ok(/等 \d+ 秒/.test(await err(p)), 'F5 後倒數還在');
  await btn(p, 'forgot'); await card(p, '忘記密碼');
  ok((await p.textContent('.ac-card')).includes('最喜歡的一本書'), '顯示他當初選的那一題');
  await shot(p, '忘記密碼', '回答當初的問題');
  await btn(p, 'ok'); await p.waitForTimeout(200); await shot(p, '各種錯誤', '忘記密碼沒打答案');
  await p.fill('#ac-a0', '高雄八五'); await btn(p, 'ok'); await p.waitForTimeout(1200);
  ok((await err(p)).includes('答案不一樣') && (await err(p)).includes('變回 ' + DF), '答錯：再想想、找老師、變回幾號');
  await shot(p, '各種錯誤', '答案打錯');
  await p.fill('#ac-a0', ' 《小王子 故事》'); await btn(p, 'ok'); await card(p, '換新密碼');
  await shot(p, '忘記密碼', '打兩次新密碼');
  await p.fill('#ac-p1', PW2); await p.fill('#ac-p2', PW2); await btn(p, 'ok'); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(2000);
  const acct = await FS(p, 'mg_accounts/' + ID);
  ok(await inGame(p) && !!acct.rt && acct.qs.join() === 'a4', '換好進遊戲；題目與答案沿用、有改過的時間');
  await p.click('#ac-logout').catch(async () => { await p.click('#btn-relogin'); }); await card(p, '要登出嗎？'); await btn(p, 'ok'); await p.waitForTimeout(3000);
  await fill(p, SEAT); await p.click('#btn-nw-enter'); await card(p, '打密碼');
  ok((await p.textContent('.ac-card')).includes('換過。不是你換的，請跟老師說'), '下次登入看到換過密碼的提醒');
  await shot(p, '忘記密碼', '下次登入的提醒');
  await p.fill('#ac-pw', PW); await btn(p, 'ok'); await p.waitForTimeout(400);
  ok((await err(p)).includes('密碼不對'), '舊密碼進不去');
  await p.fill('#ac-pw', PW2.toUpperCase()); await btn(p, 'ok'); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(1500);
  ok(await inGame(p), '新密碼進得去');
  await p.evaluate(() => { window.__PENDING_STUCK = true; }); await p.click('#ac-logout'); await card(p, '要登出嗎？'); await btn(p, 'ok'); await card(p, '存檔沒成功');
  ok(!!(await p.evaluate(() => window.__AUTH_USER('[DEFAULT]'))), '存檔沒成功：提示、還沒登出');
  await shot(p, '各種錯誤', '登出時存檔沒成功');
  await p.evaluate(() => { window.__PENDING_STUCK = false; }); await btn(p, 'retry'); await p.waitForTimeout(3000);
  ok(!(await inGame(p)) && !(await p.locator('#ac-logout').count()), '再試一次就登出了');

  /* 上次沒傳成功就 F5、在登入頁按登出：本機比雲端新，不可以清掉 */
  await fill(p, SEAT); await p.click('#btn-nw-enter'); await card(p, '打密碼');
  await p.fill('#ac-pw', PW2); await btn(p, 'ok'); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(1500);
  await p.reload(); await p.waitForTimeout(1500);
  await p.evaluate(id => localStorage.setItem('mg_nw_' + id, JSON.stringify({ savedAt: 9999999999999, coins: 77 })), ID);
  await p.click('#ac-logout'); await card(p, '要登出嗎？'); await btn(p, 'ok'); await card(p, '存檔沒成功');
  ok((await p.textContent('.ac-card')).includes('還沒存好') && !!(await p.evaluate(id => localStorage.getItem('mg_nw_' + id), ID)), 'F5 後本機比雲端新：提示、不清本機');
  await btn(p, 'leave'); await p.waitForTimeout(2500);
  ok(!(await p.locator('#ac-logout').count()) && (await p.evaluate(id => localStorage.getItem('mg_nw_' + id) || '', ID)).includes('"coins":77'), '還是登出：登出了，本機那份留著');
  await p.evaluate(id => localStorage.removeItem('mg_nw_' + id), ID);

  /* 換下一位：先不設 */
  const anonBefore = await anon(p);
  await fill(p, '8', '阿華'); await p.click('#btn-nw-enter'); await card(p, '第一次登入'); await btn(p, 'skip'); await p.waitForTimeout(2500);
  ok(await inGame(p) && await anon(p) === anonBefore && (await p.evaluate(() => window.__AUTH_USER('[DEFAULT]').isAnonymous)), '先不設：用原本那個匿名帳號進遊戲');
  const s8 = await FS(p, 'mg_scores/' + NEW);
  ok(!s8 || !s8.nw || s8.nw.coins !== nw.coins, '上一位的進度沒有寫到下一位');
  ok(!p.errs.length, '沒有 page error：' + p.errs.join('|'));
  await p.context().close();

  /* 同學用第一次的密碼搶先設走 → 老師重設 → 本人設得回來。註冊額度滿了也一路測 */
  p = await open(b, s);
  const toSet = async () => { await fill(p, SEAT); await p.click('#btn-nw-enter'); await card(p, '第一次登入'); await p.fill('#ac-df', DF); await btn(p, 'ok'); await card(p, '換成你的密碼'); };
  const send = async pw => { await p.fill('#ac-p1', pw); await p.fill('#ac-p2', pw); await p.selectOption('#ac-q', 'a4'); await p.fill('#ac-a', ANS); await btn(p, 'ok'); };
  const setup = async pw => { await toSet(); await send(pw); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(1500); };
  const out = async () => { await p.click('#btn-relogin').catch(async () => { await p.click('#ac-logout'); }); await card(p, '要登出嗎？'); await btn(p, 'ok'); await p.waitForTimeout(3000); };
  await setup('thief2468');
  const first = (await FS(p, 'mg_accounts/' + ID)).uid;
  await out();
  await fill(p, SEAT); await p.click('#btn-nw-enter'); await card(p, '打密碼');
  await p.fill('#ac-pw', DF); await btn(p, 'ok'); await p.waitForTimeout(400);
  ok((await err(p)).includes('密碼不對'), '被搶先後，本人用第一次的密碼進不去');
  await p.evaluate(id => { delete window.__FS['mg_accounts/' + id]; }, ID);   // ＝老師按重設（教師頁那段另外測）
  await btn(p, 'back'); await p.waitForTimeout(500);
  await setup(PW);
  const again = await FS(p, 'mg_accounts/' + ID);
  ok(await inGame(p) && !!again && again.uid !== first, '重設後本人設得回來');
  await p.context().close();

  /* 別台電腦剛好先設好 */
  p = await open(b, s); await toSet();
  await p.evaluate(id => { window.__FS['mg_accounts/' + id] = { v: 1, uid: 'other', h: 'h', t: 1 }; }, ID);
  await send(PW); await card(p, '打密碼');
  ok((await p.textContent('body')).includes('有人先設好密碼了'), '已經有人設過：告訴他找老師');
  await shot(p, '各種錯誤', '有人先設好了');
  await p.context().close();

  /* 設到一半網路斷：同一組密碼與問題再試一次，不用重打 */
  p = await open(b, s); await toSet();
  await p.evaluate(() => { window.__MOCK_CREATE_FAIL = 'auth/network-request-failed'; });
  await send(PW); await card(p, '網路斷了');
  await shot(p, '各種錯誤', '設定時網路斷了');
  await p.evaluate(() => { delete window.__MOCK_CREATE_FAIL; });
  await btn(p, 'ok'); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(1500);
  ok(await inGame(p) && !!(await FS(p, 'mg_accounts/' + ID)), '網路好了按「再試一次」就完成');
  await p.context().close();

  /* 額度滿：第一個帳號就建不了（匿名帳號也建不了）→ 照樣進遊戲、下次再請他換 */
  p = await open(b, s); await toSet();
  await p.evaluate(() => { window.__SIGNUP_BUSY = 0; window.__ANON_BUSY = true; });
  await send(PW); await card(p, '等一下再設');
  ok((await p.textContent('.ac-card')).includes('下次再換'), '額度滿了：告訴他下次再換');
  await shot(p, '各種錯誤', '太多人在設密碼');
  await btn(p, 'ok'); await p.waitForTimeout(3000);
  ok(await inGame(p) && !(await FS(p, 'mg_accounts/' + ID)) && await nAcct(p) === 0, '額度滿了：沒建帳號也進得去');
  await p.context().close();

  /* 額度只剩 1 個：密碼先生效、問題下次登入補 */
  p = await open(b, s);
  await p.evaluate(() => { window.__SIGNUP_BUSY = 1; });
  await setup(PW);
  let a1 = await FS(p, 'mg_accounts/' + ID);
  ok(await inGame(p) && !!a1 && !a1.ruid && await nAcct(p) === 1, '只建得了主帳號：密碼生效、沒有問題');
  await out();
  await fill(p, SEAT); await p.click('#btn-nw-enter'); await card(p, '打密碼');
  await btn(p, 'forgot'); await p.waitForTimeout(300);
  ok((await err(p)).includes('請老師幫你重設'), '沒有問題時按忘記密碼：找老師');
  await shot(p, '各種錯誤', '沒有問題可答');
  await p.evaluate(() => { delete window.__SIGNUP_BUSY; });
  await p.fill('#ac-pw', PW); await btn(p, 'ok'); await card(p, '再選一個問題');
  await shot(p, '第一次設定', '上次沒選到問題，下次補選');
  await p.selectOption('#ac-q', 'a4'); await p.fill('#ac-a', ANS); await btn(p, 'ok'); await p.waitForSelector('#ac-logout'); await p.waitForTimeout(1500);
  a1 = await FS(p, 'mg_accounts/' + ID);
  ok(await inGame(p) && !!a1.ruid && a1.qs.length === 1, '下次登入補上問題');
  await p.context().close();

  /* 離線：看過有密碼的座號只能練習；分不出來的照舊玩 */
  p = await open(b, s);
  await p.evaluate(id => { localStorage.setItem('mg_acct_has_' + id, '1'); ['', '_base', '_tab'].forEach(x => localStorage.setItem('mg_nw_' + id + x, 'KEEP')); }, ID);
  await fill(p, SEAT);
  await p.evaluate(() => window.__SNAP_ERROR());
  const cloud = JSON.stringify(await p.evaluate(() => window.__FS));
  await p.click('#btn-nw-enter'); await p.waitForTimeout(2500);
  if (!(await p.locator('#nw-root:not(.hidden)').count())) await p.click('#nw-door');
  await p.waitForTimeout(2000);
  ok(await inGame(p) && !(await p.locator('#ac-logout').count()) && !(await p.locator('.ac-card').count()), '離線：看過有密碼的座號直接練習');
  ok((await p.evaluate(id => ['', '_base', '_tab'].every(x => localStorage.getItem('mg_nw_' + id + x) === 'KEEP'), ID)) && JSON.stringify(await p.evaluate(() => window.__FS)) === cloud, '離線練習：本機存檔不動、雲端沒有任何寫入');
  await p.context().close();

  p = await open(b, s);
  await fill(p, '9', '阿美'); await p.evaluate(() => window.__SNAP_ERROR()); await p.click('#btn-nw-enter'); await p.waitForTimeout(2500);
  ok(await inGame(p) && !(await p.locator('.ac-card').count()) && await p.evaluate(() => JSON.parse(localStorage.getItem('mg_me')).seat) === '9', '離線：分不出有沒有密碼的座號照舊進去');
  await p.context().close();

  /* 測試版帳號 */
  p = await open(b, s, { url: '/index.html?sandbox=1' }); await p.waitForTimeout(1500);
  ok(!(await p.locator('.ac-card, #ac-logout').count()) && await nAcct(p) === 0 && await anon(p) === 0, '測試版帳號：沒有密碼畫面、沒有建帳號');
  await p.context().close();

  /* 教師頁 */
  const t = { ...s, 'mg_admins/T1': { ok: true }, ['mg_accounts/' + ID]: { v: 1, uid: 'x', h: 'h', ruid: 'r', rh: 'rh', qs: ['a4'], t: 1 } };
  p = await open(b, t, { admin: true, url: '/teacher.html#/students' });
  await p.waitForSelector('[data-table] [data-pw]', { timeout: 15000 });
  ok((await p.textContent(`tr[data-id="${ID}"] [data-pw]`)) === '已設', '教師頁：密碼欄「已設」');
  await shot(p, '老師重設', '學生分頁的密碼欄');
  await p.locator(`tr[data-id="${ID}"] td`).nth(1).click(); await p.locator('[data-act="pwreset"]').scrollIntoViewIfNeeded(); await shot(p, '老師重設', '學生卡的重設密碼');
  await p.click('[data-act="pwreset"]'); await p.waitForSelector('[data-btn="ok"]'); await shot(p, '老師重設', '按下前');
  ok((await p.textContent('body')).includes('遊戲進度不會不見'), '按下前一句話說明');
  await p.locator('[data-btn="ok"]').last().click(); await p.waitForSelector('[data-newpw]'); await shot(p, '老師重設', '念給學生聽的一句');
  ok((await p.textContent('[data-newpw]')).trim() === DF && !(await FS(p, 'mg_accounts/' + ID)), '重設：刪歸屬文件、顯示第一次的密碼 ' + DF);
  ok((await p.evaluate(() => Object.entries(window.__FS).filter(([k]) => k.startsWith('mg_admin_log/')).map(([, v]) => v.act))).includes('重設密碼'), '有操作紀錄');
  await p.goto(BASE + '/teacher.html#/settings'); await p.waitForTimeout(2000);
  ok(!(await p.locator('[data-acct]').count()), '設定分頁沒有密碼區塊');
  /* 舊控制台的「儲存設定」是 merge：新欄位留著 */
  ok(!p.errs.length, '教師頁沒有 page error：' + p.errs.join('|'));
  await p.context().close();

  p = await open(b, t, { admin: true });
  await p.evaluate(() => { location.hash = '#teacher'; }); await p.fill('#auth-pw', 'teacher'); await p.click('#auth-ok'); await p.waitForSelector('#tc-save-cfg', { state: 'visible' });
  await p.click('.tc-tab[data-tab="set"]').catch(() => {}); await p.click('#tc-save-cfg'); await p.waitForTimeout(800);
  const cfg = await FS(p, 'mg_config/settings');
  ok(cfg.duration > 0 && cfg.acctEnforce === true, '舊控制台儲存設定後 acctEnforce 不變');

  /* 設定晚到（網路慢或拔過線）：有密碼的座號先放行了，設定一到要停寫、請他重新登入 */
  p = await open(b, { ...s, ['mg_accounts/' + ID]: { v: 1, uid: 'x', h: 'h', t: 1 } }, { slow: 9000 });
  await fill(p, SEAT, '小明'); await p.click('#btn-nw-enter');
  const cloud0 = await p.evaluate(id => JSON.stringify(window.__FS['mg_scores/' + id]), ID);
  await card(p, '網路好了');
  if (await p.locator('#nw-door').isVisible()) await p.locator('#nw-door').click({ force: true }).catch(() => {});
  await p.waitForTimeout(2000);
  ok(await p.evaluate(id => JSON.stringify(window.__FS['mg_scores/' + id]), ID) === cloud0, '晚到的設定：有密碼的座號雲端 0 寫入');
  await shot(p, '各種錯誤', '網路晚回來、座號有密碼');
  await btn(p, 'ok'); await p.waitForTimeout(2500);
  ok(!(await inGame(p)), '按重新登入回到登入頁');
  await p.context().close();

  /* 開頁時註冊額度就滿了：說人太多，不說沒網路 */
  p = await open(b, s, { busy: true }); await p.waitForTimeout(1000);
  await card(p, '等一下');
  ok((await p.textContent('.ac-card')).includes('現在太多人，等一下再重新整理'), '開頁匿名額度滿：說人太多');
  await shot(p, '各種錯誤', '開頁時就太多人');
  await p.context().close();

  /* 全部畫面照流程排成一張長圖 */
  const order = ['第一次設定', '平常登入', '忘記密碼', '老師重設', '各種錯誤'];
  const uri = f => 'data:image/png;base64,' + fs.readFileSync(FLOW + f).toString('base64');
  const html = '<body style="margin:0;padding:16px;background:#fff;color:#111;font-family:sans-serif;width:940px">' + order.map(g => `<h1>${g}</h1>` + shots.filter(x => x.group === g)
    .map(x => `<h3>${x.caption}</h3><div style="display:flex;gap:12px;align-items:flex-start"><img width="683" src="${uri(x.files[0])}"><img width="240" src="${uri(x.files[1])}"></div>`).join('')).join('') + '</body>';
  const sheet = await b.newPage({ viewport: { width: 972, height: 800 } }); await sheet.setContent(html); await sheet.screenshot({ path: SHOT + 'account-flow.png', fullPage: true });

  await b.close();
  console.log('FAIL ' + fails);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.log('FAIL 例外 ' + e.stack); process.exit(1); });

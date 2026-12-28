/* 活動開始後改時間與門檻（老師 2026-12-28）：教師頁改進行中的活動（不能改的欄位變灰、確認框列出舊 → 新與影響人數），學生端進村就看到新要求、已經夠的直接領到、領過的不重領。
   假 Firebase；學生用全開測試存檔。截圖放 $TH_SHOTS（預設 OUT）：evedit-*.png。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const SHOTS = process.env.TH_SHOTS || OUT;
const css = require('./tw.js')(OUT);
const { openGame, fullOpenSave, ID, CLASS } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const NOW = Date.now(), H = 3600000, D = 24 * H;
const base = o => Object.assign({ desc: '打打看！', startAt: NOW - D, endAt: NOW + 6 * D, cls: [] }, o);
const coins = n => [{ type: 'coins', n }];
const stu = (id, seat, ev) => [`mg_scores/${id}`, { className: CLASS, seat, name: '假名' + seat, nwCls: CLASS, nw: { v: 1, savedAt: NOW, ev } }];
const seed = () => Object.fromEntries([
  ['mg_admins/T1', { ok: true }],
  stu(ID, 5, { H: { n: 4, e: NOW + 6 * D }, S: { n: 8, got: [0], e: NOW + 6 * D }, R: { n: 7, s: 7, e: NOW + 6 * D }, F: { n: 3, best: 9, s: 9, e: NOW + 6 * D }, G: { n: 7, best: 8, s: 8, b1: 20, m1: 2, s1: 20, e: NOW + 6 * D }, O: { n: 4, e: NOW - 9 * D }, C: { n: 3, e: NOW + 6 * D } }),
  stu(CLASS + '_6號', 6, { C: { n: 1, e: NOW + 6 * D }, H: { n: 12, done: 1, e: NOW + 6 * D }, S: { n: 11, got: [0, 1], e: NOW + 6 * D } }),
  ['mg_events/H', base({ type: 'hunt', title: '咕咕鳥討伐', mk: 'coo', minStar: 1, goal: 10, items: coins(123) })],
  ['mg_events/S', base({ type: 'sports', title: '全校運動會', stages: [{ n: 5, items: coins(11) }, { n: 10, items: coins(22) }] })],
  ['mg_events/R', base({ type: 'ranking', title: '討伐王', metric: 'kills', mk: 'coo', minStar: 1 })],
  ['mg_events/A', base({ type: 'ranking', title: '神準手', metric: 'acc', mk: '', minStar: 1, minRuns: 3 })],
  ['mg_events/F', base({ type: 'ranking', title: '最快討伐', metric: 'fastest', mk: 'coo', minStar: 1 })],
  ['mg_events/G', base({ type: 'ranking', title: '調過星級的榜', metric: 'fastest', mk: 'coo', minStar: 2, sv: 1 })],
  ['mg_events/O', base({ type: 'hunt', title: '很久以前的討伐', mk: 'coo', minStar: 1, goal: 10, items: coins(5), startAt: NOW - 20 * D, endAt: NOW - 9 * D })],
  ['mg_events/C', base({ type: 'classwar', title: '班級挑戰', mk: 'coo', minStar: 1, per: 3, goalPct: 100, items: coins(7), clsSize: { [CLASS]: 2 } })],
  ['mg_events/N', base({ type: 'boost', title: '還沒開始', mul: 2, what: 'exp', startAt: NOW + 2 * D })],
  ['mg_events/B', base({ type: 'boost', title: '加倍', mul: 2, what: 'exp' })],
  ['mg_events/W', base({ type: 'ranking', title: '已發獎榜', metric: 'acc', mk: '', minStar: 1, minRuns: 3, awarded: true, result: { rows: [] }, startAt: NOW - 5 * D, endAt: NOW - D })]
]);

async function teacher(browser, oldNw, hang) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  p.errs = [];
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|permission/.test(m.text())) p.errs.push('console: ' + m.text()); });
  await p.addInitScript(a => { window.__FS = a.s; window.__RULES = true; localStorage.clear(); window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; }, { s: seed() });
  await p.route('**/*', r => {
    const u = r.request().url();
    /* 模擬 Pages 快取裡還是舊版的 teacher/nw.js：沒有這次新增的那幾個函式 */
    if (oldNw && /\/teacher\/nw\.js/.test(u)) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(path.join(__dirname, '../../teacher/nw.js'), 'utf8').replace(/export \{ settleEvents \}[^;]*; export \{ WINDOW_MS, KEEP_MS \}[^;]*;/, '') });
    if (u.startsWith('http://localhost')) return r.continue();
    /* 模擬網路沒回應：寫活動文件的 promise 永遠不結束（正式 Firestore 離線時就是這樣） */
    if (hang && u.includes('firebase-firestore')) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + 'fs.js', 'utf8').replace(/export (async )?function updateDoc\(([^)]*)\) \{/, (m, a, args) => `export async function updateDoc(${args}) { if (window.__HANG) await new Promise(() => {});`) });
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/teacher.html');
  await p.waitForSelector('#app:not(.hidden)', { timeout: 8000 });
  await p.click('#nav [data-tab="events"]'); await p.waitForSelector('[data-evtable="active"]');
  return p;
}
const FS = (p, k) => p.evaluate(k => window.__FS[k], k);
const edit = async (p, id) => {
  if (await p.$('[data-back]')) await p.click('[data-back]');
  await p.click(`[data-evtable="active"] [data-open="${id}"]`); await p.click(`[data-edit="${id}"]`); await p.waitForSelector('[data-form]');
};
const submit = async p => { await p.click('[data-submit]'); await p.waitForSelector('[data-modal]', { timeout: 5000 }); };
/* 有大數量之類的防呆時會多一個視窗，一路按確認到寫完 */
const confirm = async p => { await p.evaluate(() => { const m = document.querySelectorAll('[data-modal]'); m[m.length - 1].querySelector('[data-btn="ok"]').click(); }); await p.waitForSelector('[data-evinfo]', { timeout: 5000 }); };
const changes = p => p.textContent('[data-changes]').then(t => t.replace(/\s+/g, ' '));

(async () => {
  const b = await chromium.launch();
  const T = await teacher(b);

  const off = sel => T.isDisabled(sel), cancel = () => T.click('[data-modal] [data-btn]:not([data-btn="ok"])');
  await edit(T, 'H');
  ok(!(await off('[data-f="goal"]')) && !(await off('[data-f="startAt"]')) && await off('[data-f="mk"]') && await off(`[data-cls="${CLASS}"]`) && await off('input[name="etype"][value="hunt"]'), '進行中：魔物、班級、類型變灰；目標、時間能改');
  const s0 = JSON.stringify(await FS(T, 'mg_events/H'));
  await T.fill('[data-f="goal"]', '3');
  const later = new Date(NOW + 2 * D - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  const orig = await T.inputValue('[data-f="startAt"]');
  await T.fill('[data-f="startAt"]', later); await submit(T); let t = await changes(T);
  ok(t.includes('活動開始後才領得到') && t.includes('0 人改完就達標'), '開始時間改到未來：現在 0 人：' + t);
  await cancel(); ok(JSON.stringify(await FS(T, 'mg_events/H')) === s0, '取消：沒寫入');
  await T.fill('[data-f="startAt"]', orig); await submit(T); t = await changes(T);
  ok(t.includes('要打倒：10 → 3') && t.includes('1 人已經領過') && t.includes('1 人改完就達標') && t.includes('重新整理'), '確認框：舊 → 新、影響人數、多久會看到：' + t);
  await T.screenshot({ path: SHOTS + '/evedit-confirm-hunt.png' });
  await confirm(T);
  let h = await FS(T, 'mg_events/H');
  ok(h.goal === 3 && h.type === 'hunt' && h.mk === 'coo', '寫入：目標 3、魔物沒動');

  await T.click('[data-back]'); await T.click('[data-evtable="ended"] [data-open="O"]'); await T.click('[data-edit="O"]'); await T.waitForSelector('[data-form]');
  await T.fill('[data-f="goal"]', '3'); await submit(T); t = await changes(T);
  ok(t.includes('超過 7 天') && t.includes('0 人改完就達標'), '結束超過 7 天：0 人、學生看不到：' + t);
  await cancel(); await T.click('[data-cancel]');

  await edit(T, 'S');
  ok(await off('[data-stadd="0"]') && await off('[data-stdel="1"]') && !(await off('[data-stn="0"]')) && !(await off('[data-stitems="0"] [data-gadd]')) && (await T.textContent('[data-stlock]')).includes('另外開一個'), '進行中的運動會：加階、刪階變灰並說明；場數、獎品能改');
  await T.fill('[data-stn="0"]', '3'); await T.fill('[data-stn="1"]', '7');
  await T.screenshot({ path: SHOTS + '/evedit-form-sports.png', fullPage: true });
  await submit(T); t = await changes(T);
  ok(t.includes('第 1 階：5 場') && t.includes('第 1 階（3 場）：已領 2 人、改完可領 0 人') && t.includes('第 2 階（7 場）：已領 1 人、改完可領 1 人'), '確認框列出階段改動與人數：' + t);
  await T.screenshot({ path: SHOTS + '/evedit-confirm-sports.png' });
  await confirm(T);
  const s = await FS(T, 'mg_events/S');
  ok(JSON.stringify(s.stages.map(x => [x.n, x.items[0].n])) === '[[3,11],[7,22]]', '寫入：兩階、只改場數：' + JSON.stringify(s.stages));

  await edit(T, 'R');
  ok(await off('[data-f="metric"]') && await off('[data-f="mk"]') && !(await off('[data-f="minStar"]')), '進行中的排行榜：指標、魔物變灰');
  await T.fill('[data-f="minStar"]', '2'); await submit(T); t = await changes(T);
  ok(t.includes('打倒的隻數保留'), '討伐王調高星級：' + t);
  await confirm(T);
  const r = await FS(T, 'mg_events/R');
  ok(r.minStar === 2 && r.metric === 'kills' && r.sv === undefined, '寫入：星級 2、分數版次不用換');
  ok((await T.textContent('[data-ranktable]')).includes('7 隻'), '隻數保留');

  await edit(T, 'F');
  /* 表單開著時硬把鎖拿掉（等於開始前打開的舊表單）：存檔那一層也要擋 */
  await T.evaluate(() => document.querySelector('[data-f="metric"]').removeAttribute('disabled'));
  await T.selectOption('[data-f="metric"]', 'kills'); await T.click('[data-submit]'); await T.waitForTimeout(800);
  ok((await T.textContent('[data-err]')).includes('不能改指標') && !(await T.$('[data-modal]')) && (await FS(T, 'mg_events/F')).metric === 'fastest', '資料層擋住改指標');
  await T.click('[data-cancel]'); await edit(T, 'F');
  await T.fill('[data-f="minStar"]', '2'); await submit(T); t = await changes(T);
  ok(t.includes('重新打'), '最快討伐調高星級：' + t);
  await confirm(T);
  ok((await FS(T, 'mg_events/F')).sv === 1 && (await T.textContent('[data-ranktable]')).includes('還沒有人有分數'), '舊秒數不上榜、分數版次 1');

  await T.click('[data-back]'); await T.click('[data-evtable="active"] [data-open="G"]');
  const cells = await T.$$eval('[data-ranktable] tbody tr:first-child td', tds => tds.map(x => x.textContent));
  ok(cells[3] === '20 秒' && cells[4] === '2', '教師表的有效場次＝算分用的場數（打過 7 場、算 2 場）：' + cells.join('|'));

  await edit(T, 'A');
  await T.fill('[data-f="title"]', '神準手改名'); await submit(T);
  ok(await T.$('[data-changes]') === null, '只改標題：不跳改要求的清單');
  await confirm(T);
  ok((await FS(T, 'mg_events/A')).mk === '', '「不指定魔物」的活動改標題後仍然不指定');
  await edit(T, 'A');
  await T.fill('[data-f="minRuns"]', '2'); await submit(T); t = await changes(T);
  ok(t.includes('打下一場才會更新'), '至少場數調低的提醒：' + t);
  await confirm(T);
  await edit(T, 'C');
  await T.fill('[data-f="goalPct"]', '50'); await submit(T); t = await changes(T);
  ok(t.includes('改完後會有 2 人領到全班獎'), '班級挑戰：列出會領到全班獎的人數：' + t);
  await cancel(); await T.click('[data-cancel]');

  await T.click('[data-back]'); await T.click('[data-evtable="ended"] [data-open="W"]'); await T.click('[data-edit="W"]'); await T.waitForSelector('[data-form]');
  ok(await off('[data-f="startAt"]') && await off('[data-f="minStar"]') && await off('[data-f="minRuns"]') && await off('[data-f="metric"]') && !(await off('[data-f="title"]')) && !(await off('[data-f="desc"]')) && !(await off('[data-f="endAt"]')), '已發獎：只有標題、說明、結束時間能改');
  const looks = await T.$$eval('[data-form] [data-f]:disabled', els => els.map(e => e.dataset.f + ':' + getComputedStyle(e).opacity));
  ok(['startAt', 'minStar', 'minRuns', 'metric'].every(k => looks.includes(k + ':0.45')) && looks.every(x => x.endsWith(':0.45') || x.startsWith('id:')), '鎖住的欄位看起來是灰的：' + looks.join(' '));
  ok((await T.textContent('[data-lockednote]')).includes('獎已經發了，只能改標題、說明、結束時間'), '已發獎的說明');
  await T.click('[data-cancel]');

  /* 沒人參加的加倍活動：開始時間延後存檔，鎖定不能因此解開 */
  await edit(T, 'B');
  await T.fill('[data-f="startAt"]', later); await submit(T); await confirm(T);
  ok((await FS(T, 'mg_events/B')).started === true, '存檔留下「開始過」記號');
  await T.click('[data-back]'); await T.click('[data-evtable="soon"] [data-open="B"]'); await T.click('[data-edit="B"]'); await T.waitForSelector('[data-form]');
  ok(await off('[data-f="what"]') && await off(`[data-cls="${CLASS}"]`), '延後開始後，加倍什麼、班級仍然鎖住');
  await T.click('[data-cancel]');

  /* 確認視窗開著的時候，活動在別處開始了、標題也被改了 */
  await T.click('[data-back]'); await T.click('[data-evtable="soon"] [data-open="N"]'); await T.click('[data-edit="N"]'); await T.waitForSelector('[data-form]');
  await T.selectOption('[data-f="what"]', 'coins'); await submit(T);
  await T.evaluate(() => { const k = 'mg_events/N'; window.__FS[k] = Object.assign({}, window.__FS[k], { startAt: Date.now() - 60000, started: true, title: '別處改的' }); });
  await T.evaluate(() => [...document.querySelectorAll('[data-modal]')].pop().querySelector('[data-btn="ok"]').click()); await T.waitForTimeout(1000);
  const n = await FS(T, 'mg_events/N');
  ok(n.what === 'exp' && n.started === true && n.title === '別處改的' && (await T.textContent('[data-err]')).includes('重新打開'), '確認期間活動開始：不寫入、請老師重新打開：' + JSON.stringify([n.what, n.started, n.title]));
  await T.click('[data-cancel]');

  const logs = await T.evaluate(() => Object.entries(window.__FS).filter(([k]) => k.startsWith('mg_admin_log/')).map(([, v]) => v.summary));
  ok(logs.some(x => x.includes('要打倒：10 → 3')), '操作紀錄寫了改了什麼');
  ok(T.errs.length === 0, '教師頁沒有 JS 錯誤 ' + T.errs.join(' | '));

  /* 學生：不用再打一場，進村就領到調低後的獎 */
  const docs = await T.evaluate(() => Object.fromEntries(Object.entries(window.__FS).filter(([k]) => /^mg_events\/(H|S|R|A)$/.test(k))));
  const mine = seed()[`mg_scores/${ID}`].nw.ev;
  /* 全開存檔有 79 件裝備，超過背包上限 60 時活動獎勵整份不發（app/store.js 的 grant），所以只留身上穿的與前幾件 */
  const full = await fullOpenSave(), worn = new Set(Object.values(full.eq)), gear = full.gear.filter((g, i) => worn.has(g.id) || i < 20);
  /* 進村本身可能補發別的字元，先用一份沒有活動的對照組量基準 */
  const c = await openGame(b, { out: OUT, events: false, unread: false, nw: { ev: mine, gear, coins: 1000 } });
  await c.waitForTimeout(1500); const before = await c.evaluate(() => window.__NWG.nw.coins); await c.close();
  const p = await openGame(b, { out: OUT, events: false, unread: false, seed: docs, nw: { ev: mine, gear, coins: 1000 } });
  await p.waitForTimeout(1500);
  for (let i = 0; i < 8 && await p.$('#nw-gift'); i++) { if (i === 0) await p.screenshot({ path: SHOTS + '/evedit-student-gift.png' }); await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(200); }
  const nw = await p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw)));
  ok(nw.ev.H.done === 1 && nw.ev.H.n === 4, '限時討伐：進村就達標領獎，進度 4 保留');
  ok(JSON.stringify(nw.ev.S.got) === '[0,1]', '運動會：第 2 階調低到 7 場後領到，領過的第 1 階不重領：' + JSON.stringify(nw.ev.S.got));
  ok(nw.coins - before === 123 + 22, '字元只多 123＋22：' + nw.coins);
  await p.click('[data-act="notice"]'); await p.waitForSelector('#nw-notice'); await p.click('#nw-notice [data-ntab="ev"]'); await p.waitForSelector('[data-evcard="S"] [data-sports]');
  const hc = (await p.textContent('#nw-notice [data-evcard="H"]')).replace(/\s+/g, ' ');
  ok(hc.includes('已達標'), '佈告欄：限時討伐顯示已達標：' + hc);
  await p.screenshot({ path: SHOTS + '/evedit-student-board.png' });
  ok(await p.evaluate(() => [...document.querySelectorAll('[data-evcard="S"] [data-spstage]')].length) === 2, '佈告欄：運動會兩階');
  await (await p.$('[data-evcard="S"]')).screenshot({ path: SHOTS + '/evedit-student-sports.png' });
  ok(p.errs.length === 0, '學生端沒有 JS 錯誤 ' + p.errs.join(' | '));

  const X = await teacher(b, true);
  await edit(X, 'H');
  const was = JSON.stringify(await FS(X, 'mg_events/H'));
  await X.fill('[data-f="goal"]', '3'); await X.click('[data-submit]'); await X.waitForTimeout(1000);
  ok((await X.textContent('[data-err]')).includes('重新整理網頁') && !(await X.$('[data-modal]')) && JSON.stringify(await FS(X, 'mg_events/H')) === was, '舊的 nw.js：提示重新整理、不存檔');
  ok(X.errs.length === 0, '舊的 nw.js：沒有 JS 錯誤 ' + X.errs.join(' | '));

  const Y = await teacher(b, false, true);
  await edit(Y, 'H'); await Y.evaluate(() => { window.__HANG = true; });
  await Y.fill('[data-f="goal"]', '3'); await submit(Y);
  await Y.evaluate(() => [...document.querySelectorAll('[data-modal]')].pop().querySelector('[data-btn="ok"]').click()); await Y.waitForTimeout(800);
  ok(await Y.isDisabled('[data-submit]') && await Y.isDisabled('[data-cancel]') && (await Y.textContent('[data-submit]')) === '儲存中…', '存檔中：顯示「儲存中…」，儲存與取消鎖住');
  await Y.waitForTimeout(10000);
  ok((await Y.textContent('[data-err]')).includes('網路很慢，請重新整理網頁看看有沒有存到') && await Y.isDisabled('[data-submit]') && !(await Y.isDisabled('[data-cancel]')), '10 秒沒回應：提示網路很慢；不能再按儲存、可以按取消');

  await b.close(); console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})();

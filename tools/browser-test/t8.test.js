/* 活動開始後改要求（老師 2026-12-28）：教師頁改進行中的活動（確認框列出舊 → 新與影響），學生端進村就看到新要求、已經夠的直接領到、領過的不重領。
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
  stu(ID, 5, { H: { n: 4, e: NOW + 6 * D }, S: { n: 8, got: [0], e: NOW + 6 * D }, R: { n: 7, s: 7, e: NOW + 6 * D } }),
  stu(CLASS + '_6號', 6, { H: { n: 12, done: 1, e: NOW + 6 * D }, S: { n: 11, got: [0, 1], e: NOW + 6 * D } }),
  ['mg_events/H', base({ type: 'hunt', title: '咕咕鳥討伐', mk: 'coo', minStar: 1, goal: 10, items: coins(123) })],
  ['mg_events/S', base({ type: 'sports', title: '全校運動會', stages: [{ n: 5, items: coins(11) }, { n: 10, items: coins(22) }] })],
  ['mg_events/R', base({ type: 'ranking', title: '討伐王', metric: 'kills', mk: 'coo', minStar: 1 })],
  ['mg_events/A', base({ type: 'ranking', title: '神準手', metric: 'acc', mk: '', minStar: 1, minRuns: 3 })]
]);

async function teacher(browser) {
  const p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  p.errs = [];
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|permission/.test(m.text())) p.errs.push('console: ' + m.text()); });
  await p.addInitScript(a => { window.__FS = a.s; window.__RULES = true; localStorage.clear(); window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; }, { s: seed() });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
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

  await edit(T, 'H');
  ok(!(await T.isDisabled('[data-f="goal"]')) && !(await T.isDisabled('[data-f="mk"]')) && await T.isDisabled('input[name="etype"][value="hunt"]'), '進行中：只有類型鎖住');
  await T.fill('[data-f="goal"]', '3'); await submit(T);
  let t = await changes(T);
  ok(t.includes('要打倒：10 → 3') && t.includes('1 人已經領過') && t.includes('1 人改完就達標') && t.includes('重新整理'), '確認框：舊 → 新、影響人數、多久會看到：' + t);
  await T.screenshot({ path: SHOTS + '/evedit-confirm-hunt.png' });
  await confirm(T);
  let h = await FS(T, 'mg_events/H');
  ok(h.goal === 3 && h.type === 'hunt' && h.mk === 'coo', '寫入：目標 3、類型沒動');

  await edit(T, 'S');
  await T.fill('[data-stn="0"]', '3');
  await T.click('[data-stadd="0"]'); await T.selectOption('[data-stitems="1"] [data-gadd]', 'coins'); await T.fill('[data-stitems="1"] [data-gn="0"]', '33');
  await T.screenshot({ path: SHOTS + '/evedit-form-sports.png', fullPage: true });
  await submit(T); t = await changes(T);
  ok(t.includes('階段：5 場') && t.includes('新增一階') && t.includes('第 1 階（3 場）：已領 2 人'), '確認框列出階段改動與已領人數：' + t);
  await T.screenshot({ path: SHOTS + '/evedit-confirm-sports.png' });
  await confirm(T);
  const s = await FS(T, 'mg_events/S');
  ok(s.stages.length === 3 && s.stages[0].k === 0 && s.stages[0].n === 3 && typeof s.stages[1].k === 'string' && s.stages[2].k === 1, '寫入：舊的階沿用原本的鍵、插進去的是新鍵：' + JSON.stringify(s.stages.map(x => [x.n, x.k])));

  await edit(T, 'R');
  await T.selectOption('[data-f="metric"]', 'fastest'); await submit(T); t = await changes(T);
  ok(t.includes('指標：討伐王 → 最快討伐') && t.includes('重新打'), '換指標的影響說明：' + t);
  await confirm(T);
  const r = await FS(T, 'mg_events/R');
  ok(r.metric === 'fastest' && r.sv === 1, '寫入：指標換了、分數版次 1');
  ok((await T.textContent('[data-ranktable]')).includes('還沒有人有分數'), '舊的「7 隻」不會變成「7 秒」上榜');

  await edit(T, 'A');
  await T.fill('[data-f="title"]', '神準手改名'); await submit(T);
  ok(await T.$('[data-changes]') === null, '只改標題：不跳改要求的清單');
  await confirm(T);
  ok((await FS(T, 'mg_events/A')).mk === '', '「不指定魔物」的活動改標題後仍然不指定');
  const logs = await T.evaluate(() => Object.entries(window.__FS).filter(([k]) => k.startsWith('mg_admin_log/')).map(([, v]) => v.summary));
  ok(logs.some(x => x.includes('要打倒：10 → 3')), '操作紀錄寫了改了什麼');
  ok(T.errs.length === 0, '教師頁沒有 JS 錯誤 ' + T.errs.join(' | '));

  /* 學生：不用再打一場，進村就領到調低後的獎 */
  const docs = await T.evaluate(() => Object.fromEntries(Object.entries(window.__FS).filter(([k]) => k.startsWith('mg_events/'))));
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
  ok(nw.ev.S.got.length === 2 && nw.ev.S.got[0] === 0 && typeof nw.ev.S.got[1] === 'string', '運動會：只領新插的那一階（7 場），領過的第 1 階不重領：' + JSON.stringify(nw.ev.S.got));
  ok(nw.coins - before === 123 + 33, '字元只多 123＋33：' + nw.coins);
  await p.click('[data-act="notice"]'); await p.waitForSelector('#nw-notice'); await p.click('#nw-notice [data-ntab="ev"]'); await p.waitForSelector('[data-evcard="S"] [data-sports]');
  const hc = (await p.textContent('#nw-notice [data-evcard="H"]')).replace(/\s+/g, ' ');
  ok(hc.includes('已達標'), '佈告欄：限時討伐顯示已達標：' + hc);
  await p.screenshot({ path: SHOTS + '/evedit-student-board.png' });
  ok(await p.evaluate(() => [...document.querySelectorAll('[data-evcard="S"] [data-spstage]')].length) === 3, '佈告欄：運動會是新的三階');
  await (await p.$('[data-evcard="S"]')).screenshot({ path: SHOTS + '/evedit-student-sports.png' });
  ok(p.errs.length === 0, '學生端沒有 JS 錯誤 ' + p.errs.join(' | '));

  await b.close(); console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})();

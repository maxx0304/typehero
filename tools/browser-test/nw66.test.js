/* 雲端文件裡的壞資料（型別不對、含網頁標籤的字）放進畫面時：只當文字顯示、不讓整個列表空白。
   涵蓋教師頁學生分頁、委託板房間與紀錄保持人、徵召與加入、投票清單、舊世界結算與排行、舊控制台；
   另外是「一筆壞資料不影響別人」：教師頁各分頁、榮譽碑、紀錄保持人、活動榜、徵召條、等待室、舊控制台成績表。
   判斷方式：畫面上不能出現種子資料裡那個 data-bad 元素，也不能有 pageerror。 */
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path');
const { openGame, ID, CLASS } = require('./fixtures/full-open.js');
const M = path.join(__dirname, 'mock') + '/', OUT = process.argv[2] || os.tmpdir(), BASE = process.env.TH_BASE || 'http://localhost:8765';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const BAD = '"><i data-bad></i>';
const NOW = Date.now();
const count = (p, sel = '[data-bad]') => p.$$eval(sel, a => a.length);
const clean = async (p, m) => ok(await count(p) === 0, m + '：壞資料當文字顯示');
const noErr = (p, m) => { ok(p.errs.length === 0, m + '：沒有 JS 錯誤 ' + p.errs.join(' | ').slice(0, 300)); p.errs.length = 0; };
const step = async (name, fn) => { try { await fn(); } catch (e) { ok(false, name + ' 跑不完：' + e.message.split('\n')[0]); } };

/* 假資料庫不認得欄位路徑裡的反引號（nw.fastMk.`coo:1`），只在這支測試裡補上 */
const mockFs = () => fs.readFileSync(M + 'fs.js', 'utf8').replace("f.split('.').reduce", "f.split('.').map(s => s.replace(/`/g, '')).reduce");

/* seed 不給就用預設（一位各欄位都是壞值的同學）；patch＝改寫某個模組原始碼（注入故障用） */
async function teacherPage(browser, seed0, patch, stages) {
  const css = require('./tw.js')(OUT), p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  p.errs = [];
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text()); });
  const nw = { v: 1, savedAt: NOW, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', quest: { done: [] }, hr: BAD, hrExp: BAD, coins: BAD, hunts: BAD, stars: BAD, bugs: BAD, bugsSent: BAD,
    stat: { wins: BAD, fails: BAD, dodgeAll: BAD }, zone: { grass: BAD }, dex: { coo: BAD }, mats: { coo_down: BAD }, items: { potion: BAD }, forge: { made: BAD, tries: BAD, top: BAD }, shop: { day: BAD, n: 1, spent: BAD, buy: {} } };
  await p.addInitScript(a => { window.__FS = a; window.__RULES = true; localStorage.clear(); window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; },
    Object.assign({ 'mg_admins/T1': { ok: true } }, seed0 || { ['mg_scores/' + ID]: { className: CLASS, seat: 5, name: '小明', nwCls: CLASS, lastPlayedAt: { __ts: NOW }, nw } }));
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    return m ? r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') }) : r.abort();
  });
  if (stages) await p.addInitScript(a => { window.__NW_STAGES__ = a; }, stages);
  if (patch) await p.route(patch.url, r => r.fulfill({ contentType: 'application/javascript', body: patch.body }));
  await p.goto(BASE + '/teacher.html'); await p.waitForSelector('#app:not(.hidden)', { timeout: 8000 }); await p.waitForTimeout(600);
  return p;
}

const room = (o = {}) => Object.assign({ host: '阿華', cls: CLASS, mk: 'coo', rk: 'grass', star: 1, lv: 1, state: 'open', n: 1, title: '', tn: 0, members: [], t: Date.now() }, o);

(async () => {
  const browser = await chromium.launch();

  await step('教師頁', async () => {
    const p = await teacherPage(browser);
    await p.click('#nav [data-tab="students"]'); await p.waitForSelector('[data-table] tr[data-id]');
    await clean(p, '教師頁學生表格');
    await p.click('[data-pc]'); await p.waitForSelector('[data-pc-card]'); await p.waitForTimeout(300);
    await clean(p, '教師頁人物卡');
    await p.click('[data-pc-close]'); await p.waitForTimeout(200);
    await p.click('[data-table] tr[data-id] td:nth-child(3)'); await p.waitForSelector('[data-modal] .kv'); await p.waitForTimeout(300);
    await clean(p, '教師頁學生卡');
    noErr(p, '教師頁'); await p.close();
  });

  await step('房間列表', async () => {
    const seed = {
      'mg_rooms/good': room({ host: '好房主' }),
      'mg_rooms/badn': room({ host: '人數壞', n: BAD, tn: BAD, rc: true, msg: BAD }),
      'mg_rooms/badstar': room({ host: '星壞', star: -1, lv: BAD }),
      'mg_rooms/badmk': room({ host: '魔物壞', mk: 'no_such' }),
      'mg_rooms/protomk': room({ host: '魔物怪', mk: 'constructor' })
    };
    const p = await openGame(browser, { out: OUT, seed });
    await p.waitForTimeout(800);
    await clean(p, '村莊徵召條');
    await p.click('.vb[data-bld="board"]', { force: true }); await p.waitForSelector('#nwbd-board');
    await p.click('[data-tab="rooms"]'); await p.waitForTimeout(600);
    const text = await p.$$eval('.nwbd-room', a => a.map(e => e.textContent).join('\n'));
    ok(text.includes('好房主'), '房間列表：好的房間照樣列出');
    ok(!text.includes('魔物壞') && !text.includes('魔物怪'), '房間列表：查不到魔物的房間跳過');
    ok(/星壞/.test(text) && /★/.test(text), '房間列表：星數超出範圍的房間夾回範圍');
    await clean(p, '房間列表');
    noErr(p, '房間列表'); await p.close();
  });

  await step('加入房間', async () => {
    const seed = { 'mg_rooms/host1': room({ host: '房主甲', star: 9, rc: true, elite: { name: BAD, hm: BAD, am: BAD, s: BAD } }), 'mg_rooms/host1/members/host1': { name: '房主甲', t: NOW, j: 1 } };
    const p = await openGame(browser, { out: OUT, seed });
    await p.click('[data-recruit-join]', { timeout: 8000 });   // 從村莊的徵召條進去
    await p.waitForSelector('[data-slots]', { timeout: 8000 }); await p.waitForTimeout(300);
    ok((await p.textContent('#nw-root')).includes('房主甲'), '加入房間：星數超出範圍也進得了等待室');
    await clean(p, '等待室');
    noErr(p, '加入房間'); await p.close();
  });

  await step('紀錄保持人', async () => {
    const fastMk = {};
    for (const mk of ['frog', 'coo', 'shroom', 'wolf']) for (let s = 1; s <= 5; s++) fastMk[mk + ':' + s] = 100;
    const seed = { ['mg_scores/' + CLASS + '_9號']: { className: CLASS, seat: 9, name: '同學', nwNick: BAD, nw: { fastMk } } };
    const p = await openGame(browser, { out: OUT, seed, lobby: true });
    await p.route(/firebase-firestore/, r => r.fulfill({ contentType: 'application/javascript', body: mockFs() }));
    await p.reload(); await p.waitForTimeout(1300);
    await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
    await p.click('#btn-enter'); await p.waitForTimeout(1000); await p.click('#nw-door'); await p.waitForTimeout(1200);
    await p.click('.vb[data-bld="board"]', { force: true }); await p.waitForSelector('#nwbd-board');
    await p.click('#nwbd-board [data-q]:not(.lock)').catch(() => p.click('[data-q]:not(.lock)'));
    await p.waitForFunction(() => /紀錄保持人/.test((document.querySelector('[data-rec]') || {}).textContent || ''), null, { timeout: 8000 });
    ok(/9號/.test(await p.textContent('[data-rec]')), '紀錄保持人：有讀到那位同學');
    await clean(p, '紀錄保持人');
    noErr(p, '紀錄保持人'); await p.close();
  });

  const good = { id: 'ok1', cat: 'monster', text: '好提名', cls: CLASS, seat: 5, name: '小明', t: 1 };
  for (const [label, doc] of [
    ['型別不對的項目', { noms: [null, good], v: { ok1: null }, hidden: 5 }],
    ['含標籤的代號', { noms: [{ id: BAD, cat: 'monster', text: '怪代號', cls: BAD, seat: BAD, name: BAD, t: 2 }, good], v: {}, hidden: [] }]
  ]) await step('投票清單（' + label + '）', async () => {
    const p = await openGame(browser, { out: OUT, seed: { 'mg_config/nw_vote': doc }, lobby: true });
    await p.reload(); await p.waitForTimeout(1500);   // 預告頁的按鈕在登入畫面
    await p.click('#btn-nw'); await p.waitForTimeout(400);
    await p.click('#nwp-nav [data-g="vote"]'); await p.waitForTimeout(600);
    ok((await p.textContent('#nwp-page')).includes('好提名'), '投票清單（' + label + '）：好的提名照樣列出');
    await clean(p, '投票清單（' + label + '）');
    noErr(p, '投票清單（' + label + '）'); await p.close();
  });

  const other = (seat, o) => ['mg_scores/' + CLASS + '_' + seat + '號', Object.assign({ className: CLASS, seat, name: '好同學', scoreVer: 2, bestScore: 40, bestWpm: 30, balanceVer: 3 }, o)];
  for (const [label, o] of [['名字含標籤', { name: BAD }], ['稱號不是字串', { nwTitle: { x: 1 }, nwTitleN: 1 }], ['稱號詞條數不是數字', { nwTitle: '新手', nwTitleN: BAD }]])
    await step('舊世界排行榜（' + label + '）', async () => {
      const p = await openGame(browser, { out: OUT, seed: Object.fromEntries([other(9, {}), other(8, Object.assign({ name: '怪同學', bestScore: 50 }, o))]), lobby: true });
      await p.evaluate(async () => { const r = await import('/oldworld/ranking.js'); await r.openRankBoard(); });
      await p.waitForTimeout(500);
      ok((await p.textContent('#rank-list')).includes('好同學'), '舊世界排行榜（' + label + '）：好的紀錄照樣列出');
      await clean(p, '舊世界排行榜（' + label + '）');
      noErr(p, '舊世界排行榜（' + label + '）'); await p.close();
    });

  await step('舊世界結算', async () => {
    const p = await openGame(browser, { out: OUT, lobby: true });
    await p.evaluate(async bad => {
      const res = await import('/oldworld/result.js'), { S, ME } = await import('/oldworld/state.js'), { WEAPONS } = await import('/oldworld/tuning.js');
      ME.practice = false;
      S.G = { finalWpm: 20, finalAcc: 90, quality: 'normal', weapon: Object.keys(WEAPONS)[0], words: 1, perfect: 0, attacks: 1, kills: 1, maxCombo: 3, lv: 2, damage: 100, prevBest: 0, tier: 'B' };
      const rows = [{ id: 'a', className: ME.className, name: bad, damage: 5 }, { id: 'b', className: bad, name: '乙', damage: bad }, { id: 'c', className: ME.className, name: '好同學', damage: 7 }];
      res.showResult({ rows, mine: rows.filter(r => r.className === ME.className), total: 12, run: [{ name: '王', hp: 1, max: 2 }], kills: 0, err: null }, 0);
    }, BAD);
    await p.waitForTimeout(500);
    ok((await p.textContent('#c-rank')).includes('好同學'), '舊世界結算：班內排行有列出');
    ok(!/NaN/.test(await p.textContent('#c-classrank')), '舊世界結算：壞的傷害不會讓班級總分變成 NaN');
    await clean(p, '舊世界結算');
    noErr(p, '舊世界結算'); await p.close();
  });

  await step('舊控制台', async () => {
    const seed = Object.fromEntries([other(9, { lastWpm: 30, lastAcc: BAD, lastKills: BAD, lastLevel: BAD, lastWeapon: BAD, balanceVer: BAD })]);
    const p = await openGame(browser, { out: OUT, seed, lobby: true });
    await p.evaluate(async () => {
      const a = await import('/oldworld/adminscores.js'); await a.loadScores(); a.renderScores();
      [...document.querySelectorAll('.sc-row')].find(t => t.dataset.id.includes('_9號')).click();
    });
    await p.waitForTimeout(300);
    ok((await p.textContent('#sc-detail')).includes('最近一場'), '舊控制台：學生詳細資料有打開');
    await clean(p, '舊控制台學生詳細');
    noErr(p, '舊控制台'); await p.close();
  });

  /* ── 一筆壞資料不影響別人 ── ODD＝欄位名剛好蓋掉轉字串／轉數字方法的物件 */
  const ODD = { toString: 1, valueOf: 1 };
  const okNw = o => Object.assign({ v: 1, savedAt: NOW, starter: 'dagger', look: { style: 1, hair: 2, skin: 1 }, quest: { done: [] }, gearV: 1, gear: [] }, o);
  const stu = (seat, nw, top) => ['mg_scores/' + CLASS + '_' + seat + '號', Object.assign({ className: CLASS, seat, name: '同學' + seat, nwCls: CLASS, lastPlayedAt: { __ts: NOW }, nw: okNw(nw) }, top)];
  const flag = o => Object.assign({ type: 'bug', status: 'pending', docId: CLASS + '_9號', cat: 'x', did: 'd', what: 'w', cls: CLASS, seat: 9, name: 'n', t: NOW }, o);
  const BADS = [[{ zone: null }], [{ zone: 'x' }], [{ stat: null }], [{ quest: null }], [{ savedAt: ODD }], [{ seenNews: ODD }], [{ flow: ODD }], [{ shop: { n: 1, spent: ODD, day: 0 } }], [{ starter: ODD, gearV: 0 }],
    [{ words: [ODD, null], titleParts: [ODD], title: ODD }], [{ bp: [ODD] }], [{ nameLog: [{ to: 'a', from: ODD, t: ODD }] }], [{ look: { style: ODD, hair: ODD, skin: ODD } }], [{ ev: { R1: { n: ODD, s: ODD } } }],
    [{}, { name: ODD }], [{}, { className: ODD }], [{}, { seat: ODD }], [{}, { nwCls: ODD }], [{}, { lastPlayedAt: ODD }]];

  await step('教師頁各分頁', async () => {
    const seed = Object.fromEntries([stu(5, { ev: { R1: { n: 3, s: 3 } } }, { name: '好學生' }), ...BADS.map(([nw, top], i) => stu(10 + i, nw, top)),
      ['mg_events/R1', { type: 'ranking', metric: 'kills', title: '活動一', startAt: NOW - 9e8, endAt: NOW - 9e7, cls: [] }],
      ['mg_nw_flags/f1', flag({ cat: ODD, name: ODD, t: ODD })], ['mg_nw_flags/f2', flag({ cls: ODD, seat: ODD, docId: ODD })],
      ['mg_nw_flags/f3', flag({ type: 'feedback', mk: 'coo', text: ODD, t: ODD, id: ODD })], ['mg_nw_flags/f4', flag({ type: 'feedback', mk: 'coo', text: '好回饋' })]]);
    const p = await teacherPage(browser, seed);
    for (const t of ['overview', 'students', 'mail', 'events', 'news', 'feedback', 'bugs', 'rank', 'settings']) {
      await p.click(`#nav [data-tab="${t}"]`); await p.waitForTimeout(600);
      ok(!await p.$('[data-tab-error]') && (await p.textContent('#main')).trim() !== '讀取中…', '教師頁分頁打得開：' + t);
    }
    await p.click('#nav [data-tab="feedback"]'); await p.waitForTimeout(500);
    ok((await p.textContent('#main')).includes('好回饋'), '回饋分頁：正常的那則照樣列出');
    await p.click('#nav [data-tab="events"]'); await p.waitForTimeout(600);
    await p.click('[data-open="R1"]', { timeout: 4000 }); await p.waitForTimeout(500);
    ok((await p.textContent('#main')).includes('好學生'), '活動詳情：正常的同學照樣排名');
    await p.click('[data-award-btn="R1"]', { timeout: 4000 }); await p.waitForTimeout(600);
    ok(!!await p.$('[data-award-table]'), '活動發獎視窗打得開');
    await p.evaluate(() => document.querySelectorAll('[data-modal]').forEach(e => (e.closest('.modal') || e).remove()));
    await p.click('#nav [data-tab="students"]'); await p.waitForSelector('[data-table] tr[data-id]', { timeout: 5000 });
    const ids = await p.$$eval('tr[data-id]', a => a.map(e => e.dataset.id));
    ok(ids.length === BADS.length + 1, '學生表格：每位同學都列出（' + ids.length + '）');
    const broken = [];
    for (const id of ids) {
      try {
        await p.click(`[data-pc="${id}"]`, { timeout: 1500 }); await p.waitForSelector('[data-pc-card] [data-pc-chips]', { timeout: 1500 }); await p.click('[data-pc-close]', { timeout: 1500 });
        await p.click(`tr[data-id="${id}"] td:nth-child(3)`, { timeout: 1500 }); await p.waitForSelector('[data-modal] .kv', { timeout: 1500 });
      } catch (e) { broken.push(id.split('_')[1]); }
      await p.evaluate(() => document.querySelectorAll('[data-modal],[data-pc-card]').forEach(e => (e.closest('.modal') || e).remove()));
    }
    ok(!broken.length, '人物卡與學生卡都打得開 ' + broken.join(','));
    noErr(p, '教師頁各分頁'); await p.close();
  });

  await step('教師頁逐筆保護', async () => {
    /* 故障注入：整理某一位的存檔時丟錯，確認只有那一位受影響 */
    const src = fs.readFileSync(path.join(__dirname, '../../core/save/normalize.js'), 'utf8')
      .replace('const b = defaultNw();', "if (d && d.__boom) throw new Error('boom'); const b = defaultNw();");
    const p = await teacherPage(browser, Object.fromEntries([stu(5, {}, { name: '好學生' }), stu(9, { __boom: 1 }, { name: '某同學' })]), { url: /core\/save\/normalize\.js/, body: src });
    await p.click('#nav [data-tab="students"]'); await p.waitForTimeout(800);
    const rows = await p.$$eval('tr[data-id]', a => a.map(e => e.textContent).join('\n'));
    ok(rows.includes('好學生') && rows.includes('某同學') && rows.includes('這位同學的資料有問題'), '逐筆保護：壞的那位仍列出並標示，其他人照常');
    p.errs = p.errs.filter(e => !/boom/.test(e)); noErr(p, '教師頁逐筆保護'); await p.close();
  });

  await step('榮譽碑與紀錄保持人', async () => {
    const lv = { nwHr: 5, nwPw: 100, nwMain: 3, nwExp: 3, nwCls: CLASS, nwGrade: '五' };
    const fm = { fastMk: { 'coo:1': 40 } };
    const seed = Object.fromEntries([stu(9, fm, lv), stu(8, fm, Object.assign({}, lv, { seat: ODD })), stu(7, fm, Object.assign({}, lv, { nwNick: ODD, id: 'x' }))]);
    const p = await openGame(browser, { out: OUT, seed, lobby: true });
    await p.route(/firebase-firestore/, r => r.fulfill({ contentType: 'application/javascript', body: mockFs() }));
    await p.reload(); await p.waitForTimeout(1300);
    const r = await p.evaluate(async () => {
      const F = await import('/svc/fb.js'), env = { fb: F.fb, db: F.db, withTimeout: x => x }, out = {};
      try { out.lv = (await (await import('/svc/level-board.js')).readLevelBoard(env, { kind: 'school' })).hr.map(x => x.s); } catch (e) { out.lv = e.message; }
      try { out.fast = (await (await import('/svc/fast-records.js')).fastRecords(env, '5', 'coo:1')).map(x => x.s); } catch (e) { out.fast = e.message; }
      return out;
    });
    ok(Array.isArray(r.lv) && r.lv.includes(9) && r.lv.includes(7), '榮譽碑：其他人照常上榜 ' + JSON.stringify(r.lv));
    ok(Array.isArray(r.fast) && r.fast.includes(9) && r.fast.includes(7), '紀錄保持人：其他人照常 ' + JSON.stringify(r.fast));
    await p.close();
  });

  for (const [label, o] of [['座號', { seat: ODD }], ['暱稱', { nwNick: ODD }]]) await step('活動排行榜（' + label + '）', async () => {
    const p = await openGame(browser, { out: OUT, seed: Object.fromEntries([stu(9, { ev: { fx_rank: { s: 5, n: 1 } } }, { nwNick: '好暱稱' }), stu(8, { ev: { fx_rank: { s: 50, n: 1 } } }, o)]) });
    for (let i = 0; i < 12; i++) { if (!(await p.$('#nw-gift'))) break; await p.evaluate(() => { const g = [...document.querySelectorAll('#nw-gift [data-ok]')].pop(); if (g) g.click(); }); await p.waitForTimeout(250); }
    await p.click('[data-act="notice"]'); await p.waitForSelector('#nw-notice'); await p.waitForTimeout(400); await p.click('#nw-notice [data-ntab="ev"]'); await p.waitForTimeout(500);
    await p.click('#nw-notice [data-evopen="fx_rank"]'); await p.waitForTimeout(1500);
    ok((await p.textContent('#nw-notice')).includes('好暱稱'), '活動排行榜（' + label + '）：好的紀錄照樣列出');
    noErr(p, '活動排行榜（' + label + '）'); await p.close();
  });

  for (const [label, o] of [['座號', { seat: ODD }], ['詞條數', { nwTitle: '新手', nwTitleN: ODD }], ['版本', { scoreVer: ODD }], ['名字與代號', { name: ODD, id: ODD }]]) await step('舊世界排行榜與舊控制台（' + label + '）', async () => {
    const p = await openGame(browser, { out: OUT, seed: Object.fromEntries([other(9, {}), other(8, Object.assign({ name: '怪同學', bestScore: 50, tier: 'B', plays: 3 }, o))]), lobby: true });
    const t = await p.evaluate(async () => {
      let a, b;
      try { await (await import('/oldworld/ranking.js')).openRankBoard(); await new Promise(z => setTimeout(z, 300)); a = document.getElementById('rank-list').textContent; } catch (e) { a = e.message; }
      try { const m = await import('/oldworld/adminscores.js'); await m.loadScores(); m.renderScores(); b = document.getElementById('sc-table').textContent; } catch (e) { b = e.message; }
      return [a, b];
    });
    ok(t[0].includes('好同學'), '舊世界排行榜（' + label + '）：好的紀錄照樣列出');
    ok(t[1].includes('好同學'), '舊控制台成績表（' + label + '）：好的紀錄照樣列出');
    noErr(p, '舊世界（' + label + '）'); await p.close();
  });

  await step('舊控制台（多欄）', async () => {
    const p = await openGame(browser, { out: OUT, seed: Object.fromEntries([other(9, {}), other(8, { className: ODD, plays: ODD, tier: ODD, lastWpm: ODD })]), lobby: true });
    const t = await p.evaluate(async () => { try { const m = await import('/oldworld/adminscores.js'); await m.loadScores(); m.renderScores(); return document.getElementById('sc-table').textContent; } catch (e) { return e.message; } });
    ok(t.includes('好同學'), '舊控制台成績表：好的紀錄照樣列出');
    noErr(p, '舊控制台（多欄）'); await p.close();
  });

  for (const [label, o] of [['代號不是字串', { id: ODD }], ['自稱是自己的房間', { id: 'good', me: true }]]) await step('徵召條（' + label + '）', async () => {
    const p = await openGame(browser, { out: OUT, seed: { 'mg_rooms/good': room({ host: '好房主', rc: true }), 'mg_rooms/bad': room(Object.assign({ host: '怪房', rc: true }, o)) } });
    await p.waitForTimeout(900);
    ok((await p.textContent('#nw-root')).includes('好房主'), '徵召條（' + label + '）：好的房間照樣列出');
    ok(await p.$$eval('[data-recruit-join]', a => a.length) === 2, '徵召條（' + label + '）：用文件本身的代號');
    noErr(p, '徵召條（' + label + '）'); await p.close();
  });

  for (const [label, mem] of [['表情', { emo: { k: ODD, n: 1 } }], ['稱號詞條數', { title: 'x', tn: ODD }], ['加入順序', { j: ODD }], ['代號', { id: ODD }]]) await step('等待室（' + label + '）', async () => {
    const seed = { 'mg_rooms/host1': room({ host: '好房主', rc: true }), 'mg_rooms/host1/members/host1': { name: '好房主', t: Date.now(), j: 1 }, 'mg_rooms/host1/members/x2': Object.assign({ name: '怪隊友', t: Date.now(), j: 2 }, mem) };
    const p = await openGame(browser, { out: OUT, seed });
    await p.click('[data-recruit-join]', { timeout: 8000 }); await p.waitForSelector('[data-slots]', { timeout: 8000 }); await p.waitForTimeout(600);
    const t = await p.textContent('[data-slots]');
    ok(t.includes('好房主') && t.includes('怪隊友'), '等待室（' + label + '）：隊員都畫得出來');
    noErr(p, '等待室（' + label + '）'); await p.close();
  });

  await step('投票清單（壞的時間與隱藏清單）', async () => {
    const p = await openGame(browser, { out: OUT, seed: { 'mg_config/nw_vote': { noms: [{ id: 'b', cat: 'monster', text: '怪提名', t: ODD }, good], v: { ok1: { x: ODD } }, hidden: [ODD] } }, lobby: true });
    await p.reload(); await p.waitForTimeout(1500); await p.click('#btn-nw'); await p.waitForTimeout(400); await p.click('#nwp-nav [data-g="vote"]'); await p.waitForTimeout(600);
    ok((await p.textContent('#nwp-page')).includes('好提名'), '投票清單：好的提名照樣列出');
    noErr(p, '投票清單（壞的時間與隱藏清單）'); await p.close();
  });

  /* ── 自己的成績文件外層欄位壞掉：照樣登入、進得了新世界 ── */
  for (const [label, o] of [['名字與分數', { name: ODD, bestScore: ODD, bestLevel: 'x', plays: ODD, talents: 'x' }], ['時間欄位', { lastPlayedAt: { toDate: 1, toMillis: 1 }, timestamp: { toDate: 'x' } }], ['稱號與班級座號', { nwTitle: ODD, nwTitleN: ODD, className: ODD, seat: ODD, punctStage: ODD, growthPts: ODD }]])
    await step('登入（' + label + '）', async () => {
      /* 名字讀不出來時不會自動帶出，學生自己打了就進得去 */
      const F = require('./fixtures/full-open.js'), nw = await F.fullOpenSave({});
      const p = await browser.newPage({ viewport: { width: 1200, height: 900 } });
      p.errs = []; p.on('pageerror', e => p.errs.push('pageerror: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text()); });
      await F.seedPage(p, nw, { out: OUT, seed: { ['mg_scores/' + ID]: Object.assign({ className: CLASS, seat: 5, name: '小明', plays: 9, tutorialDone: true, talentIntroDone: true, punctDone: true, tier: 'B', nw }, o) } });
      await p.goto(BASE + '/index.html'); await p.waitForTimeout(1300);
      await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
      if (!await p.inputValue('#in-name')) await p.fill('#in-name', '小明');
      await p.click('#btn-enter'); await p.waitForTimeout(1000); await p.click('#nw-door', { timeout: 6000 }); await p.waitForTimeout(1200);
      ok(!!await p.$('.vb[data-bld="board"]'), '登入（' + label + '）：進得了村莊');
      noErr(p, '登入（' + label + '）'); await p.close();
    });

  await step('舊控制台（時間欄位）', async () => {
    const p = await openGame(browser, { out: OUT, seed: Object.fromEntries([other(9, {}), other(8, { lastPlayedAt: { toDate: 1 }, timestamp: { toDate: 1 } })]), lobby: true });
    const t = await p.evaluate(async () => { try { const m = await import('/oldworld/adminscores.js'); await m.loadScores(); m.renderScores(); return document.getElementById('sc-table').textContent; } catch (e) { return e.message; } });
    ok(t.includes('好同學'), '舊控制台成績表：時間欄位壞掉的那筆不影響整頁');
    noErr(p, '舊控制台（時間欄位）'); await p.close();
  });

  const mates = bad => ({ 'mg_rooms/host1': room({ host: '好房主', rc: true }), 'mg_rooms/host1/members/host1': { name: '好房主', t: Date.now(), j: 1, hp: 90, max: 100, chibi: { style: 1, hair: 2, skin: 1 } }, 'mg_rooms/host1/members/x2': Object.assign({ t: Date.now(), j: 2 }, bad) });
  await step('等待室（名字不是字串）', async () => {
    const p = await openGame(browser, { out: OUT, seed: mates({ name: { a: 1 }, title: { a: 1 } }) });
    await p.click('[data-recruit-join]', { timeout: 8000 }); await p.waitForSelector('[data-slots]', { timeout: 8000 }); await p.waitForTimeout(600);
    const t = await p.textContent('[data-slots]');
    ok(t.includes('獵人') && !t.includes('[object'), '等待室：名字不是字串的隊友顯示「獵人」');
    noErr(p, '等待室（名字不是字串）'); await p.close();
  });

  for (const [label, bad] of [['欄位型別', { name: { a: 1 }, title: ODD, tn: ODD, hp: ODD, max: 'x', dmg: ODD, downs: ODD, acc: ODD, ok: ODD, wk: ODD, act: 'x', emo: { k: ODD, n: ODD }, chibi: 'x', over: ODD }], ['造型與動作', { name: '怪隊友', hp: 1, max: ODD, chibi: { style: ODD, hair: 1e9, skin: -1 }, act: { k: ODD, n: ODD }, emo: { k: 'constructor', n: 1 }, down: ODD }]])
    await step('組隊戰鬥（' + label + '）', async () => {
      const p = await openGame(browser, { out: OUT, seed: mates(bad) });
      await p.click('[data-recruit-join]', { timeout: 8000 }); await p.waitForSelector('[data-slots]', { timeout: 8000 }); await p.waitForTimeout(600);
      await p.evaluate(async () => { const F = await import('/svc/fb.js'), P = await import('/svc/paths.js'); await F.fb.set(F.db, P.roomDoc('host1'), { state: 'fighting', go: Date.now() + 500, t: Date.now() }, { merge: true }); });
      await p.waitForSelector('[data-emo]:not([data-emo-show])', { timeout: 10000 }); await p.waitForFunction(() => document.querySelector('canvas') && /好房主/.test(document.getElementById('nw-root').textContent), null, { timeout: 15000 });
      await p.waitForTimeout(5000);
      const t = await p.textContent('#nw-root');
      ok(t.includes('好房主') && !t.includes('[object') && !t.includes('function'), '組隊戰鬥（' + label + '）：隊友名條照常');
      noErr(p, '組隊戰鬥（' + label + '）'); await p.close();
    });

  /* ── 段 3q 打開：hard／loop 是壞資料 ── */
  const STAGES = ['1', '2a', '2b', '3a', '3s', '3q'];
  for (const [label, o] of [['整個欄位', { hard: ODD, loop: 'x' }], ['裡面的值', { hard: { d: ODD, k: 'x', sg: ODD, sf: [1], seen: ODD }, loop: { on: 1, n: ODD, sk: ODD, cur: 'L1:constructor:constructor:9', last: ODD, wk: ODD, wn: ODD } }]]) {
    await step('段 3q 學生端（' + label + '）', async () => {
      const p = await openGame(browser, { out: OUT, stages: STAGES, nw: o });
      await p.click('.vb[data-bld="board"]', { force: true }); await p.waitForSelector('#nwbd-board', { timeout: 8000 }); await p.waitForTimeout(600);
      ok(!/NaN|\[object|undefined/.test(await p.textContent('#nw-root')), '段 3q 學生端（' + label + '）：村莊與委託板正常');
      noErr(p, '段 3q 學生端（' + label + '）'); await p.close();
    });
    await step('段 3q 教師頁（' + label + '）', async () => {
      const p = await teacherPage(browser, Object.fromEntries([stu(5, {}, { name: '好學生' }), stu(9, Object.assign({ quest: { done: [] } }, o), { name: '某同學' })]), null, STAGES);
      await p.click('#nav [data-tab="students"]'); await p.waitForSelector('[data-table] tr[data-id]', { timeout: 6000 });
      for (const id of await p.$$eval('tr[data-id]', a => a.map(e => e.dataset.id))) {
        await p.click(`[data-pc="${id}"]`); await p.waitForSelector('[data-pc-card] [data-pc-chips]', { timeout: 3000 }); await p.click('[data-pc-close]');
        await p.click(`tr[data-id="${id}"] td:nth-child(3)`); await p.waitForSelector('[data-modal] .kv', { timeout: 3000 });
        ok(!/NaN|\[object/.test(await p.textContent('[data-modal]')), '段 3q 教師頁（' + label + '）：學生卡正常');
        await p.evaluate(() => document.querySelectorAll('[data-modal]').forEach(e => (e.closest('.modal') || e).remove()));
      }
      noErr(p, '段 3q 教師頁（' + label + '）'); await p.close();
    });
  }

  await browser.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})();

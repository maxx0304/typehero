/* 雲端文件裡的壞資料（型別不對、含網頁標籤的字）放進畫面時：只當文字顯示、不讓整個列表空白。
   涵蓋教師頁學生分頁、委託板房間與紀錄保持人、徵召與加入、投票清單、舊世界結算與排行、舊控制台。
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

async function teacherPage(browser) {
  const css = require('./tw.js')(OUT), p = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  p.errs = [];
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text()); });
  const nw = { v: 1, savedAt: NOW, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', quest: { done: [] }, hr: BAD, hrExp: BAD, coins: BAD, hunts: BAD, stars: BAD, bugs: BAD, bugsSent: BAD,
    stat: { wins: BAD, fails: BAD, dodgeAll: BAD }, zone: { grass: BAD }, dex: { coo: BAD }, mats: { coo_down: BAD }, items: { potion: BAD }, forge: { made: BAD, tries: BAD, top: BAD }, shop: { day: BAD, n: 1, spent: BAD, buy: {} } };
  await p.addInitScript(a => { window.__FS = a; window.__RULES = true; localStorage.clear(); window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; },
    { 'mg_admins/T1': { ok: true }, ['mg_scores/' + ID]: { className: CLASS, seat: 5, name: '小明', nwCls: CLASS, lastPlayedAt: { __ts: NOW }, nw } });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    return m ? r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') }) : r.abort();
  });
  await p.goto(BASE + '/teacher.html'); await p.waitForSelector('#app:not(.hidden)', { timeout: 8000 }); await p.waitForTimeout(600);
  return p;
}

const room = (o = {}) => Object.assign({ host: '阿華', cls: CLASS, mk: 'coo', rk: 'grass', star: 1, lv: 1, state: 'open', n: 1, title: '', tn: 0, members: [], t: NOW }, o);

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

  await browser.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})();

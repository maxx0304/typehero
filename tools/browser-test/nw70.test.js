/* 主線第 4 章「困難的挑戰」與循環任務（docs/SPEC-MAIN-HARD-LOOP.md §G）：舊存檔補發、任務條與面板、去打困難、打一場、結算、段沒開時看不到（教師頁學生卡也實際打開看）。
   存檔用 fixtures/full-open.js；截圖放 OUT 下 nw70-*.png。 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const { openGame, fullOpenSave, seedPage } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || require('os').tmpdir();
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const STAGES = ['1', '2a', '2b', '3a', '3s', '3q'];
const SIZES = [['1366x768', { width: 1366, height: 768 }], ['360x740', { width: 360, height: 740 }], ['320x640', { width: 320, height: 640 }]];

/* 打過困難 5 場的舊存檔（沒有 hard／loop 鍵）。normalizeNw 在 node 端段沒開，所以不會先幫忙初始化 */
const old = async (extra = {}) => {
  const base = await fullOpenSave();
  return Object.assign({ zone: { grass: 5, forest: 3 }, dex: { coo: 9, frog: 3, wolf: 5 }, stat: Object.assign({}, base.stat, { hardWins: 5 }), questV: 1 }, extra);
};
const open = async (browser, nw, o = {}) => {
  const p = await openGame(browser, { out: OUT, viewport: o.viewport, stages: o.stages || STAGES, flags: { __BOARD_ROT__: true }, nw, unread: false, events: false });
  await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(900);
  return p;
};
const G = (p, f) => p.evaluate(f);
const close = async p => { for (let i = 0; i < 6; i++) { const b = await p.$('#nw-qcatch [data-x], #nw-pickgreen [data-x], #nw-gift [data-ok], #hd-help [data-hd-ok]'); if (!b) return; await b.click(); await p.waitForTimeout(300); } };
const fits = (p, sel) => p.$$eval(sel, els => els.length > 0 && els.every(e => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.right <= window.innerWidth + 1; }));
const noScrollX = p => p.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
/* 手機寬任務條太高會把地圖壓小：110px 內、小鈕只剩圖示數字但名稱要完整 */
const short = async (p, tag) => {
  const s = await p.$eval('.nwh-quest', e => ({ h: Math.round(e.getBoundingClientRect().height), tops: [...e.querySelectorAll('[data-qopen]')].map(b => Math.round(b.getBoundingClientRect().top)), names: [...e.querySelectorAll('[data-qopen]')].map(b => b.getAttribute('aria-label') || '') }));
  ok(s.h <= 110 && new Set(s.tops).size === 1 && s.names.every(Boolean), `${tag} 任務條高 ${s.h}px、小鈕同一列（${s.names.join('｜')}）`);
};
const shot = (p, name) => p.screenshot({ path: `${OUT}/nw70-${name}.png` });
const res = (o = {}) => ({ rk: 'grass', mk: 'coo', star: 3, lv: 5, qb: '6:0', result: 'win', diff: 'hard', secs: 90, accuracy: 0.96, answered: 12, ans: 12, cor: 60, typ: 62, keys: 120, nokey: 0, act: 60, cpm: 40, dodgeOk: 6, dodgeAll: 8, defOk: 0, defAll: 0, maxCombo: 5, flags: {}, tier: 'B', weapon: 'dagger', wk: 'dagger', atk: 105, pw: 40, valid: true, lvAcc: true, q: null, live: 80, idle: 10, frac: 1, fEff: 1, flow: 'normal', guards: 0, vines: 0, dodgeReal: 0, react: [], ...o });

(async () => {
  const browser = await chromium.launch();
  const errs = [];
  /* 段沒開的同一份存檔進村拿到多少字元（支線等本來就會補發的），第 4 章只能比它多 20＋30＋50 */
  const base0 = await open(browser, await old(), { stages: ['1', '2a', '2b', '3a', '3s'] }), offCoins = await G(base0, () => window.__NWG.nw.coins); await base0.close();

  for (const [tag, viewport] of SIZES) {
    /* 1. 舊存檔第一次進村：一個視窗列出 h-1～h-6 */
    let p = await open(browser, await old(), { viewport });
    const catchText = (await p.$('#nw-qcatch')) ? await p.textContent('#nw-qcatch') : '';
    ok(['困難模式打贏 1 場', '困難打贏森林 ★3'].every(s => catchText.includes(s)) && !catchText.includes('森林 ★5'), `${tag} 舊存檔：補發視窗列出 h-1～h-6、沒有 h-7`);
    const q = await G(p, () => ({ done: window.__NWG.nw.quest.done.filter(x => x.startsWith('h-')), hard: window.__NWG.nw.hard, loop: window.__NWG.nw.loop, coins: window.__NWG.nw.coins }));
    ok(q.done.length === 6 && q.hard.seen === 1 && q.loop.on === 1 && !!q.loop.cur, `${tag} h 完成 6 條、循環開了（${q.loop.cur}）`);
    ok(q.coins === offCoins + 100, `${tag} 第 4 章字元只發一次（${q.coins}）`);
    await close(p);
    await G(p, () => window.__NWG.checkQuests()); await p.waitForTimeout(300);
    ok((await G(p, () => window.__NWG.nw.coins)) === q.coins && !(await p.$('#nw-qcatch')), `${tag} 再判定一次不重發`);
    const strip = await p.textContent('.nwh-quest');
    ok(strip.includes('🔁') && strip.includes('困難挑戰 6／7') && !strip.includes('主線都做完了'), `${tag} 任務條：主行是循環、有困難挑戰小鈕`);
    ok(await noScrollX(p) && await fits(p, '.nwh-quest button'), `${tag} 任務條不橫向超出`);
    if (viewport.width < 700) await short(p, tag);
    await shot(p, `strip-${tag}`);

    /* 2. 任務面板：第 4 章剩 h-7、循環卡、換一條 */
    await p.keyboard.press('j'); await p.waitForSelector('#nw-quests [data-loop]');
    const body = await p.textContent('#nw-quests [data-fbody]');
    ok(body.includes('第 4 章　困難的挑戰　6／7') && body.includes('循環任務（第 1 條）') && !body.includes('第 3 章完成了'), `${tag} 面板：第 4 章與循環卡`);
    ok(await noScrollX(p) && await fits(p, '#nw-quests .nwq-card'), `${tag} 面板卡片不超出`);
    await shot(p, `panel-${tag}`);
    const cur0 = await G(p, () => window.__NWG.nw.loop.cur);
    await p.click('#nw-quests [data-loop]'); await p.click('#nw-quests [data-fsec="0"]'); await p.waitForTimeout(300);
    const L = await G(p, () => window.__NWG.nw.loop);
    ok(L.cur !== cur0 && L.sk === 1 && L.n === 0, `${tag} 換一條（${cur0} → ${L.cur}）`);

    /* 3. 去打困難 → 委託板：難度困難、第一次跳說明 */
    await G(p, () => { window.__NWG.nw.intro.hardDiff = 0; });
    await p.click('#nw-quests [data-hard-list] [data-qpick]'); await p.click('#nw-quests [data-fmain]'); await p.waitForTimeout(700);
    ok(!!(await p.$('#hd-help')) && !(await p.$('#nw-quests')), `${tag} 去打困難：面板關掉、第一次跳困難說明`);
    await close(p);
    ok(!!(await p.$('[data-diff="hard"].gold')), `${tag} 難度是困難`);
    await p.close(); errs.push(...p.errs);

    /* 4. 下一條是 h-4：委託板目標標籤；打一場（循環的困難題同一場完成）→ 結算 */
    const base = await old();
    p = await open(browser, Object.assign(base, { stat: Object.assign({}, base.stat, { hardWins: 0 }), quest: { done: [...(await fullOpenSave()).quest.done, 'h-1', 'h-2', 'h-3'] } }), { viewport });
    await close(p);
    /* 同一份存檔的任務條主行，等一下要跟委託板上方一字不差 */
    const stripMain = (await p.textContent('.nwq-title')).replace('🔁', '').trim();
    await p.click('[data-qopen="main"]'); await p.waitForSelector('#nw-quests [data-hard-list]');
    await p.click('#nw-quests [data-hard-list] [data-qpick]'); await p.click('#nw-quests [data-fmain]'); await p.waitForSelector('#nwbd-board'); await close(p); await p.waitForTimeout(500);
    const tags = await p.$$eval('.qs-goal', e => e.map(x => x.textContent));
    ok(tags.includes('📌 任務目標（困難）'), `${tag} 委託板掛「任務目標（困難）」（${tags.join('、')}）`);
    ok(!!(await p.$('[data-diff="hard"].gold')) && await noScrollX(p), `${tag} 委託板難度困難、不橫向超出`);
    await p.click('[data-diff="normal"]'); await p.waitForTimeout(500);
    const nt = await p.$$eval('.qs-goal', e => e.map(x => x.textContent));
    ok(nt.includes('🔥 選困難才算') && !nt.includes('📌 任務目標（困難）'), `${tag} 一般難度：困難目標寫「選困難才算」（${nt.join('、')}）`);
    await p.click('[data-diff="hard"]'); await p.waitForTimeout(500);
    const banner = await p.textContent('.nwbd-goal');
    const main = await p.$eval('.nwbd-goal b', e => e.textContent);
    ok(main === stripMain && (await p.textContent('.nwbd-goal [data-goal-sub]')).includes('困難挑戰 3／7'), `${tag} 委託板上方：主行循環、第二個是困難挑戰（${banner.replace(/\s+/g, ' ').trim()}）`);
    await shot(p, `board-${tag}`);
    const coins0 = await G(p, () => window.__NWG.nw.coins);
    await G(p, () => { window.__NWG.nw.loop.cur = 'L4:::'; });
    await p.evaluate(r => { r.t0 = Date.now(); window.__NWG.afterHunt(r); }, res()); await p.waitForSelector('#nw-result [data-loop-res]');
    const line = await p.textContent('[data-loop-res]');
    ok(line.includes('第 1 條完成！灰色材料 ×1、字元 ×10') && line.includes('下一條：'), `${tag} 結算：${line.trim()}`);
    const after = await G(p, () => ({ hard: window.__NWG.nw.hard, done: window.__NWG.nw.quest.done, n: window.__NWG.nw.loop.n, coins: window.__NWG.nw.coins, loot: window.__LAST_HUNT.sum.coins }));
    ok(after.hard.sg === 3 && after.hard.d === 6 && after.done.includes('h-4') && after.n === 1, `${tag} 困難草原 ★3：sg=3、h-4 完成、擋閃 +6`);
    ok(after.coins - coins0 === after.loot + 10, `${tag} 字元＝打怪 ${after.loot}＋循環 10`);
    await p.$eval('[data-loop-res]', e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(900);
    ok(await noScrollX(p), `${tag} 結算不橫向超出`);
    await shot(p, `result-${tag}`);
    await p.close(); errs.push(...p.errs);
  }

  /* 5. 有 1-7、主線停在第 2 章：任務條照舊顯示主線，面板列出 7 條 h */
  for (const [tag, viewport] of SIZES) {
    const m = await open(browser, { zone: { grass: 5, forest: 0 }, quest: { done: ['1-0', '1-0a', '1-1', '1-1u', '1-2', '1-2u', '1-3', '1-4', '1-6', '1-7', '2-0u', '2-1u'] }, questV: 1 }, { viewport });
    await close(m);
    const s2 = await m.textContent('.nwh-quest');
    ok(s2.includes('走進迷霧森林') && s2.includes('困難挑戰 0／7') && !s2.includes('🔁'), `${tag} 主線第 2 章：任務條仍是 2-1、有困難挑戰小鈕、沒有循環`);
    ok(await noScrollX(m) && await fits(m, '.nwh-quest button'), `${tag} 第 2 章任務條不超出`);
    await m.keyboard.press('j'); await m.waitForSelector('#nw-quests [data-hard-list]');
    const n = await m.$$eval('#nw-quests [data-hard-list] .nwq-card', e => e.length);
    ok(n === 7 && await fits(m, '#nw-quests .nwq-card') && await m.$eval('#nw-quests [data-fbody]', e => e.scrollWidth <= e.clientWidth + 1), `${tag} 面板列出 ${n} 條 h、不橫向捲動`);
    await m.$eval('#nw-quests [data-hard-list]', e => e.scrollIntoView({ block: 'start' })); await m.waitForTimeout(200);
    await shot(m, `panel7-${tag}`);
    if (viewport.width < 700) { await m.keyboard.press('Escape'); await m.waitForTimeout(300); await short(m, `${tag} 第 2 章`); }
    await m.close(); errs.push(...m.errs);
  }

  /* 6. 段沒開：看不到第 4 章與循環、存檔不多鍵 */
  const p = await open(browser, await old(), { stages: ['1', '2a', '2b', '3a', '3s'], viewport: SIZES[0][1] });
  await close(p);
  const off = await G(p, () => ({ keys: ['hard', 'loop'].filter(k => k in window.__NWG.nw), h: window.__NWG.nw.quest.done.filter(x => x.startsWith('h-')) }));
  const strip = await p.textContent('.nwh-quest');
  ok(!off.keys.length && !off.h.length && strip.includes('主線都做完了') && !strip.includes('困難挑戰') && !strip.includes('🔁'), '段沒開：存檔沒有 hard／loop、任務條照舊');
  await p.keyboard.press('j'); await p.waitForSelector('#nw-quests');
  const body = await p.textContent('#nw-quests [data-fbody]');
  ok(body.includes('第 3 章完成了') && !body.includes('困難的挑戰') && !body.includes('循環任務'), '段沒開：任務面板照舊');
  await p.close(); errs.push(...p.errs);

  /* 7. 教師頁：實際打開學生卡看第 4 章與循環進度 */
  const M = path.join(__dirname, 'mock') + '/', css = require('./tw.js')(OUT);
  const route = r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    return m ? r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') }) : r.abort();
  };
  const full = await fullOpenSave();
  const tsave = Object.assign({}, full, { quest: { done: [...full.quest.done, 'h-1', 'h-2', 'h-3'] }, loop: { on: 1, n: 4, cur: 'L4:::', wk: 0, wn: 0 } });
  const teacher = async (stages) => {
    const t = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    t.on('pageerror', e => errs.push('teacher: ' + e.message));
    await t.route('**/*', route);
    await t.addInitScript(a => { window.__FS = a.s; window.__RULES = true; window.__NW_STAGES__ = a.st; localStorage.clear(); window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; },
      { st: stages, s: { 'mg_admins/T1': { ok: true }, 'mg_scores/五年級3班_5號': { className: '五年級3班', seat: 5, name: '小明', nwCls: '五年級3班', scoreVer: 2, plays: 9, lastPlayedAt: { __ts: Date.now() }, nw: tsave } } });
    await t.goto((process.env.TH_BASE || 'http://localhost:8765') + '/teacher.html');
    await t.waitForSelector('#app:not(.hidden)', { timeout: 8000 });
    await t.click('#nav [data-tab="students"]');
    await t.click('tr[data-id="五年級3班_5號"] td:nth-child(3)');
    await t.waitForSelector('[data-modal] >> text=目前：', { timeout: 8000 });
    const card = (await t.textContent('[data-modal]')).replace(/\s+/g, ' ');
    const line = (card.match(/任務\s*完成 .{0,60}/) || [''])[0];
    await t.screenshot({ path: `${OUT}/nw70-teacher${stages.includes('3q') ? '' : '-off'}.png` });
    await t.click('[data-modal] [data-act="title"]'); await t.waitForSelector('[data-tpick]');
    const titles = await t.$$eval('[data-tpick]', e => e.map(x => x.dataset.tpick));
    await t.close();
    return { line, titles };
  };
  const NEW = ['hard7', 'loop10', 'loop30', 'loop100'];
  const on = await teacher(STAGES), shut = await teacher(['1', '2a', '2b', '3a', '3s']);
  ok(on.line.includes('困難挑戰 3／7') && on.line.includes('循環任務（做完 4 條）') && NEW.every(id => on.titles.includes(id)), `教師頁學生卡：${on.line}`);
  const [, num, den] = shut.line.match(/完成 (\d+) \/ (\d+)/) || [];
  ok(+num <= +den && !NEW.some(id => shut.titles.includes(id)), `開過再關：${num}／${den}、頒稱號不列 4 個新稱號`);

  /* 8. 已經排好的委託板：換一條之後按「帶我去」，一定有一張符合的單子掛任務目標，不花刷新次數 */
  const w = await open(browser, await old({ zone: { grass: 5, forest: 5 }, stat: Object.assign({}, full.stat, { hardWins: 0 }), quest: { done: [...full.quest.done, 'h-1', 'h-2', 'h-3', 'h-4', 'h-5', 'h-6', 'h-7'] } }), {});
  await close(w);
  const miss = [];
  for (const cur of ['L1:grass:coo:4', 'L1:grass:frog:4', 'L1:grass:shroom:4', 'L1:forest:wolf:4', 'L2:grass::4', 'L2:forest::4', 'L3:::', 'L1:grass:coo:4', 'L1:grass:frog:4', 'L4:::']) {
    await w.evaluate(c => { window.__NWG.nw.loop.cur = c; }, cur);
    await w.keyboard.press('j'); await w.waitForSelector('#nw-quests [data-loop]'); await w.click('#nw-quests [data-loop]'); await w.click('#nw-quests [data-fmain]'); await w.waitForTimeout(500); await close(w);
    const [, rk, mk] = cur.split(':');
    const cards = await w.$$eval('.qs[data-q]', es => es.map(x => ({ q: x.dataset.q, tag: (x.parentElement.querySelector('.qs-goal') || {}).textContent || '' })));
    if (!cards.some(c => (!rk || c.q.split(':')[0] === rk) && (!mk || c.q.split(':')[1] === mk) && c.tag.includes('任務目標'))) miss.push(cur + ' ' + cards.map(c => c.q + c.tag).join(' '));
    await w.click('[data-act="hub"], [data-back], [data-act="back"]'); await w.waitForTimeout(300);
  }
  const swaps = await G(w, () => Object.values(window.__NWG.nw.boards).reduce((a, b) => a + b.swapN, 0));
  ok(!miss.length && swaps === 0, `已排好的板：帶我去都找得到並掛標籤、刷新次數 ${swaps} ${miss.join(' / ')}`);

  /* 9. 同一個分頁把電腦時間往前撥：不多領、平常不多寫 mg_clock、對時後照常 */
  const clockW = () => G(w, () => (window.__WRITES || []).filter(x => /mg_clock/.test(x.path)).length);
  const win = () => w.evaluate(r => { window.__NWG.nw.loop.cur = 'L3:::'; r.t0 = Date.now(); const s = window.__NWG.finishHunt(r); return !!(s.loop && s.loop.paid); }, res({ diff: 'normal' }));
  const paid = []; for (let i = 0; i < 4; i++) paid.push(await win());
  const before = await clockW();
  for (let n = 1; n <= 3; n++) {
    await w.evaluate(n => { window.__real = window.__real || Date.now.bind(Date); const d = n * 7 * 86400000; Date.now = () => window.__real() + d; window.__SERVER_SKEW_MS = -d; }, n);
    for (let i = 0; i < 4; i++) paid.push(await win());
    await w.waitForTimeout(500);
  }
  /* 撥回一週打一場、再撥回來打 4 場：週上限不重置 */
  await w.evaluate(() => { const d = -7 * 86400000; Date.now = () => window.__real() + d; window.__SERVER_SKEW_MS = -d; });
  paid.push(await win()); await w.waitForTimeout(500);
  await w.evaluate(() => { Date.now = window.__real; window.__SERVER_SKEW_MS = 0; });
  for (let i = 0; i < 4; i++) paid.push(await win());
  ok(paid.filter(Boolean).length === 3 && before === 1, `時鐘往前撥三週：只領到 ${paid.filter(Boolean).length} 份、撥之前 mg_clock 寫 ${before} 次（之後 ${await clockW()} 次）`);

  /* 10. 打太快：結算說明 */
  await w.evaluate(r => { window.__NWG.nw.loop.cur = 'L3:::'; r.t0 = Date.now(); window.__NWG.afterHunt(r); }, res({ diff: 'normal', secs: 20, live: 19 }));
  await w.waitForSelector('#nw-result [data-loop-fast]', { timeout: 5000 }).catch(() => {});
  ok((await w.$('#nw-result [data-loop-fast]')) && !(await w.$('#nw-result [data-loop-res]')), '打太快：結算寫「打太快了，這場不算任務」');
  /* 同一場困難快贏把 h-1 做完了：不能又寫「不算任務」 */
  await w.click('#nw-result [data-close]'); await w.waitForTimeout(600); await close(w);
  await w.evaluate(r => { const n = window.__NWG.nw; n.quest.done = n.quest.done.filter(x => x !== 'h-1'); r.t0 = Date.now(); window.__NWG.afterHunt(r); }, res({ secs: 20, live: 19 }));
  await w.waitForSelector('#nw-result [data-close]', { timeout: 5000 }); await w.waitForTimeout(400);
  ok((await G(w, () => window.__NWG.nw.quest.done.includes('h-1'))) && !(await w.$('#nw-result [data-loop-fast]')), '打太快但 h-1 有完成：不寫「不算任務」');
  await w.close(); errs.push(...w.errs);

  /* 11. 1000 與 1093 寬：任務主行不截斷、小鈕不被擠出去。每一題都要重進村莊，任務條才會重畫 */
  const redraw = async p => { await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await close(p); await p.click('[data-act="hub"], [data-back], [data-act="back"]'); await p.waitForSelector('.nwh-quest'); await p.waitForTimeout(200); };
  const uncut = p => p.$eval('.nwq-title', e => ({ t: e.textContent.trim(), c: e.scrollWidth > e.clientWidth + 1 }));
  for (const width of [1093, 1000]) {
    const n = await open(browser, await old({ stat: Object.assign({}, full.stat, { hardWins: 0 }) }), { viewport: { width, height: 614 } });
    await close(n);
    const seen = [], bad = [];
    for (const cur of ['L3:::', 'L2:forest::4', 'L4:::', 'L1:forest:wolf:4']) {
      await n.evaluate(c => { window.__NWG.nw.loop.cur = c; }, cur); await redraw(n);
      const x = await uncut(n); seen.push(x.t);
      if (x.c || !(await noScrollX(n)) || !(await fits(n, '.nwh-quest button'))) bad.push(cur);
    }
    ok(!bad.length && new Set(seen).size === 4, `${width}：4 題主行完整 ${bad.join()}（${seen.join('｜')}）`);
    await shot(n, `strip-${width}x614`); await n.close(); errs.push(...n.errs);
    /* 一般主線裡字最多的幾條 */
    const g = await open(browser, { zone: { grass: 5, forest: 3 }, quest: { done: full.quest.done.filter(x => x !== '3-5') }, wwin: {}, questV: 1 }, { viewport: { width, height: 614 } });
    await close(g);
    const y = await uncut(g);
    ok(!y.c && await noScrollX(g) && await fits(g, '.nwh-quest button'), `${width}：一般主線完整（${y.t}）`);
    await shot(g, `strip-main-${width}x614`); await g.close(); errs.push(...g.errs);
  }

  /* 12. 新舊快取混用（資料列比判斷函式新）：沒有 test 的列跳過，照樣進得了村 */
  const m = await browser.newPage({ viewport: { width: 1366, height: 768 } }), merr = [];
  m.on('pageerror', e => merr.push(e.message)); m.on('console', x => { if (x.type() === 'error' && /test is not a function|進新世界失敗/.test(x.text())) merr.push(x.text()); });
  await seedPage(m, await fullOpenSave({ nw: await old() }), { out: OUT, stages: STAGES, unread: false, events: false });
  const drop = (file, from, to) => m.route('**/' + file + '*', r => { const src = fs.readFileSync(path.join(__dirname, '../..', file), 'utf8'); if (!src.includes(from)) merr.push('找不到要拿掉的字：' + file); return r.fulfill({ contentType: 'application/javascript', body: src.replace(from, to) }); });
  await drop('core/progress/quests.js', '...HARD_FN, ', ''); await drop('core/progress/words-extra.js', 'hard7: {', 'hard7_old: {');
  await m.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await m.waitForTimeout(1200);
  await m.selectOption('#in-grade', '五年級'); await m.selectOption('#in-class', '3班'); await m.fill('#in-seat', '5'); await m.waitForTimeout(900);
  await m.click('#btn-enter'); await m.waitForTimeout(1000); await m.click('#nw-door'); await m.waitForTimeout(2000);
  await m.waitForSelector('.nwh-quest', { timeout: 8000 }).catch(() => {});
  ok(!!(await m.$('.nwh-quest')) && !merr.length, '舊判斷函式＋新資料列：進得了村 ' + merr.slice(0, 2).join(' | '));
  await m.close();

  ok(!errs.length, '沒有 page error／console error ' + errs.slice(0, 3).join(' | '));
  await browser.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})();

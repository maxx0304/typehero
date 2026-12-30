/* 運動會活動（type:'sports'）：階段（5／10／15／30 場）發綠／藍／紫／橙隨機裝備箱、進度條、一人一次、背包滿了留著、信箱裝備箱只領一次。
   假 Firebase、用 finishHunt 假結果打；不碰正式 Firebase。截圖放 $TH_SHOTS（預設 OUT）：sports4-0／5／10／15／30.png。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const SHOTS = process.env.TH_SHOTS || OUT;
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';
const HOUR = 3600000, DAY = 86400000, now = Date.now();
const sportsDoc = (o = {}) => Object.assign({ type: 'sports', title: '全校運動會', desc: '打贏魔物累積場數！', startAt: now - HOUR, endAt: now + 10 * DAY, cls: [], mk: '', minStar: 1,
  stages: [{ n: 5, items: [{ type: 'gearbox', key: 'green' }] }, { n: 10, items: [{ type: 'gearbox', key: 'blue' }] }, { n: 15, items: [{ type: 'gearbox', key: 'purple' }] }, { n: 30, items: [{ type: 'gearbox', key: 'orange' }] }] }, o);

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: o.viewport || { width: 1000, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = Object.assign({
    ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
      nw: Object.assign({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', quest: { done: ['1-0', '1-0a'] }, items: { potion: 3 }, intro: { hub: 1 }, seenNotice: NOTICE_ID }, o.nw || {}) }
  }, o.seed || {});
  await p.addInitScript(a => {
    window.__NW_STAGES__ = ['1']; window.__BOARD_ROT__ = false; window.__NW_LOOT__ = false;   // 關掉一般掉裝備，才數得出「箱子」開了幾件
    window.__FS = a.s; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
  }, { s: seed, hash });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost') || u.startsWith('http://127.0.0.1')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  p.errs = errs;
  await p.click('#nw-door'); await p.waitForTimeout(1800);
  return p;
}
const nwLocal = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw)));
const noErr = (p, m = '沒有 JS 錯誤') => ok(p.errs.length === 0, m + ' ' + p.errs.join(' | '));
const dismissGifts = async p => { for (let i = 0; i < 12; i++) {
  if (await p.$('#nw-lootroll')) { if (await p.$('#nw-lootroll [data-lropen]')) await p.click('#nw-lootroll [data-lropen]'); if (await p.isVisible('#nw-lootroll [data-lrskip]')) await p.click('#nw-lootroll [data-lrskip]'); await p.click('#nw-lootroll [data-lrok]'); await p.waitForTimeout(150); continue; }
  if (!(await p.$('#nw-gift'))) break; await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(150); } };
/* 假裝打完 n 場（輪流打不同魔物、不同區域，含菁英）；回傳這 n 場共發出幾份獎 */
const runs = (p, n, o = {}) => p.evaluate(async ([n, o]) => {
  const MK = [['grass', 'coo'], ['grass', 'shroom'], ['grass', 'frog'], ['forest', 'coo'], ['forest', 'wolf']]; let g = 0;
  for (let i = 0; i < n; i++) {
    const [rk, mk] = MK[i % MK.length];
    const res = Object.assign({ rk, mk, star: 1 + i % 3, result: 'win', secs: 20, accuracy: 0.9, answered: 10, dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 3, flags: 0, valid: true, lvAcc: true, elite: i % 7 === 6 }, o);
    res.t0 = window.__NWG.now() - 1000;
    const sum = window.__NWG.finishHunt(res); g += (sum.evGifts || []).length;
  }
  return g;
}, [n, o]);
const openBoard = async p => { await p.click('[data-act="notice"]'); await p.waitForSelector('#nw-notice'); await p.waitForTimeout(300); await p.click('#nw-notice [data-ntab="ev"]'); await p.waitForTimeout(600); };
const closeBoard = async p => { await p.click('#nw-notice [data-close]'); await p.waitForTimeout(300); };
const state = p => p.evaluate(() => { const c = document.querySelector('[data-evcard] [data-sports]'); return c ? { head: c.querySelector('.px-text').textContent, on: [...c.querySelectorAll('[data-spstage]')].map(e => +e.dataset.spon), got: c.querySelectorAll('[data-spgot]').length, left: [...c.querySelectorAll('[data-spleft]')].map(e => e.textContent), fill: c.querySelector('[data-spfill]').style.width } : null; });
const boxes = n => n.gear.filter(g => ['green', 'blue', 'purple', 'orange'].includes(g.c));

(async () => {
  const b = await chromium.launch();

  /* ── 一、5／10／15／30 場各階發獎（臨界 4／5／9／10／14／15／29／30）、進度條、重複領取被擋 ── */
  {
    const p = await open(b, { seed: { 'mg_events/sports1': sportsDoc() } });
    await openBoard(p);
    let s = await state(p);
    ok(s && s.on.join() === '0,0,0,0' && s.got === 0 && s.left.join() === '還差 5 場,還差 10 場,還差 15 場,還差 30 場', '0 場：四個節點都沒亮、還差 5／10／15／30 場：' + JSON.stringify(s));
    await p.screenshot({ path: SHOTS + '/sports4-0.png' }); await closeBoard(p);
    const g0 = (await nwLocal(p)).gear.length;
    let played = 0;
    const upTo = async t => { const k = await runs(p, t - played); played = t; await dismissGifts(p); return k; };
    const COL = [['green', 3], ['blue', 6], ['purple', 8], ['orange', 10]];
    for (const [t, tiers] of [[4, 0], [5, 1], [9, 1], [10, 2], [14, 2], [15, 3], [29, 3], [30, 4]]) {
      const before = (await nwLocal(p)).gear.length, k = await upTo(t), n = await nwLocal(p), got = n.gear.slice(g0);
      ok(k === n.gear.length - before && got.length === tiers && ((n.ev.sports1 || {}).got || []).join() === [0, 1, 2, 3].slice(0, tiers).join(), `${t} 場：累計 ${tiers} 份、got=${((n.ev.sports1 || {}).got || [])}、本場發 ${k}`);
      ok(got.every((x, i) => x.c === COL[i][0] && x.lv === COL[i][1]), `${t} 場：顏色與等級依序 綠3／藍6／紫8／橙10：` + got.map(x => x.c + x.lv));
      if ([5, 10, 15, 30].includes(t)) {
        await openBoard(p); s = await state(p);
        ok(s.on.join() === [1, 1, 1, 1].map((v, i) => i < tiers ? 1 : 0).join() && s.got === tiers && s.left.length === 4 - tiers, `${t} 場進度條：亮 ${tiers} 階、已領 ${tiers}、其餘還差：` + JSON.stringify(s));
        if (t === 30) ok(/全部領完/.test(s.head), '30 場：全部領完：' + s.head);
        await p.screenshot({ path: SHOTS + '/sports4-' + t + '.png' }); await closeBoard(p);
      }
    }
    ok(await runs(p, 6) === 0 && (await nwLocal(p)).gear.length === g0 + 4, '再打 6 場：不重複發（重複領取被擋）');
    await p.evaluate(() => window.__NWG.saveNow ? window.__NWG.saveNow() : null); await p.waitForTimeout(500);
    const cloud = await p.evaluate(() => window.__FS['mg_scores/五年級3班_5號'].nw);
    ok(cloud && cloud.ev && cloud.ev.sports1 && cloud.ev.sports1.got.join() === '0,1,2,3' && cloud.gear.length === g0 + 4, '雲端存檔：已領 0,1,2,3、裝備 +4');
    noErr(p); await p.close();
  }

  /* ── 二、輸了、無效場不算；還沒開始的、別班的活動不算 ── */
  {
    const p = await open(b, { seed: { 'mg_events/sports1': sportsDoc({ startAt: now + DAY, endAt: now + 5 * DAY }), 'mg_events/sports2': sportsDoc({ cls: ['五年級4班'] }), 'mg_events/sports3': sportsDoc() } });
    await runs(p, 5, { result: 'lose' }); await runs(p, 3, { valid: false });
    let n = await nwLocal(p);
    ok(!n.ev.sports3 || !n.ev.sports3.n, '輸／無效場不算'); await runs(p, 5);
    n = await nwLocal(p);
    ok(!n.ev.sports1 && !n.ev.sports2 && n.ev.sports3 && n.ev.sports3.n === 5, '還沒開始的、別班的不算；進行中的算 5 場');
    ok(boxes(n).length === 1, '只發 1 箱');
    noErr(p); await p.close();
  }

  /* ── 三、背包滿了：不領、不記，整理後下一場補領，且只補一次 ── */
  {
    const full = Array.from({ length: 100 }, (_, i) => ({ id: 'f' + i, k: 'coo_hat', c: 'gray', p: 0, t: 1 }));
    const p = await open(b, { nw: { gearV: 1, gear: full, eq: { weapon: null, helm: null, armor: null, gloves: null, boots: null } }, seed: { 'mg_events/sports1': sportsDoc() } });
    await runs(p, 5); let n = await nwLocal(p);
    ok(n.gear.length === 100 && !(n.ev.sports1.got || []).length, '背包 100 件：第 5 場沒領、沒記');
    await runs(p, 2); n = await nwLocal(p); ok(n.gear.length === 100, '還是滿的：繼續留著');
    await openBoard(p); const w = await p.evaluate(() => !!document.querySelector('[data-evcard] [data-spwait]')); ok(w, '進度條提示：達標了，背包空出位子再領'); await closeBoard(p);
    await p.evaluate(() => { window.__NWG.nw.gear.splice(0, 5); });
    ok(await runs(p, 1) === 1, '空出位子後下一場：補領'); await dismissGifts(p);
    n = await nwLocal(p); ok(n.gear.length === 96 && n.ev.sports1.got.join() === '0', '補領 1 箱、記 got=[0]');
    ok(await runs(p, 1) === 0 && (await nwLocal(p)).gear.length === 96, '之後（9 場，未到第 2 階）不再發');
    noErr(p); await p.close();
  }

  /* ── 四、信箱的裝備箱：領一次、雙擊只一份、信上顯示名稱 ── */
  {
    const mail = (id, key) => [`mg_mail/${id}`, { aud: ['all'], title: key + '箱', body: '', items: [{ type: 'gearbox', key }], from: '老師', sendAt: now - 1000, expireAt: 0, t: now - 1000, src: 'manual' }];
    const p = await open(b, { seed: Object.fromEntries([mail('mb', 'blue'), mail('mp', 'purple'), mail('mo', 'orange'), mail('mg', 'green'), mail('mx', 'red')]) });
    await p.click('.vb[data-bld="mail"]'); await p.waitForSelector('#nw-mail', { timeout: 6000 }); await p.waitForTimeout(800);
    const t = await p.textContent('#nw-mail');
    ok(t.includes('綠色隨機裝備箱') && t.includes('藍色隨機裝備箱') && t.includes('紫色隨機裝備箱') && t.includes('橙色隨機裝備箱'), '信上顯示「綠／藍／紫／橙色隨機裝備箱」');
    ok(t.includes('還不能領'), '不認得的顏色：這封顯示還不能領');
    const g0 = (await nwLocal(p)).gear.length;
    await p.click('[data-claim="mb"]'); await p.click('[data-claim="mb"]').catch(() => {}); await p.waitForTimeout(800); await dismissGifts(p);
    let n = await nwLocal(p);
    ok(n.gear.length === g0 + 1 && n.gear[g0].c === 'blue' && n.gear[g0].lv === 6 && n.mail.mb, '藍箱：只開出 1 件藍色 Lv6，雙擊也只一份');
    await p.click('[data-all]').catch(() => {}); await p.waitForTimeout(1000); await dismissGifts(p);
    n = await nwLocal(p);
    ok(n.gear.length === g0 + 4 && n.gear.slice(g0 + 1).map(x => x.c).sort().join() === 'green,orange,purple' && n.gear.find(x => x.c === 'green').lv === 3 && !n.mail.mx, '全部領取：綠 Lv3、紫、橙各一件；不認得的那封沒領');
    await p.click('[data-all]').catch(() => {}); await p.waitForTimeout(600); await dismissGifts(p);
    ok((await nwLocal(p)).gear.length === g0 + 4, '再按全部領取：不重複');
    noErr(p); await p.close();
  }

  /* ── 六、開箱轉輪（通用 loot 動畫）：先開箱再轉、轉動中／減速／停格／結果卡、結果＝存檔多出的那件；略過；reduced-motion ── */
  {
    const mail = (id, key) => [`mg_mail/${id}`, { aud: ['all'], title: key + '箱', body: '', items: [{ type: 'gearbox', key }], from: '老師', sendAt: now - 1000, expireAt: 0, t: now - 1000, src: 'manual' }];
    const seed = Object.fromEntries([mail('r1', 'orange'), mail('r2', 'green'), mail('r3', 'blue')]);
    const p = await open(b, { seed }); const g0 = (await nwLocal(p)).gear.length;
    await p.click('.vb[data-bld="mail"]'); await p.waitForSelector('#nw-mail', { timeout: 6000 }); await p.waitForTimeout(800);
    await p.click('[data-claim="r1"]'); await p.waitForSelector('#nw-lootroll [data-lropen]');
    let n = await nwLocal(p); ok(n.gear.length === g0 + 1 && n.mail.r1, '轉輪出現時結果已經抽好存好（中途關頁面也不會再領一次）');
    const want = n.gear[g0].k;
    await p.screenshot({ path: SHOTS + '/sports4-roll-box.png' });
    await p.click('#nw-lootroll [data-lropen]'); await p.waitForTimeout(700);
    const pos = () => p.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector('[data-lrreel]')).transform).m41);
    const x1 = await pos(); await p.screenshot({ path: SHOTS + '/sports4-roll-spin.png' });
    await p.waitForTimeout(1500); const x2 = await pos(); await p.screenshot({ path: SHOTS + '/sports4-roll-slow.png' });
    ok(x1 < 0 && x2 < x1, '轉動中：轉輪一直往左：' + [x1, x2]);
    await p.waitForSelector('#nw-lootroll [data-lrwin] [style*="lrPop"]', { timeout: 6000 }); await p.waitForTimeout(150);
    const mid = await p.evaluate(() => { const c = document.querySelector('[data-lrwin] [data-lrcell][style*="lrPop"]'); const w = document.querySelector('[data-lrwin]').getBoundingClientRect(), r = c.getBoundingClientRect(); const off = r.left + r.width / 2 - (w.left + w.width / 2); return Math.abs(off) < 12 ? c.dataset.lrcell : 'off-center ' + off + ' ' + getComputedStyle(document.querySelector('[data-lrreel]')).transform; });
    await p.screenshot({ path: SHOTS + '/sports4-roll-stop.png' });
    ok(mid === want, '停在準星格的就是存檔裡多出的那件：' + mid + ' / ' + want);
    await p.waitForSelector('#nw-lootroll [data-lrresult]', { timeout: 4000 }); await p.waitForTimeout(500); await p.screenshot({ path: SHOTS + '/sports4-roll-result.png' });
    const rt = await p.textContent('#nw-lootroll');
    ok(rt.includes('橙色') && rt.includes('Lv10') && rt.includes('收下'), '結果卡：顏色、等級、收下：' + rt.replace(/\s+/g, ' ').slice(0, 80));
    await p.click('#nw-lootroll [data-lrok]'); await p.waitForTimeout(300);
    ok(!(await p.$('#nw-lootroll')) && (await nwLocal(p)).gear.length === g0 + 1, '收下後關閉、沒有多領');
    /* 略過 */
    await p.click('[data-claim="r2"]'); await p.waitForSelector('#nw-lootroll [data-lropen]'); const w2 = (await nwLocal(p)).gear[g0 + 1].k;
    await p.click('#nw-lootroll [data-lropen]'); await p.waitForTimeout(600); await p.click('#nw-lootroll [data-lrskip]');
    ok(await p.waitForSelector('#nw-lootroll [data-lrresult]', { timeout: 1500 }).then(() => true).catch(() => false), '略過：立刻顯示結果卡');
    ok((await p.textContent('#nw-lootroll [data-lrname]')).length > 0 && (await p.textContent('#nw-lootroll')).includes('綠色') && (await p.textContent('#nw-lootroll')).includes('Lv3'), '略過後結果卡：綠色 Lv3');
    await p.click('#nw-lootroll [data-lrok]'); await p.waitForTimeout(300);
    ok((await nwLocal(p)).gear.length === g0 + 2 && (await nwLocal(p)).gear[g0 + 1].k === w2, '略過不影響結果、不重領');
    noErr(p); await p.close();
    /* reduced-motion：直接淡入結果卡 */
    const p2 = await open(b, { seed: Object.fromEntries([mail('r3', 'blue')]) }); await p2.emulateMedia({ reducedMotion: 'reduce' });
    await p2.click('.vb[data-bld="mail"]'); await p2.waitForSelector('#nw-mail', { timeout: 6000 }); await p2.waitForTimeout(800);
    await p2.click('[data-claim="r3"]');
    ok(await p2.waitForSelector('#nw-lootroll [data-lrresult]', { timeout: 3000 }).then(() => true).catch(() => false) && !(await p2.$('[data-lrreel]')), 'reduced-motion：不轉，直接顯示結果卡');
    await p2.click('#nw-lootroll [data-lrok]'); await p2.waitForTimeout(200); await p2.close();
    /* 手機 */
    const p3 = await open(b, { viewport: { width: 390, height: 800 }, seed: Object.fromEntries([mail('r3', 'purple')]) });
    await p3.click('.vb[data-bld="mail"]'); await p3.waitForSelector('#nw-mail', { timeout: 6000 }); await p3.waitForTimeout(800);
    await p3.click('[data-claim="r3"]'); await p3.waitForSelector('#nw-lootroll [data-lropen]'); await p3.click('#nw-lootroll [data-lropen]'); await p3.waitForTimeout(1200);
    const mm = await p3.evaluate(() => { const r = document.querySelector('[data-lrpanel]').getBoundingClientRect(); return { right: r.right, vw: innerWidth, hs: document.scrollingElement.scrollWidth > innerWidth + 1 }; });
    ok(mm.right <= mm.vw && !mm.hs, '手機 390：轉輪在畫面內、不橫向捲：' + JSON.stringify(mm)); await p3.screenshot({ path: SHOTS + '/sports4-roll-mobile.png' });
    noErr(p3); await p3.close();
  }

  /* ── 五、手機（390 寬）：進度條不橫向捲出 ── */
  {
    const p = await open(b, { viewport: { width: 390, height: 800 }, seed: { 'mg_events/sports1': sportsDoc() } });
    await runs(p, 12); await dismissGifts(p); await openBoard(p);
    const m = await p.evaluate(() => { const e = document.querySelector('[data-evcard] [data-sports]'); const r = e.getBoundingClientRect(); const sc = document.scrollingElement; return { right: r.right, vw: innerWidth, hs: sc.scrollWidth > innerWidth + 1 }; });
    ok(m.right <= m.vw && !m.hs, '手機：進度條在畫面內、頁面不橫向捲：' + JSON.stringify(m));
    await p.screenshot({ path: SHOTS + '/sports4-mobile.png' });
    await p.click('[data-evcard]'); await p.waitForTimeout(800);
    ok(await p.evaluate(() => !!document.querySelector('[data-evdetail]') && document.querySelectorAll('[data-sprow]').length === 4), '詳情頁：四階各一列');
    await p.screenshot({ path: SHOTS + '/sports4-detail-mobile.png' });
    noErr(p); await p.close();
  }

  await b.close(); console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})();

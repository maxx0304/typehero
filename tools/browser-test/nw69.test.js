/* 新版商店（階段 '3t'，docs/SPEC-SHOP-V2.md §9）：沒開時跟舊畫面一樣；開了以後三個分頁、買得起／差多少／上限／已擁有、
   稱號按兩次、等雲端時連點與關掉重開、兩個分頁、教師頁、1366×768 與 360×740。 */
const { chromium } = require('playwright'); const os = require('os'), fs = require('fs'), path = require('path');
const { fullOpenSave, seedPage, ID, CLASS } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || os.tmpdir(), SHOTS = process.env.TH_SHOTS || OUT;
const BASE = process.env.TH_BASE || 'http://localhost:8765', M = path.join(__dirname, 'mock') + '/';
const MOCK = fs.readFileSync(M + 'fs.js', 'utf8').replace('export async function getDoc(ref) {', "export async function getDoc(ref) { if (window.__SLOWGET && ref.path.startsWith('mg_scores/')) await new Promise(r => setTimeout(r, window.__SLOWGET));");
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const OLD = ['1', '2a', '2b', '3a', '3s'], NEW = [...OLD, '3t'];
let SHOP_IDS, P;   // 詞與價從價目表讀（data/words-shop.js），改價不用改測試

async function enter(p) {
  await p.goto(BASE + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(600);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', CLASS.slice(3)); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(600);
}
async function open(b, { stages = NEW, viewport = { width: 1366, height: 768 }, coins = 5000, edit } = {}) {
  const p = await b.newPage({ viewport });
  p.errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text()); });
  const nw = await fullOpenSave({ coins }); if (edit) edit(nw);
  await seedPage(p, nw, { out: OUT, stages });
  await p.route('**/*firebase-firestore*', r => r.fulfill({ contentType: 'application/javascript', body: MOCK }));
  /* seedPage 每次載入都放回原始資料庫；重整要看得到存過的結果 */
  await p.addInitScript(() => {
    const keep = sessionStorage.getItem('s2_keep');
    if (keep) { const k = JSON.parse(keep); window.__FS = k.fs; for (const [a, b] of Object.entries(k.ls)) localStorage.setItem(a, b); }
    addEventListener('pagehide', () => sessionStorage.setItem('s2_keep', JSON.stringify({ fs: window.__FS, ls: { ...localStorage } })));
  });
  await enter(p);
  return p;
}
const openShop = async p => { await p.evaluate(() => window.__NWV.teleport('shop')); await p.waitForTimeout(300); await p.click('[data-bld="shop"]'); await p.waitForSelector('#nw-shop', { timeout: 8000 }); await p.waitForTimeout(400); };
const closeShop = p => p.click('#nw-shop [data-shop-close]');
const nwOf = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw)));
const toast = p => p.evaluate(() => (document.getElementById('toast') || {}).innerText || '');
const slow = (p, ms) => p.evaluate(x => { window.__SLOWGET = x; }, ms);
const info = p => p.locator('#nw-shop [data-info]').innerText();
const cell = (p, id) => p.click(`#nw-shop [data-cell="${id}"]`);
const buyBtn = p => p.locator('#nw-shop [data-info] .px-btn');
const cells = p => p.$$eval('#nw-shop [data-cell]', l => l.map(x => x.dataset.cell));
const coinsShown = p => p.locator('#nw-shop [data-coins]').innerText().then(t => +t.replace(/\D/g, ''));
/* Firestore 不收 undefined 與陣列裡的陣列 */
/* 真的走畫面：按 B 開背包、點稱號列打開「自己拚稱號」 */
const openTitles = async p => { await p.keyboard.press('b'); await p.click('#nw-bag [data-title-edit]', { timeout: 5000 }); await p.waitForSelector('#nw-title [data-ok]'); };
const clean = p => p.evaluate(() => { const bad = v => v === undefined || (Array.isArray(v) ? v.some(x => Array.isArray(x) || bad(x)) : v && typeof v === 'object' ? Object.values(v).some(bad) : false); return !bad(window.__NWG.nw); });
/* 進村時的任務會送字元，要在進去之後才改 */
const setNw = (p, src) => p.evaluate(s => { new Function('n', s)(window.__NWG.nw); }, src);

async function run(b, name, f, opts) {
  let p;
  try { p = await open(b, opts); await f(p); ok(!p.errs.length, `${name}：無 error ${p.errs.join(' | ')}`); }
  catch (e) { ok(false, `${name}：${e.message.split('\n')[0]}`); }
  if (p) await p.close();
}

async function closed(b) {
  await run(b, '沒開', async p => {
    await openShop(p);
    ok((await p.$$eval('#nw-shop [data-tab]', l => l.map(x => x.dataset.tab))).join() === 'mat,item', '沒開：只有材料、道具兩個分頁');
    ok(await p.locator('#nw-shop [data-left]').count() === 1 && await p.locator('#nw-shop [data-info]').count() === 0 && await p.locator('#nw-shop .sh-cell').count() > 0, '沒開：是舊畫面');
    const r = await p.evaluate(async () => {
      const w = await import('/core/progress/words.js'), nw = JSON.parse(JSON.stringify(window.__NWG.nw));
      nw.words = []; w.checkWords(nw);
      const wiki = (await import('/screens/wiki-items.js')).titlesSection();
      return { got: nw.words.filter(x => x.startsWith('shop_')), open: w.WORDS.filter(x => x.price && w.wordOpen(x)).length, wiki: wiki.textContent };
    });
    ok(!r.got.length && !r.open && !/悠閒|彩虹|商店用/.test(r.wiki) && r.wiki.includes('新手'), '沒開：不發、不開放、百科看不到');
    await closeShop(p); await openTitles(p);
    const t = await p.locator('#nw-title').innerText();
    ok(t.includes('新手') && !/悠閒|元氣|貓派|狗派|星空|彩虹/.test(t), '沒開：選稱號的畫面看不到新詞');
  }, { stages: OLD });
  await run(b, '商店段沒開', async p => {
    await p.evaluate(() => window.__NWV.teleport('shop')); await p.waitForTimeout(300); await p.click('[data-bld="shop"]', { timeout: 2000 }).catch(() => {}); await p.waitForTimeout(800);
    ok(!(await p.locator('#nw-shop').count()), '只開 3t 沒開 3s：商店進不去');
  }, { stages: ['1', '2a', '2b', '3a', '3t'] });
}

async function goods(b) {
  await run(b, '材料道具', async p => {
    await openShop(p);
    ok((await p.$$eval('#nw-shop [data-tab]', l => l.map(x => x.textContent))).join() === '材料,道具,稱號', '三個分頁');
    const want = await p.evaluate(async () => (await import('/screens/shop.js')).shopList(window.__NWG.nw, Date.now()).filter(x => x.kind !== 'item').map(x => [x.id, x.color]));
    const ids = await cells(p);
    ok(ids.join() === want.map(x => x[0]).join() && want.every(x => x[1] !== 'blue') && !ids.includes('potion') && ids.includes('ust_gray') && ids.includes('ust_green'), `材料清單同舊商店、沒有藍色與回復藥（${ids.length} 格）`);
    ok((await p.$$eval('#nw-shop [data-cell] canvas', l => l.map(c => c.toDataURL()))).filter((x, i, a) => a.indexOf(x) === i).length === ids.length, '每種材料的圖都不一樣（用自己的像素圖）');
    ok(await p.locator('#nw-shop [data-cell][aria-selected="true"]').count() === 1 && !(await p.locator('#nw-shop [data-left]').count()), '預選第一格、沒有底部說明列');
    const grays = want.filter(x => x[1] === 'gray' && !x[0].startsWith('ust_')).map(x => x[0]);
    await cell(p, grays[0]);
    const before = await nwOf(p), t0 = await info(p);
    ok(t0.includes(`現在有`) && t0.includes(`${before.mats[grays[0]] || 0} 個`) && /40 字元/.test(t0) && t0.includes(`${(before.coins - 40).toLocaleString()} 字元`) && /今天灰材料還能買[\s\S]*3 個/.test(t0), `詳情數字跟存檔一致 ${t0.replace(/\n/g, ' ')}`);
    await p.evaluate(() => { window.__TOASTS = []; const el = document.getElementById('toast'); new MutationObserver(() => window.__TOASTS.push(el.innerText)).observe(el, { subtree: true, childList: true, characterData: true }); });
    await buyBtn(p).click(); await p.waitForTimeout(900);
    let n = await nwOf(p);
    ok(n.coins === before.coins - 40 && n.mats[grays[0]] === (before.mats[grays[0]] || 0) + 1 && n.shop.n === (before.shop.n || 0) + 1 && (await p.evaluate(() => window.__TOASTS)).some(t => /買到了/.test(t)), '買 1 個灰材料');
    ok(await coinsShown(p) === n.coins, '上方字元是新數字');
    await cell(p, grays[1]);
    ok(/今天灰材料還能買[\s\S]*2 個/.test(await info(p)), '同色合計：另一種灰材料剩 2');
    await buyBtn(p).click(); await p.waitForTimeout(800); await buyBtn(p).click(); await p.waitForTimeout(800);
    n = await nwOf(p);
    ok(await buyBtn(p).isDisabled() && (await buyBtn(p).innerText()) === '今天買完了' && !/買完剩/.test(await info(p)), '到上限：寫今天買完了、沒有「買完剩」');
    ok((await p.locator(`#nw-shop [data-cell="${grays[0]}"]`).innerText()).includes('今天買完了'), '到上限：格子上也寫');
    ok(await clean(p), '存檔沒有 undefined、巢狀陣列');
    await setNw(p, 'n.coins = 10;'); await p.click('#nw-shop [data-tab="item"]');
    const s0 = JSON.stringify(await nwOf(p));
    ok(await buyBtn(p).isDisabled() && /還差 290 字元/.test(await buyBtn(p).innerText()), '字元不夠：寫還差多少');
    await buyBtn(p).click({ force: true }); await p.waitForTimeout(500);
    ok(JSON.stringify(await nwOf(p)) === s0, '字元不夠：按了存檔不變');
    ok((await cells(p)).join() === 'renameCard,protectStone' && (await p.$$eval('#nw-shop [data-cell] canvas', l => l.map(c => c.toDataURL()))).filter((x, i, a) => a.indexOf(x) === i).length === 2, '道具兩格、圖不一樣');
  });
}

async function titles(b) {
  await run(b, '稱號', async p => {
    await openShop(p); await p.click('#nw-shop [data-tab="title"]');
    ok((await cells(p)).join() === SHOP_IDS.join(), '稱號 6 個');
    ok((await p.$$eval('#nw-shop [data-cell] canvas', l => l.map(c => c.toDataURL()))).filter((x, i, a) => a.indexOf(x) === i).length === 6, '6 個圖示都不一樣');
    ok(!(await p.locator('#nw-shop .s2-tag.has').count()), '一開始都還沒買');
    await cell(p, 'shop_cat');
    const before = await nwOf(p);
    ok((await info(p)).includes(`${P.shop_cat.toLocaleString()} 字元`) && /可以買[\s\S]*1 次/.test(await info(p)) && (await info(p)).includes('好看用的詞，到背包換上。'), '稱號詳情');
    await buyBtn(p).click(); await p.waitForTimeout(500);
    ok((await buyBtn(p).innerText()) === '再按一次就買' && (await nwOf(p)).coins === before.coins, '按一次不扣');
    await cell(p, 'shop_dog'); await cell(p, 'shop_cat');
    ok((await buyBtn(p).innerText()) === '買下來', '換格就回到第一次');
    await buyBtn(p).dblclick(); await p.waitForTimeout(500);
    ok((await nwOf(p)).coins === before.coins, '手滑連點兩下不會買走');
    await buyBtn(p).click(); await p.waitForTimeout(900);
    let n = await nwOf(p);
    ok(n.coins === before.coins - P.shop_cat && n.words.length === before.words.length + 1 && n.words.includes('shop_cat') && (n.shop.spent || 0) === (before.shop.spent || 0) + P.shop_cat && (n.shop.n || 0) === (before.shop.n || 0), `第二次才扣 ${before.coins}->${n.coins}`);
    ok((await buyBtn(p).innerText()) === '已經有了' && await buyBtn(p).isDisabled() && !/可以買/.test(await info(p)) && await coinsShown(p) === n.coins, '買完寫已經有了、字元更新');
    ok(await clean(p), '存檔沒有 undefined、巢狀陣列');
    await closeShop(p); await openTitles(p); await p.click('#nw-title [data-clear]'); await p.click('#nw-title [data-add="shop_cat"]'); await p.click('#nw-title [data-ok]'); await p.waitForTimeout(400);
    ok((await nwOf(p)).title === '貓派' && (await p.locator('#nw-bag [data-title-edit]').innerText()).includes('貓派'), '在背包換上稱號');
    await p.reload(); await enter(p);
    const re = await nwOf(p);
    ok(re.words.includes('shop_cat') && re.title === '貓派', '重整後還在');
    /* 連點 10 下 */
    await openShop(p); await p.click('#nw-shop [data-tab="title"]'); await cell(p, 'shop_calm');
    const c0 = (await nwOf(p)).coins; await slow(p, 1500);
    for (let i = 0; i < 10; i++) await p.evaluate(() => document.querySelector('#nw-shop [data-info] .px-btn')?.click());
    await p.waitForTimeout(2500);
    ok((await nwOf(p)).coins === c0 - P.shop_calm && (await nwOf(p)).words.filter(x => x === 'shop_calm').length === 1, `連點 10 下只扣一次 ${c0}->${(await nwOf(p)).coins}`);
    /* 買到一半關掉再開再按 */
    await cell(p, 'shop_vigor'); await slow(p, 3000);
    const c1 = (await nwOf(p)).coins;
    await buyBtn(p).click(); await buyBtn(p).click(); await p.waitForTimeout(100);
    await closeShop(p); await openShop(p); await p.click('#nw-shop [data-tab="title"]'); await cell(p, 'shop_vigor');
    await buyBtn(p).click(); await buyBtn(p).click(); await p.waitForTimeout(100);
    ok(/上一次還在處理中/.test(await toast(p)), '關掉再開再按：說還在處理中');
    await p.waitForTimeout(5000);
    ok((await nwOf(p)).coins === c1 - P.shop_vigor && await coinsShown(p) === c1 - P.shop_vigor && (await nwOf(p)).words.filter(x => x === 'shop_vigor').length === 1, `關掉再開：只扣一次、重開的畫面是新數字 ${c1}->${(await nwOf(p)).coins}`);
  });
  await run(b, '兩個分頁', async p => {
    await openShop(p); await p.click('#nw-shop [data-tab="title"]'); await cell(p, 'shop_star');
    await buyBtn(p).click();
    /* 「另一個分頁」買走了：只改雲端文件（savedAt 較新） */
    await p.evaluate(([id, cost]) => { const n = JSON.parse(JSON.stringify(window.__NWG.nw)); n.coins -= cost; n.words.push('shop_star'); n.savedAt += 100000; window.__FS['mg_scores/' + id].nw = n; }, [ID, P.shop_star]);
    const c0 = (await nwOf(p)).coins;
    await buyBtn(p).click(); await p.waitForFunction(() => document.querySelector('#nw-shop [data-info] .px-btn').textContent === '已經有了', null, { timeout: 8000 }).catch(() => {});
    const n = await nwOf(p);
    /* 只看資料與按鈕：提示列會被支線完成之類的訊息蓋掉 */
    ok(n.coins === c0 - P.shop_star && n.words.filter(x => x === 'shop_star').length === 1 && (await buyBtn(p).innerText()) === '已經有了', `兩個分頁：不再扣 ${c0}->${n.coins}`);
  });
  await run(b, '老師送的', async p => {
    await openShop(p); await p.click('#nw-shop [data-tab="title"]'); await cell(p, 'shop_rainbow');
    ok((await buyBtn(p).innerText()) === '已經有了' && await buyBtn(p).isDisabled(), '老師送過的：已經有了、不能再扣');
  }, { edit: nw => { nw.words.push('shop_rainbow'); } });
}

/* 焦點在哪：回傳分得出是哪一顆的字串 */
const focused = p => p.evaluate(() => { const a = document.activeElement; if (!a || a === document.body) return 'body'; const d = a.dataset; return d.tab ? 'tab:' + d.tab : d.cell ? 'cell:' + d.cell : d.buy ? 'buy:' + d.buy : a.id || a.tagName; });
async function keyboard(b) {
  await run(b, '鍵盤', async p => {
    await openShop(p);
    await p.focus('#nw-shop [data-tab="title"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    ok(await focused(p) === 'tab:title', `切分頁後焦點留在分頁鈕 ${await focused(p)}`);
    await p.focus('#nw-shop [data-cell="shop_cat"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    ok(await focused(p) === 'cell:shop_cat', `選格後焦點留在格子 ${await focused(p)}`);
    const c0 = (await nwOf(p)).coins;
    /* 按住 Enter 不放：第一下是第一次，之後的 repeat 都不算 */
    await p.focus('#nw-shop [data-info] [data-buy]');
    for (let i = 0; i < 6; i++) { await p.keyboard.down('Enter'); await p.waitForTimeout(80); }
    await p.keyboard.up('Enter'); await p.waitForTimeout(800);
    ok((await nwOf(p)).coins === c0 && (await buyBtn(p).innerText()) === '再按一次就買', `按住 Enter 不放不會買 ${c0}->${(await nwOf(p)).coins}`);
    await cell(p, 'shop_dog'); await cell(p, 'shop_cat');
    await p.focus('#nw-shop [data-info] [data-buy]'); await p.keyboard.press('Enter'); await p.waitForTimeout(200); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
    const n = await nwOf(p);
    ok(n.coins === c0 - P.shop_cat && n.words.filter(x => x === 'shop_cat').length === 1, `連按兩次 Enter 就買到、只扣一次 ${c0}->${n.coins}`);
    ok(await focused(p) === 'cell:shop_cat', `買完（按鈕停用）焦點在格子 ${await focused(p)}`);
    await p.focus('#nw-shop [data-tab="mat"]'); await p.keyboard.press('Enter'); await p.waitForTimeout(200);
    const id = (await cells(p))[0]; await p.focus('#nw-shop [data-info] [data-buy]'); await p.keyboard.press('Enter'); await p.waitForTimeout(1200);
    ok(await focused(p) === 'buy:' + id, `買材料後焦點留在購買鍵 ${await focused(p)}`);
    /* 等雲端時焦點移到別的視窗：重畫不可以搶回來 */
    await slow(p, 1500); await p.keyboard.press('Enter');
    await p.evaluate(() => { const x = document.createElement('button'); x.id = 'popup'; x.style.cssText = 'position:fixed;z-index:999;top:0;left:0'; document.body.appendChild(x); x.focus(); });
    await p.waitForTimeout(3000);
    ok(await focused(p) === 'popup', `重畫不搶別處的焦點 ${await focused(p)}`);
  });
}

async function layout(b) {
  for (const [name, viewport] of [['1366', { width: 1366, height: 768 }], ['360', { width: 360, height: 740 }]]) {
    await run(b, `版面 ${name}`, async p => {
      await openShop(p);
      await p.addStyleTag({ content: '#toast{display:none!important}' });
      await setNw(p, 'n.coins = 166;');
      for (const tab of ['mat', 'item', 'title']) {
        await p.click(`#nw-shop [data-tab="${tab}"]`); await p.mouse.move(0, 0); await p.waitForTimeout(400);
        const r = await p.evaluate(() => {
          const s = document.getElementById('nw-shop'), btn = s.querySelector('[data-info] .px-btn').getBoundingClientRect(), g = s.querySelector('.s2-grid');
          const reach = [...g.children].map(c => { c.scrollIntoView({ block: 'nearest' }); const q = c.getBoundingClientRect(), gq = g.getBoundingClientRect(); return q.top >= gq.top - 1 && q.bottom <= gq.bottom + 1 && c.scrollWidth <= c.clientWidth + 1; });
          g.scrollTop = 0;
          return { wide: document.documentElement.scrollWidth > innerWidth + 1 || s.scrollWidth > s.clientWidth + 1 || g.scrollWidth > g.clientWidth + 1, btn: btn.top >= 0 && btn.bottom <= innerHeight && btn.height >= 36, reach: reach.every(Boolean), tall: s.scrollHeight > s.clientHeight + 1 };
        });
        ok(!r.wide && r.btn && r.reach && !r.tall, `${name} ${tab}：沒有橫向捲軸、每格捲得到、購買鍵不用捲就看得到 ${JSON.stringify(r)}`);
        await p.screenshot({ path: `${SHOTS}/shop-${name}-${tab}.png` });
      }
    }, { viewport });
  }
}

/* 教師頁：只買過稱號（沒買過材料）的學生也看得到商店那一行 */
async function teacher(b) {
  const p = await b.newPage({ viewport: { width: 1280, height: 900 } }), errs = [];
  p.on('pageerror', e => errs.push(e.message));
  const nw = await fullOpenSave(); nw.words.push('shop_dog'); nw.shop = { day: '', buy: {}, spent: P.shop_dog, n: 0 };
  const css = require('./tw.js')(OUT), id = '五年級3班_5號';
  const seed = { 'mg_admins/T1': { ok: true }, 'mg_config/settings': { rosterOn: false }, [`mg_scores/${id}`]: { className: '五年級3班', seat: 5, name: '測試生', nwCls: '五年級3班', scoreVer: 2, plays: 1, tutorialDone: true, nw } };
  await p.addInitScript(s => { window.__FS = s; window.__RULES = true; localStorage.clear(); window.__ADMIN_PRESIGNED = { uid: 'T1', email: 'teacher@example.test' }; }, seed);
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  try {
    await p.goto(BASE + '/teacher.html'); await p.waitForSelector('#app:not(.hidden)', { timeout: 8000 }); await p.waitForTimeout(800);
    await p.click('#nav [data-tab="students"]'); await p.waitForSelector(`tr[data-id="${id}"]`, { timeout: 8000 });
    await p.click(`tr[data-id="${id}"] td:nth-child(2)`); await p.waitForSelector('[data-modal] [data-own="shop"]', { timeout: 5000 });
    const t = await p.textContent('[data-modal] [data-own="shop"]');
    ok(t.includes(`${P.shop_dog} 字元`) && t.includes('擁有的商店稱號：狗派'), `教師頁：只買稱號也看得到 ${t}`);
    ok(!errs.length, '教師頁無 error ' + errs.join(' | '));
  } catch (e) { ok(false, '教師頁：' + e.message.split('\n')[0] + ' ' + errs.join('|') + ' ' + (await p.evaluate(() => document.body.innerText.slice(0, 300))).replace(/\n/g, ' ')); }
  await p.close();
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const { WORD_ROWS_SHOP } = await import('../../data/words-shop.js');
  SHOP_IDS = WORD_ROWS_SHOP.map(r => r.id); P = Object.fromEntries(WORD_ROWS_SHOP.map(r => [r.id, r.price]));
  const b = await chromium.launch();
  await closed(b); await goods(b); await titles(b); await keyboard(b); await layout(b); await teacher(b);
  await b.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})();

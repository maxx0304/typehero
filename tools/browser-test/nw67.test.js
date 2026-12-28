/* 「等雲端回應」這段時間的事：分頁切走、關掉重開再按、另一個分頁改了存檔、雲端不回或出錯。鐵匠鋪、商店、公會刷新、序號。
   從 nw64 拆出來（那支跑太久）。 */
const { chromium } = require('playwright'); const os = require('os'), fs = require('fs');
const { fullOpenSave, seedPage, ID, CLASS } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || os.tmpdir(), SHOTS = process.env.TH_SHOTS || OUT;
const BASE = process.env.TH_BASE || 'http://localhost:8765';
/* window.__SLOWGET 毫秒：讀雲端存檔變慢（模擬教室網路），預設 0 */
const MOCK = fs.readFileSync(__dirname + '/mock/fs.js', 'utf8').replace('export async function getDoc(ref) {', "export async function getDoc(ref) { if (window.__GETFAIL && ref.path.startsWith('mg_scores/')) throw Object.assign(new Error('unavailable'), { code: 'unavailable' }); if (window.__SLOWANY) await new Promise(r => setTimeout(r, window.__SLOWANY)); if (window.__SLOWGET && ref.path.startsWith('mg_scores/')) await new Promise(r => setTimeout(r, window.__SLOWGET));");
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

async function enter(p) {
  await p.goto(BASE + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(600);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', CLASS.slice(3)); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(600);
}
const openForge = async p => { await p.evaluate(() => window.__NWV.teleport('forge')); await p.waitForTimeout(300); await p.click('[data-bld="forge"]'); await p.waitForSelector('#nw-forge', { timeout: 8000 }); await p.waitForTimeout(300); };
async function open(browser, { flag = true, viewport = { width: 1366, height: 768 }, coins = 5000, anim = false, rot = false } = {}) {
  const p = await browser.newPage({ viewport });
  p.errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => p.errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push('console: ' + m.text()); });
  const nw = await fullOpenSave({ coins });
  await seedPage(p, nw, { out: OUT, flags: flag ? { __NW_REFORGE__: true } : {} });
  await p.route('**/*firebase-firestore*', r => r.fulfill({ contentType: 'application/javascript', body: MOCK }));
  /* seedPage 每次載入都清 localStorage、放回原始資料庫；重整要看得到存過的結果，所以把假資料庫與本機存檔跨重整帶著 */
  await p.addInitScript(() => {
    const keep = sessionStorage.getItem('rf_keep');
    if (keep) { const k = JSON.parse(keep); window.__FS = k.fs; for (const [a, b] of Object.entries(k.ls)) localStorage.setItem(a, b); }
    addEventListener('pagehide', () => sessionStorage.setItem('rf_keep', JSON.stringify({ fs: window.__FS, ls: { ...localStorage } })));
  });
  if (rot) await p.addInitScript(() => { window.__BOARD_ROT__ = true; });   // full-open 預設關掉新委託板，「刷新」要開著才有
  if (anim) await p.addInitScript(() => localStorage.removeItem('mg_nw_fast'));   // 正式學生看得到敲打動畫的那條路
  await enter(p);
  return p;
}
const nwOf = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw)));
const localNw = p => p.evaluate(() => { for (const v of Object.values(localStorage)) { try { const o = JSON.parse(v); const n = o && (o.nw || o); if (n && n.gear && n.forge) return n; } catch {} } return null; });
const power = p => p.evaluate(async () => (await import('/core/gear/power-view.js')).totalPower(window.__NWG.nw));
const wornWeapon = nw => nw.gear.find(g => g.id === nw.eq.weapon);
/* 頁面上第一條可以打磨（按鈕沒停用）的詞條 */
async function pickAff(p) {
  const n = await p.locator('[data-rf-aff]').count();
  for (let i = 0; i < n; i++) { await p.click(`[data-rf-aff="${i}"]`); if (await p.locator('[data-rf-go]:not([disabled])').count()) return i; }
  return -1;
}
const noHScroll = p => p.evaluate(() => { const s = document.getElementById('nw-forge'); return s.scrollWidth <= s.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; });
const text = p => p.evaluate(() => document.getElementById('nw-forge').innerText);

/* 「另一個分頁」：只改雲端文件（savedAt 較新），這一頁的畫面不動 */
const other = (p, fn) => p.evaluate(([src, id]) => { const n = JSON.parse(JSON.stringify(window.__NWG.nw)); new Function('n', 'return (' + src + ')(n)')(n); n.savedAt = window.__NWG.nw.savedAt + 100000; window.__FS['mg_scores/' + id].nw = n; }, [fn.toString(), ID]);
const slow = (p, ms) => p.evaluate(x => { window.__SLOWGET = x; }, ms);
const toast = p => p.evaluate(() => (document.getElementById('toast') || {}).innerText || '');
const headCoins = p => p.locator('#nw-forge [data-coins]').innerText().then(t => +t.replace(/\D/g, ''));

async function twoTabs(b) {
  const run = async (name, f, opts) => {
    const p = await open(b, opts);
    try { await openForge(p); await p.waitForTimeout(1200); await f(p); ok(!p.errs.length, `${name}：無 error ${p.errs.join(' | ')}`); }
    catch (e) { ok(false, `${name}：${e.message.split('\n')[0]}`); }
    await p.close();
  };
  const toRf = async (p, i = 3) => { await p.click('[data-tab="reforge"]'); await p.click(`[data-rf-aff="${i}"]`); };
  const result = p => p.waitForSelector('[data-rf-result]', { timeout: 8000 });

  await run('舊結果', async p => {
    await toRf(p); await p.click('[data-rf-go]'); await result(p);
    const af = JSON.stringify(wornWeapon(await nwOf(p)).af);
    await other(p, n => { const it = n.gear.find(g => g.id === n.eq.weapon); n.forge.rp = { id: it.id, i: 0, k0: it.af[0].k, v0: it.af[0].v, k: 'godly', v: 3 }; n.forge.rt++; });
    await p.click('[data-rf-new]'); await p.waitForTimeout(500);
    const n = await nwOf(p);
    ok(JSON.stringify(wornWeapon(n).af) === af && n.forge.rp && n.forge.rp.i === 0, '舊結果：不套用別的分頁打磨的那一筆');
    ok(/已經在別的地方選好了/.test(await text(p)), '舊結果：寫「已經在別的地方選好了」');
  });

  for (const [name, act] of [['等待中改點第1條', p => p.click('[data-rf-aff="0"]', { force: true, timeout: 1000 })], ['等待中改點別件再點第1條', async p => { await p.click('[data-rf-item] >> nth=1', { force: true, timeout: 1000 }); await p.click('[data-rf-aff="0"]', { force: true, timeout: 1000 }); }]]) {
    await run(name, async p => {
      await toRf(p); const weapon = (await nwOf(p)).eq.weapon; await slow(p, 1500);
      await p.click('[data-rf-go]'); await p.waitForTimeout(150);
      ok(/處理中/.test(await text(p)), `${name}：顯示處理中`);
      await act(p).catch(() => {}); await p.waitForTimeout(3000);
      const rp = (await nwOf(p)).forge.rp;
      ok(rp && rp.id === weapon && rp.i === 3, `${name}：磨的還是按下時那件那條 ${JSON.stringify(rp)}`);
    });
  }

  for (const [name, change] of [['按下後那一條變了', n => { n.gear.find(g => g.id === n.eq.weapon).af[3] = { k: 'freeze', v: 10 }; }], ['按下後要扣的材料變了', n => { n.mats.ust_green = 0; }]]) {
    await run(name, async p => {
      await toRf(p); const c0 = (await nwOf(p)).coins; await other(p, change);
      await p.click('[data-rf-go]'); await p.waitForTimeout(1500);
      const n = await nwOf(p);
      ok(n.coins === c0 && !n.forge.rp && !(n.forge.rn > 0), `${name}：不扣錢 ${c0}->${n.coins}`);
      ok(/再確認/.test(await text(p)), `${name}：寫請再確認`);
    });
  }

  await run('打磨中切到強化', async p => {
    await toRf(p); await slow(p, 1500); await p.click('[data-rf-go]'); await p.waitForTimeout(100);
    await p.click('[data-tab="up"]'); await p.waitForTimeout(3000);
    ok(await p.locator('[data-up-item]').count() > 0 && !(await p.locator('[data-rf-result]').count()), '打磨中切到強化：不蓋掉強化畫面');
    ok(await headCoins(p) === (await nwOf(p)).coins, '打磨中切到強化：上方字元有更新');
  });
  await run('強化中切到打磨', async p => {
    const low = (await nwOf(p)).gear.find(g => g.p < 4).id;
    await p.click(`[data-up-item="${low}"]`); const c0 = (await nwOf(p)).coins; await slow(p, 1500);
    await p.click('[data-do-up]'); await p.waitForTimeout(100); await p.click('[data-tab="reforge"]'); await p.waitForTimeout(3000);
    ok((await nwOf(p)).coins < c0, '強化中切到打磨：按下的強化有做');
    ok(await p.locator('[data-rf-item]').count() > 0 && !(await p.locator('[data-up-item]').count()), '強化中切到打磨：不蓋掉打磨畫面');
    ok(await headCoins(p) === (await nwOf(p)).coins, '強化中切到打磨：上方字元有更新');
  });
  await run('分解中切到強化', async p => {
    await p.click('[data-tab="salvage"]'); await p.click('[data-salv-pick] >> nth=0'); const c0 = (await nwOf(p)).coins; await slow(p, 1500);
    await p.click('[data-do-salv]'); await p.waitForTimeout(100); await p.click('[data-tab="up"]'); await p.waitForTimeout(3000);
    ok((await nwOf(p)).coins > c0 && await p.locator('[data-up-item]').count() > 0 && !(await p.locator('[data-salv-pick]').count()), '分解中切到強化：有分解、不蓋掉強化畫面');
    ok(await headCoins(p) === (await nwOf(p)).coins, '分解中切到強化：上方字元有更新');
  });

  await run('分解待選那件', async p => {
    await p.click('[data-tab="salvage"]');
    const ids = await p.$$eval('[data-salv-pick]', l => l.map(x => x.dataset.salvPick));
    const held = (await nwOf(p)).gear.find(g => ids.includes(g.id) && g.af && g.af.length).id;
    await p.click(`[data-salv-pick="${held}"]`);
    await p.evaluate(id => { window.__HELD = id; }, held);
    await p.evaluate(([id, held]) => { const n = JSON.parse(JSON.stringify(window.__NWG.nw)), it = n.gear.find(g => g.id === held); n.forge.rp = { id: held, i: 0, k0: it.af[0].k, v0: it.af[0].v, k: it.af[0].k, v: it.af[0].v + 1 }; n.savedAt += 100000; window.__FS['mg_scores/' + id].nw = n; }, [ID, held]);
    await p.click('[data-do-salv]'); await p.waitForTimeout(800);
    ok((await nwOf(p)).gear.some(g => g.id === held), '分解待選那件：沒被分解');
    const t = await text(p); ok(/重新打磨/.test(await p.locator('#nw-forge [data-right], #nw-forge .fg-body').last().innerText()) && /沒有分解|不能分解/.test(t), '分解待選那件：寫清楚原因');
  });

  /* 說明文字要不用捲動就看得到（排在長清單後面學生看不到） */
  const inView = p => p.$eval('[data-rf-msg]', el => { const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return r.top >= 0 && r.bottom <= innerHeight && el.contains(hit); });
  for (const [w, h] of [[1366, 768], [360, 740]]) {
    const opts = { viewport: { width: w, height: h } };
    await run(`訊息看得到 ${w} 那一條變了`, async p => {
      await p.addStyleTag({ content: '#toast{display:none!important}' }); await toRf(p); await other(p, n => { n.gear.find(g => g.id === n.eq.weapon).af[3] = { k: 'freeze', v: 10 }; });
      await p.click('[data-rf-go]'); await p.waitForSelector('[data-rf-msg]', { timeout: 6000 }); await p.waitForTimeout(300);
      ok(await inView(p), `${w}：「請再確認」不用捲就看得到`);
      await p.screenshot({ path: `${SHOTS}/reforge-${w}-msg-changed.png` });
    }, opts);
    await run(`訊息看得到 ${w} 別處已選好`, async p => {
      await p.addStyleTag({ content: '#toast{display:none!important}' }); await toRf(p); await p.click('[data-rf-go]'); await result(p);
      await other(p, n => { n.forge.rp = null; }); await p.click('[data-rf-new]'); await p.waitForSelector('[data-rf-msg]', { timeout: 6000 }); await p.waitForTimeout(300);
      ok(await inView(p), `${w}：「已經在別的地方選好了」不用捲就看得到`);
      await p.screenshot({ path: `${SHOTS}/reforge-${w}-msg-chosen.png` });
    }, opts);
  }

  /* 第二次驗收的輕微問題 */
  const toasts = p => p.evaluate(() => window.__TOASTS || []);
  const watchToast = p => p.evaluate(() => { window.__TOASTS = []; const el = document.getElementById('toast'); new MutationObserver(() => window.__TOASTS.push(el.innerText)).observe(el, { subtree: true, childList: true, characterData: true, attributes: true }); });
  const lowItem = async (p, n = 0) => (await nwOf(p)).gear.filter(g => g.p < 4 && !g.s)[n].id;
  const itemOf = async (p, id) => (await nwOf(p)).gear.find(g => g.id === id);
  const flashing = p => p.$eval('#nw-forge [data-big]', el => /\b(flash|gold|hit|sad|shield)\b/.test(el.className));

  for (const same of [true, false]) {
    await run(`閃光 ${same ? '同一件' : '改點別件'}`, async p => {
      await watchToast(p);
      const a = await lowItem(p), other2 = await lowItem(p, 1); await p.click(`[data-up-item="${a}"]`); await slow(p, 1500);
      await p.click('[data-do-up]'); await p.waitForTimeout(100);
      if (!same) await p.click(`[data-up-item="${other2}"]`);
      await p.waitForFunction(() => (window.__TOASTS || []).some(t => /強化成功/.test(t)), null, { timeout: 6000 });
      ok(await flashing(p) === same, `閃光：${same ? '同一件才播' : '後點的那件不播'}`);
      const name = await p.evaluate(async k => (await import('/core/gear/items.js')).gearDef(k).name, (await itemOf(p, a)).k);
      ok((await toasts(p)).some(t => /強化成功/.test(t) && t.includes(name)), `閃光：成功訊息有裝備名 ${name}`);
    }, { anim: true });
  }
  const nameOf = async (p, id) => p.evaluate(async k => (await import('/core/gear/items.js')).gearDef(k).name, (await itemOf(p, id)).k);
  await run('改點別件才沒做成', async p => {
    await watchToast(p);
    const a = await lowItem(p), b2 = await lowItem(p, 1), name = await nameOf(p, a);
    await p.click(`[data-up-item="${a}"]`); await other(p, n => { n.coins = 0; }); await slow(p, 1500); await p.click('[data-do-up]'); await p.waitForTimeout(100);
    await p.click(`[data-up-item="${b2}"]`); await p.waitForTimeout(2800);
    ok(!/可能在別的視窗用掉了/.test(await p.locator('#nw-forge [data-right]').innerText()), '改點別件才沒做成：後點那件的面板沒有那句話');
    ok((await toasts(p)).some(t => t.includes(name) && /沒有扣/.test(t)), `改點別件才沒做成：提示有 ${name} 和沒有扣`);
  });
  await run('改點別件才沒成功', async p => {
    await watchToast(p);
    const a = await lowItem(p), b2 = await lowItem(p, 1), name = await nameOf(p, a);
    await other(p, `n => { n.gear.find(g => g.id === ${JSON.stringify(a)}).p = 6; n.coins = 10000000; Object.keys(n.mats).forEach(k => { n.mats[k] = 999; }); }`);
    await p.click(`[data-up-item="${a}"]`); await slow(p, 1500);
    await p.evaluate(() => { Math.random = () => 0.99; });
    await p.click('[data-do-up]'); await p.waitForTimeout(100); await p.click(`[data-up-item="${b2}"]`); await p.waitForTimeout(2800);
    const t = (await toasts(p)).filter(x => /沒成功|掉回|碎掉/.test(x));
    ok(t.length && t.every(x => x.includes(name)), `改點別件才沒成功：提示有 ${name} ${JSON.stringify(t.slice(-1))}`);
  });
  for (const [name, start, away] of [
    ['強化切走才失敗', async p => { await p.click(`[data-up-item="${await lowItem(p)}"]`); await other(p, n => { n.coins = 0; }); await slow(p, 1200); await p.click('[data-do-up]'); }, p => p.click('[data-tab="reforge"]')],
    ['打磨切走才失敗', async p => { await toRf(p); await other(p, n => { n.gear.find(g => g.id === n.eq.weapon).af[3] = { k: 'freeze', v: 10 }; }); await slow(p, 1200); await p.click('[data-rf-go]'); }, p => p.click('[data-tab="up"]')],
    ['打磨中關掉才失敗', async p => { await toRf(p); await other(p, n => { n.gear.find(g => g.id === n.eq.weapon).af[3] = { k: 'freeze', v: 10 }; }); await slow(p, 1200); await p.click('[data-rf-go]'); }, p => p.click('[data-forge-close]')]
  ]) {
    await run(name, async p => {
      await watchToast(p); await start(p); await p.waitForTimeout(100); await away(p); await p.waitForTimeout(2500);
      ok((await toasts(p)).some(t => /沒有做成/.test(t) && /沒有扣/.test(t)), `${name}：用提示告訴學生 ${JSON.stringify((await toasts(p)).filter(Boolean).slice(-1))}`);
    });
  }
  await run('強化完停在打磨頁', async p => {
    await toRf(p); await p.click('[data-tab="up"]'); await p.click(`[data-up-item="${await lowItem(p)}"]`); await slow(p, 1500);
    await p.click('[data-do-up]'); await p.waitForTimeout(100); await p.click('[data-tab="reforge"]');
    await p.click('[data-rf-aff="1"]', { timeout: 500 }).catch(() => {}); await p.waitForTimeout(2500);
    const coins = (await nwOf(p)).coins, shown = await p.locator('[data-rf-cost="coins"]').innerText().catch(() => '');
    ok(shown.includes(`有 ${coins}`), `強化完停在打磨頁：費用列是新數字 ${coins}／${shown.replace(/\n/g, ' ')}`);
    ok(await p.locator('[data-rf-aff="1"].on').count() === 1, '強化完停在打磨頁：正在選的詞條還在');
  });
  await run('打磨完停在強化頁', async p => {
    await toRf(p); await slow(p, 1500); await p.click('[data-rf-go]'); await p.waitForTimeout(100);
    await p.click('[data-tab="up"]'); const a = await lowItem(p); await p.click(`[data-up-item="${a}"]`); await p.waitForTimeout(2500);
    const coins = (await nwOf(p)).coins, shown = await p.locator('#nw-forge [data-right] .fg-mrow').first().innerText();
    ok(shown.includes(`有 ${coins}`), `打磨完停在強化頁：費用列是新數字 ${coins}／${shown.replace(/\n/g, ' ')}`);
    ok(await p.locator(`[data-up-item="${a}"].on`).count() === 1, '打磨完停在強化頁：正在選的裝備還在');
  });
  await run('別條被換掉', async p => {
    await toRf(p); const c0 = (await nwOf(p)).coins; await other(p, n => { n.gear.find(g => g.id === n.eq.weapon).af[1] = { k: 'first', v: 45 }; });
    await p.click('[data-rf-go]'); await p.waitForTimeout(1500);
    const n = await nwOf(p);
    ok(n.coins === c0 && !n.forge.rp && /再確認/.test(await text(p)), `別條被換掉：不扣、請再確認 ${c0}->${n.coins}`);
  });
  await run('強化中關掉再開再按', async p => {
    const a = await lowItem(p), p0 = (await itemOf(p, a)).p, c0 = (await nwOf(p)).coins;
    await p.click(`[data-up-item="${a}"]`); await slow(p, 3000); await p.click('[data-do-up]'); await p.waitForTimeout(100);
    await p.click('[data-forge-close]'); await openForge(p); await p.click('[data-tab="up"]'); await p.click(`[data-up-item="${a}"]`); await p.click('[data-do-up]');
    await p.waitForTimeout(5000);
    const it = await itemOf(p, a), coins = (await nwOf(p)).coins;
    ok(it.p === p0 + 1, `強化中關掉再開再按：只強化一次 +${p0} -> +${it.p}，字元 ${c0} -> ${coins}`);
    ok((await p.locator('#nw-forge [data-right] .fg-mrow').first().innerText()).includes(`有 ${coins}`), '強化中關掉再開再按：重開的畫面是新數字');
  });

  for (const coins of [5000, 10000000]) {
    await run(`360 標題列 ${coins}`, async p => {
      await p.evaluate(c => { window.__NWG.nw.coins = c; }, coins);
      await p.click('[data-tab="up"]'); await p.click('[data-tab="reforge"]');
      const r = await p.$$eval('#nw-forge .fg-top > *', l => l.map(x => x.getBoundingClientRect()).filter(x => x.height > 0).map(x => [x.top, x.bottom]));
      const rows = r.sort((a, c) => a[0] - c[0]).reduce((m, [top, bottom]) => { if (!m.length || top >= m[m.length - 1]) m.push(bottom); else m[m.length - 1] = Math.max(m[m.length - 1], bottom); return m; }, []).length;
      const hs = await p.$$eval('#nw-forge .fg-top .px-btn', l => l.map(x => Math.round(x.getBoundingClientRect().height)));
      ok(rows <= 2 && hs.every(h => h >= 44) && await noHScroll(p), `360 標題列（${coins} 字元）${rows} 行、按鈕高 ${hs}`);
      if (coins === 5000) await p.screenshot({ path: `${SHOTS}/reforge-360-head.png` });
    }, { viewport: { width: 360, height: 740 } });
  }
}


/* 鐵匠鋪以外、同樣「等雲端才扣／才給」的地方；每一個都是：讀雲端變慢時按下、離開再回來、再按一次 */
const closeSheets = p => p.evaluate(() => { const b = document.querySelector('#nw-shop [data-shop-close]'); if (b) b.click(); });
const openShop = async p => { await p.evaluate(() => window.__NWV.teleport('shop')); await p.waitForTimeout(300); await p.click('[data-bld="shop"]'); await p.waitForSelector('#nw-shop [data-buy]', { timeout: 8000 }); await p.waitForTimeout(300); };
const bag = nw => Object.values(nw.mats).reduce((a, x) => a + x, 0);
async function elsewhere(b) {
  const run = async (name, f, opts) => {
    const p = await open(b, opts);
    try { await f(p); ok(!p.errs.length, `${name}：無 error ${p.errs.join(' | ')}`); }
    catch (e) { ok(false, `${name}：${e.message.split('\n')[0]}`); }
    await p.close();
  };
  await run('商店中關掉再開再買', async p => {
    await openShop(p); const before = await nwOf(p);
    const id = await p.locator('#nw-shop [data-buy]').first().getAttribute('data-buy');
    await slow(p, 3000); await p.click(`#nw-shop [data-buy="${id}"]`); await p.waitForTimeout(100);
    await closeSheets(p); await openShop(p); await p.click(`#nw-shop [data-buy="${id}"]`); await p.waitForTimeout(100);
    ok(/上一次還在處理中/.test(await toast(p)), '商店中關掉再開再買：說上一次還在處理中');
    await p.waitForTimeout(5000);
    const n = await nwOf(p), price = before.coins - n.coins;
    ok((n.mats[id] || 0) === (before.mats[id] || 0) + 1 && n.shop.n === (before.shop.n || 0) + 1, `商店中關掉再開再買：只拿到 1 個 ${before.mats[id] || 0} -> ${n.mats[id]}，扣 ${price}`);
    ok(new RegExp(n.coins.toLocaleString()).test(await p.locator('#nw-shop [data-coins]').innerText()), '商店中關掉再開再買：重開的畫面是新數字');
    await slow(p, 0); await p.click(`#nw-shop [data-buy="${id}"]`); await p.waitForTimeout(800);
    ok((await nwOf(p)).mats[id] === n.mats[id] + 1, '商店中關掉再開再買：做完之後還能再買');
  });

  const swaps = async p => (await p.evaluate(() => JSON.stringify(window.__NWG.nw))).match(/"swapN":(\d+)/g)?.map(x => +x.split(':')[1]).reduce((a, x) => a + x, 0) || 0;
  const openBoard = async p => { await p.evaluate(() => window.__NWV.teleport('board')); await p.waitForTimeout(300); await p.click('.vb[data-bld="board"]'); await p.waitForSelector('[data-swap]:not([disabled])', { timeout: 8000 }); await p.waitForTimeout(300); };
  await run('刷新中離開再回來再按', async p => {
    await openBoard(p); const n0 = await swaps(p);
    await slow(p, 3000); await p.click('[data-swap]'); await p.waitForTimeout(100);
    await p.click('[data-act="hub"]'); await openBoard(p); await p.click('[data-swap]'); await p.waitForTimeout(5500);
    ok(await swaps(p) === n0 + 1, `刷新中離開再回來再按：只換一次 ${n0} -> ${await swaps(p)}`);
  }, { rot: true });
  await run('刷新中走掉', async p => {
    await openBoard(p); await slow(p, 2000); await p.click('[data-swap]'); await p.waitForTimeout(100);
    await p.click('[data-act="hub"]'); await p.waitForTimeout(3500);
    ok(!(await p.locator('#nwbd-board').count()), '刷新中走掉：做完不把學生拉回公會');
  }, { rot: true });

  await run('序號按兩次', async p => {
    await p.evaluate(async () => {
      const { sha256Hex, cleanCode } = await import('/nw-access.js'), h = await sha256Hex('gift:' + cleanCode('abc123'));
      window.__FS['mg_config/gift_codes'] = { codes: { [h]: { used: 0, label: '測試', reward: { type: 'coins', n: 50 } } } };
    });
    const n0 = (await nwOf(p)).coins;
    await p.click('[data-act="gift"]'); await p.waitForSelector('[data-code]');
    await p.evaluate(() => { window.__SLOWANY = 1500; });
    await p.fill('[data-code]', 'abc123'); await p.press('[data-code]', 'Enter'); await p.press('[data-code]', 'Enter'); await p.waitForTimeout(6000);
    ok((await nwOf(p)).coins === n0 + 50, `序號按兩次：只領一份 ${n0} -> ${(await nwOf(p)).coins}`);
  });

  for (const [name, set, wait] of [
    ['雲端一直不回', () => { window.__SLOWGET = 1e9; }, 6000],
    ['雲端很晚才回', () => { window.__SLOWGET = 7000; }, 9000],
    ['讀雲端出錯', () => { window.__GETFAIL = 1; }, 1500]
  ]) {
    await run(`強化：${name}`, async p => {
      await openForge(p); await p.waitForTimeout(1200);
      const items = (await nwOf(p)).gear.filter(g => g.p < 4 && !g.s), a = items[0].id, p0 = items[0].p, c0 = (await nwOf(p)).coins;
      await p.click(`[data-up-item="${a}"]`); await p.evaluate(set); await p.click('[data-do-up]'); await p.waitForTimeout(wait);
      const n = await nwOf(p);
      ok(n.gear.find(g => g.id === a).p === p0 + 1 && n.coins < c0, `強化：${name}：等不到就用這台的存檔做，只做一次 ${c0} -> ${n.coins}`);
      await p.evaluate(() => { window.__SLOWGET = 0; window.__GETFAIL = 0; });
      await p.click('[data-do-up]'); await p.waitForTimeout(800);
      ok((await nwOf(p)).gear.find(g => g.id === a).p === p0 + 2, `強化：${name}：鎖有解開，還能再按`);
    });
  }
}

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  await twoTabs(b);
  await elsewhere(b);
  await b.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})();

/* 詞條重新打磨（docs/SPEC-REFORGE.md）：旗標關沒有分頁；選條看機會；打磨後先存檔、重整結果還在；
   留下目前的／換成新的（總戰力跟著變）；次數用完；360px 與 1366px 畫面；console 無 error。 */
const { chromium } = require('playwright'); const os = require('os'), fs = require('fs');
const { fullOpenSave, seedPage, ID, CLASS } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || os.tmpdir(), SHOTS = process.env.TH_SHOTS || OUT;
const BASE = process.env.TH_BASE || 'http://localhost:8765';
/* window.__SLOWGET 毫秒：讀雲端存檔變慢（模擬教室網路），預設 0 */
const MOCK = fs.readFileSync(__dirname + '/mock/fs.js', 'utf8').replace('export async function getDoc(ref) {', "export async function getDoc(ref) { if (window.__SLOWGET && ref.path.startsWith('mg_scores/')) await new Promise(r => setTimeout(r, window.__SLOWGET));");
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

async function enter(p) {
  await p.goto(BASE + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(600);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', CLASS.slice(3)); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(600);
}
const openForge = async p => { await p.evaluate(() => window.__NWV.teleport('forge')); await p.waitForTimeout(300); await p.click('[data-bld="forge"]'); await p.waitForSelector('#nw-forge', { timeout: 8000 }); await p.waitForTimeout(300); };
async function open(browser, { flag = true, viewport = { width: 1366, height: 768 }, coins = 5000, anim = false } = {}) {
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

(async () => {
  fs.mkdirSync(SHOTS, { recursive: true });
  const b = await chromium.launch();
  {
    const p = await open(b, { flag: false }); const before = await nwOf(p);
    await openForge(p);
    ok(!(await p.locator('[data-tab="reforge"]').count()), '旗標關：沒有重新打磨分頁');
    const nw = await nwOf(p);
    ok(['rd', 'rn', 'rt', 'rp'].every(k => !(k in nw.forge)) && Object.keys(nw.forge).join() === Object.keys(before.forge).join(), '旗標關：存檔沒多鍵');
    ok(!p.errs.length, '旗標關無 error ' + p.errs.join(' | ')); await p.close();
  }
  for (const [name, viewport] of [['1366', { width: 1366, height: 768 }], ['360', { width: 360, height: 740 }]]) {
    const p = await open(b, { viewport });
    await openForge(p);
    await p.addStyleTag({ content: '#toast{display:none!important}' });   // 任務提示會蓋住按鈕，拍照與量位置時藏起來
    const tabs = await p.$$eval('#nw-forge [data-tab]', l => l.map(x => x.dataset.tab));
    ok(tabs.join() === 'up,reforge,salvage', `${name} 分頁順序 ${tabs}`);
    await p.click('[data-tab="reforge"]');
    ok(await p.locator('[data-rf-item]').count() > 0 && !(await p.locator('[data-rf-go]').count()), `${name} 有裝備格、還沒選詞條沒有按鈕`);
    const i = await pickAff(p); ok(i >= 0, `${name} 選到可打磨的詞條`);
    const pcts = await p.$$eval('[data-rf-odd] [data-rf-pct]', l => l.map(x => parseInt(x.textContent) || 0));
    const sum = pcts.reduce((a, x) => a + x, 0); ok(sum >= 99 && sum <= 101, `${name} 種類機會加總 ${sum}`);
    let t = await text(p);
    ok(!/重鑄|機率/.test(t) && /今天還可以打磨 3 次/.test(t) && /不管要不要換，都會用掉字元和材料/.test(t), `${name} 選條畫面文字`);
    ok(await noHScroll(p), `${name} 選條畫面沒有橫向捲軸`);
    if (name === '1366') {
      /* 不捲動：把所有捲軸歸零後，四條詞條、費用、剩餘次數、按鈕的中心點都點得到自己 */
      const seen = await p.evaluate(() => { document.querySelectorAll('#nw-forge, #nw-forge *').forEach(x => { x.scrollTop = 0; });
        return [...document.querySelectorAll('[data-rf-aff], [data-rf-cost], [data-rf-left], [data-rf-go]')].map(el => { const r = el.getBoundingClientRect(), hit = document.elementFromPoint(r.x + r.width / 2, r.bottom - 3); return r.bottom <= innerHeight && !!hit && el.contains(hit); }); });
      ok(seen.length === 8 && seen.every(Boolean), `1366×768 不捲就看得到詞條、費用、次數、按鈕 ${seen}`);
    }
    await p.screenshot({ path: `${SHOTS}/reforge-${name}-pick.png` });
    await p.locator('[data-rf-odds]').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/reforge-${name}-odds.png` });

    const c0 = (await nwOf(p)).coins, af0 = JSON.stringify(wornWeapon(await nwOf(p)).af);
    await p.click('[data-rf-go]'); await p.waitForSelector('[data-rf-result]', { timeout: 6000 });
    const after = await nwOf(p), local = await localNw(p);
    ok(after.coins === c0 - 150 && after.forge.rp && after.forge.rn === 1, `${name} 扣 150 字元、記 1 次、有待選`);
    ok(local && local.coins === after.coins && !!local.forge.rp, `${name} 結果出現時本機存檔已有扣款與待選`);
    ok(JSON.stringify(wornWeapon(after).af) === af0, `${name} 還沒選之前詞條不動`);
    ok(await p.locator('[data-rf-keep]').isVisible() && await p.locator('[data-rf-new]').isVisible(), `${name} 兩顆按鈕`);
    const hs = await p.$$eval('[data-rf-keep],[data-rf-new]', l => l.map(x => { const r = x.getBoundingClientRect(); return [Math.round(r.width), Math.round(r.height), x.className]; }));
    ok(hs[0][0] === hs[1][0] && hs[0][1] === hs[1][1] && hs[0][2] === hs[1][2] && hs[0][1] >= 44, `${name} 兩顆按鈕同大小同顏色、高≥44 ${JSON.stringify(hs)}`);
    ok(await p.evaluate(() => !document.activeElement || !document.activeElement.matches('[data-rf-keep],[data-rf-new]')), `${name} 不預選按鈕`);
    ok((await p.locator('#nw-forge .rf-left').isVisible()) === (name === '1366'), `${name} 待選時裝備格${name === '1366' ? '在' : '不畫'}`);
    const look = await p.$$eval('[data-rf-old],[data-rf-next]', l => l.map(x => { const s = getComputedStyle(x); return s.borderColor + s.borderWidth + s.backgroundColor; }));
    ok(look.length === 2 && look[0] === look[1], `${name} 新舊兩欄樣式一樣`);
    t = await text(p); ok(!/重鑄|機率/.test(t) && /這件戰力/.test(t) && /總戰力/.test(t), `${name} 結果畫面有單件與總戰力`);
    ok(await noHScroll(p), `${name} 結果畫面沒有橫向捲軸`);
    await p.mouse.move(0, 0); await p.waitForTimeout(500);   // 游標停在哪顆按鈕上那顆就會變亮浮起；移開後等過場淡回再量、再拍
    const btn2 = await p.$$eval('[data-rf-keep],[data-rf-new]', l => l.map(x => { const s = getComputedStyle(x); return s.backgroundColor + s.transform + s.filter + s.boxShadow; }));
    ok(btn2[0] === btn2[1], `${name} 兩顆按鈕實際樣式一樣`);
    await p.screenshot({ path: `${SHOTS}/reforge-${name}-result.png` });
    await p.locator('[data-rf-new]').scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/reforge-${name}-result-bottom.png` });

    /* 重整：同一個結果、不再扣 */
    const rp = JSON.stringify(after.forge.rp);
    await p.reload(); await enter(p); await openForge(p); await p.click('[data-tab="reforge"]');
    const re = await nwOf(p);
    ok(await p.locator('[data-rf-result]').count() === 1 && JSON.stringify(re.forge.rp) === rp && re.coins === after.coins && re.forge.rn === 1, `${name} 重整後同一個結果、字元與次數不變`);
    await p.click('[data-forge-close]'); await openForge(p); await p.click('[data-tab="reforge"]');
    ok(await p.locator('[data-rf-result]').count() === 1, `${name} 關掉再開結果還在`);
    await p.click('[data-rf-keep]'); await p.waitForTimeout(300);
    let nw = await nwOf(p);
    ok(nw.forge.rp === null && JSON.stringify(wornWeapon(nw).af) === af0, `${name} 留下目前的：詞條不變、待選清掉`);

    /* 換成新的：只有那一條變、總戰力＝畫面寫的 D */
    const j = await pickAff(p); await p.click('[data-rf-go]'); await p.waitForSelector('[data-rf-result]', { timeout: 6000 });
    const want = (await nwOf(p)).forge.rp, D = (await p.locator('[data-rf-d]').innerText()).replace(/\D/g, '');
    await p.click('[data-rf-new]'); await p.waitForTimeout(400);
    nw = await nwOf(p);
    const old = JSON.parse(af0), now = wornWeapon(nw).af;
    ok(now.every((a, k) => JSON.stringify(a) === JSON.stringify(k === j ? { k: want.k, v: want.v } : old[k])) && nw.forge.rp === null, `${name} 換成新的：只有第 ${j + 1} 條改變`);
    ok(String(await power(p)) === D, `${name} 總戰力＝畫面寫的 ${D}`);

    /* 次數用完 */
    await pickAff(p); await p.click('[data-rf-go]'); await p.waitForSelector('[data-rf-result]', { timeout: 6000 }); await p.click('[data-rf-keep]'); await p.waitForTimeout(400);
    const c3 = (await nwOf(p)).coins; await p.click('[data-rf-aff="0"]');
    const btn = p.locator('[data-rf-go]');
    ok(await btn.isDisabled() && /今天打磨完了|已經是最好/.test(await btn.innerText()) && (await nwOf(p)).coins === c3 && (await nwOf(p)).forge.rn === 3, `${name} 3 次用完，按鈕停用：${await btn.innerText()}`);
    await btn.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/reforge-${name}-limit.png` });
    ok(!p.errs.length, `${name} 無 console error ${p.errs.join(' | ')}`); await p.close();
  }
  {
    const p = await open(b, { viewport: { width: 360, height: 740 } });
    await p.evaluate(() => { window.__NWG.nw.coins = 10; });   // 進村時任務檢查會送字元，所以進去之後才改
    await openForge(p); await p.click('[data-tab="reforge"]'); await p.click('[data-rf-aff="0"]');
    const go = p.locator('[data-rf-go]');
    ok(await go.isDisabled() && /還差 140 字元/.test(await go.innerText()) && (await nwOf(p)).coins === 10, '字元不夠：按鈕停用寫原因、不扣');
    ok(!p.errs.length, '無 error'); await p.close();
  }
  {
    /* 有動畫時：結果還沒顯示，扣款與待選就已經存好；動畫中再按一次不會多扣 */
    const p = await open(b, { anim: true });
    await openForge(p); await p.click('[data-tab="reforge"]'); ok(await pickAff(p) >= 0, '動畫：選到詞條');
    const c0 = (await nwOf(p)).coins;
    await p.click('[data-rf-go]'); await p.waitForSelector('.fg-big.hit', { timeout: 4000 });
    const mid = await localNw(p);
    ok(!(await p.locator('[data-rf-result]').count()) && mid && mid.coins === c0 - 150 && !!mid.forge.rp, '動畫中（結果還沒顯示）本機存檔已扣款、有待選');
    await p.evaluate(() => document.querySelector('[data-rf-go]').click());
    await p.waitForSelector('[data-rf-result]', { timeout: 6000 });
    const nw = await nwOf(p); ok(nw.forge.rn === 1 && nw.coins === c0 - 150, '動畫中再按一次：只扣一次');
    ok(!p.errs.length, '動畫：無 error ' + p.errs.join(' | ')); await p.close();
  }
  await twoTabs(b);
  await b.close();
  console.log('FAIL ' + fails); process.exit(fails ? 1 : 0);
})();

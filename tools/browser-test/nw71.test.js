/* 換人守門：A 按下後雲端很慢、期間換成 B 進村，A 的操作回來時 B 什麼都不能變；A 已扣／已標記的東西要能拿回來。
   每個入口都跟「B 只換進去、什麼都不按」的對照組比。最後是新 store 配舊 save（沒有 verified）不進村。 */
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const { fullOpenSave, seedPage, ID, CLASS } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || require('os').tmpdir(), BASE = process.env.TH_BASE || 'http://localhost:8765';
const PA = 'mg_scores/' + ID, B_ID = CLASS + '_7號', PB = 'mg_scores/' + B_ID;
const MOCK = fs.readFileSync(path.join(__dirname, 'mock/fs.js'), 'utf8')
  .replace('export async function getDoc(ref) {', "export async function getDoc(ref) { if (window.__GET_DELAY && new RegExp(window.__GET_DELAY.re).test(ref.path)) await new Promise(r => setTimeout(r, window.__GET_DELAY.ms));")
  .replace('export async function setDoc(ref, data, opt) {', "export async function setDoc(ref, data, opt) { (window.__SETS || (window.__SETS = [])).push(ref.path); if (window.__SET_DELAY && new RegExp(window.__SET_DELAY.re).test(ref.path)) await new Promise(r => setTimeout(r, window.__SET_DELAY.ms));");
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const wait = ms => new Promise(r => setTimeout(r, ms));
const SLOW = 4000, ASLOW = { re: 'mg_scores/.*_5號', ms: SLOW };

async function door(p) { await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await wait(1800); }
async function login(p, seat) {
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', CLASS.slice(3)); await p.fill('#in-seat', String(seat)); await wait(900);
  if (await p.isVisible('#in-name') && !(await p.inputValue('#in-name'))) await p.fill('#in-name', '小明');
  await p.click('#btn-enter'); await wait(900);
}
/* 回營地、換座號、再進村 */
async function toSeat(p, seat) {
  await p.evaluate(() => { document.querySelectorAll('.nw-sheet').forEach(x => x.querySelector('[data-close],[data-frame-close],[data-shop-close],[data-forge-close]')?.click()); document.querySelectorAll('#nw-voucher, #nw-bag, #nw-mail').forEach(x => x.remove()); window.__NWG.leave(); });
  await wait(200); await p.click('#btn-relogin'); await wait(200); await login(p, seat);
  if (!(await p.isVisible('#nw-root'))) await p.click('#nw-door');
  await wait(2500);
}
async function open(b, { stages, edit, flags } = {}) {
  const ctx = await b.newContext({ viewport: { width: 1100, height: 800 } }), p = await ctx.newPage();
  p.errs = []; p.on('dialog', d => d.accept()); p.on('pageerror', e => p.errs.push(e.message));
  const nw = await fullOpenSave(edit ? { nw: edit } : {});
  await seedPage(p, nw, { out: OUT, stages, flags });
  await p.route('**/*firebase-firestore*', r => r.fulfill({ contentType: 'application/javascript', body: MOCK }));
  await p.goto(BASE + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await wait(600);
  await login(p, 5); await door(p);
  await p.evaluate(([PA, PB]) => { const d = JSON.parse(JSON.stringify(window.__FS[PA])); d.seat = 7; d.name = d.nwNick = d.nw.name0 = '小明'; d.nw.coins = 500000; d.nw.gifts = []; d.nw.savedAt = Date.now() - 86400000; window.__FS[PB] = d; }, [PA, PB]);
  p.done = () => ctx.close();
  return p;
}
/* B 身上跟錢、東西有關的欄位（存檔時間、經過時間類的不比） */
const snap = (p, doc) => p.evaluate(d => { const n = window.__FS[d].nw; return JSON.stringify({ coins: n.coins, mats: n.mats, items: n.items, gear: (n.gear || []).map(g => [g.id, g.p || 0]), gifts: n.gifts, shop: n.shop, bugLog: n.bugLog, bugsSent: n.bugsSent, swap: n.boardSwap }); }, doc);
const memCoins = p => p.evaluate(() => window.__NWG.nw.coins);
const go = async (p, bld) => {
  await p.evaluate(b => window.__NWV.teleport(b), bld); await wait(300); await p.click(`[data-bld="${bld}"]`); await wait(900);
  for (let i = 0; i < 6 && await p.$('#nw-intro [data-next]'); i++) { await p.click('#nw-intro [data-next]'); await wait(300); }
  await wait(600);
};
const gift = p => p.evaluate(async () => { const { sha256Hex } = await import('/nw-access.js'); window.__FS['mg_config/gift_codes'] = { codes: { [await sha256Hex('gift:TESTCODE')]: { reward: { type: 'coins', n: 999 }, max: 1 } } }; });
async function redeem(p) { await p.evaluate(() => document.querySelectorAll('.nw-sheet').forEach(x => x.remove())); await p.evaluate(() => document.querySelector('[data-act="gift"]').click()); await wait(500); await p.fill('.nw-sheet [data-code]', 'TESTCODE'); await p.click('.nw-sheet [data-ok]'); }
const marks = p => p.evaluate(() => Object.keys(window.__FS).filter(k => k.startsWith('mg_gift_used/')).map(k => [k.split('_').slice(1).join('_'), window.__FS[k].id]));

const CASES = {
  '序號兌換（慢在查紀錄）': { async press(p) { await gift(p); await p.evaluate(() => { window.__GET_DELAY = { re: 'mg_gift_used', ms: 4000 }; }); await redeem(p); } },
  '商店購買': { async press(p) { await go(p, 'shop'); await p.evaluate(s => { window.__GET_DELAY = s; document.querySelector('[data-buy]:not([disabled])').click(); }, ASLOW); } },
  '新版商店購買': { stages: ['1', '2a', '2b', '3a', '3s', '3t'], async press(p) { await go(p, 'shop'); await p.evaluate(s => { window.__GET_DELAY = s; const x = document.querySelector('#nw-shop [data-info] .px-btn:not([disabled])'); if (!x) throw new Error('沒有可買的'); x.click(); }, ASLOW); } },
  '鐵匠鋪強化': { async press(p) { await go(p, 'forge'); await p.click('#nw-forge [data-tab="up"]'); await wait(400); await p.evaluate(s => { for (const c of document.querySelectorAll('[data-up-item]')) { document.querySelector(`[data-up-item="${c.dataset.upItem}"]`).click(); const x = document.querySelector('[data-do-up]:not([disabled])'); if (x) { window.__GET_DELAY = s; x.click(); return; } } throw new Error('沒有可強化的'); }, ASLOW); } },
  '分解': { async press(p) { await go(p, 'forge'); await p.click('#nw-forge [data-tab="salvage"]'); await wait(400); await p.click('#nw-forge [data-salv-pick]'); await p.evaluate(s => { window.__GET_DELAY = s; document.querySelector('[data-do-salv]').click(); }, ASLOW); } },
  '委託板刷新': { flags: { __BOARD_ROT__: true }, async press(p) { await go(p, 'board'); await wait(600); await p.evaluate(s => { window.__GET_DELAY = s; document.querySelector('[data-swap]:not([disabled])').click(); }, ASLOW); await wait(300); if (await p.$('[data-ask-yes]')) await p.click('[data-ask-yes]'); } },
  '武器兌換券': { async press(p) { await p.evaluate(() => { window.__NWG.nw.items.weaponVoucher = 2; }); await p.keyboard.press('b'); await wait(700); await p.click('#nw-bag [data-bag-tab="items"]'); await wait(400); await p.click('#nw-bag [data-voucher]', { timeout: 4000 }); await wait(500); if (!(await p.$('#nw-voucher [data-v]'))) throw new Error('沒開兌換視窗 ' + await p.evaluate(() => [...document.querySelectorAll('.nw-sheet')].map(x => x.id).join())); await p.click('#nw-voucher [data-v]', { timeout: 4000 }); await p.evaluate(s => { window.__GET_DELAY = s; document.querySelector('#nw-voucher [data-ok]').click(); }, ASLOW); } },
  '信箱領取': { async press(p) { await p.click('.vb[data-bld="mail"]'); await wait(1500); await p.evaluate(s => { window.__GET_DELAY = s; document.querySelector('#nw-mail [data-claim]').click(); }, ASLOW); } },
  '回報問題': { async press(p) {
    await p.evaluate(() => document.querySelector('[data-act="bug"]').click()); await wait(600);
    await p.fill('.nw-sheet [data-did]', '我按了很多下'); await p.fill('.nw-sheet [data-what]', '畫面整個黑掉');
    await p.evaluate(() => { window.__SET_DELAY = { re: 'mg_nw_flags', ms: 4000 }; document.querySelector('.nw-sheet [data-send]').click(); });
  } }
};

(async () => {
  const b = await chromium.launch();
  const run = async (name, f) => { try { await f(); } catch (e) { ok(false, name + '：' + e.message.split('\n').slice(0, 8).join(' / ')); } };
  let control, controlMem;
  await run('對照', async () => { const p = await open(b); await toSeat(p, 7); await wait(3000); control = await snap(p, PB); controlMem = await memCoins(p); await p.done(); });
  for (const [name, c] of Object.entries(CASES)) await run(name, async () => {
    const p = await open(b, { stages: c.stages, edit: c.edit, flags: c.flags });
    await c.press(p); await wait(300); await toSeat(p, 7); await wait(3000);
    const got = await snap(p, PB), mem = await memCoins(p);
    ok(got === control && mem === controlMem, `${name}：B 沒被改到${got === control && mem === controlMem ? '' : ` 對照 ${controlMem} ${control.slice(0, 160)}／實得 ${mem} ${got.slice(0, 160)}`}`);
    ok(!p.errs.length, `${name}：沒有頁面錯誤 ${p.errs.join(' / ')}`);
    await p.done();
  });

  await run('序號補領', async () => {
    const p = await open(b); const before = await p.evaluate(() => window.__NWG.nw.coins);
    await gift(p); await p.evaluate(() => { window.__SET_DELAY = { re: 'mg_gift_used', ms: 3500 }; }); await redeem(p); await wait(300);
    await toSeat(p, 7); await wait(2000);
    const m = await marks(p);
    ok(m.length === 1 && m[0][1] === ID, `寫紀錄時換人：紀錄是 A 的、內容也是 A（${JSON.stringify(m)}）`);
    ok((await snap(p, PB)) === control, '寫紀錄時換人：B 沒被改到');
    await p.evaluate(() => { window.__SET_DELAY = null; });
    await toSeat(p, 5); const a0 = await p.evaluate(() => window.__NWG.nw.coins);
    await redeem(p); await wait(1500);
    const a1 = await p.evaluate(() => window.__NWG.nw.coins);
    ok(a1 - a0 === 999, `A 回來再輸入：補領到 999（${before} → ${a0} → ${a1}）`);
    await redeem(p); await wait(1200);
    ok(await p.evaluate(() => window.__NWG.nw.coins) === a1 && /領過/.test(await p.locator('.nw-sheet [data-err]').innerText()), '再輸入一次：說領過了，沒有多給');
    await p.done();
  });
  await run('正常兌換', async () => {
    const p = await open(b); await gift(p); const c0 = await memCoins(p);
    await p.evaluate(() => { window.__SETS = []; }); await redeem(p); await wait(2500);
    const sets = await p.evaluate(P => (window.__SETS || []).filter(x => x === P).length, PA);
    ok(await memCoins(p) - c0 === 999 && sets === 1, `沒換人：拿到 999、存檔寫 1 次（${sets}）`);
    await p.done();
  });
  await run('新 store 配舊 save', async () => {
    const ctx = await b.newContext(), p = await ctx.newPage(); p.on('dialog', d => d.accept());
    await seedPage(p, await fullOpenSave(), { out: OUT });
    await p.route('**/*firebase-firestore*', r => r.fulfill({ contentType: 'application/javascript', body: MOCK }));
    const src = fs.readFileSync(path.join(__dirname, '../../svc/save.js'), 'utf8').replace(/\n\s*\/\*\* 這位學生的進度讀到了沒[^\n]*\n\s*verified: [^\n]*\n/, '\n');
    if (/verified: \(\) =>/.test(src)) throw new Error('測試改不掉 verified');
    await p.route(/\/svc\/save\.js/, r => r.fulfill({ contentType: 'application/javascript', body: src }));
    await p.goto(BASE + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await wait(600);
    await login(p, 5); const before = await p.evaluate(P => JSON.stringify(window.__FS[P]), PA);
    await p.click('#nw-door'); await wait(3500);
    ok(!(await p.isVisible('#nw-root')), '舊 save：不進村');
    ok(/重新整理/.test(await p.evaluate(() => document.body.innerText)), '舊 save：請他重新整理');
    ok(await p.evaluate(P => JSON.stringify(window.__FS[P]), PA) === before, '舊 save：雲端沒被改');
    await ctx.close();
  });
  await b.close();
  console.log(fails ? `FAIL ${fails}` : 'ALL PASS'); process.exit(fails ? 1 : 0);
})();

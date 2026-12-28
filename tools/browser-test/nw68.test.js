/* 背包的「⚡ 一鍵穿最強／↩ 換回剛剛的」：穿上的是哪幾件、只寫雲端一次、角色與戰力跟著換、還原、變灰、連點與按住 Enter、鍵盤、
   兩種畫面下面的按鈕不被推出去。截圖：OUT/nw68-before.png、after、undo、strongest、other、mobile、mobile-after、mobile-other .png */
const { chromium } = require('playwright'); const os = require('os');
const { openGame } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || os.tmpdir(), SHOTS = process.env.TH_SHOTS || OUT;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const APPLY = '#nw-bag [data-best-btn="apply"]', UNDO = '#nw-bag [data-best-btn="undo"]';
const STRONG_BOW = { id: 'fx_strongbow', k: 'frog_bow', c: 'gold', p: 10, t: 2, lv: 40, r: 100, af: [{ k: 'atk_pct', v: 3 }, { k: 'crit', v: 3 }, { k: 'godly', v: 3 }] };

const state = p => p.evaluate(async () => {
  const nw = window.__NWG.nw, { totalPower } = await import('/core/gear/power-view.js'), { curWeapon, weaponBase } = await import('/core/gear/weapons.js');
  return { eq: { ...nw.eq }, pw: totalPower(nw), kind: weaponBase(curWeapon(nw)) };
});
const plan = p => p.evaluate(async () => (await import('/core/gear/best.js')).bestSet(window.__NWG.nw));
const writes = p => p.evaluate(() => (window.__WRITES || []).filter(w => w.path.startsWith('mg_scores/')).length);
const ui = p => p.evaluate(() => {
  const q = s => document.querySelector('#nw-bag ' + s), b = q('[data-best] [data-best-btn]'), u = q('[data-best-btn="undo"]'), box = q('[data-best]'), line = q('[data-best-line]');
  return { btn: b ? b.textContent.trim() : '', act: b ? b.dataset.bestBtn : '', disabled: !!(b && b.disabled), visible: !!(box && box.offsetParent),
    undo: u ? u.textContent.trim() : '', line: line ? line.textContent : '', arrow: q('[data-best-line] [data-pw-arrow]') ? q('[data-best-line] [data-pw-arrow]').dataset.pwArrow : '',
    other: (q('[data-best-other]') || {}).textContent || '', power: +q('[data-bag-power] b').textContent,
    worn: [...document.querySelectorAll('#nw-bag [data-equip].on')].map(e => e.dataset.equip).sort(),
    hero: q('[data-hero] canvas') ? q('[data-hero] canvas').toDataURL() : '', toast: document.getElementById('toast-body').textContent };
});
/* 「改造型／裝備手冊」不捲動就看得到 */
const bottom = p => p.evaluate(() => ({ h: innerHeight, b: Math.round(Math.max(...[...document.querySelectorAll('#nw-bag [data-bag-act="creator"], #nw-bag [data-open-manual]')].map(e => e.getBoundingClientRect().bottom))), top: document.getElementById('nw-bag').scrollTop }));
const inView = async (p, what) => { const r = await bottom(p); ok(r.top === 0 && r.b <= r.h, `${what}：改造型／裝備手冊底部 ${r.b} ≤ ${r.h}`); };
const openBag = async p => { await p.keyboard.press('b'); await p.waitForSelector('#nw-bag [data-best-btn]', { timeout: 8000 }); await p.waitForTimeout(900); };
const closeBag = async p => { await p.click('#nw-bag [data-bag-close]'); await p.waitForTimeout(200); };
const click = async (p, sel) => { await p.click(sel); await p.waitForTimeout(850); };   // 換完 0.7 秒內不收下一下
const sameEq = (a, b) => Object.keys(a).every(k => a[k] === b[k]);
const noHScroll = p => p.evaluate(() => { const s = document.getElementById('nw-bag'); return s.scrollWidth <= s.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; });
const center = async (p, sel) => { const r = await p.locator(sel).boundingBox(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; };

async function desktop(b) {
  const p = await openGame(b, { out: OUT, viewport: { width: 1366, height: 768 } });
  await openBag(p);
  const s0 = await state(p), r = await plan(p), u0 = await ui(p);
  ok(u0.visible && u0.act === 'apply' && u0.btn === '⚡ 一鍵穿最強' && !u0.disabled && !u0.undo, `人物欄有「一鍵穿最強」按鈕：${u0.btn}`);
  ok(r.changes.length > 0 && r.to > s0.pw, `全開存檔不是最強：要換 ${r.changes.length} 件，${s0.pw} → ${r.to}`);
  ok(r.other ? u0.other.includes(r.other.name) : !u0.other, `別種武器提示：${u0.other || '（沒有更強的）'}`);
  await inView(p, '1366 換之前');
  await p.screenshot({ path: `${SHOTS}/nw68-before.png` });
  await p.waitForTimeout(1500); const w0 = await writes(p);
  const at = await center(p, APPLY);
  await p.mouse.dblclick(at.x, at.y); await p.waitForTimeout(100);
  const said = (await ui(p)).toast; await p.waitForTimeout(1600);   // 先讀提示：進村莊時排的任務提示晚幾秒會蓋上來
  const s1 = await state(p), u1 = await ui(p);
  ok(r.changes.every(k => s1.eq[k] === r.eq[k]) && s1.pw === r.to, `滑鼠雙擊＝換上（戰力 ${s1.pw}），不會又換回去`);
  ok(s1.kind === s0.kind, `武器玩法不變（${s0.kind} → ${s1.kind}）`);
  ok((await writes(p)) - w0 === 1, `雲端只寫一次（${(await writes(p)) - w0}）`);
  ok(u1.power === r.to && u1.hero && u1.hero !== u0.hero && sameEq(Object.fromEntries(u1.worn.map(x => [x, x])), Object.fromEntries(Object.values(s1.eq).filter(Boolean).map(x => [x, x]))), '人物欄戰力、角色外觀、格子上的「穿」跟著更新');
  ok(said.includes(`換了 ${r.changes.length} 件，戰力 ${s0.pw} → ${r.to}`), `提示：${said}`);
  ok(u1.act === 'done' && u1.disabled && u1.line === `換好了！戰力 ▲＋${r.to - s0.pw}` && u1.arrow === 'up', `原按鈕變成回饋（不能按）：${u1.line}`);
  const un = await center(p, UNDO);
  ok(u1.undo === '↩ 換回剛剛的' && Math.abs(un.y - at.y) > 100, `「換回剛剛的」在別的位置（差 ${Math.round(un.y - at.y)}px）`);
  await inView(p, '1366 換之後');
  await p.screenshot({ path: `${SHOTS}/nw68-after.png` });
  /* 點一下剛穿上的那件（只是看看）：沒換到東西，「換回」要留著 */
  await click(p, `#nw-bag [data-equip="${s1.eq.armor}"]`);
  ok((await ui(p)).undo && sameEq(s1.eq, (await state(p)).eq), '點已經穿著的那件，「換回剛剛的」還在');
  await click(p, '#nw-bag [data-bag-tab="mats"]'); const um = await ui(p); ok(!um.visible && !(await p.isVisible(UNDO)), '別的分頁不顯示按鈕');
  await click(p, '#nw-bag [data-bag-tab="equip"]'); ok((await ui(p)).undo, '切回裝備背包，「換回剛剛的」還在');
  await p.mouse.dblclick(un.x, un.y); await p.waitForTimeout(850);
  const s2 = await state(p), u2 = await ui(p);
  ok(sameEq(s0.eq, s2.eq) && s2.pw === s0.pw, '雙擊「換回」：一次換回原本五格，不會又穿上');
  ok(u2.act === 'apply' && !u2.disabled && !u2.undo && u2.arrow === 'down', `換回後按鈕回來，綠色▼：${u2.line}`);
  await inView(p, '1366 換回之後');
  await p.screenshot({ path: `${SHOTS}/nw68-undo.png` });
  /* 鍵盤：按住 Enter（自動重複）只算一次 */
  await p.focus(APPLY);
  await p.keyboard.down('Enter'); for (let i = 0; i < 12; i++) { await p.waitForTimeout(100); await p.keyboard.down('Enter'); } await p.keyboard.up('Enter'); await p.waitForTimeout(850);
  const focus = () => p.evaluate(() => document.activeElement && document.activeElement.dataset.bestBtn);
  ok((await state(p)).pw === r.to && (await focus()) === 'undo', '按住 Enter 1.2 秒：換上一次就停住，焦點在「換回」');
  await p.keyboard.press('Space'); await p.waitForTimeout(850);
  ok(sameEq(s0.eq, (await state(p)).eq) && (await focus()) === 'apply', '鍵盤空白鍵可以換回，焦點回到一鍵按鈕');
  /* 離開背包：換回消失；已經最強＝灰 */
  await click(p, APPLY); await closeBag(p); await openBag(p);
  const u3 = await ui(p);
  ok(u3.act === 'apply' && u3.disabled && u3.btn === '已經是最強的了' && !u3.line && !u3.undo, `關掉再開：沒有換回、按鈕變灰（${u3.btn}）`);
  await p.screenshot({ path: `${SHOTS}/nw68-strongest.png` });
  await click(p, `#nw-bag [data-equip="${s0.eq.helm}"]`);
  ok((await ui(p)).act === 'apply' && !(await ui(p)).disabled, '自己換一件後，按鈕又亮了');
  await click(p, APPLY); await click(p, `#nw-bag [data-equip="${s0.eq.helm}"]`);
  ok((await ui(p)).act === 'apply' && !(await ui(p)).undo, '按完又自己挑一件：「換回剛剛的」收起來');
  /* 還原時原裝備不見了：那一格保留現在的 */
  await closeBag(p);
  await p.evaluate(eq => { Object.assign(window.__NWG.nw.eq, eq); }, s0.eq);
  await openBag(p); await click(p, APPLY);
  const gone = r.changes[0];
  await p.evaluate(id => { const n = window.__NWG.nw; n.gear = n.gear.filter(g => g.id !== id); }, s0.eq[gone]);
  await click(p, UNDO);
  const s4 = await state(p);
  ok(s4.eq[gone] === r.eq[gone] && r.changes.slice(1).every(k => s4.eq[k] === s0.eq[k]), `原本的${gone}不見了：那格保留現在的，其他換回`);
  /* 別種武器更強：只提示、不自動換；點它穿上就真的換成那種玩法 */
  await closeBag(p);
  await p.evaluate(it => window.__NWG.nw.gear.push(it), STRONG_BOW);
  await openBag(p);
  const r2 = await plan(p), u5 = await ui(p);
  ok(r2.other && r2.other.id === 'fx_strongbow' && !r2.changes.includes('weapon') && u5.other.includes('你還有更強的潮汐弓') && u5.other.includes('想換玩法可以點它穿上'), `別種武器更強：${u5.other}`);
  await inView(p, '1366 有提示');
  await p.screenshot({ path: `${SHOTS}/nw68-other.png` });
  await click(p, '#nw-bag [data-equip="fx_strongbow"]');
  ok((await state(p)).kind === 'bow', '點它就穿上（換成弓的玩法）');
  ok(await noHScroll(p), '1366 寬沒有橫向捲動');
  ok(!p.errs.length, `桌機無 error ${p.errs.join(' | ')}`);
  /* 慢電腦：CPU 放慢 4 倍，量「按一下到處理完」，對照原本點格子穿一件 */
  await closeBag(p); await p.evaluate(eq => { Object.assign(window.__NWG.nw.eq, eq); }, s0.eq); await openBag(p);
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); await p.waitForTimeout(3000);
  const t = await p.evaluate(async () => {
    const time = f => { const a = performance.now(); f(); return Math.round(performance.now() - a); }, wait = ms => new Promise(r => setTimeout(r, ms));
    const q = s => document.querySelector('#nw-bag ' + s), press = [], wear = [];
    for (let i = 0; i < 3; i++) { press.push(time(() => q('[data-best-btn="apply"]').click())); await wait(900); wear.push(time(() => q('[data-equip]:not(.on)').click())); await wait(2500); }
    const { bestSet } = await import('/core/gear/best.js');
    return { n: window.__NWG.nw.gear.length, press, wear, calc: [1, 2, 3].map(() => time(() => bestSet(window.__NWG.nw))) };
  });
  console.log(`INFO CPU 放慢 4 倍、${t.n} 件：按一鍵 ${t.press.join('/')}ms；原本點格子穿一件 ${t.wear.join('/')}ms；算一次最強 ${t.calc.join('/')}ms`);
  await p.close();
}
/* 背包開著時從信箱領到更強的裝備：格子、按鈕要跟著更新，「換好了」要收起來 */
async function mail(b) {
  const now = Date.now(), seed = { 'mg_mail/fx_gear': { aud: ['all'], title: '送你一件衣服', body: '', items: [{ type: 'gear', key: 'frog_vest', c: 'gold', p: 10, lv: 10 }], from: '老師', sendAt: now - 1000, expireAt: 0, t: now, src: 'manual' } };
  const p = await openGame(b, { out: OUT, viewport: { width: 1366, height: 768 }, seed });
  /* 全開存檔超過上限，信會領不進來：先留 50 件（穿著的一定留）；拿掉金色，信裡那件金色才會比身上的強 */
  await p.evaluate(() => { const n = window.__NWG.nw, on = new Set(Object.values(n.eq)); n.gear = [...n.gear.filter(g => on.has(g.id)), ...n.gear.filter(g => !on.has(g.id) && g.c !== 'gray' && g.c !== 'gold')].slice(0, 50); });
  await openBag(p); await click(p, APPLY);
  ok((await ui(p)).act === 'done', '領信前：按鈕寫「換好了！」');
  await click(p, '#nw-bag [data-bag-tab="mats"]');
  const claim = async () => { await click(p, '#nw-bag [data-bag-tab="mail"]'); await p.click('#nw-mail [data-claim="fx_gear"]'); await p.waitForTimeout(1200); while (await p.locator('#nw-gift [data-ok]').count()) await click(p, '#nw-gift [data-ok]'); await click(p, '#nw-mail [data-close]'); };
  const count = () => p.evaluate(() => window.__NWG.nw.gear.length);
  const n0 = await count(); await claim();
  ok((await count()) === n0 + 1, '信箱領到一件裝備');
  ok((await p.getAttribute('#nw-bag [data-bag-tab="mats"]', 'aria-pressed')) === 'true', '領完信還停在原本的分頁');
  await click(p, '#nw-bag [data-bag-tab="equip"]');
  const u = await ui(p), id = await p.evaluate(() => window.__NWG.nw.gear.at(-1).id);
  ok(u.act === 'apply' && !u.disabled && !!(await p.$(`#nw-bag [data-equip="${id}"]`)), `格子裡看得到新裝備，按鈕回到「一鍵穿最強」：${u.btn}`);
  await click(p, APPLY);
  ok((await state(p)).eq.armor === id && (await ui(p)).act === 'done', '再按一次就穿上新的');
  ok(!p.errs.length, `信箱流程無 error ${p.errs.join(' | ')}`);
  await p.close();
}
async function mobile(b) {
  const p = await openGame(b, { out: OUT, viewport: { width: 360, height: 740 } });
  await openBag(p);
  const s0 = await state(p), r = await plan(p);
  const fit = () => p.evaluate(() => [...document.querySelectorAll('#nw-bag [data-best-btn]')].every(e => { const q = e.getBoundingClientRect(); return q.left >= 0 && q.right <= innerWidth + 1 && q.height >= 36 && q.bottom <= innerHeight; }));
  ok(await fit() && await noHScroll(p), '360 寬：按鈕在畫面內、沒有橫向捲動');
  await inView(p, '360 換之前');
  await p.screenshot({ path: `${SHOTS}/nw68-mobile.png` });
  /* 真的觸控：同一點間隔 150ms 點兩下 */
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 1 });
  const at = await center(p, APPLY);
  const tap = async () => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [at] }); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  await tap(); await p.waitForTimeout(150); await tap(); await p.waitForTimeout(900);
  const s1 = await state(p);
  ok(s1.pw === r.to && s1.pw > s0.pw && (await ui(p)).undo, `觸控間隔 150ms 點兩下＝換上（${s0.pw} → ${s1.pw}）`);
  ok(await fit() && await noHScroll(p), '360 寬：穿上後兩顆按鈕都在畫面內');
  await inView(p, '360 換之後');
  await p.screenshot({ path: `${SHOTS}/nw68-mobile-after.png` });
  await closeBag(p);
  await p.evaluate(it => window.__NWG.nw.gear.push(it), STRONG_BOW);
  await openBag(p);
  ok((await ui(p)).other.includes('想換玩法'), '360 寬：有提示');
  await inView(p, '360 有提示');
  await p.screenshot({ path: `${SHOTS}/nw68-mobile-other.png` });
  ok(!p.errs.length, `手機無 error ${p.errs.join(' | ')}`);
  await p.close();
}
(async () => {
  const b = await chromium.launch();
  try { await desktop(b); await mail(b); await mobile(b); } catch (e) { ok(false, e.stack.split('\n').slice(0, 3).join(' | ')); }
  await b.close();
  console.log(`FAIL ${fails}`); process.exit(fails ? 1 : 0);
})();

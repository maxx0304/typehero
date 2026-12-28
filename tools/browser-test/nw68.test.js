/* 背包的「⚡ 一鍵穿最強／↩ 換回剛剛的」：穿上的是哪幾件、只寫雲端一次、角色與戰力跟著換、還原、變灰、鍵盤、手機寬度。
   截圖：OUT/nw68-before.png、nw68-after.png、nw68-undo.png、nw68-strongest.png、nw68-other.png、nw68-mobile.png、nw68-mobile-after.png */
const { chromium } = require('playwright'); const os = require('os');
const { openGame } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || os.tmpdir(), SHOTS = process.env.TH_SHOTS || OUT;
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const state = p => p.evaluate(async () => {
  const nw = window.__NWG.nw, { totalPower } = await import('/core/gear/power-view.js'), { curWeapon, weaponBase } = await import('/core/gear/weapons.js');
  return { eq: { ...nw.eq }, pw: totalPower(nw), kind: weaponBase(curWeapon(nw)) };
});
const plan = p => p.evaluate(async () => (await import('/core/gear/best.js')).bestSet(window.__NWG.nw));
const writes = p => p.evaluate(() => (window.__WRITES || []).filter(w => w.path.startsWith('mg_scores/')).length);
const ui = p => p.evaluate(() => {
  const q = s => document.querySelector('#nw-bag ' + s), b = q('[data-best-btn]'), box = q('[data-best]');
  return { btn: b ? b.textContent.trim() : '', act: b ? b.dataset.bestBtn : '', disabled: !!(b && b.disabled), visible: !!(box && box.offsetParent),
    line: (q('[data-best-line]') || {}).textContent || '', arrow: q('[data-best-line] [data-pw-arrow]') ? q('[data-best-line] [data-pw-arrow]').dataset.pwArrow : '',
    other: (q('[data-best-other]') || {}).textContent || '', power: +q('[data-bag-power] b').textContent,
    worn: [...document.querySelectorAll('#nw-bag [data-equip].on')].map(e => e.dataset.equip).sort(),
    hero: q('[data-hero] canvas') ? q('[data-hero] canvas').toDataURL() : '', toast: document.getElementById('toast-body').textContent };
});
const openBag = async p => { await p.keyboard.press('b'); await p.waitForSelector('#nw-bag [data-best-btn]', { timeout: 8000 }); await p.waitForTimeout(500); };
const closeBag = async p => { await p.click('#nw-bag [data-bag-close]'); await p.waitForTimeout(200); };
const click = async (p, sel = '#nw-bag [data-best-btn]') => { await p.click(sel); await p.waitForTimeout(400); };
const sameEq = (a, b) => Object.keys(a).every(k => a[k] === b[k]);
const noHScroll = p => p.evaluate(() => { const s = document.getElementById('nw-bag'); return s.scrollWidth <= s.clientWidth + 1 && document.documentElement.scrollWidth <= innerWidth + 1; });

async function desktop(b) {
  const p = await openGame(b, { out: OUT, viewport: { width: 1366, height: 768 } });
  await openBag(p);
  const s0 = await state(p), r = await plan(p), u0 = await ui(p);
  ok(u0.visible && u0.act === 'apply' && u0.btn === '⚡ 一鍵穿最強' && !u0.disabled, `人物欄有「一鍵穿最強」按鈕：${u0.btn}`);
  ok(r.changes.length > 0 && r.to > s0.pw, `全開存檔不是最強：要換 ${r.changes.length} 件，${s0.pw} → ${r.to}`);
  ok(r.other ? u0.other.includes(r.other.name) && u0.other.includes('想換玩法可以點它穿上') : !u0.other, `別種武器提示：${u0.other || '（沒有更強的）'}`);
  await p.screenshot({ path: `${SHOTS}/nw68-before.png` });
  await p.waitForTimeout(1500); const w0 = await writes(p);
  await p.click('#nw-bag [data-best-btn]'); await p.waitForTimeout(100);
  const said = (await ui(p)).toast; await p.waitForTimeout(1600);   // 先讀提示：進村莊時排的任務提示晚幾秒會蓋上來
  const s1 = await state(p), u1 = await ui(p);
  ok(r.changes.every(k => s1.eq[k] === r.eq[k]) && s1.pw === r.to, `照算出來的穿上，戰力 ${s1.pw}`);
  ok(s1.kind === s0.kind, `武器玩法不變（${s0.kind} → ${s1.kind}）`);
  ok((await writes(p)) - w0 === 1, `雲端只寫一次（${(await writes(p)) - w0}）`);
  ok(u1.power === r.to && u1.hero && u1.hero !== u0.hero && sameEq(Object.fromEntries(u1.worn.map(x => [x, x])), Object.fromEntries(Object.values(s1.eq).filter(Boolean).map(x => [x, x]))), '人物欄戰力、角色外觀、格子上的「穿」跟著更新');
  ok(said.includes(`換了 ${r.changes.length} 件，戰力 ${s0.pw} → ${r.to}`), `提示：${said}`);
  ok(u1.act === 'undo' && u1.btn === '↩ 換回剛剛的' && u1.arrow === 'up', `同一位置變成「換回剛剛的」，紅色▲：${u1.line}`);
  await p.screenshot({ path: `${SHOTS}/nw68-after.png` });
  /* 點一下剛穿上的那件（只是看看）：沒換到東西，「換回」要留著 */
  await click(p, `#nw-bag [data-equip="${s1.eq.armor}"]`);
  ok((await ui(p)).act === 'undo' && sameEq(s1.eq, (await state(p)).eq), '點已經穿著的那件，「換回剛剛的」還在');
  /* 切分頁只在裝備背包顯示；切回來「換回」還在 */
  await click(p, '#nw-bag [data-bag-tab="mats"]'); ok(!(await ui(p)).visible, '別的分頁不顯示按鈕');
  await click(p, '#nw-bag [data-bag-tab="equip"]'); ok((await ui(p)).act === 'undo', '切回裝備背包，「換回剛剛的」還在');
  await click(p);
  const s2 = await state(p), u2 = await ui(p);
  ok(sameEq(s0.eq, s2.eq) && s2.pw === s0.pw, '一次換回原本五格');
  ok(u2.act === 'apply' && !u2.disabled && u2.arrow === 'down', `換回後按鈕回來，綠色▼：${u2.line}`);
  await p.screenshot({ path: `${SHOTS}/nw68-undo.png` });
  /* 鍵盤 */
  await p.focus('#nw-bag [data-best-btn]'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  const focus = () => p.evaluate(() => document.activeElement && document.activeElement.dataset.bestBtn);
  ok((await state(p)).pw === r.to && (await focus()) === 'undo', '鍵盤 Enter 可以穿上，焦點停在換回按鈕');
  await p.keyboard.press('Space'); await p.waitForTimeout(400);
  ok(sameEq(s0.eq, (await state(p)).eq) && (await focus()) === 'apply', '鍵盤空白鍵可以換回');
  /* 離開背包：換回消失；已經最強＝灰 */
  await click(p); await closeBag(p); await openBag(p);
  const u3 = await ui(p);
  ok(u3.act === 'apply' && u3.disabled && u3.btn === '已經是最強的了' && !u3.line, `關掉再開：沒有換回、按鈕變灰（${u3.btn}）`);
  await p.screenshot({ path: `${SHOTS}/nw68-strongest.png` });
  /* 自己挑別件：「剛剛的」清掉 */
  await click(p, `#nw-bag [data-equip="${s0.eq.helm}"]`);
  ok((await ui(p)).act === 'apply' && !(await ui(p)).disabled, '自己換一件後，按鈕又亮了');
  await click(p); await click(p, `#nw-bag [data-equip="${s0.eq.helm}"]`);
  ok((await ui(p)).act === 'apply', '按完又自己挑一件：「換回剛剛的」收起來');
  /* 還原時原裝備不見了：那一格保留現在的 */
  await closeBag(p);
  await p.evaluate(eq => { Object.assign(window.__NWG.nw.eq, eq); }, s0.eq);
  await openBag(p); await click(p);
  const gone = r.changes[0];
  await p.evaluate(id => { const n = window.__NWG.nw; n.gear = n.gear.filter(g => g.id !== id); }, s0.eq[gone]);
  await click(p);
  const s4 = await state(p);
  ok(s4.eq[gone] === r.eq[gone] && r.changes.slice(1).every(k => s4.eq[k] === s0.eq[k]), `原本的${gone}不見了：那格保留現在的，其他換回`);
  /* 別種武器更強：只提示、不自動換；點它穿上就真的換成那種玩法 */
  await closeBag(p);
  await p.evaluate(() => window.__NWG.nw.gear.push({ id: 'fx_strongbow', k: 'frog_bow', c: 'gold', p: 10, t: 2, lv: 40, r: 100, af: [{ k: 'atk_pct', v: 3 }, { k: 'crit', v: 3 }, { k: 'godly', v: 3 }] }));
  await openBag(p);
  const r2 = await plan(p), u5 = await ui(p);
  ok(r2.other && r2.other.id === 'fx_strongbow' && !r2.changes.includes('weapon') && u5.other.includes('你還有更強的潮汐弓') && u5.other.includes('想換玩法可以點它穿上'), `別種武器更強：${u5.other}`);
  await p.screenshot({ path: `${SHOTS}/nw68-other.png` });
  await click(p, '#nw-bag [data-equip="fx_strongbow"]');
  ok((await state(p)).kind === 'bow', '點它就穿上（換成弓的玩法）');
  ok(await noHScroll(p), '1366 寬沒有橫向捲動');
  ok(!p.errs.length, `桌機無 error ${p.errs.join(' | ')}`);
  /* 慢電腦：CPU 放慢 4 倍量一次 */
  const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const ms = await p.evaluate(async () => { const { bestSet } = await import('/core/gear/best.js'); const t = []; for (let i = 0; i < 7; i++) { const a = performance.now(); bestSet(window.__NWG.nw); t.push(performance.now() - a); } return { n: window.__NWG.nw.gear.length, ms: t.sort((x, y) => x - y)[3] }; });
  console.log(`INFO CPU 放慢 4 倍：${ms.n} 件算一次 ${ms.ms.toFixed(0)}ms`);
  await p.close();
}
async function mobile(b) {
  const p = await openGame(b, { out: OUT, viewport: { width: 360, height: 740 } });
  await openBag(p);
  const fit = () => p.evaluate(() => { const r = document.querySelector('#nw-bag [data-best-btn]').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1 && r.height >= 36; });
  ok(await fit() && await noHScroll(p), '360 寬：按鈕在畫面內、沒有橫向捲動');
  await p.locator('#nw-bag [data-best-btn]').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${SHOTS}/nw68-mobile.png` });
  await click(p);
  ok((await ui(p)).act === 'undo' && await noHScroll(p), '360 寬：穿上後沒有橫向捲動');
  await p.locator('#nw-bag [data-best-btn]').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${SHOTS}/nw68-mobile-after.png` });
  ok(!p.errs.length, `手機無 error ${p.errs.join(' | ')}`);
  await p.close();
}
(async () => {
  const b = await chromium.launch();
  try { await desktop(b); await mobile(b); } catch (e) { ok(false, e.stack.split('\n').slice(0, 3).join(' | ')); }
  await b.close();
  console.log(`FAIL ${fails}`); process.exit(fails ? 1 : 0);
})();

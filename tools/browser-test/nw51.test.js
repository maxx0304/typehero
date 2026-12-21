/* 強化開放到 +10＋保護石（docs/SPEC-ENHANCE-10.md）＋ +N 數字三階顏色與特效。
   旗標 ENH.on（預設開；window.__NW_ENH__ = false 強制關）關：畫面最高 +5、舊存檔的 +7 還在；開：成功機會條、保護石開關、一天上限。
   截圖放 OUT：enh-tiers*.png（+4／+5／+7／+10 並排）。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';
const SHOT = n => path.join(OUT, `nw12-${n}.png`);
const BASE_NW = () => ({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, coins: 200,
  mats: { coo_feather: 6, shroom_cap: 3, frog_slime: 2, coo_down: 4, frog_skin: 3, wolf_fang: 3, wolf_fur: 4 },
  bp: ['bp_coo_hat', 'bp_flame_dagger', 'bp_dagger'], zone: { grass: 3 }, dex: { coo: 1, frog: 1, shroom: 1 },
  tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3', '1-4'] }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 });

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: o.vw || 1200, height: o.vh || 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign(BASE_NW(), o.nw || {}) }, ...(o.seed || {}) };
  await p.addInitScript(a => {
    window.__FS = a.s; window.__NW_ELITE__ = false; window.__NW_ENH__ = !!a.enh;   /* 3.18.30 起預設開：「旗標關」要明確傳 false */ if (a.rnd != null) Math.random = () => a.rnd; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = !a.intro;
    if (a.stages) window.__NW_STAGES__ = a.stages;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
  }, { s: seed, hash, stages: o.stages === undefined ? ['1', '2b'] : o.stages, intro: !!o.intro, enh: !!o.enh, rnd: o.rnd == null ? null : o.rnd });
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(500);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  p.errs = errs;
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(500);
  await dismissGifts(p);
  return p;
}
const nwOf = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw)));
const dismissGifts = async p => { for (let i = 0; i < 12; i++) { if (!(await p.$('#nw-gift'))) break; await p.evaluate(() => { const g = [...document.querySelectorAll('#nw-gift [data-ok]')].pop(); if (g) g.click(); }); await p.waitForTimeout(250); } };
const enterForge = async p => { await p.evaluate(() => window.__NWV.teleport('forge')); await p.waitForTimeout(250); await p.click('[data-bld="forge"]'); await p.waitForTimeout(500); await dismissGifts(p); await p.waitForTimeout(300); };
const noErr = (p, m = '沒有 JS 錯誤') => ok(p.errs.length === 0, m + ' ' + p.errs.join(' | '));
const heroSig = (p, sel) => p.evaluate(s => { const c = document.querySelector(s + ' canvas'); return c ? c.toDataURL().length + ':' + c.toDataURL().slice(-60) : ''; }, sel);


(async () => {
  const gear = [
    { id: 'g0', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 }, { id: 'a', k: 'cloth_hat', c: 'gray', p: 4, t: 1 }, { id: 'b', k: 'cloth_vest', c: 'gray', p: 5, t: 2 },
    { id: 'c', k: 'cloth_gloves', c: 'gray', p: 7, t: 3 }, { id: 'd', k: 'cloth_shoes', c: 'gray', p: 10, t: 4 }];
  const mk = (extra = {}) => Object.assign({ gearV: 1, gear, eq: { weapon: 'g0', helm: 'a', armor: 'b', gloves: 'c', boots: 'd' }, bp: ['bp_cloth_hat', 'bp_cloth_vest', 'bp_cloth_gloves', 'bp_cloth_shoes'], coins: 5000, mats: { coo_down: 30, frog_skin: 10 }, forge: { made: 0, ups: 0, top: 10, gift: 0 }, intro: { hub: 1, notice: 1, forge: 1 } }, extra);
  const b = await chromium.launch();
  /* ── 旗標關：與 batch-4 一致，舊存檔的 +7／+10 容得下 ── */
  let p = await open(b, { nw: mk() });
  let nw = await nwOf(p);
  ok(nw.gear.length === 5 && nw.gear.find(g => g.id === 'd').p === 10, '旗標關：舊存檔 +10 重整後還在（沒被 cleanGear 刪掉）');
  await enterForge(p); await p.click('#nw-forge [data-tab="up"]'); await p.waitForTimeout(250);
  const tiers = await p.evaluate(() => [...document.querySelectorAll('#nw-forge [data-up-item] .fg-up .pl')].map(e => { const t = e.closest('[data-up-item]').dataset.upItem; const s = e; const cs = s && getComputedStyle(s); return [t, s ? s.className : '', cs ? cs.color : '', cs ? cs.animationName : '', cs ? cs.animationDuration : '']; }));
  const by = Object.fromEntries(tiers.map(x => [x[0], x]));
  ok(/pl-t0/.test(by.a[1]) && by.a[3] === 'none', '+4：一般、沒有動畫 ' + by.a);
  ok(/pl-t1/.test(by.b[1]) && /pl-t2/.test(by.c[1]) && /pl-t3/.test(by.d[1]), '+5／+7／+10 的 class 是 t1／t2／t3 ' + [by.b[1], by.c[1], by.d[1]]);
  ok(new Set([by.a[2], by.b[2], by.c[2], by.d[2]]).size === 4, '四階顏色都不一樣 ' + [by.a[2], by.b[2], by.c[2], by.d[2]]);
  ok(by.b[3] === 'plGlow' && by.c[3] === 'plGlow' && by.d[3] === 'plGlow', '三階用同一套動畫 plGlow');
  ok(parseFloat(by.b[4]) > parseFloat(by.c[4]) && parseFloat(by.c[4]) > parseFloat(by.d[4]), '越高階越快 ' + [by.b[4], by.c[4], by.d[4]]);
  await p.click('[data-up-item="b"]'); await p.waitForTimeout(200);
  let txt = await p.evaluate(() => document.querySelector('#nw-forge [data-right]').innerText);
  ok(/已經強化到最高了！\+6 以上要等之後開放/.test(txt) && !(await p.$('#nw-forge [data-rate]')), '旗標關：+5 寫「+6 以上要等之後開放」、沒有成功機會條');
  await p.click('[data-up-item="a"]'); await p.waitForTimeout(200);
  ok(/強化一定會成功/.test(await p.evaluate(() => document.querySelector('#nw-forge [data-right]').innerText)), '旗標關：+4→+5 還是「強化一定會成功」');
  /* 並排截圖：背包格子＋大字展示（深底、淡底各一排），每階 3 張關鍵幀 */
  await p.evaluate(() => {
    const d = document.createElement('div'); d.id = 'enh-show'; d.style.cssText = 'position:fixed;left:0;top:0;right:0;z-index:99999;padding:20px;display:grid;gap:14px;font-size:64px;font-weight:900;font-family:sans-serif';
    const row = (bg, fg) => `<div style="display:flex;gap:56px;align-items:center;justify-content:center;padding:18px;background:${bg};color:${fg}">${[4, 5, 7, 10].map(n => `<div style="text-align:center">${'<span class="pl pl-t' + ({ 4: 0, 5: 1, 7: 2, 10: 3 })[n] + '">+' + n + '</span>'}<div style="font-size:16px;font-weight:700">${{ 4: '+1～+4 一般', 5: '+5～+6', 7: '+7～+9', 10: '+10' }[n]}</div></div>`).join('')}</div>`;
    d.innerHTML = row('#1b1738', '#f0eee8') + row('#FBF1DE', '#1e293b'); document.body.appendChild(d);
  });
  for (const [i, frac] of [[1, 0], [2, .25], [3, .5]]) {
    await p.evaluate(f => document.querySelectorAll('#enh-show .pl').forEach(e => { const dur = parseFloat(getComputedStyle(e).animationDuration) || 0; e.style.animationPlayState = 'paused'; e.style.animationDelay = (-dur * f) + 's'; }), frac);
    await p.waitForTimeout(120); await p.screenshot({ path: `${OUT}/enh-tiers-frame${i}.png`, clip: { x: 0, y: 0, width: 1200, height: 330 } });
  }
  await p.screenshot({ path: `${OUT}/enh-tiers.png`, clip: { x: 0, y: 0, width: 1200, height: 330 } });
  await p.evaluate(() => document.getElementById('enh-show').remove());
  await p.screenshot({ path: `${OUT}/enh-forge-off.png` });
  /* 人物卡、背包也一致套用 */
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  const card = await p.evaluate(() => [...document.querySelectorAll('.bp-up .pl')].map(e => e.className));
  noErr(p, '旗標關沒有 JS 錯誤'); await p.close();

  /* ── 旗標開、擲骰失敗（Math.random＝.99）：+5→+6 80% 失敗＝不變 ── */
  p = await open(b, { nw: mk(), enh: true, rnd: .99 });
  await enterForge(p); await p.click('#nw-forge [data-tab="up"]'); await p.waitForTimeout(250);
  await p.click('[data-up-item="b"]'); await p.waitForTimeout(200);
  txt = await p.evaluate(() => document.querySelector('#nw-forge [data-right]').innerText);
  ok(/成功機會 80%/.test(txt) && !!(await p.$('#nw-forge [data-rate] .px-bar')), '旗標開：+5→+6 寫「成功機會 80%」＋條');
  const c0 = (await nwOf(p)).coins;
  await p.evaluate(() => { window.__seen = ''; new MutationObserver(ms => { for (const m of ms) m.addedNodes.forEach(n => { window.__seen += ' ' + (n.textContent || ''); }); }).observe(document.body, { childList: true, subtree: true }); });   // toast 只停 2.8 秒、可能被別的提示蓋過：收按完之後出現過的文字
  await p.click('[data-do-up]'); await p.waitForTimeout(500);
  nw = await nwOf(p);
  ok(nw.gear.find(g => g.id === 'b').p === 5 && nw.forge.fails === 1 && nw.forge.tries === 1 && nw.coins === c0 - 110, '失敗：還是 +5、fails+1、字元照扣、ups 不變 ' + JSON.stringify(nw.forge));
  ok(/還是 \+5/.test(await p.evaluate(() => window.__seen)), 'toast：這次沒成功，還是 +5');
  /* +7（c）→+8：失敗後 rnd .99 ≥ .5 → 不變；保護石開關出現在 drop>0 的級 */
  await p.click('[data-up-item="c"]'); await p.waitForTimeout(200);
  ok(!!(await p.$('#nw-forge [data-stone-toggle]')) && /今天還能挑戰 3 次/.test(await p.evaluate(() => document.querySelector('#nw-forge [data-right]').innerText)), '+7→+8：有保護石開關、「今天還能挑戰 3 次」');
  await p.screenshot({ path: `${OUT}/enh-forge-on.png` });
  noErr(p, '旗標開沒有 JS 錯誤'); await p.close();
  await b.close();
  console.log(fails ? 'FAIL ' + fails : 'FAIL 0'); process.exit(fails ? 1 : 0);
})();

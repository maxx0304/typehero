/* 3.18.30 強化 +10 正式開放探針：「不覆寫旗標」，直接用預設（ENH.on＝true）。
   綠色 +5→+6 花 220 字元（新曲線 110／115／150／210／300 × 綠 2）、成功與失敗、+8 以上失敗降級、保護石碎掉擋住、一天高段 3 次用完。
   亂數：每次按鈕前才把 Math.random 換成指定序列（先擲成功、再擲掉級），按完還原，不影響別的隨機。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';
const BASE_NW = () => ({ v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, coins: 200,
  mats: { coo_feather: 6 }, bp: ['bp_coo_hat'], zone: { grass: 3 }, dex: { coo: 1, frog: 1, shroom: 1 },
  tm: { m_dodge: 1, m_defend: 1, m_attack: 1 }, quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3', '1-4'] }, intro: { hub: 1, notice: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1 });

async function open(browser, o = {}) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true,
    nw: Object.assign(BASE_NW(), o.nw || {}) } };
  /* 注意：這裡完全不碰 window.__NW_ENH__ */
  await p.addInitScript(a => {
    window.__FS = a.s; window.__NW_ELITE__ = false; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.__NW_STAGES__ = ['1', '2b'];
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
  }, { s: seed, hash });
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
const enterForge = async p => { await p.evaluate(() => window.__NWV.teleport('forge')); await p.waitForTimeout(250); await p.click('[data-bld="forge"]'); await p.waitForTimeout(500); await dismissGifts(p); await p.waitForTimeout(300); await p.click('#nw-forge [data-tab="up"]'); await p.waitForTimeout(250); };
const right = async (p, id) => { await p.click(`[data-up-item="${id}"]`); await p.waitForTimeout(200); return p.evaluate(() => document.querySelector('#nw-forge [data-right]').innerText); };
/** 按「強化」：按下前才把 Math.random 換成序列，按完還原 */
const press = async (p, seq) => {
  /* 只有 doUpgradeX 自己擲的亂數才換成序列（看呼叫堆疊）；別處（動畫、特效）照舊用真的 Math.random，才不會被搶走 */
  await p.evaluate(s => { window.__mr = Math.random; let i = 0; Math.random = function () { if (/doUpgradeX/.test(new Error().stack || '')) return i < s.length ? s[i++] : s[s.length - 1]; return window.__mr(); }; }, seq);   // 只給 1 個值＝每次都回它（避免別處先吃掉亂數）
  /* toast 只停 2.8 秒、可能被別的提示蓋過：按之前先架 MutationObserver，把按完之後出現過的文字全收起來 */
  await p.evaluate(() => { window.__seen = ''; if (window.__mo) window.__mo.disconnect(); window.__mo = new MutationObserver(ms => { for (const m of ms) { m.addedNodes.forEach(n => { window.__seen += ' ' + (n.textContent || ''); }); if (m.type === 'characterData') window.__seen += ' ' + m.target.data; } }); window.__mo.observe(document.body, { childList: true, subtree: true, characterData: true }); });
  await p.click('[data-do-up]'); await p.waitForTimeout(500);
  await p.evaluate(() => { Math.random = window.__mr; });
};
const toast = async p => { await p.waitForTimeout(100); return p.evaluate(() => document.body.innerText); };
const sees = (p, src) => p.evaluate(x => new RegExp(x).test(window.__seen || ''), src);

(async () => {
  const gear = [
    { id: 'g0', k: 'w_dagger', c: 'gray', p: 0, t: 0, s: 1 },
    { id: 'v', k: 'cloth_vest', c: 'green', p: 5, t: 2 }, { id: 'w', k: 'cloth_hat', c: 'green', p: 7, t: 1 }, { id: 'x', k: 'cloth_gloves', c: 'green', p: 8, t: 3 }];
  const nwSeed = { gearV: 1, gear, eq: { weapon: 'g0' }, bp: ['bp_cloth_hat', 'bp_cloth_vest', 'bp_cloth_gloves'], coins: 5000, mats: { coo_down: 40, frog_skin: 20 }, items: { protectStone: 3 },
    forge: { made: 0, ups: 0, top: 8, gift: 0 }, intro: { hub: 1, notice: 1, forge: 1 } };
  const b = await chromium.launch();
  const p = await open(b, { nw: nwSeed });
  ok(await p.evaluate(() => window.__NW_ENH__ === undefined), '沒有覆寫旗標（window.__NW_ENH__ 未設）');
  await enterForge(p);

  /* ── +5→+6：綠 220 字元、80% ── */
  let txt = await right(p, 'v');
  ok(/成功機會 80%/.test(txt) && !!(await p.$('#nw-forge [data-rate] .px-bar')), '預設就看得到 +5→+6「成功機會 80%」＋條（旗標預設開）');
  ok(/220/.test(txt), '畫面寫的費用含 220 字元 ' + txt.replace(/\s+/g, ' ').slice(0, 160));
  let nw = await nwOf(p); let c0 = nw.coins; const m0 = Object.values(nw.mats).reduce((a, b) => a + b, 0);
  await press(p, [.99]);
  nw = await nwOf(p);
  ok(nw.coins === c0 - 220 && nw.gear.find(g => g.id === 'v').p === 5 && nw.forge.fails === 1 && nw.forge.tries === 1 && !nw.forge.ups, '失敗：扣 220、仍 +5、fails=1、ups 不變 ' + JSON.stringify(nw.forge));
  ok(Object.values(nw.mats).reduce((a, b) => a + b, 0) === m0 - 2, '失敗：材料照扣 2 個（3.18.30 放寬，原 3 個）');
  ok(await sees(p, '還是 \\+5'), 'UI：這次沒成功，還是 +5');
  c0 = nw.coins; await right(p, 'v'); await press(p, [.1]);
  nw = await nwOf(p);
  const gain = nw.coins - (c0 - 220);   // 這一次剛好完成任務（強化一次），可能多領任務獎勵字元；扣 220 本身已在失敗那步精確驗過
  ok(gain >= 0 && gain <= 300 && nw.gear.find(g => g.id === 'v').p === 6 && nw.forge.ups === 1 && nw.forge.top === 8, '成功：變 +6、ups=1、top 不變；字元＝扣 220 ＋任務獎勵 ' + gain + ' ' + JSON.stringify(nw.forge));
  ok(/\+6/.test(await p.evaluate(() => document.querySelector('[data-up-item="v"]').innerText)), 'UI：清單上那件顯示 +6');
  txt = await right(p, 'v');
  ok(/成功機會 65%/.test(txt) && /230/.test(txt), '+6→+7：65%、費用 230（新曲線）');

  /* ── +7→+8：300 字元、有石頭＋失敗＋要掉級 → 保護石碎掉 ── */
  txt = await right(p, 'w');
  ok(/成功機會 50%/.test(txt) && /300/.test(txt) && !!(await p.$('#nw-forge [data-stone-toggle]')) && /今天還能挑戰 3 次/.test(txt), '+7→+8：50%、300、保護石開關、今天還能 3 次');
  { const n0 = await nwOf(p); const tg = await p.evaluate(() => { const b = document.querySelector('[data-stone-toggle]'); return b ? [b.className, b.getAttribute('aria-pressed'), b.disabled, b.innerText] : null; }); ok(n0.items.protectStone === 3 && tg && tg[1] === 'true', '按之前：石頭 3 顆、保護石開關是開的 ' + JSON.stringify([n0.items, tg])); }
  c0 = (await nwOf(p)).coins; await press(p, [.99, .1]);
  nw = await nwOf(p);
  ok(nw.coins === c0 - 300 && nw.gear.find(g => g.id === 'w').p === 7 && nw.items.protectStone === 2 && nw.forge.saved === 1 && !nw.forge.drops, '保護石碎掉：+7 不變、石頭 3→2、saved=1、扣 300 ' + JSON.stringify(nw.forge));
  ok(await sees(p, '保護石碎掉了'), 'UI：保護石碎掉了，幫你擋住');
  /* 關掉保護石開關 → 同樣失敗＋掉級就真的降 */
  await right(p, 'w'); await p.click('[data-stone-toggle]'); await p.waitForTimeout(150);
  c0 = (await nwOf(p)).coins; await press(p, [.99, .1]);
  nw = await nwOf(p);
  ok(nw.coins === c0 - 300 && nw.gear.find(g => g.id === 'w').p === 6 && nw.items.protectStone === 2 && nw.forge.drops === 1 && nw.forge.top === 8, '失敗降級：+7→+6、石頭沒動、drops=1、top 不減 ' + JSON.stringify(nw.forge));
  ok(await sees(p, '掉回 \\+6'), 'UI：沒成功，掉回 +6');

  /* ── +8→+9：420 字元；用掉今天第 3 次高段後，按鈕鎖住 ── */
  txt = await right(p, 'x');
  ok(/成功機會 40%/.test(txt) && /420/.test(txt) && /今天還能挑戰 1 次/.test(txt), '+8→+9：40%、420、今天還能 1 次');
  c0 = (await nwOf(p)).coins; await press(p, [.99, .9]);
  nw = await nwOf(p);
  ok(nw.coins === c0 - 420 && nw.gear.find(g => g.id === 'x').p === 8 && nw.forge.hn === 3, '失敗但沒掉級（第二擲 .9）：+8 不變、扣 420、今天高段 3 次 ' + JSON.stringify(nw.forge));
  txt = await right(p, 'x');
  ok(/明天再來|今天還能挑戰 0 次/.test(txt), '用完 3 次：寫「明天再來」或 0 次 ' + txt.replace(/\s+/g, ' ').slice(-80));
  ok(await p.evaluate(() => { const d = document.querySelector('[data-do-up]'); return !d || d.disabled || d.classList.contains('off') || /disabled|off/.test(d.className); }), '用完 3 次：強化按鈕不能按');
  await p.screenshot({ path: `${OUT}/nw52-forge.png` });
  ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join(' | '));
  await p.close(); await b.close();
  console.log(fails ? 'FAIL ' + fails : 'FAIL 0'); process.exit(fails ? 1 : 0);
})();

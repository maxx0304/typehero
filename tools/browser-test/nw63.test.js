/* 困難模式數值探針（fix/difficulty-balance）：
   A. 旗標用 window.__NW_DIFFICULTY__=false 強制關（預設已開，老師 2026-12-21）：難度列不出現；就算有人硬塞 diff:'hard'，也只有 hunt 結算會照倍率算（入口 guild.js 在旗標關時一律送 normal）。
   B. 旗標打開（window.__NW_DIFFICULTY__）：難度列出現、未解鎖時困難鈕 disabled、解鎖後可按。
   C. finishHunt 假結果：困難經驗／字元 ×1.5（跟一般比）、素材 ≥ 一般、掉裝備機率約一般的 1.4 倍（掉落預設開）。
   D. 不覆寫旗標（預設狀態）：難度列出現、打贏草原 ★5（主線 1-7）解鎖困難、困難場結算倍率正確。
   用 NWG.finishHunt 餵假結果，不打真的戰鬥。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班', DOC = 'mg_scores/' + ID;
const NW = () => ({
  v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 12, hr: 5, hrExp: 30, stars: 2, coins: 500, title: '', titleParts: [],
  mats: {}, items: { potion: 2 }, bp: ['bp_cloth_hat', 'bp_cloth_vest', 'bp_cloth_gloves', 'bp_cloth_shoes'],
  zone: { grass: 5, forest: 2 }, dex: { coo: 3 }, quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3', '1-4', '1-5', '1-6', '1-7'] }, questV: 1, words: ['novice'],
  tut: { dodge: 1, defend: 1, attack: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1, m_school: 1 }, intro: { hub: 1, notice: 1, forge: 1, storage: 1, shop: 1 },
  nameSet: 1, nameNote: 1, gearV: 1, gear: [{ id: 'g1', k: 'w_dagger', c: 'gray', p: 0, s: 1, t: 1 }], eq: { weapon: 'g1', helm: null, armor: null, gloves: null, boots: null }
});
const fakeRes = (o = {}) => {
  const q = Array.from({ length: 12 }, () => [2, 5, 2400, 2]);
  const cor = q.reduce((a, x) => a + x[3], 0), act = Math.round(q.reduce((a, x) => a + x[2], 0)) / 1000;
  return Object.assign({ rk: 'grass', mk: 'coo', star: 5, lv: 12, qb: '6:0', result: 'win', secs: 80, accuracy: 0.96, answered: q.length, ans: q.length, cor, typ: cor + 1, keys: q.reduce((a, x) => a + x[1], 0), nokey: 0, act, cpm: Math.round(cor / act * 600) / 10,
    dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: { fast: 0, paste: 0, wrong: 1 }, tier: 'B', weapon: 'dagger', wk: 'dagger', atk: 105, pw: 40, valid: true, lvAcc: true, q,
    live: 70, idle: 10, frac: 1, fEff: 1, flow: 'normal', guards: 0, vines: 0, dodgeReal: 0, react: [] }, o);
};

async function open(browser, flagOn) {
  const p = await browser.newPage({ viewport: { width: 1200, height: 900 } });
  const errs = []; p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const docs = { [DOC]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 3, punctDone: true, nw: NW() } };
  await p.addInitScript(a => {
    window.__FS = a.s; window.__RULES = true; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    window.__NW_STAGES__ = ['1', '2b', '3s']; window.__BOARD_ROT__ = true; window.__NW_LVGATE__ = false; window.__NW_ELITE__ = true; window.__NW_SIDE__ = true; window.__NW_ATTACKS__ = [];
    if (a.flagOn === 'default') { /* 不覆寫，驗預設值 */ } else window.__NW_DIFFICULTY__ = !!a.flagOn;
  }, { s: docs, hash, flagOn });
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
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(700);
  return p;
}
/* 難度列：直接用公會畫面那支 diffBar 的輸出，不走整個委託板 */
const withRes = (p, r) => p.evaluate(x => { window.__RES = x; }, r);
const bar = (p, unlocked) => p.evaluate(async u => {
  const { diffBar } = await import('/screens/guild-diff.js'), { difficultyOn } = await import('/core/util/flags.js');
  const html = diffBar(difficultyOn(), 'normal', u), d = document.createElement('div'); d.innerHTML = html;
  return { on: difficultyOn(), html, hardBtn: !!d.querySelector('[data-diff="hard"]'), hardDisabled: !!(d.querySelector('[data-diff="hard"]') || {}).disabled };
}, unlocked);
/* 同一個存檔狀態各打 n 場假勝，回傳加總 */
const batch = (p, diff, n, extra = {}) => p.evaluate(({ diff, n, extra, base }) => {
  const nw = window.__NWG.nw; let exp = 0, coins = 0, mats = 0, loot = 0; const r0 = Math.random;
  for (let i = 0; i < n; i++) {
    nw.gear.length = 0; nw.hr = 5; nw.hrExp = 0; nw.bp = nw.bp.filter(x => x.startsWith('bp_cloth'));
    const res = Object.assign({}, base, { diff, t0: Date.now() }, extra), s = window.__NWG.finishHunt(res);
    exp += s.exp; coins += s.coins; mats += (s.drops || []).reduce((a, d) => a + d.n, 0); if (s.loot) loot++;
  }
  return { exp: exp / n, coins: coins / n, mats: mats / n, loot: loot / n };
}, { diff, n, extra, base: fakeRes() });

(async () => {
  const b = await chromium.launch();
  /* A 旗標強制關 */
  { const p = await open(b, false);
    const a = await bar(p, true);
    ok(a.on === false && a.html === '' && !a.hardBtn, 'A：旗標強制關，難度列整條不出現（困難鈕不存在）');
    const s1 = await p.evaluate(r => { const nw = window.__NWG.nw; nw.hr = 5; nw.hrExp = 0; return window.__NWG.finishHunt(Object.assign(r, { t0: Date.now() })).exp; }, fakeRes());
    ok(s1 === Math.round((20 + 3 * 12) * 1), `A：一般模式經驗 ${s1} ＝ huntExp(grass★5 lv12)=56（旗標強制關，一般模式不變）`);
    ok(p.errs.length === 0, 'A：沒有 page error ' + p.errs.join('|')); await p.close(); }
  /* B、C 旗標開 */
  { const p = await open(b, true);
    const locked = await bar(p, false), un = await bar(p, true);
    ok(locked.on && locked.hardBtn && locked.hardDisabled, 'B：旗標開、未解鎖：困難鈕在但是 disabled');
    ok(un.on && un.hardBtn && !un.hardDisabled && un.html.includes('裝備更容易掉') === false, 'B：解鎖後困難鈕可按（選中一般時顯示一般說明）');
    ok(!/裝備更容易掉|×1\.5|圖紙/.test(locked.html) && !/data-hd-help/.test(locked.html) && /data-hd-help/.test(un.html), 'B：難度列沒有長備註；未解鎖沒有「?」，解鎖後有小「?」');
    const ico = await p.evaluate(async () => {
      const { diffBar } = await import('/screens/guild-diff.js'), { hardHelp } = await import('/screens/guild-diff-help.js');
      const gain = (sel, un) => (diffBar(true, sel, un).match(/data-ico="(?!up)/g) || []).length;
      const m = hardHelp(); await Promise.all([...m.querySelectorAll('img')].map(i => i.decode()));
      const out = { hard: gain('hard', true), normal: gain('normal', true), locked: gain('hard', false), groups: m.querySelectorAll('ul').length, heads: m.querySelectorAll('h4').length, imgs: [...m.querySelectorAll('img')].every(i => i.naturalWidth > 0), emoji: /\p{Extended_Pictographic}/u.test(m.textContent) };
      m.remove(); return out;
    });
    ok(ico.hard === 4 && ico.normal === 0 && ico.locked === 0, 'B：只有選困難時難度列右側有 4 個獎勵小圖示 ' + JSON.stringify(ico));
    ok(ico.heads === 2 && ico.groups === 3 && ico.imgs && !ico.emoji, 'B：說明分兩區（含單人那一小組），圖示都畫得出來、沒有 emoji');
    await p.evaluate(async () => { const { hardHelp } = await import('/screens/guild-diff-help.js'); const t = document.createElement('button'); t.id = 'hd-t'; document.body.appendChild(t); t.focus(); hardHelp(); });
    const inside = await p.evaluate(() => !!document.activeElement.closest('#hd-help'));
    await p.keyboard.press('Escape');
    ok(inside && !(await p.$('#hd-help')) && await p.evaluate(() => { const r = document.activeElement.id === 'hd-t'; document.getElementById('hd-t').remove(); return r; }), 'B：說明開啟時焦點在彈窗裡、Esc 關得掉、焦點回原按鈕');
    const n = await batch(p, 'normal', 3000), h = await batch(p, 'hard', 3000);
    console.log('normal', JSON.stringify(n), 'hard', JSON.stringify(h));
    ok(Math.abs(h.exp / n.exp - 1.5) < 0.02, `C：困難經驗 ×${(h.exp / n.exp).toFixed(3)}（預期 1.5）`);
    ok(Math.abs(h.coins / n.coins - 1.5) < 0.02, `C：困難字元 ×${(h.coins / n.coins).toFixed(3)}（預期 1.5）`);
    ok(h.mats > n.mats * 1.2 && h.mats < n.mats * 1.8, `C：困難素材 ×${(h.mats / n.mats).toFixed(2)}（約 1.5，取整有誤差）`);
    ok(n.loot > 0.3 && n.loot < 0.41, `C：一般掉裝備 ${(n.loot * 100).toFixed(1)}%（約 35%）`);
    ok(h.loot / n.loot > 1.25 && h.loot / n.loot < 1.55, `C：困難掉裝備 ${(h.loot * 100).toFixed(1)}%，是一般的 ×${(h.loot / n.loot).toFixed(2)}（目標 1.3～1.5）`);
    const lose = await batch(p, 'hard', 50, { result: 'lose', frac: 0.3 });
    ok(lose.loot === 0, 'C：困難輸了不掉裝備');
    ok(p.errs.length === 0, 'B/C：沒有 page error ' + p.errs.join('|')); await p.close(); }
  /* D 不覆寫旗標：預設就開；1-7 還沒做完 → 解鎖前鎖住，打贏草原 ★5 後解鎖 */
  { const p = await open(b, 'default');
    await p.evaluate(() => { const nw = window.__NWG.nw; nw.quest.done = nw.quest.done.filter(x => x !== '1-7'); });
    const un0 = await p.evaluate(async () => { const { diffUnlocked } = await import('/screens/guild-diff.js'); return diffUnlocked(window.__NWG.nw); });
    const lk = await bar(p, un0);
    ok(lk.on === true && lk.hardBtn && lk.hardDisabled && !un0, 'D：不覆寫旗標，預設開、1-7 未完成：難度列出現，困難鈕 disabled');
    await withRes(p, fakeRes());
    const un1 = await p.evaluate(async () => {
      const nw = window.__NWG.nw; nw.hr = 5; nw.hrExp = 0;
      const { diffUnlocked } = await import('/screens/guild-diff.js');
      window.__NWG.finishHunt(Object.assign(window.__RES, { t0: Date.now() }));
      return { done: nw.quest.done.slice(), un: diffUnlocked(nw) };
    });
    console.log('after win', JSON.stringify(un1));
    ok(un1.un === true, 'D：打贏草原 ★5 後 1-7 完成、困難解鎖');
    const ul = await bar(p, un1.un);
    ok(ul.on && ul.hardBtn && !ul.hardDisabled, 'D：解鎖後困難鈕可按');
    const n = await batch(p, 'normal', 1500), h = await batch(p, 'hard', 1500);
    ok(Math.abs(h.exp / n.exp - 1.5) < 0.03 && Math.abs(h.coins / n.coins - 1.5) < 0.03, `D：預設旗標下困難經驗 ×${(h.exp / n.exp).toFixed(3)}、字元 ×${(h.coins / n.coins).toFixed(3)}（預期 1.5）`);
    ok(h.loot / n.loot > 1.25 && h.loot / n.loot < 1.55, `D：困難掉裝備 ×${(h.loot / n.loot).toFixed(2)}（目標 1.3～1.5）`);
    ok(p.errs.length === 0, 'D：沒有 page error ' + p.errs.join('|')); await p.close(); }
  await b.close();
  console.log(fails ? 'FAIL ' + fails : 'FAIL 0'); process.exit(fails ? 1 : 0);
})();

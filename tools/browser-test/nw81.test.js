/* 打字輸入框禁止貼上（真的剪貼簿＋Ctrl+V／Shift+Insert）、拿掉「太快了」、音效開關真的有送出聲音、投票區老師 email 登入。 */
const { chromium } = require('playwright'); const fs = require('fs');
const path = require('path'); const M = path.join(__dirname, 'mock') + '/'; const OUT = process.argv[2] || require('os').tmpdir();
const css = require('./tw.js')(OUT);
const BASE = process.env.TH_BASE || 'http://localhost:8765';
const NOTICE_ID = /export const NOTICES = \[\s*\{ id: '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../../data/notices.js'), 'utf8'))[1];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ID = '五年級3班_5號', CLS = '五年級3班';

async function route(p) {
  await p.route('**/*', r => {
    const u = r.request().url();
    if (u.startsWith('http://localhost')) return r.continue();
    if (u.includes('cdn.tailwindcss.com')) return r.fulfill({ contentType: 'application/javascript', body: `const s=document.createElement('style');s.textContent=${JSON.stringify(css)};document.head.appendChild(s);` });
    const m = u.includes('firebase-app') ? 'app.js' : u.includes('firebase-auth') ? 'auth.js' : u.includes('firebase-firestore') ? 'fs.js' : null;
    if (m) return r.fulfill({ contentType: 'application/javascript', body: fs.readFileSync(M + m, 'utf8') });
    return r.abort();
  });
}
const errs = [];
async function newPage(browser) {
  const ctx = await browser.newContext({ viewport: { width: 1200, height: 900 }, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await ctx.newPage();
  p.on('dialog', d => d.accept());
  p.on('pageerror', e => errs.push('pageerror: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text()); });
  await route(p);
  return p;
}
const qText = p => p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
const state = (p, sel) => p.evaluate(s => {
  const i = document.querySelector(s), t = document.querySelectorAll('#no-paste-tip');
  return { v: i.value, focus: document.activeElement === i, tips: t.length, text: t[0] ? t[0].textContent : '' };
}, sel);

/* 打一半、貼三次：字沒變、焦點沒跑、提示只有一個 */
async function tryPaste(p, sel, name) {
  await p.fill(sel, '半句'); await p.focus(sel); await p.press(sel, 'End');
  await p.evaluate(() => navigator.clipboard.writeText('貼上的字'));
  for (const key of ['Control+V', 'Shift+Insert', 'Control+V']) await p.keyboard.press(key);
  await p.waitForTimeout(150);
  const s = await state(p, sel);
  ok(s.v === '半句' && s.focus && s.tips === 1 && s.text === '不可以用貼的喔', `${name}：Ctrl+V／Shift+Insert 貼不上、字還在、焦點沒跑、提示只有一個 ${JSON.stringify(s)}`);
  const stopped = await p.$eval(sel, i => {
    const drop = new DragEvent('drop', { bubbles: true, cancelable: true }), menu = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertFromPaste' }), typed = new InputEvent('beforeinput', { bubbles: true, cancelable: true, inputType: 'insertText', data: 'a' });
    i.dispatchEvent(drop); i.dispatchEvent(menu); i.dispatchEvent(typed);
    return [drop.defaultPrevented, menu.defaultPrevented, typed.defaultPrevented].join();
  });
  ok(stopped === 'true,true,false', `${name}：拖放、選單／長按貼上擋掉，一般打字不擋 ${stopped}`);
}

(async () => {
  const browser = await chromium.launch();

  const p = await newPage(browser);
  const { sha256Hex } = await import('../../nw-access.js');
  const hash = await sha256Hex('Test-Pass_9!x');
  const seed = { ['mg_scores/' + ID]: { className: CLS, seat: 5, name: '小明', bestLevel: 10, bestScore: 20, scoreVer: 2, plays: 9, tutorialDone: true, talentIntroDone: true, tier: 'B', balanceVer: 2,
    nw: { v: 1, savedAt: 5, look: { style: 1, hair: 2, skin: 1 }, starter: 'dagger', hunts: 5, quest: { done: ['1-0', '1-0a'] }, zone: { grass: 5 }, dex: { coo: 1 }, seenNotice: NOTICE_ID, nameSet: 1, nameNote: 1, starterPack: 1, tut: { dodge: 1, defend: 1, attack: 1 }, tm: { m_dodge: 1, m_defend: 1, m_attack: 1, m_school: 1 }, fb: { coo: 1 }, intro: { hub: 1, notice: 1, academy: 1, board: 1, board2: 1 } } } };
  await p.addInitScript(a => {
    window.__FS = a.s; window.__RULES = true; window.__NW_LVGATE__ = false; localStorage.clear(); localStorage.setItem('mg_nw_fast', '1');
    window.__NW_CODE_HASH__ = a.hash; localStorage.setItem('mg_nw_code', a.hash); window.__NW_NOGIFT__ = true; window.__NW_NOINTRO__ = true;
    window.__NW_STAGES__ = ['1']; window.__NW_ELITE__ = false; window.__BOARD_ROT__ = false;
    window.confetti = () => {}; window.html2canvas = async () => document.createElement('canvas');
    /* 記下音效實際叫了幾個振盪器 */
    window.__osc = []; const C = window.AudioContext, make = C.prototype.createOscillator;
    C.prototype.createOscillator = function () { const o = make.call(this), start = o.start.bind(o), self = this; o.start = t => { window.__osc.push(self.state); start(t); }; return o; };
  }, { s: seed, hash });
  await p.goto(BASE + '/index.html'); await p.waitForFunction(() => window.__NWG, null, { timeout: 30000 }); await p.waitForTimeout(500);
  await p.selectOption('#in-grade', '五年級'); await p.selectOption('#in-class', '3班'); await p.fill('#in-seat', '5'); await p.waitForTimeout(900);
  await p.click('#btn-enter'); await p.waitForTimeout(1000);
  await p.click('#nw-door'); await p.waitForFunction(() => window.__NWV, null, { timeout: 12000 }); await p.waitForTimeout(500);
  await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board');
  await p.click('.qs[data-q="grass:coo:1"]'); await p.click('[data-go]'); await p.waitForSelector('[data-view="room"]');
  await p.click('[data-act="startroom"]'); await p.waitForFunction(() => window.__NWB, null, { timeout: 8000 }); await p.waitForTimeout(150);
  await p.evaluate(() => { window.__NWB.S.nextCast = 1e9; });

  await tryPaste(p, '#nwb-in', '戰鬥');
  ok(await p.evaluate(() => window.__NWB.S.flags.paste) > 0, '戰鬥：照舊記貼上次數');
  await p.waitForTimeout(2200);
  ok(!(await p.$('#no-paste-tip')), '提示自己淡出收掉');
  await p.emulateMedia({ reducedMotion: 'reduce' });
  await p.keyboard.press('Control+V'); await p.waitForTimeout(100);
  ok(await p.$eval('#no-paste-tip', e => e.style.transition === 'none' && e.style.opacity === '1'), '減少動態：不做動畫');
  await p.waitForTimeout(1600);
  ok(!(await p.$('#no-paste-tip')), '減少動態：提示一樣會收掉');
  await p.emulateMedia({ reducedMotion: 'no-preference' });

  /* 題目一出現馬上打完送出：以前 0.4 秒內會不算 */
  await p.fill('#nwb-in', await qText(p)); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(80);
  await p.fill('#nwb-in', await qText(p)); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(80);
  const s = await p.evaluate(() => ({ n: window.__NWB.S.answered, fast: window.__NWB.S.flags.fast, ms: window.__NWB.S.qLog.map(x => x[2]) }));
  ok(s.n === 2 && !s.fast && s.ms.every(x => x >= 1), '打很快的兩題都算、毫秒至少 1 ' + JSON.stringify(s));

  /* 音效開關：按鈕寫的是現在的狀態；打開後真的有送出聲音（聽不聽得到要看電腦音量） */
  const label = () => p.textContent('#nwb-snd');
  ok((await label()).includes('音效關') && (await p.evaluate(() => window.__osc.length)) === 0, '預設「🔇 音效關」、沒有聲音');
  await p.click('#nwb-snd'); await p.waitForTimeout(300);
  const osc = await p.evaluate(() => window.__osc);
  ok((await label()).includes('音效開') && osc.length === 2 && osc.every(x => x === 'running'), '按一下變「🔊 音效開」、播出提示音 ' + osc.join());
  await p.fill('#nwb-in', await qText(p)); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => window.__osc.length) > 2, '打完一題有回饋音');
  const n = await p.evaluate(() => window.__osc.length);
  await p.click('#nwb-snd'); await p.fill('#nwb-in', await qText(p)); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(100);
  ok((await label()).includes('音效關') && (await p.evaluate(() => window.__osc.length)) === n, '再按一下關掉就沒聲音');

  /* 另外兩個打字框（標點練習、舊世界戰鬥）：畫面平常藏著，直接打開來試 */
  for (const [sel, name] of [['#pt-input', '標點練習'], ['#type-input', '舊世界戰鬥']]) {
    await p.evaluate(s => { document.querySelectorAll('#nwb-root, #nw-root').forEach(e => { e.style.display = 'none'; }); for (let e = document.querySelector(s); e && e !== document.body; e = e.parentElement) { e.classList.remove('hidden'); if (getComputedStyle(e).display === 'none') e.style.display = 'block'; if (getComputedStyle(e).position === 'fixed') e.style.zIndex = '200'; } document.querySelector(s).disabled = false; }, sel);
    await tryPaste(p, sel, name);
  }

  /* 投票區：沒登入的老師按「老師管理」跳 email 登入 */
  const v = await newPage(browser);
  await v.addInitScript(() => { window.__FS = { 'mg_admins/T1': { ok: true } }; window.__RULES = true; localStorage.clear(); window.confetti = () => {}; });
  await v.goto(BASE + '/index.html'); await v.waitForTimeout(2000);
  await v.click('#btn-nw'); await v.waitForTimeout(300); await v.click('#nwp-nav [data-g="vote"]'); await v.waitForTimeout(300);
  ok(!(await v.$('#nw-admin-pw')), '沒有舊密碼框');
  await v.click('#nw-admin'); await v.waitForSelector('#admin-login-modal #al-email', { state: 'visible' });
  /* 對照組：不是打字題的框照樣能貼（也證明上面按的 Ctrl+V 是真的會貼） */
  await v.evaluate(() => navigator.clipboard.writeText('a@b.c')); await v.focus('#al-email'); await v.keyboard.press('Control+V');
  ok((await v.inputValue('#al-email')) === 'a@b.c' && !(await v.$('#no-paste-tip')), '一般輸入框照樣能貼');
  await v.click('#al-cancel'); await v.waitForTimeout(300);
  ok((await v.textContent('#nw-admin')) === '老師管理' && !(await v.$('#nw-clear')), '取消登入：不能管理');
  await v.click('#nw-admin'); await v.fill('#al-email', 'teacher@example.test'); await v.fill('#al-pw', 'wrong'); await v.click('#al-ok'); await v.waitForTimeout(300);
  ok(!(await v.$('#nw-clear')) && (await v.textContent('#al-err')).includes('不對'), '密碼錯：不能管理');
  await v.fill('#al-pw', 'pw-ok'); await v.click('#al-ok'); await v.waitForTimeout(800);
  ok((await v.textContent('#nw-admin')) === '結束管理' && !!(await v.$('#nw-clear')), '老師 email 登入成功：進管理');

  ok(!errs.length, '沒有 JS 錯誤 ' + errs.join('|'));
  await browser.close(); console.log(fails ? fails + ' 項失敗' : '全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

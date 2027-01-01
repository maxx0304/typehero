/* 介面範本的小視窗（第二批）：改名、序號、密語、通關、等級不夠、開張、施工中、兌換券、禮包、任務已做到、選材料、房間數字、撤退，
   以及任務「完成了」分頁。一律從遊戲真的入口打開（真的 X）。禮物與新手說明在 frame-small.test.js。
   用法：TH_BASE=http://localhost:8811 node tools/browser-test/frame-win.test.js <截圖資料夾> */
const { chromium } = require('playwright');
const { openGame } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || require('os').tmpdir();
let fails = 0, passes = 0; const ok = (c, m) => { if (c) passes++; else fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

/* 左,上,寬,高（docs/UI-ART-SPEC.md「介面範本」）。c 關閉、m 主要、d 紅框 */
const SPEC = {
  1366: { S: { c: [823, 246, 104, 36], m: [767, 480, 160, 44], d: [439, 480, 130, 44] }, M: { c: [943, 116, 104, 36], m: [887, 610, 160, 44] } },
  1093: { S: { c: [686, 169, 104, 36], m: [630, 403, 160, 44], d: [302, 403, 130, 44] }, M: { c: [806, 39, 104, 36], m: [750, 533, 160, 44] } },
  390: { S: { c: [284, 264, 84, 36], m: [208, 538, 160, 44], d: [22, 538, 124, 44] }, M: { c: [290, 18, 84, 36], m: [214, 772, 160, 44] } }
};
const SIZES = [[1366, 768], [1093, 614], [390, 844]];
const rectOf = (p, sel) => p.evaluate(s => { const l = document.querySelectorAll(s), e = l[l.length - 1]; if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(v => Math.round(v * 100) / 100); }, sel);
const at = async (p, sel, want, tag) => { const r = await rectOf(p, sel); if (!want) return ok(r === null, `${tag} 沒有`); ok(!!r && r.every((v, i) => Math.abs(v - want[i]) < 1), `${tag} ${r} ＝ ${want}`); };
/* 版面健檢：重疊、金色最多一顆、橫向溢出、超出畫面、切字（含標題壓到關閉鈕）、字級 */
const audit = async (p, id, tag) => {
  const bad = await p.evaluate(id => {
    const el = [...document.querySelectorAll('#' + id)].pop(), out = [], seen = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    const btns = [...el.querySelectorAll('.nwf-head button, .nwf-ft button')].filter(seen);
    const boxes = [...btns, ...el.querySelectorAll('.nwf-say')].filter(seen).filter(e => e.textContent.trim()).map(e => ({ n: e.textContent.trim().slice(0, 12), r: e.getBoundingClientRect() }));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i].r, c = boxes[j].r; if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 0.5 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 0.5) out.push('重疊 ' + boxes[i].n + '／' + boxes[j].n); }
    const gold = [...el.querySelectorAll('button')].filter(seen).filter(e => getComputedStyle(e).backgroundColor === 'rgb(232, 182, 76)').length;
    if (gold > 1) out.push('金色 ' + gold);
    [document.documentElement, el, ...el.querySelectorAll('.nwf-box, .nwf-head, .nwf-body, .nwf-ft')].filter(seen).forEach(e => { if (e.scrollWidth > e.clientWidth + 1) out.push('橫向溢出 ' + (e.className || e.tagName) + ' ' + e.scrollWidth + '>' + e.clientWidth); });
    [el.querySelector('.nwf-box'), ...btns].forEach(e => { const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5) out.push('超出畫面'); });
    el.querySelectorAll('.nwf-btn, .nwf-say').forEach(e => { if (seen(e) && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) out.push('切字 ' + e.textContent.trim().slice(0, 16)); });
    const g = document.createRange(); g.selectNodeContents(el.querySelector('.nwf-t'));
    const t = Math.max(...[...g.getClientRects()].map(r => r.right)), c = el.querySelector('[data-frame-close]').getBoundingClientRect().left;
    if (t > c) out.push(`標題壓到關閉 ${el.querySelector('.nwf-t').textContent} ${Math.round(t)}>${Math.round(c)}`);
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) { const e = n.parentElement; if (n.textContent.trim() && seen(e) && parseFloat(getComputedStyle(e).fontSize) < 14.9) out.push('字太小 ' + n.textContent.trim().slice(0, 12)); }
    return out;
  }, id);
  ok(bad.length === 0, `${tag} 版面健檢 ${bad.slice(0, 4).join('｜')}`);
};
const measure = (p, id) => p.evaluate(id => { const el = [...document.querySelectorAll('#' + id)].pop(), b = el.querySelector('[data-fbody]'); return { sh: b.scrollHeight, ch: b.clientHeight, tab: b.getAttribute('tabindex'), say: el.querySelector('[data-fhint]').textContent }; }, id);
/* 假 Firestore 加一個「讀檔變慢」的開關（跟 nw71 同一招），兌換中的狀態才停得夠久 */
const SLOW_FS = require('fs').readFileSync(require('path').join(__dirname, 'mock/fs.js'), 'utf8')
  .replace('export async function getDoc(ref) {', 'export async function getDoc(ref) { if (window.__GET_DELAY && new RegExp(window.__GET_DELAY.re).test(ref.path)) await new Promise(r => setTimeout(r, window.__GET_DELAY.ms));');
const slow = b => ({ newPage: async o => {
  const p = await b.newPage(o), route = p.route.bind(p);
  p.route = async (pat, h) => { await route(pat, h); await route(u => u.href.includes('firebase-firestore'), r => r.fulfill({ contentType: 'application/javascript', body: SLOW_FS })); };   // 後登記的先吃到
  return p;
} });
const count = (p, sel) => p.$$eval(sel, e => e.length);
const nwOf = p => p.evaluate(() => JSON.parse(JSON.stringify(window.__NWG.nw)));
const center = (p, sel) => p.evaluate(s => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, sel);
const press = async (p, sel) => { const [x, y] = await center(p, sel); await p.mouse.click(x, y); };
const dbl = async (p, sel) => { const [x, y] = await center(p, sel); await p.mouse.dblclick(x, y); await p.waitForTimeout(100); };
const tabInside = async (p, id, tag) => { let inside = true; for (let i = 0; i < 6; i++) { await p.keyboard.press(i % 2 ? 'Shift+Tab' : 'Tab'); inside = inside && await p.evaluate(id => document.getElementById(id).contains(document.activeElement), id); } ok(inside, `${tag} Tab 不跑出去`); };
const popups = async p => { for (let i = 0; i < 8; i++) { const x = await p.$('#nw-qcatch [data-x], #nw-pickgreen [data-x], #nw-gift [data-ok], #hd-help [data-hd-ok]'); if (!x) return; await x.click(); await p.waitForTimeout(450); } };
const open = async (b, vp, opts = {}) => {
  const p = await openGame(b, Object.assign({ out: OUT, viewport: vp, unread: false, events: false }, opts));
  await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(1200);
  if (!opts.keep) await popups(p);
  return p;
};
/* 座標、健檢、量測、截圖。wait：等雙擊保護過去，接下來的操作才算數 */
const look = async (p, w, id, name, size = 'S') => {
  await p.waitForSelector('#' + id, { timeout: 6000 }); await p.waitForTimeout(450);
  const S = SPEC[w][size], tag = `[${w} ${name}]`, m = await measure(p, id);
  await at(p, `#${id} [data-frame-close]`, S.c, `${tag} 關閉`); await at(p, `#${id} [data-fmain]`, S.m, `${tag} 主要`);
  await audit(p, id, tag);
  console.log(`MEASURE ${w} ${name} ${m.sh}/${m.ch}${m.sh > m.ch + 1 ? ' 要捲' : ''}`);
  if (size === 'M') ok(w === 390 ? m.sh <= m.ch || m.say.includes('往下捲還有') : m.sh <= m.ch, `${tag} ${w === 390 ? '不用捲，或有寫「往下捲還有」' : '不用捲就看完'} ${m.sh}/${m.ch}`);
  await p.screenshot({ path: `${OUT}/win-${name}-${w}.png` });
};
/* 錯誤訊息整行要落在捲動區看得到的範圍裡，而且沒被捲過 */
const errSeen = async (p, id, sel, re, tag) => {
  const r = await p.evaluate(([id, sel]) => { const el = document.getElementById(id), body = el.querySelector('[data-fbody]'), e = el.querySelector(sel), a = e.getBoundingClientRect(), c = body.getBoundingClientRect(); return { text: e.textContent, y: body.scrollTop, seen: a.height > 0 && a.top >= c.top && a.bottom <= c.bottom - 2 }; }, [id, sel]);
  ok(re.test(r.text) && r.seen && r.y === 0, `${tag} 錯誤訊息「${r.text}」不捲就看得到`);
};
const gone = async (p, id, tag) => { await p.waitForTimeout(150); ok(await count(p, '#' + id) === 0, `${tag} 關掉了`); };
const hasFocus = (p, sel) => p.evaluate(s => document.activeElement === document.querySelector(s), sel);
const click = async (p, sel) => { await p.click(sel); await p.waitForTimeout(100); };
const toBuilding = async (p, id) => { await p.evaluate(id => window.__NWV.teleport(id), id); await p.waitForTimeout(250); await p.click(`.vb[data-bld="${id}"]`); };
const bagItems = async p => { await p.click('[data-act="bagopen"]'); await p.waitForSelector('#nw-bag'); await p.click('[data-bag-tab="items"]'); await p.waitForTimeout(200); };
const closeBag = async p => { await p.click('#nw-bag [data-bag-close]'); await p.waitForTimeout(250); };

async function inputs(p, w) {
  /* 改名字 */
  await bagItems(p); await p.click('[data-item="renameCard"]'); await look(p, w, 'nw-rename', '改名字');
  const c0 = (await nwOf(p)).items.renameCard;
  ok(await hasFocus(p, '#nw-rename [data-rn]'), `[${w} 改名字] 焦點在輸入框`);
  await click(p, '#nw-rename [data-ok]'); await errSeen(p, 'nw-rename', '[data-rn-err]', /請輸入/, `[${w} 改名字 空白]`);
  await p.fill('#nw-rename [data-rn]', '小明'); await click(p, '#nw-rename [data-ok]'); await errSeen(p, 'nw-rename', '[data-rn-err]', /一樣/, `[${w} 改名字 同名]`);
  ok(await p.inputValue('#nw-rename [data-rn]') === '小明', `[${w} 改名字] 按錯後字還在`);
  await p.fill('#nw-rename [data-rn]', 'jb'); await p.type('#nw-rename [data-rn]', 'jb');
  ok(await count(p, '#nw-quests') === 0 && await count(p, '#nw-bag') === 1, `[${w} 改名字] 打 j、b 不會開任務、關背包`);
  await p.$eval('#nw-rename [data-rn]', e => e.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', isComposing: true, bubbles: true })));
  ok(await count(p, '#nw-rename') === 1, `[${w} 改名字] 注音選字的 Enter 不送出`);
  await p.keyboard.press('Escape'); await gone(p, 'nw-rename', `[${w} 改名字 Esc]`);
  ok((await nwOf(p)).items.renameCard === c0 && await count(p, '#nw-bag') === 1, `[${w} 改名字] 取消不扣卡、背包沒被一起關掉`);
  await closeBag(p);
  /* 兌換序號 */
  await p.click('[data-act="gift"]'); await look(p, w, 'nw-giftcode', '兌換序號');
  ok(await hasFocus(p, '#nw-giftcode [data-code]') && await p.getAttribute('#nw-giftcode [data-code]', 'type') === 'password', `[${w} 序號] 焦點在密碼欄`);
  await click(p, '#nw-giftcode [data-ok]'); await errSeen(p, 'nw-giftcode', '[data-err]', /請先輸入/, `[${w} 序號 空白]`);
  await p.fill('#nw-giftcode [data-code]', 'wrong'); await p.press('#nw-giftcode [data-code]', 'Enter'); await p.waitForTimeout(500);
  await errSeen(p, 'nw-giftcode', '[data-err]', /序號不對/, `[${w} 序號 打錯]`);
  ok(await p.inputValue('#nw-giftcode [data-code]') === 'wrong', `[${w} 序號] 打的字還在`);
  await p.evaluate(async () => { const { sha256Hex } = await import('/nw-access.js'); window.__FS['mg_config/gift_codes'] = { codes: { [await sha256Hex('gift:TESTCODE')]: { label: '測試', reward: { type: 'coins', n: 50 } } } }; });
  const g0 = await nwOf(p); await p.fill('#nw-giftcode [data-code]', 'TESTCODE'); await p.dblclick('#nw-giftcode [data-ok]');
  await p.waitForSelector('#nw-gift'); await p.waitForTimeout(600); const g1 = await nwOf(p);
  ok(g1.coins - g0.coins === 50 && g1.gifts.length - g0.gifts.length === 1 && await count(p, '#nw-gift') === 1 && await count(p, '#nw-giftcode') === 0, `[${w} 序號] 有效序號連點兩下只領一次（字元 +${g1.coins - g0.coins}）`);
  await p.click('#nw-gift [data-ok]'); await gone(p, 'nw-gift', `[${w} 序號 收下]`); await p.waitForTimeout(300);
  await p.click('[data-act="gift"]'); await p.waitForSelector('#nw-giftcode');
  await p.keyboard.press('Escape'); await gone(p, 'nw-giftcode', `[${w} 序號 Esc]`);
  /* 通關密語 */
  await p.evaluate(() => { window.__after = 0; window.__NWG.openCode(() => window.__after++); }); await look(p, w, 'nw-codesheet', '通關密語');
  ok(await hasFocus(p, '#nw-code-in'), `[${w} 密語] 焦點在輸入框`);
  await p.fill('#nw-code-in', 'nope'); await p.press('#nw-code-in', 'Enter'); await p.waitForTimeout(300);
  await errSeen(p, 'nw-codesheet', '#nw-code-err', /密語不對/, `[${w} 密語 打錯]`);
  await p.fill('#nw-code-in', 'Test-Pass_9!x'); await p.evaluate(() => { const b = document.querySelector('#nw-codesheet [data-ok]'); b.click(); b.click(); }); await p.waitForTimeout(500);
  ok(await count(p, '#nw-codesheet') === 0 && await p.evaluate(() => window.__after) === 1, `[${w} 密語] 連按兩下只放行一次`);
  /* 通關通知 */
  await p.evaluate(() => window.__NWG.ticket()); await look(p, w, 'nw-ticket', '標點通關');
  await tabInside(p, 'nw-ticket', `[${w} 通關]`); await p.keyboard.press('Escape'); await gone(p, 'nw-ticket', `[${w} 通關 Esc]`);
  /* 房間數字：組隊要兩個人，這裡直接叫真的 askPin */
  await p.evaluate(async () => { const { askPin } = await import('/screens/room-lock.js'), { esc } = await import('/core/util/esc.js'); window.__pin = w => { window.__got = undefined; askPin({ escHtml: esc }, '王小明', w).then(v => { window.__got = v; }); }; });
  await p.evaluate(() => window.__pin(false)); await look(p, w, 'nw-roompin', '房間數字');
  ok(await hasFocus(p, '#nw-roompin [data-pinbox]'), `[${w} 房間數字] 焦點在輸入框`);
  await p.fill('[data-pinbox]', '12'); await click(p, '#nw-roompin [data-yes]'); await errSeen(p, 'nw-roompin', '[data-pinmsg]', /4 個數字/, `[${w} 房間數字 太短]`);
  await p.mouse.click(5, 5); ok(await count(p, '#nw-roompin') === 1, `[${w} 房間數字] 點外面不關`);
  await p.fill('[data-pinbox]', '1234'); await p.press('[data-pinbox]', 'Enter'); await p.waitForTimeout(100);
  ok(await p.evaluate(() => window.__got) === '1234', `[${w} 房間數字] Enter 送出 4 個數字`);
  await p.evaluate(() => window.__pin(true)); await p.waitForTimeout(100); await errSeen(p, 'nw-roompin', '[data-pinmsg]', /數字不對/, `[${w} 房間數字 上次打錯]`);
  await p.keyboard.press('Escape'); await p.waitForTimeout(100); ok(await p.evaluate(() => window.__got) === '', `[${w} 房間數字] 不進去＝回空字串`);
}

async function doors(p, w) {
  const hr = await p.evaluate(() => { const n = window.__NWG.nw, hr = n.hr; n.hr = 1; window.__unl = n.unl; n.unl = {}; return hr; });   // 解開過的建築記在 unl，清掉才會再上鎖
  await toBuilding(p, 'forge'); await look(p, w, 'nw-locked', '等級不夠');
  ok(await p.evaluate(() => document.activeElement.hasAttribute('data-tobd')) && await count(p, '#nw-locked [data-lockbar]') === 1 && await count(p, '#nw-locked [data-lockmsg]') === 1 && await count(p, '#nw-locked canvas') === 1, `[${w} 等級不夠] 焦點在去委託板、經驗條與建築圖都在`);
  await p.keyboard.press('Escape'); await gone(p, 'nw-locked', `[${w} 等級不夠 Esc]`);
  await p.evaluate(hr => { window.__NWG.nw.hr = hr; window.__NWG.nw.unl = window.__unl; }, hr);
  await toBuilding(p, 'armor'); await look(p, w, 'nw-wip', '施工中');
  ok((await p.textContent('#nw-wip')).includes('施工中') && await count(p, '#nw-wip canvas') === 1, `[${w} 施工中] 字與建築圖`);
  await p.keyboard.press('Escape'); await gone(p, 'nw-wip', `[${w} 施工中 Esc]`);
  /* 開張：回村時跳 */
  const back = async () => { await toBuilding(p, 'board'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(300); await popups(p); await p.click('[data-act="hub"]'); await p.waitForSelector('#nw-unlock', { timeout: 8000 }); };
  for (const [name, keys, out] of [['開張一棟', ['forge'], 'close'], ['開張三棟', ['forge', 'shop', 'storage'], 'go']]) {
    await p.evaluate(keys => { keys.forEach(k => { window.__NWG.nw.unl[k] = 1; }); }, keys);
    await back(); await look(p, w, 'nw-unlock', name);
    ok(await count(p, '#nw-unlock canvas') === keys.length && await p.evaluate(() => document.activeElement.hasAttribute('data-go')), `[${w} ${name}] ${keys.length} 張圖、焦點在現在就去`);
    if (out === 'close') { await p.mouse.click(5, 5); ok(await count(p, '#nw-unlock') === 1, `[${w} ${name}] 點外面不關`); }   // 點過外面焦點就離開按鈕，Enter 那一輪不點
    if (out === 'go') await p.keyboard.press('Enter'); else await p.keyboard.press('Escape');
    await gone(p, 'nw-unlock', `[${w} ${name}]`);
    const unl = (await nwOf(p)).unl; ok(keys.every(k => unl[k] === 2), `[${w} ${name}] 記成看過`);
  }
}

async function voucher(p, w) {
  await bagItems(p); await p.click('[data-voucher]'); await look(p, w, 'nw-voucher', '兌換券', 'M');
  const n0 = await nwOf(p), ok0 = '#nw-voucher [data-ok]';
  ok(await p.$eval(ok0, e => e.getAttribute('aria-disabled') === 'true') && (await p.textContent('#nw-voucher [data-fhint]')).startsWith('先點一把武器'), `[${w} 兌換券] 沒選：灰色、寫原因`);
  await press(p, ok0); await p.waitForTimeout(400);
  ok((await nwOf(p)).gear.length === n0.gear.length && await count(p, '#nw-voucher') === 1, `[${w} 兌換券] 灰色的按了沒反應`);
  ok(await count(p, '#nw-voucher [data-v] canvas') === 4, `[${w} 兌換券] 4 張武器圖`);
  await p.focus('#nw-voucher [data-v="bow"]'); await p.keyboard.press(' ');
  ok(await p.$eval('#nw-voucher [data-v="bow"]', e => e.getAttribute('aria-pressed') === 'true' && e === document.activeElement), `[${w} 兌換券] 鍵盤選得到、焦點留在卡上`);
  await tabInside(p, 'nw-voucher', `[${w} 兌換券]`);
  await p.evaluate(() => { window.__GET_DELAY = { re: 'mg_scores/.*_5號', ms: 1500 }; });
  await dbl(p, ok0);
  ok((await p.textContent('#nw-voucher [data-fhint]')).startsWith('兌換中'), `[${w} 兌換券] 兌換中寫原因`);
  await p.keyboard.press('Escape'); await press(p, '#nw-voucher [data-frame-close]');
  ok(await count(p, '#nw-voucher') === 1, `[${w} 兌換券] 兌換中鎖住`);
  await p.waitForSelector('#nw-voucher', { state: 'detached', timeout: 8000 }); await p.evaluate(() => { window.__GET_DELAY = null; }); await p.waitForTimeout(400);
  const n1 = await nwOf(p);
  ok(n0.items.weaponVoucher - (n1.items.weaponVoucher || 0) === 1 && n1.gear.length - n0.gear.length === 1, `[${w} 兌換券] 雙擊只扣一張券、給一把（${n0.items.weaponVoucher}→${n1.items.weaponVoucher}、裝備 ${n0.gear.length}→${n1.gear.length}）`);
  await closeBag(p);
}

const total = m => Object.values(m).reduce((a, x) => a + x, 0);
async function quests(p, w) {
  /* 舊存檔第一次判定：2-6、3-4 一起達成 → 先跳「已經做到了」，再跳自選材料 */
  await p.evaluate(() => { const n = window.__NWG.nw; n.quest.done = n.quest.done.filter(x => x !== '2-6' && x !== '3-4'); n.questV = 0; n.elite.won = 3; window.__NWG.checkQuests(); });
  await look(p, w, 'nw-qcatch', '任務已做到');
  const m0 = JSON.stringify((await nwOf(p)).mats);
  await dbl(p, '#nw-qcatch [data-x]'); await p.waitForTimeout(500);
  ok(await count(p, '#nw-qcatch') === 0 && await count(p, '#nw-pickgreen') === 1 && JSON.stringify((await nwOf(p)).mats) === m0, `[${w}] 雙擊「任務已做到」：選材料窗還在、材料沒換`);
  await look(p, w, 'nw-pickgreen', '選綠色材料', 'M');
  const auto = await p.$eval('#nw-pickgreen [data-pick][aria-pressed="true"]', e => e.dataset.pick);
  const other = await p.$$eval('#nw-pickgreen [data-pick]', (l, a) => l.map(e => e.dataset.pick).filter(x => x !== a).pop(), auto);
  const before = (await nwOf(p)).mats;
  await click(p, `#nw-pickgreen [data-pick="${other}"]`);
  ok(await count(p, '#nw-pickgreen') === 1 && JSON.stringify((await nwOf(p)).mats) === JSON.stringify(before), `[${w} 選材料] 點卡片只換選擇，還沒換材料`);
  await dbl(p, '#nw-pickgreen [data-x]');
  const after = (await nwOf(p)).mats;
  ok(await count(p, '#nw-pickgreen') === 0 && (after[other] || 0) - (before[other] || 0) === 1 && (before[auto] || 0) - (after[auto] || 0) === 1 && total(after) === total(before), `[${w} 選材料] 按「就選這個」換一次（${auto}→${other}）`);
  await p.waitForTimeout(3000);
  await p.evaluate(() => { const n = window.__NWG.nw; n.quest.done = n.quest.done.filter(x => x !== '3-4'); window.__NWG.checkQuests(); });
  await p.waitForSelector('#nw-pickgreen'); await p.waitForTimeout(450);
  const m1 = JSON.stringify((await nwOf(p)).mats);
  await click(p, `#nw-pickgreen [data-pick="${other}"]`); await p.keyboard.press('Escape');
  await gone(p, 'nw-pickgreen', `[${w} 選材料 Esc]`); ok(JSON.stringify((await nwOf(p)).mats) === m1, `[${w} 選材料] Esc＝就這樣，留著先放的那個`);
  /* 完成了分頁是平的 */
  await p.keyboard.press('j'); await p.waitForSelector('#nw-quests'); await p.click('#nw-quests [data-fcat="done"]'); await p.waitForTimeout(200);
  const flat = await p.$$eval('#nw-quests .nwq-drow', l => [l.length, [...new Set(l.map(e => { const s = getComputedStyle(e); return [s.borderTopColor, s.boxShadow, s.cursor].join('|'); }))].join(' / ')]);
  ok(flat[0] > 5 && flat[1] === 'rgba(0, 0, 0, 0)|none|default', `[${w}] 完成了分頁 ${flat[0]} 列都是平的 ${flat[1]}`);
  await p.screenshot({ path: `${OUT}/win-done-${w}.png` });
  await p.keyboard.press('Escape');
}

async function firstTime(b, w, h) {
  const p = await open(b, { width: w, height: h }, { keep: true, flags: { __NW_NICKPROMPT__: true, __NW_PACKPROMPT__: true }, nw: { nameNote: 0, starterPack: 0 } });
  await look(p, w, 'nw-namenote', '你的名字');
  await p.keyboard.press('Escape'); await p.mouse.click(5, 5); await press(p, '#nw-namenote [data-frame-close]');
  ok(await count(p, '#nw-namenote') === 1 && (await p.textContent('#nw-namenote [data-fhint]')).includes('請按「知道了」'), `[${w} 你的名字] 鎖住：Esc、點外面、關閉都關不掉`);
  await p.click('#nw-namenote [data-ok]');
  await look(p, w, 'nw-pack', '新手禮包', 'M');
  ok(await count(p, '#nw-pack .nwf-rows>div') === 5, `[${w} 禮包] 5 樣東西`);
  await p.mouse.click(5, 5); ok(await count(p, '#nw-pack') === 1, `[${w} 禮包] 點外面不關`);
  const n0 = await nwOf(p); await tabInside(p, 'nw-pack', `[${w} 禮包]`);
  await p.keyboard.press('Escape'); await gone(p, 'nw-pack', `[${w} 禮包 Esc＝知道了]`);
  ok(n0.starterPack === 1 && n0.nameNote === 1, `[${w}] 兩個旗標都記下了`);
  ok(p.errs.length === 0, `[${w} 第一次] 沒有 JS 錯誤 ${p.errs.join('|')}`);
  await p.close();
}

async function battle(b, w, h) {
  const p = await open(b, { width: w, height: h });
  const go = async () => {
    await toBuilding(p, 'board'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(300); await popups(p);
    await p.click('.qs[data-q^="grass:coo:"]'); await p.click('[data-go]'); await p.click('[data-act="startroom"], [data-pstart]');
    for (let i = 0; i < 20 && !(await p.$('#nwb-quit')); i++) { const x = await p.$('#nw-intro [data-next], #hd-help [data-hd-ok]'); if (x) await x.click(); await p.waitForTimeout(400); }
    await p.waitForSelector('#nwb-quit');
  };
  const quit = async () => { await p.evaluate(() => document.getElementById('nwb-quit').click()); await p.waitForTimeout(450); };
  const S = () => p.evaluate(() => ({ over: window.__NWB.S.over, down: window.__NWB.S.me.down }));
  const onInput = () => hasFocus(p, '#nwb-in');
  await go(); await quit();
  await look(p, w, 'nwb-ask', '撤退');
  await at(p, '#nwb-ask [data-fdanger]', SPEC[w].S.d, `[${w} 撤退] 紅框`);
  await quit(); ok(await count(p, '#nwb-ask') === 1, `[${w} 撤退] 不會開兩個`);
  await p.click('#nwb-ask [data-stay]'); await p.waitForTimeout(100);
  ok(await count(p, '#nwb-ask') === 0 && !(await S()).over && await onInput(), `[${w} 撤退] 留下來：戰鬥繼續、焦點回輸入框`);
  await quit(); await p.keyboard.press('Escape'); await p.waitForTimeout(100);
  ok(await count(p, '#nwb-ask') === 0 && !(await S()).over && await onInput(), `[${w} 撤退] Esc＝留下來`);
  await quit();
  await p.evaluate(() => { const s = window.__NWB.S, i = document.getElementById('nwb-in'); s.me.down = true; s.downAt = performance.now() / 1000; s.me.downUntil = s.downAt + 0.3; i.disabled = true; });
  await p.waitForTimeout(900);
  ok(!(await S()).down && await p.evaluate(() => document.getElementById('nwb-ask').contains(document.activeElement)), `[${w} 撤退] 站起來不搶焦點`);
  await p.click('#nwb-ask [data-stay]'); await p.waitForTimeout(100); ok(await onInput(), `[${w} 撤退] 關窗後焦點還給輸入框`);
  await quit(); await p.evaluate(() => { window.__NWB.S.T0 -= 100000; }); await p.waitForTimeout(300);
  ok((await S()).over && await count(p, '#nwb-ask') === 0, `[${w} 撤退] 戰鬥自己結束：窗收掉`);
  await quit(); ok(await count(p, '#nwb-ask') === 0, `[${w} 撤退] 已經結束就不開`);
  const home = async () => { await p.waitForSelector('#nw-result', { timeout: 8000 }); await p.waitForTimeout(1500); await p.click('#nw-result [data-close]'); await p.waitForTimeout(600); await popups(p); if (await p.$('[data-act="hub"]')) await p.click('[data-act="hub"]'); await p.waitForTimeout(800); await popups(p); };
  await home(); await go(); await quit();
  await p.evaluate(() => document.getElementById('nwb-root').remove()); await p.waitForTimeout(100);
  ok(await count(p, '#nwb-ask') === 0, `[${w} 撤退] 戰鬥畫面被拆掉：窗跟著收`);
  await p.close();
  const q = await open(b, { width: w, height: h });
  await toBuilding(q, 'board'); await q.waitForSelector('#nwbd-board'); await q.waitForTimeout(300); await popups(q);
  await q.click('.qs[data-q^="grass:coo:"]'); await q.click('[data-go]'); await q.click('[data-act="startroom"], [data-pstart]');
  for (let i = 0; i < 20 && !(await q.$('#nwb-quit')); i++) { const x = await q.$('#nw-intro [data-next], #hd-help [data-hd-ok]'); if (x) await x.click(); await q.waitForTimeout(400); }
  await q.click('#nwb-quit'); await q.waitForTimeout(450); await q.click('#nwb-ask [data-retreat]');
  ok(await q.evaluate(() => window.__NWB.S.over) && await count(q, '#nwb-ask') === 0, `[${w} 撤退] 紅框才結束`);
  await q.waitForSelector('#nw-result', { timeout: 8000 });
  ok(q.errs.length === 0, `[${w} 撤退] 沒有 JS 錯誤 ${q.errs.join('|')}`);
  await q.close();
}

(async () => {
  const b = await chromium.launch();
  const only = process.env.ONLY ? process.env.ONLY.split(',') : null;
  const run = async (name, f) => { if (only && !only.includes(name)) return; try { await f(); } catch (e) { ok(false, name + '：' + e.message.split('\n').slice(0, 6).join(' / ')); } };
  try {
    for (const [w, h] of SIZES) {
      for (const [name, f] of [['inputs', inputs], ['doors', doors], ['voucher', voucher], ['quests', quests]]) {
        await run(name, async () => { const p = await open(name === 'voucher' ? slow(b) : b, { width: w, height: h }); try { await f(p, w); ok(p.errs.length === 0, `[${w} ${name}] 沒有 JS 錯誤 ${p.errs.join('|')}`); } finally { await p.close(); } });
      }
      await run('first', () => firstTime(b, w, h));
      await run('battle', () => battle(b, w, h));
    }
  } finally { await b.close(); }
  console.log(`PASS ${passes}　FAIL ${fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

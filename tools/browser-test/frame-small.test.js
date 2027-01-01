/* 介面範本的小視窗：收到禮物、新手說明，以及外殼為它們補的能力（疊放、雙擊、焦點、輸入框、提示條）。
   座標照 docs/UI-ART-SPEC.md「介面範本」寫死在下面，不從畫面程式讀。大範本與任務面板在 frame.test.js。
   用法：TH_BASE=http://localhost:8811 node tools/browser-test/frame-small.test.js <截圖資料夾> */
const { chromium } = require('playwright');
const { openGame } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || require('os').tmpdir();
let fails = 0, passes = 0; const ok = (c, m) => { if (c) passes++; else fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

/* 左,上,寬,高。c 關閉、m 主要、s 次要（小視窗的次要規格表沒列：跟主要隔 12px，同中範本） */
const SPEC = {
  1366: { c: [823, 246, 104, 36], m: [767, 480, 160, 44], s: [625, 480, 130, 44] },
  1093: { c: [686, 169, 104, 36], m: [630, 403, 160, 44], s: [488, 403, 130, 44] },
  390: { c: [284, 264, 84, 36], m: [208, 538, 160, 44], s: [76, 538, 124, 44] }
};
/* 新手說明用中尺寸：舊版 1366 寬不用捲就看得完，不能比它差 */
const MID = {
  1366: { c: [943, 116, 104, 36], m: [887, 610, 160, 44], s: [745, 610, 130, 44] },
  1093: { c: [806, 39, 104, 36], m: [750, 533, 160, 44], s: [608, 533, 130, 44] },
  390: { c: [290, 18, 84, 36], m: [214, 772, 160, 44], s: [82, 772, 124, 44] }
};
const SIZES = [[1366, 768], [1093, 614], [390, 844]];
const KEYS = ['hub', 'academy', 'board', 'board2', 'bag', 'title', 'book', 'mail', 'notice', 'forge', 'rank', 'storage', 'shop', 'gift', 'battle'];

const open = async (b, vp) => {
  const p = await openGame(b, { out: OUT, viewport: vp, unread: false, events: false });
  await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(1200);
  for (let i = 0; i < 8; i++) { const x = await p.$('#nw-qcatch [data-x], #nw-pickgreen [data-x], #nw-gift [data-ok], #hd-help [data-hd-ok]'); if (!x) break; await x.click(); await p.waitForTimeout(250); }
  /* 用真的 installGift／installIntro 配假的 X：看過沒、存了幾次、禮物收了幾次都數得到 */
  await p.evaluate(async () => {
    const { installIntro } = await import('/screens/intro.js'), { installGift } = await import('/screens/gift.js'), { esc } = await import('/core/util/esc.js');
    window.__done = []; window.__saved = 0;
    const X = window.__X = { escHtml: esc, nw: { intro: {}, hunts: 0 }, saveNw: () => window.__saved++ };
    installGift(X);
    window.__intro = (key, loot) => { window.__NW_NOINTRO__ = false; window.__NW_LOOT__ = loot; X.nw.intro = {}; installIntro(X); X.introOnce(key).then(() => window.__done.push(key)); window.__NW_NOINTRO__ = true; };
    window.__gift = (g, n) => X.showGift(Object.assign({ title: '字元 ×50', note: '字元是新世界的貨幣，之後可以買東西、打造裝備。', icon: '🪙' }, g)).then(() => window.__done.push(n || 'g'));
  });
  return p;
};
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
const count = (p, sel) => p.$$eval(sel, e => e.length);
const done = p => p.evaluate(() => window.__done.join());
/* 關掉後的 then 晚一拍才跑：等它跑完再清，舊的紀錄才不會漏進下一題 */
const reset = p => p.evaluate(async () => { document.querySelectorAll('.nwf').forEach(e => e._close()); await new Promise(r => setTimeout(r)); window.__done = []; window.__saved = 0; window.__did = []; });
const center = (p, sel) => p.evaluate(s => { const l = document.querySelectorAll(s), b = l[l.length - 1].getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }, sel);
const dbl = async (p, sel) => { const [x, y] = await center(p, sel); await p.mouse.dblclick(x, y); await p.waitForTimeout(100); };
const tabInside = async (p, id, tag) => { let inside = true; for (let i = 0; i < 6; i++) { await p.keyboard.press(i % 2 ? 'Shift+Tab' : 'Tab'); inside = inside && await p.evaluate(id => [...document.querySelectorAll('#' + id)].pop().contains(document.activeElement), id); } ok(inside, `${tag} Tab 不跑出去`); };
const GIFTS = { 武器: { weapon: 'testblade', dark: true, title: '測試者之刃', note: '謝謝你提前來測試新世界！這把武器只有搶先體驗的獵人才有。' }, 箱子: { giftbox: 1, title: '禮物加碼，補給你！', note: '回復藥、改名卡' }, 裝備: { gear: 'coo_hat', title: '咕咕帽', note: '收進背包了。' }, 道具: { itemPx: 'renameCard', title: '回復藥 ×3', note: '收進背包了。' }, 字元: {} };

(async () => {
  const b = await chromium.launch();
  try {
    for (const [w, h] of SIZES) {
      const p = await open(b, { width: w, height: h }), S = SPEC[w];
      /* 1. 收到禮物 */
      for (const [name, g] of Object.entries(GIFTS)) {
        await p.evaluate(g => { window.__gift(g); }, g); await p.waitForTimeout(650);
        const tag = `[${w} 禮物 ${name}]`, m = await measure(p, 'nw-gift');
        await at(p, '#nw-gift [data-frame-close]', S.c, `${tag} 關閉`); await at(p, '#nw-gift [data-ok]', S.m, `${tag} 收下`); await at(p, '#nw-gift [data-fsec]', null, `${tag} 次要`);
        await audit(p, 'nw-gift', tag); console.log(`MEASURE ${w} 禮物-${name} ${m.sh}/${m.ch}${m.sh > m.ch + 1 ? ' 要捲' : ''}`);
        if (name === '武器') ok(await count(p, '#nw-gift .dkp') > 0 && await count(p, '#nw-gift canvas') > 0, `${tag} 黑色粒子與武器圖都在`);
        await p.screenshot({ path: `${OUT}/small-gift-${name}-${w}.png` });
        await reset(p);
      }
      await p.evaluate(() => { window.__gift({}); }); await p.mouse.click(5, 5);
      ok(await count(p, '#nw-gift') === 1 && await done(p) === '', `[${w}] 禮物：點外面不關`);
      await tabInside(p, 'nw-gift', `[${w} 禮物]`);
      await p.keyboard.press('Escape'); ok(await count(p, '#nw-gift') === 0 && await done(p) === 'g', `[${w}] 禮物：Esc＝收下，done 一次`);
      await reset(p); await p.evaluate(() => { window.__gift({}); }); await p.click('#nw-gift [data-frame-close]'); await p.waitForTimeout(50);
      ok(await count(p, '#nw-gift') === 0 && await done(p) === 'g', `[${w}] 禮物：關閉＝收下，done 一次`);
      /* 2. 新手說明：每一頁 */
      const keys = KEYS.concat(await p.evaluate(async () => Object.keys((await import('/screens/intro-mon.js')).monIntros())));
      for (const [key, loot] of keys.map(k => [k, true]).concat([['forge', false]])) {
        await reset(p); await p.evaluate(([k, l]) => window.__intro(k, l), [key, loot]);
        for (let page = 0; page < 6 && await count(p, '#nw-intro'); page++) {
          const tag = `[${w} 說明 ${key}${loot ? '' : '舊'} ${page + 1}]`, m = await measure(p, 'nw-intro'), pages = Number((/^\d+\/(\d+)/.exec(m.say) || [])[1] || 1), over = m.sh > m.ch + 1;
          await at(p, '#nw-intro [data-frame-close]', MID[w].c, `${tag} 關閉`); await at(p, '#nw-intro [data-next]', MID[w].m, `${tag} 主要`); await at(p, '#nw-intro [data-fsec="0"]', page ? MID[w].s : null, `${tag} 上一頁`);
          await audit(p, 'nw-intro', tag);
          console.log(`MEASURE ${w} ${key}${loot ? '' : '舊'}-${page + 1} ${m.sh}/${m.ch}${over ? ' 要捲' : ''}`);
          if (w !== 390) ok(m.sh <= m.ch, `${tag} 不用捲就看完 ${m.sh}/${m.ch}`);
          ok((m.tab === '0') === over && m.say === [pages > 1 ? `${page + 1}/${pages}` : '', over ? '往下捲還有' : ''].filter(Boolean).join('　'), `${tag} 說明欄「${m.say}」、捲動區${over ? '可聚焦' : '不用聚焦'}`);
          if (key === 'hub' || (over && page === 0)) await p.screenshot({ path: `${OUT}/small-intro-${key}-${page + 1}-${w}.png` });
          if (page + 1 >= pages) break;
          await p.evaluate(() => { document.querySelector('#nw-intro [data-fbody]').scrollTop = 999; });
          await p.click('#nw-intro [data-next]');
          ok(await p.$eval('#nw-intro [data-fbody]', e => e.scrollTop) === 0, `${tag} 換頁捲回最上面`);
        }
      }
      await reset(p); await p.evaluate(() => window.__intro('hub', true)); await p.mouse.click(5, 5);
      ok(await count(p, '#nw-intro') === 1, `[${w}] 說明：點外面不關`);
      await tabInside(p, 'nw-intro', `[${w} 說明]`);
      await p.click('#nw-intro [data-next]'); await p.click('#nw-intro [data-fsec="0"]');
      ok((await p.textContent('#nw-intro [data-fhint]')) === '1/3' && await count(p, '#nw-intro [data-fsec]') === 0, `[${w}] 說明：上一頁回到第 1 頁`);
      await p.keyboard.press('Escape');
      ok(await count(p, '#nw-intro') === 0 && await done(p) === 'hub' && await p.evaluate(() => window.__X.nw.intro.hub === 1 && window.__saved === 1), `[${w}] 說明：Esc＝跳過，記看過、存一次、res 一次`);
      await reset(p); await p.evaluate(() => window.__intro('mon_wolf', true));
      ok((await p.textContent('#nw-intro [data-next]')) === '知道了' && (await p.textContent('#nw-intro [data-fhint]')).indexOf('/') < 0 && await count(p, '#nw-intro [data-fbody] br') === 2, `[${w}] 只有一頁：知道了、不寫頁數、<br> 留著`);
      /* 3. 提示條：中、小開著時看得到，而且不蓋到按鈕 */
      for (const size of ['M', 'S']) {
        await reset(p);
        await p.evaluate(async size => { const { openFrame } = await import('/screens/frame.js'); openFrame({ id: 'fz', size, title: '提示條', body: () => '內容', main: () => ({ text: '兌換' }), secondary: () => [{ text: '先不要' }] }); (await import('/oldworld/ui.js')).toast('這是一則提示，內容比較長一點，看看會不會蓋到按鈕', 5000); }, size);
        await p.waitForTimeout(300);
        const r = await p.evaluate(() => {
          const t = document.getElementById('toast'), a = t.getBoundingClientRect(), l = [...document.querySelectorAll('#fz .nwf-head button, #fz .nwf-ft button')].filter(e => e.getClientRects().length);
          t.style.pointerEvents = 'auto'; const onTop = t.contains(document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2)); t.style.pointerEvents = '';
          return { onTop, inside: a.top >= 0 && a.bottom <= innerHeight, hit: l.filter(e => { const c = e.getBoundingClientRect(); return Math.min(a.right, c.right) > Math.max(a.left, c.left) && Math.min(a.bottom, c.bottom) > Math.max(a.top, c.top); }).length };
        });
        ok(r.onTop && r.inside && r.hit === 0, `[${w} ${size}] 提示條在最上面、不蓋按鈕 ${JSON.stringify(r)}`);
        await p.screenshot({ path: `${OUT}/small-toast-${size}-${w}.png` });
        await p.evaluate(() => document.getElementById('toast').classList.add('hidden'));
      }
      ok(p.errs.length === 0, `[${w}] 沒有 JS 錯誤 ${p.errs.join('|')}`);
      await p.close();
    }

    const p = await open(b, { width: 1366, height: 768 });
    /* 4. 雙擊 */
    await p.evaluate(() => window.__intro('hub', true)); await p.waitForTimeout(500); await dbl(p, '#nw-intro [data-next]');
    ok((await p.textContent('#nw-intro [data-fhint]')) === '2/3', '雙擊「下一頁」不會跳過一頁');
    await p.waitForTimeout(500); await p.click('#nw-intro [data-next]'); ok((await p.textContent('#nw-intro [data-fhint]')) === '3/3', '停一下再按：照常換頁');
    await reset(p); await p.evaluate(() => { window.__gift({}, 'a').then(() => window.__gift({}, 'b')); }); await p.waitForTimeout(500); await dbl(p, '#nw-gift [data-ok]');
    ok(await done(p) === 'a' && await count(p, '#nw-gift') === 1, '連跳的兩個禮物：雙擊只收第一個');
    await reset(p); await p.evaluate(() => { window.__gift({}, 'a'); window.__gift({}, 'b'); }); await p.waitForTimeout(600);
    ok(await count(p, '#nw-gift') === 2, '兩個禮物疊著（不會把前一個關掉）');
    await dbl(p, '#nw-gift [data-ok]');
    ok(await done(p) === 'b' && await count(p, '#nw-gift') === 1, '疊著的禮物：雙擊只收上面那個');
    await p.waitForTimeout(500); await p.click('#nw-gift [data-ok]'); ok(await done(p) === 'b,a' && await count(p, '#nw-gift') === 0, '再按一次收下面那個，各一次');
    await reset(p); await p.evaluate(() => { window.__gift({}, 'a'); window.__gift({}, 'b'); }); await p.waitForTimeout(600); await dbl(p, '#nw-gift [data-frame-close]');
    ok(await done(p) === 'b' && await count(p, '#nw-gift') === 1, '雙擊「關閉」也只收一個');
    await p.keyboard.press('Escape'); ok(await done(p) === 'b,a', 'Esc 一次一個');
    /* 5. 疊放：蓋在 98 的舊視窗上；大範本維持 80 */
    await reset(p);
    await p.evaluate(() => { const d = document.createElement('div'); d.id = 'old98'; d.style.cssText = 'position:fixed;inset:0;z-index:98;background:#123'; document.body.appendChild(d); window.__gift({}); });
    ok(await p.$eval('#nw-gift [data-ok]', e => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === e; }), '禮物蓋得住 z-index 98 的舊視窗');
    await p.evaluate(() => document.getElementById('old98').remove());
    await reset(p); await p.keyboard.press('j'); await p.waitForSelector('#nw-quests'); await p.evaluate(() => { window.__gift({}); });
    ok(await p.$eval('#nw-quests', e => getComputedStyle(e).zIndex) === '80' && await p.$eval('#nw-gift', e => getComputedStyle(e).zIndex) === '99', '大範本 80、小範本 99');
    await tabInside(p, 'nw-gift', '任務面板上的禮物'); await p.keyboard.press('Escape');
    ok(await count(p, '#nw-gift') === 0 && await count(p, '#nw-quests') === 1, '任務面板上的禮物：Esc 只收禮物');
    ok(await p.evaluate(() => document.getElementById('nw-quests').contains(document.activeElement)), '上層關掉後焦點交給下面的外殼');
    await p.keyboard.press('Escape'); ok(await count(p, '#nw-quests') === 0, '再按一次關任務面板（禮物沒把它的 Esc 吃掉）');
    /* 6. 新參數 */
    await reset(p);
    await p.evaluate(async () => {
      const { openFrame } = await import('/screens/frame.js'); window.__open = openFrame;
      window.__keys = []; addEventListener('keydown', e => window.__keys.push(e.key));
      openFrame({ id: 'fz', size: 'S', title: '掛鉤', outside: false, body: () => '', main: () => ({ text: '甲', hook: 'ok' }), secondary: () => [{ text: '乙', hook: 'close' }, { text: '丙', hook: 'a"b' }] });
    });
    ok(await count(p, '#fz [data-fmain][data-ok]') === 1 && await count(p, '#fz [data-close]') === 0 && await p.$$eval('#fz [data-fsec]', l => l.every(e => e.attributes.length <= 4)), 'hook 只加 data-ok；close 與怪字不加');
    await p.mouse.click(5, 5); ok(await count(p, '#fz') === 1, 'outside:false 點外面不關');
    /* 用 Enter 打開、焦點要放主要鈕：同一下不能按下去；按住的連發也不行 */
    await reset(p); await p.evaluate(() => { window.__go = e => { if (e.key !== 'Enter') return; removeEventListener('keydown', window.__go); window.__open({ id: 'fz', size: 'S', title: '焦點', focus: 'main', body: () => '', main: () => ({ text: '甲', do: () => window.__did.push('main') }) }); }; addEventListener('keydown', window.__go); });
    await p.keyboard.down('Enter'); await p.waitForTimeout(60); await p.keyboard.down('Enter'); await p.keyboard.up('Enter'); await p.waitForTimeout(60);
    ok(await p.evaluate(() => window.__did.length === 0 && document.activeElement.hasAttribute('data-fmain')), '用 Enter 打開、焦點在主要鈕：同一下與連發都沒按到');
    await p.keyboard.press('Enter'); ok(await p.evaluate(() => window.__did.join() === 'main'), '放開再按 Enter 才按到');
    /* 有輸入框：不重畫、字和錯誤訊息留著、打字不傳出去、Enter 關窗後不會再按到打開它的那顆 */
    await reset(p);
    await p.evaluate(() => {
      const o = document.createElement('button'); o.id = 'opener'; o.textContent = '開'; o.style.cssText = 'position:fixed;left:0;top:0;z-index:200'; document.body.appendChild(o);
      o.onclick = () => { window.__did.push('open'); const f = window.__open({ id: 'fz', size: 'S', title: '輸入', still: true, restore: true, focus: '[data-in]', body: () => '<input data-in><p data-err></p>', main: () => ({ text: '送出', do: () => { f.el.querySelector('[data-err]').textContent = '不對喔'; } }), onDraw: el => el.querySelector('[data-in]').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) f.close(); }) }); };
    });
    await p.click('#opener'); await p.keyboard.type('abj'); await p.click('#fz [data-fmain]');
    ok(await p.$eval('#fz [data-in]', e => e.value) === 'abj' && await p.textContent('#fz [data-err]') === '不對喔', 'still：按主要不重畫，字和錯誤訊息都在');
    ok(await p.evaluate(() => window.__keys.filter(k => k === 'a' || k === 'j').length === 0) && await count(p, '#nw-quests') === 0, 'still：打字的按鍵沒傳到外面的快捷鍵');
    await p.evaluate(() => { window.__keys = []; }); await p.focus('#fz [data-in]'); await p.keyboard.press('Enter'); await p.waitForTimeout(100);
    ok(await count(p, '#fz') === 0 && await p.evaluate(() => window.__keys.length === 0 && window.__did.join() === 'open' && document.activeElement.id === 'opener'), 'Enter 送出：外面沒收到、沒有又打開、焦點一律還回去');
    await p.evaluate(() => document.getElementById('opener').remove());
    /* 內容放不下：鍵盤捲得動 */
    await reset(p); await p.evaluate(() => window.__open({ id: 'fz', size: 'S', title: '很長', body: () => '很長的一段話。'.repeat(120) }));
    await p.keyboard.press('Tab'); await p.keyboard.press('Tab');
    ok(await p.evaluate(() => document.activeElement.hasAttribute('data-fbody')), '捲動區在 Tab 圈裡');
    await p.keyboard.press('PageDown'); await p.waitForTimeout(400);
    ok(await p.$eval('#fz [data-fbody]', e => e.scrollTop > 0) && await p.textContent('#fz [data-fhint]') === '往下捲還有', 'PageDown 捲得動、說明欄寫「往下捲還有」');
    ok(await p.$eval('#fz [data-fbody]', e => getComputedStyle(e).outlineStyle === 'solid'), '捲動區有焦點框');
    ok(p.errs.length === 0, '沒有 JS 錯誤 ' + p.errs.join('|'));
    await p.close();
  } finally { await b.close(); }
  console.log(`PASS ${passes}　FAIL ${fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

/* 介面範本（大、中、小）與任務面板：按鈕座標跟 docs/UI-ART-SPEC.md「介面範本」的數字比（寫死在下面，不從畫面程式讀），
   再查重疊、金色最多一顆、橫向溢出、切字、Esc／Tab／焦點、捲動位置，以及任務右下按鈕每一種去處。
   用法：TH_BASE=http://localhost:8811 node tools/browser-test/frame.test.js <截圖資料夾> */
const { chromium } = require('playwright');
const { openGame } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || require('os').tmpdir();
let fails = 0, passes = 0; const ok = (c, m) => { if (c) passes++; else fails++; console.log((c ? 'PASS ' : 'FAIL ') + m); };

/* 左,上,寬,高。c 關閉、m 主要、s 次要、s1 第二顆次要、d 不能復原；中的 d 由大、小的排法推出來（規格表沒列） */
const SPEC = {
  1366: { L: { c: [1234, 24, 104, 36], m: [1178, 696, 160, 44], s: [1036, 696, 130, 44], s1: [894, 696, 130, 44], d: [28, 696, 130, 44] },
    M: { c: [943, 116, 104, 36], m: [887, 610, 160, 44], s: [745, 610, 130, 44], s1: [603, 610, 130, 44], d: [319, 610, 130, 44] },
    S: { c: [823, 246, 104, 36], m: [767, 480, 160, 44], d: [439, 480, 130, 44] } },
  1093: { L: { c: [961, 24, 104, 36], m: [905, 542, 160, 44], s: [763, 542, 130, 44], s1: [621, 542, 130, 44], d: [28, 542, 130, 44] },
    M: { c: [806, 39, 104, 36], m: [750, 533, 160, 44], s: [608, 533, 130, 44], s1: [466, 533, 130, 44], d: [182, 533, 130, 44] },
    S: { c: [686, 169, 104, 36], m: [630, 403, 160, 44], d: [302, 403, 130, 44] } },
  390: { L: { c: [290, 18, 84, 36], m: [214, 772, 160, 44], s: [82, 772, 124, 44], d: [16, 772, 124, 44] },
    M: { c: [290, 18, 84, 36], m: [214, 772, 160, 44], s: [82, 772, 124, 44], d: [16, 772, 124, 44] },
    S: { c: [284, 264, 84, 36], m: [208, 538, 160, 44], d: [22, 538, 124, 44] } }
};
const SIZES = [[1366, 768], [1093, 614], [390, 844]], EXTRA = [[1024, 768], [768, 1024], [720, 480], [360, 740], [320, 640]];
const STAGES = ['1', '2a', '2b', '3a', '3s', '3q'];
const HOOK = { c: '[data-frame-close]', m: '[data-fmain]', s: '[data-fsec="0"]', s1: '[data-fsec="1"]', d: '[data-fdanger]' };

const open = async (b, vp, nw) => {
  const p = await openGame(b, { out: OUT, viewport: vp, stages: STAGES, flags: { __BOARD_ROT__: true }, nw, unread: false, events: false });
  await p.waitForFunction(() => window.__NWG, null, { timeout: 15000 }); await p.waitForTimeout(1200); await popups(p);
  return p;
};
const popups = async p => { for (let i = 0; i < 8; i++) { const x = await p.$('#nw-qcatch [data-x], #nw-pickgreen [data-x], #nw-gift [data-ok], #hd-help [data-hd-ok]'); if (!x) return; await x.click(); await p.waitForTimeout(250); } };
const openQ = async p => { await p.keyboard.press('j'); await p.waitForSelector('#nw-quests [data-fbody]'); await p.waitForTimeout(150); };
const rectOf = (p, root, sel) => p.evaluate(([r, s]) => { const e = document.querySelector(r + ' ' + s); if (!e || !e.getClientRects().length) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.width, b.height].map(v => Math.round(v * 100) / 100); }, [root, sel]);
const at = async (p, root, key, want, tag) => {
  const r = await rectOf(p, root, HOOK[key]);
  if (!want) return ok(r === null, `${tag} 沒有 ${key}`);
  ok(!!r && r.every((v, i) => Math.abs(v - want[i]) < 1), `${tag} ${key} ${r} ＝ ${want}`);
};

/* 版面健檢：重疊、金色、橫向溢出、超出畫面、切字、字級 */
const audit = async (p, root, tag) => {
  const bad = await p.evaluate(sel => {
    const el = document.querySelector(sel), out = [], seen = e => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
    const btns = [...el.querySelectorAll('.nwf-head button, .nwf-tabs button, .nwf-sws button, .nwf-ft button')].filter(seen);
    const boxes = [...btns, ...el.querySelectorAll('.nwf-say')].filter(seen).filter(e => e.textContent.trim()).map(e => ({ n: e.textContent.trim().slice(0, 12), r: e.getBoundingClientRect() }));
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) { const a = boxes[i].r, c = boxes[j].r; if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 0.5 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 0.5) out.push('重疊 ' + boxes[i].n + '／' + boxes[j].n); }
    const gold = [...el.querySelectorAll('button')].filter(seen).filter(e => getComputedStyle(e).backgroundColor === 'rgb(232, 182, 76)').length;
    if (gold > 1) out.push('金色 ' + gold);
    [document.documentElement, el, ...el.querySelectorAll('.nwf-box, .nwf-head, .nwf-tabs, .nwf-sws, .nwf-body, .nwf-ft')].filter(seen).forEach(e => { if (e.scrollWidth > e.clientWidth + 1) out.push('橫向溢出 ' + (e.className || e.tagName) + ' ' + e.scrollWidth + '>' + e.clientWidth); });
    [el.querySelector('.nwf-box'), ...btns].forEach(e => { const r = e.getBoundingClientRect(); if (r.left < -0.5 || r.right > innerWidth + 0.5 || r.top < -0.5 || r.bottom > innerHeight + 0.5) out.push('超出畫面 ' + (e.textContent.trim().slice(0, 12))); });
    el.querySelectorAll('.nwf-btn, .nwf-tab, .nwf-t, .nwf-say, .nwf-sw b, .nwf-sw em, .nwf-coin, .nwq-tx, .nwq-r, .nwq-drow span, .nwq-drow small').forEach(e => { if (!seen(e)) return; const badge = e.classList.contains('nwf-tab'); if (!badge && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1) && getComputedStyle(e).display !== 'inline') out.push('切字 ' + e.textContent.trim().slice(0, 16) + ` ${e.scrollWidth}x${e.scrollHeight}>${e.clientWidth}x${e.clientHeight}`); });
    el.querySelectorAll('.nwf-tab').forEach(t => { const box = t.getBoundingClientRect(); [...t.childNodes].filter(n => n.nodeName !== 'I' && !(n.classList && n.classList.contains('nwf-dot'))).forEach(n => { const g = document.createRange(); g.selectNodeContents(n); [...g.getClientRects()].forEach(r => { if (r.left < box.left - 0.5 || r.right > box.right + 0.5) out.push('分頁字超出 ' + t.textContent); }); }); });
    const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) { const e = n.parentElement; if (n.textContent.trim() && seen(e) && parseFloat(getComputedStyle(e).fontSize) < 14.9) out.push('字太小 ' + n.textContent.trim().slice(0, 12)); }
    /* ◀ ▶ 的點擊範圍，以及切換條不能蓋到內容第一排 */
    const min = innerWidth < 700 ? [40, 36] : [36, 36];
    el.querySelectorAll('.nwf-sw button').forEach(e => { const r = e.getBoundingClientRect(); if (r.width < min[0] - 0.5 || r.height < min[1] - 0.5) out.push(`切換鈕太小 ${r.width}x${r.height}`); });
    const sws = el.querySelector('.nwf-sws'), body = el.querySelector('.nwf-body'), first = body.firstElementChild;
    if (seen(sws) && first && body.scrollTop === 0 && first.getBoundingClientRect().top < sws.getBoundingClientRect().bottom - 0.5) out.push('切換條蓋到內容');
    /* 同一頁任務卡的字要對齊；進度一律半形 */
    if (new Set([...el.querySelectorAll('.nwq-ct')].filter(seen).map(e => Math.round(e.getBoundingClientRect().left))).size > 1) out.push('任務卡字沒對齊');
    if (/\d／\+?\d/.test(el.textContent)) out.push('全形進度');
    return out;
  }, root);
  ok(bad.length === 0, `${tag} 版面健檢 ${bad.slice(0, 4).join('｜')}`);
};

/* 開一個假的大／中／小。o：much 很多字、off 主要不能按、danger、lock、sec 次要幾顆、noMain */
const fake = (p, o) => p.evaluate(async o => {
  const { openFrame } = await import('/screens/frame.js');
  window.__did = [];
  const tabs = ['主線', '每週', '支線', '完成了'].map((name, i) => ({ k: 't' + i, name, short: name.slice(0, 2), badge: ['2', '1/3', '12', '32'][i], dot: i === 0 }));
  window.__fz = openFrame({
    id: o.id || 'fz', icon: '🔧', title: '冒險者公會・委託板', short: '委託板', size: o.size, tab: 't0',
    tabs: o.size === 'L' ? () => tabs : undefined,
    switches: o.size !== 'S' ? () => [{ k: 'a', name: '地區', value: '迷霧森林', prev() {}, next() {} }, { k: 'b', name: '難度', value: '一般', prev() {}, next() {} }] : undefined,
    coin: () => 123456,
    body: k => `<p data-k="${k}">內容 ${k}</p>` + (o.much ? Array.from({ length: 60 }, (_, i) => `<button type="button" data-qpick="x${i}" style="display:block;width:100%;height:60px">第 ${i} 列：很長很長的一段說明文字很長很長的一段說明文字很長很長</button>`).join('') : ''),
    main: o.noMain ? undefined : () => ({ text: '換成新的裝備吧', on: !o.off, why: '要先選一個，才能按這一顆', do: () => window.__did.push('main'), class: 'nw-big', style: 'left:0' }),
    secondary: () => Array.from({ length: o.sec || 0 }, (_, i) => ({ text: ['換一條', '困難說明'][i], do: () => window.__did.push('sec' + i) })),
    danger: o.danger ? () => ({ text: '撤退', do: () => window.__did.push('danger') }) : undefined,
    hint: () => (o.size === 'S' ? '撤退就沒有獎勵喔' : '選一個任務，按「帶我去」。循環任務才能換一條'),   /* 小＋紅框的說明欄只有兩行、約 22 字 */
    lockClose: o.lock ? () => '選好才能繼續' : undefined
  });
}, o);
const closeFake = p => p.evaluate(() => document.querySelectorAll('#fz, #fz2').forEach(e => e._close()));
/* Playwright 的 click 會把 aria-disabled 當成不能按而一直等，灰色的用滑鼠按中心點（順便證明沒被蓋住） */
const press = async (p, sel) => { const r = await p.$eval(sel, e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; }); await p.mouse.click(r[0], r[1]); };
const count = (p, sel) => p.$$eval(sel, e => e.length);
const active = p => p.evaluate(() => { const a = document.activeElement; return { id: (a.closest('.nwf') || {}).id || '', n: a.textContent.trim().slice(0, 14), tag: a.tagName }; });

(async () => {
  const b = await chromium.launch();
  try {
    /* 1. 三種寬度：任務每個分頁、假的大中小 */
    for (const [w, h] of SIZES) {
      const p = await open(b, { width: w, height: h }), S = SPEC[w], phone = w < 700;
      await openQ(p);
      for (const k of ['main', 'weekly', 'side', 'done']) {
        await p.click(`#nw-quests [data-fcat="${k}"]`); await p.waitForTimeout(120);
        const tag = `[${w} 任務 ${k}]`;
        await at(p, '#nw-quests', 'c', S.L.c, tag); await at(p, '#nw-quests', 'm', k === 'main' ? S.L.m : null, tag); await at(p, '#nw-quests', 's', k === 'main' ? S.L.s : null, tag);
        if (k !== 'side') ok(!(await rectOf(p, '#nw-quests', '[data-fsws]')), `${tag} 沒有切換條時，不留一條蓋住內容的空列`);
        await audit(p, '#nw-quests', tag);
        await p.screenshot({ path: `${OUT}/frame-quest-${k}-${w}.png` });
      }
      await p.keyboard.press('Escape');
      for (const size of ['L', 'M', 'S']) {
        const second = size === 'S' ? 0 : phone || size === 'M' ? 1 : 2;
        for (const [name, o] of [['少', {}], ['多', { much: true }], ['停用', { off: true }], ['紅框', { danger: true, sec: 2 }], ['鎖住', { lock: true }], ['沒主要', { noMain: true }]]) {
          await fake(p, Object.assign({ size, sec: size === 'S' ? 0 : phone ? 2 : second }, o));
          const tag = `[${w} ${size} ${name}]`, T = S[size], danger = !!o.danger, hasSec = size !== 'S' && !danger;
          await at(p, '#fz', 'c', T.c, tag);
          await at(p, '#fz', 'm', o.noMain ? null : T.m, tag);
          await at(p, '#fz', 's', hasSec ? T.s : null, tag);
          if (size !== 'S') await at(p, '#fz', 's1', hasSec && !phone && second === 2 ? T.s1 : null, tag);
          await at(p, '#fz', 'd', danger ? T.d : null, tag);
          await audit(p, '#fz', tag);
          if (name === '紅框' || name === '多') await p.screenshot({ path: `${OUT}/frame-${size}-${name}-${w}.png` });
          await closeFake(p);
        }
      }
      if (phone) {
        await fake(p, { size: 'L', sec: 2 });
        ok(await count(p, '#fz [data-fmore]') === 1 && !(await rectOf(p, '#fz', HOOK.s1)), '[390] 第二顆次要收在「⋯」裡');
        await p.click('#fz [data-fmore]'); ok(!!(await rectOf(p, '#fz', HOOK.s1)), '[390] 按「⋯」打開第二顆'); await audit(p, '#fz', '[390 ⋯ 打開]');
        await p.screenshot({ path: `${OUT}/frame-more-390.png` });
        await p.click('#fz [data-fsec="1"]'); ok((await p.evaluate(() => window.__did)).join() === 'sec1', '[390] 第二顆按得到'); await closeFake(p);
      }
      ok(p.errs.length === 0, `[${w}] 沒有 JS 錯誤 ${p.errs.join('|')}`);
      await p.close();
    }

    /* 大範本沒有分頁：分頁列照留一句話，內容和按鈕不往上跳 */
    {
      const p = await open(b, { width: 1366, height: 768 });
      await fake(p, { size: 'L' });
      const withTabs = await rectOf(p, '#fz', '[data-fbody]'); await closeFake(p);
      await p.evaluate(async () => { const { openFrame } = await import('/screens/frame.js'); openFrame({ id: 'fz', title: '信箱', say: '領過的信會留 7 天', body: () => '', main: () => ({ text: '全部領取' }) }); });
      ok((await p.textContent('#fz .nwf-say2')) === '領過的信會留 7 天' && String(await rectOf(p, '#fz', '[data-fbody]')) === String(withTabs), '大範本沒分頁：分頁列放一句話、內容區位置一樣');
      await at(p, '#fz', 'c', SPEC[1366].L.c, '[L 沒分頁]'); await at(p, '#fz', 'm', SPEC[1366].L.m, '[L 沒分頁]'); await audit(p, '#fz', '[L 沒分頁]');
      await p.close();
    }

    /* 2. 別的寬度只查不溢出、按鈕不打架 */
    for (const [w, h] of EXTRA) {
      const p = await open(b, { width: w, height: h });
      await openQ(p);
      for (const k of ['main', 'weekly', 'side', 'done']) { await p.click(`#nw-quests [data-fcat="${k}"]`); await p.waitForTimeout(100); await audit(p, '#nw-quests', `[${w} 任務 ${k}]`); if (k !== 'side') ok(!(await rectOf(p, '#nw-quests', '[data-fsws]')), `[${w} 任務 ${k}] 沒有空的切換列`); if (k === 'main' || k === 'side') await p.screenshot({ path: `${OUT}/frame-quest-${k}-${w}.png` }); }
      await p.keyboard.press('Escape');
      for (const [size, o] of [['L', { sec: 2, much: true }], ['L', { danger: true }], ['L', { lock: true, sec: 2 }], ['M', { sec: 2 }], ['M', { danger: true }], ['S', {}], ['S', { danger: true }]]) {
        await fake(p, Object.assign({ size }, o)); await audit(p, '#fz', `[${w} ${size} ${JSON.stringify(o)}]`); await closeFake(p);
      }
      ok(p.errs.length === 0, `[${w}] 沒有 JS 錯誤 ${p.errs.join('|')}`);
      await p.close();
    }

    /* 3. 說明最長的兩個沒固定地點任務（1-3、3-5）在窄螢幕不能切字 */
    for (const [w, h] of [[390, 844], [360, 740], [320, 640]]) {
      const p = await open(b, { width: w, height: h });
      for (const id of ['1-3', '3-5']) {
        await p.evaluate(id => { const q = window.__NWG.nw.quest; if (!q.all) q.all = q.done.slice(); q.done = q.all.filter(x => x !== id); }, id);
        await openQ(p);
        const d = await p.evaluate(() => ({ off: document.querySelector('#nw-quests [data-fmain]').getAttribute('aria-disabled') === 'true', say: document.querySelector('#nw-quests [data-fhint]').textContent }));
        ok(d.off && d.say.length > 10, `[${w}] ${id} 沒固定地點：帶我去變灰，說明「${d.say}」`);
        await audit(p, '#nw-quests', `[${w} ${id}]`);
        await p.screenshot({ path: `${OUT}/frame-noplace-${id}-${w}.png` });
        await p.keyboard.press('Escape');
      }
      await p.close();
    }

    /* 4. 鍵盤：Esc 一次一層、Tab 不跑出去、lockClose、焦點、左右鍵、捲動位置 */
    {
      const p = await open(b, { width: 1093, height: 614 });
      await fake(p, { size: 'L', sec: 2 }); await fake(p, { size: 'S', id: 'fz2' });
      await p.keyboard.press('Escape');
      ok(await count(p, '#fz2') === 0 && await count(p, '#fz') === 1, '疊兩層：Esc 只關上面那層');
      await p.keyboard.press('Escape'); ok(await count(p, '#fz') === 0, '再按一次才關下面那層');
      await fake(p, { size: 'L', sec: 2 });
      const n = await p.$$eval('#fz button', l => l.filter(x => !x.disabled && x.getClientRects().length).length), seen = new Set(); let inside = true;
      for (let i = 0; i < n + 2; i++) { await p.keyboard.press('Tab'); const a = await active(p); inside = inside && a.id === 'fz'; seen.add(await p.evaluate(() => [...document.querySelectorAll('#fz button')].indexOf(document.activeElement))); }
      ok(inside && seen.size === n, `Tab 繞一圈都在外殼裡（${seen.size}／${n}）`);
      await p.keyboard.press('Shift+Tab'); ok((await active(p)).id === 'fz', 'Shift+Tab 也不跑出去');
      ok(await p.evaluate(() => getComputedStyle(document.activeElement).outlineOffset) === '-6px', '焦點框畫在按鈕裡面');
      await p.focus('#fz [data-fcat="t0"]'); await p.keyboard.press('ArrowRight');
      ok(await p.$eval('#fz [data-fcat="t1"]', e => e.getAttribute('aria-selected') === 'true' && e === document.activeElement), '分頁上按右鍵換到下一頁、焦點跟著');
      await p.keyboard.press('ArrowLeft'); ok(await p.$eval('#fz [data-fcat="t0"]', e => e.getAttribute('aria-selected') === 'true'), '按左鍵換回來');
      await closeFake(p);
      await fake(p, { size: 'M', much: true, sec: 1 });
      await p.$eval('#fz [data-fbody]', e => { e.scrollTop = 900; });
      await p.click('#fz [data-qpick="x17"]'); await p.focus('#fz [data-qpick="x18"]');
      const y = await p.$eval('#fz [data-fbody]', e => e.scrollTop);
      await p.evaluate(() => window.__fz.redraw());
      ok(await p.$eval('#fz [data-fbody]', (e, y) => e.scrollTop === y && y > 0, y) && await p.evaluate(() => document.activeElement.dataset.qpick === 'x18'), `重畫：捲動位置 ${y} 不變、焦點留在同一顆`);
      await p.click('#fz [data-fsec="0"]'); ok(await p.evaluate(() => document.activeElement.hasAttribute('data-fsec')), '按次要後焦點還在同一顆');
      await closeFake(p);
      await fake(p, { size: 'S', lock: true });
      await p.keyboard.press('Escape'); await p.mouse.click(5, 5);
      ok(await count(p, '#fz') === 1 && await p.$eval('#fz [data-frame-close]', e => e.getAttribute('aria-disabled') === 'true') && (await p.textContent('#fz [data-fhint]')) === '選好才能繼續', 'lockClose：Esc、點外面都關不掉，關閉變灰、說明寫原因');
      await closeFake(p);
      /* 有一個任務的進度是「+3／+5」，全開存檔裡它做完了、畫面上遇不到，所以直接問轉換的函式 */
      ok(await p.evaluate(async () => (await import('/screens/quest-cards.js')).half('最高 +3／+5、擋閃 0／20、甲／乙')) === '最高 +3/+5、擋閃 0/20、甲／乙', '進度轉半形：含 +x／+5，一般文句不動');
      /* 鎖住的關閉鈕按得到、但關不掉；灰色主要、紅框一樣只講原因（「⋯」裡的次要在下面手機那段） */
      await p.evaluate(async () => { const { openFrame } = await import('/screens/frame.js'); window.__did = []; const no = k => ({ text: k, on: false, why: k + '的原因', do: () => window.__did.push(k) }); openFrame({ id: 'fz', title: '灰色', body: () => '', hint: () => '平常的話', main: () => no('主要'), danger: () => no('紅框') }); });
      ok((await p.textContent('#fz [data-fhint]')) === '主要的原因', '灰色主要：原因一直寫著');
      await press(p, '#fz [data-fdanger]'); ok((await p.textContent('#fz [data-fhint]')) === '紅框的原因' && (await p.evaluate(() => window.__did.length)) === 0, '灰色紅框：按了只講原因、不執行');
      await p.focus('#fz [data-fmain]'); await p.keyboard.press(' '); ok((await p.evaluate(() => window.__did.length)) === 0, '灰色主要：空白鍵也不執行');
      await closeFake(p);
      await fake(p, { size: 'S', lock: true }); await press(p, '#fz [data-frame-close]');
      ok(await count(p, '#fz') === 1, '鎖住的關閉鈕：按了關不掉'); await closeFake(p);
      await fake(p, { size: 'S' }); await p.mouse.click(5, 5); ok(await count(p, '#fz') === 0, '沒鎖：點外面關掉');
      await fake(p, { size: 'S' }); await p.evaluate(() => { const g = document.createElement('div'); g.id = 'nw-gift'; document.body.appendChild(g); });
      await p.keyboard.press('Escape'); ok(await count(p, '#fz') === 1, '上面蓋著禮物視窗：Esc 讓給它');
      await p.evaluate(() => document.getElementById('nw-gift').remove()); await closeFake(p);
      /* 焦點：鍵盤打開才還回去 */
      await p.evaluate(() => { const o = document.createElement('button'); o.id = 'opener'; o.textContent = '開'; o.style.cssText = 'position:fixed;left:0;top:0;z-index:200'; o.onclick = () => window.__open(); document.body.appendChild(o); });
      await p.evaluate(async () => { const { openFrame } = await import('/screens/frame.js'); window.__open = () => openFrame({ id: 'fz', title: '焦點', size: 'S', body: () => '' }); });
      await p.focus('#opener'); await p.keyboard.press('Shift+Tab'); await p.keyboard.press('Tab'); await p.focus('#opener'); await p.keyboard.press('Enter');
      ok(await count(p, '#fz') === 1 && (await active(p)).id === 'fz', '打開時焦點在外殼');
      await p.keyboard.press('Escape'); ok(await p.evaluate(() => document.activeElement.id === 'opener'), '鍵盤打開的：關掉後焦點回到原本那顆');
      await p.evaluate(() => document.activeElement.blur()); await p.click('#opener'); await p.keyboard.press('Escape');
      ok(await p.evaluate(() => document.activeElement.id !== 'opener'), '滑鼠打開的：不還（按 Enter 不會又打開）');
      await p.evaluate(() => document.getElementById('opener').remove());
      /* 面板開著：方向鍵、Enter、空白鍵不讓村裡的人動 */
      await openQ(p);
      const pos = () => p.evaluate(() => String(window.__NWV.pos()));
      const p0 = await pos();
      for (const k of ['ArrowLeft', 'ArrowDown', 'ArrowDown', 'Enter', ' ']) await p.keyboard.press(k, { delay: 250 });
      ok(await pos() === p0 && await count(p, '#nw-quests') === 1, '面板開著時村裡的人不動 ' + p0);
      /* 選下面的卡片，捲動位置不跳 */
      await p.$eval('#nw-quests [data-fbody]', e => { e.scrollTop = e.scrollHeight; });
      const y0 = await p.$eval('#nw-quests [data-fbody]', e => e.scrollTop);
      await p.click('#nw-quests [data-loop]'); await p.waitForTimeout(100);
      ok(y0 > 0 && Math.abs(await p.$eval('#nw-quests [data-fbody]', e => e.scrollTop) - y0) <= 1, `任務選最下面那張：捲動位置 ${y0} 不跳`);
      ok(await p.$eval('#nw-quests [data-loop]', e => e.getAttribute('aria-pressed') === 'true') && await count(p, '#nw-quests [data-qpick][aria-pressed="true"]') === 1, '一次只選一張');
      ok(p.errs.length === 0, '鍵盤段沒有 JS 錯誤 ' + p.errs.join('|'));
      await p.close();
    }

    /* 手機「⋯」裡灰色的第二顆：說明欄被選單藏著，要先收起來才看得到原因 */
    {
      const p = await open(b, { width: 390, height: 844 });
      await p.evaluate(async () => { const { openFrame } = await import('/screens/frame.js'); window.__did = []; openFrame({ id: 'fz', title: '灰色', body: () => '', hint: () => '平常的話', secondary: () => [{ text: '甲', do: () => window.__did.push('a') }, { text: '乙', on: false, why: '乙的原因', do: () => window.__did.push('b') }] }); });
      await p.click('#fz [data-fmore]'); await press(p, '#fz [data-fsec="1"]');
      const r = await p.evaluate(() => { const q = s => document.querySelector('#fz ' + s); return { did: window.__did.length, open: q('[data-fft]').classList.contains('open'), ex: q('[data-fmore]').getAttribute('aria-expanded'), say: q('[data-fhint]').textContent, vis: getComputedStyle(q('[data-fhint]')).visibility }; });
      ok(r.did === 0 && !r.open && r.ex === 'false' && r.say === '乙的原因' && r.vis === 'visible', '[390] 「⋯」裡灰色的：不執行、選單收起、看得到原因 ' + JSON.stringify(r));
      await p.close();
    }

    /* 支線有灰色任務（森林還沒去過）時的說明，也是最長的一句 */
    for (const [w, h] of [[390, 844], [320, 640]]) {
      const p = await open(b, { width: w, height: h }, { quest: { done: ['1-0', '1-0a', '1-1', '1-2', '1-3'] }, zone: { grass: 3 }, questV: 1 });
      await openQ(p); await p.click('#nw-quests [data-fcat="side"]');
      const badge = await p.$eval('#nw-quests [data-fcat="side"] i', e => e.textContent), far = await count(p, '#nw-quests .nwq-card.far'), say = await p.textContent('#nw-quests [data-fhint]');
      ok(far > 0 && say === `有 ${badge} 個可以做。灰色的要先去過那個地方`, `[${w}] 支線有灰色 ${far} 張：「${say}」`);
      await audit(p, '#nw-quests', `[${w} 支線有灰色]`);
      await p.screenshot({ path: `${OUT}/side-grey-${w}.png` });
      await p.close();
    }

    /* 提示條出現時不能蓋住右下的按鈕 */
    for (const [w, h] of SIZES) {
      const p = await open(b, { width: w, height: h });
      await openQ(p);
      await p.evaluate(async () => (await import('/oldworld/ui.js')).toast('這是一則提示，內容比較長一點，看看會不會蓋到按鈕', 5000)); await p.waitForTimeout(300);
      const r = await p.evaluate(() => {
        const t = document.getElementById('toast'), a = t && t.getBoundingClientRect();
        if (!a || !a.width || !a.height) return { seen: false };
        const l = [...document.querySelectorAll('#nw-quests .nwf-ft button')].filter(e => e.getClientRects().length);
        return { seen: true, hit: l.filter(e => { const c = e.getBoundingClientRect(); return Math.min(a.right, c.right) > Math.max(a.left, c.left) && Math.min(a.bottom, c.bottom) > Math.max(a.top, c.top); }).length,
          top: l.every(e => { const c = e.getBoundingClientRect(); return document.elementFromPoint(c.left + c.width / 2, c.top + c.height / 2) === e; }) };
      });
      ok(r.seen && r.hit === 0 && r.top, `[${w}] 提示條出現時不蓋住右下按鈕 ${JSON.stringify(r)}`);
      await p.screenshot({ path: `${OUT}/frame-toast-${w}.png` });
      await p.close();
    }

    /* 5. 右下按鈕每一種去處、換一條 */
    {
      const p = await open(b, { width: 1366, height: 768 });
      const say = () => p.textContent('#nw-quests [data-fhint]');
      const state = () => p.evaluate(() => { const g = s => { const e = document.querySelector('#nw-quests ' + s); return e ? e.getAttribute('aria-disabled') === 'true' : undefined; }; return { off: g('[data-fmain]'), sec: g('[data-fsec="0"]') }; });
      await openQ(p);
      ok(await count(p, '#nw-quests [data-fbody] [data-goto], #nw-quests [data-fbody] [data-hardgo], #nw-quests [data-fbody] [data-loopgo]') === 0, '卡片上沒有會跳走的掛鉤');
      ok((await state()).sec === true && (await say()).includes('會打開困難的委託板') && !(await say()).includes('換一條'), '困難任務：換一條不能按、平常不寫原因，說明「' + await say() + '」');
      /* 灰色的「換一條」：滑鼠、Enter、空白鍵都只講原因，約 2 秒換回 */
      {
        const why = '先點最下面的 🔁 任務，才能換一條', was = await say(), loop = () => p.evaluate(() => JSON.stringify(window.__NWG.nw.loop)), before = await loop();
        for (const [how, go] of [['滑鼠', () => press(p, '#nw-quests [data-fsec="0"]')], ['Enter', async () => { await p.focus('#nw-quests [data-fsec="0"]'); await p.keyboard.press('Enter'); }], ['空白鍵', async () => { await p.focus('#nw-quests [data-fsec="0"]'); await p.keyboard.press(' '); }]]) {
          await go();
          ok((await say()) === why && (await loop()) === before, `灰色換一條（${how}）：任務沒換、出現原因`);
          await p.waitForTimeout(1500); ok((await say()) === why, `${how}：1.5 秒時原因還在`);
          await p.waitForTimeout(900); ok((await say()) === was, `${how}：約 2 秒後換回原本的話`);
        }
        await press(p, '#nw-quests [data-fsec="0"]'); await p.click('#nw-quests [data-loop]'); const now = await say(); await p.waitForTimeout(2300);
        ok((await say()) === now && now !== why, '原因還沒換回就選別張：舊的計時不會蓋掉新的話');
        await p.click('#nw-quests [data-qpick="h-5"], #nw-quests [data-qpick="h-4"], #nw-quests [data-qpick="h-1"]');
      }
      /* 支線說明欄的數字跟分頁角標一樣；不能選的卡是平的 */
      {
        await p.click('#nw-quests [data-fcat="side"]');
        const badge = await p.$eval('#nw-quests [data-fcat="side"] i', e => e.textContent), far = await count(p, '#nw-quests .nwq-card.far');
        ok((await say()) === `有 ${badge} 個可以做` + (far ? '。灰色的要先去過那個地方' : ''), `支線說明「${await say()}」、角標 ${badge}、灰色 ${far}`);
        const flat = await p.$eval('#nw-quests [data-side]', e => { const s = getComputedStyle(e); return [s.borderTopColor, s.boxShadow, s.cursor].join('|'); });
        ok(flat === 'rgba(0, 0, 0, 0)|none|default', '支線卡是平的、一般箭頭 ' + flat);
        await p.click('#nw-quests [data-fcat="main"]');
      }
      await p.click('#nw-quests [data-loop]');
      ok((await state()).sec === false, '選到循環任務：換一條可以按');
      const cur = await p.evaluate(() => window.__NWG.nw.loop.cur);
      await p.click('#nw-quests [data-fsec="0"]'); await p.waitForTimeout(200);
      ok(await p.evaluate(c => window.__NWG.nw.loop.cur !== c, cur) && await p.$eval('#nw-quests [data-loop]', e => e.getAttribute('aria-pressed') === 'true'), '換一條：題目換了、還選著循環任務');
      const loopSay = await say();
      await p.click('#nw-quests [data-fmain]'); await p.waitForSelector('#nwbd-board'); await popups(p);
      ok(await count(p, '#nw-quests') === 0 && /委託板/.test(loopSay), '循環「帶我去」→ 委託板（' + loopSay + '）');
      await p.click('[data-act="hub"]'); await p.waitForTimeout(500); await popups(p);
      await p.evaluate(() => { window.__NWG.nw.intro.hardDiff = 0; });
      await openQ(p); await p.click('#nw-quests [data-qpick="h-5"], #nw-quests [data-qpick="h-4"], #nw-quests [data-qpick="h-1"]'); await p.click('#nw-quests [data-fmain]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(400);
      ok(await count(p, '#hd-help') === 1 && await count(p, '#nw-quests') === 0, '困難「帶我去」→ 委託板、第一次跳困難說明');
      await popups(p);
      ok(await count(p, '[data-diff="hard"].gold') === 1, '難度切到困難');
      await p.click('[data-act="hub"]'); await p.waitForTimeout(500); await popups(p);
      /* 森林還沒開（存檔改一下才遇得到）：變灰寫原因，不能默默跳到別區 */
      const g = await p.evaluate(() => { const n = window.__NWG.nw, g = n.zone.grass; n.zone.grass = 4; return g; });
      await openQ(p);
      const forest = await p.$$eval('#nw-quests [data-hard-list] [data-qpick]', l => l.map(e => e.dataset.qpick).filter(x => ['h-5', 'h-6', 'h-7'].includes(x))[0] || '');
      if (forest) await p.click(`#nw-quests [data-qpick="${forest}"]`);
      ok(!!forest && (await state()).off === true && (await say()).includes('迷霧森林還沒開'), `森林沒開：${forest} 帶我去變灰「${await say()}」`);
      await p.screenshot({ path: `${OUT}/frame-forest-closed.png` });
      await p.keyboard.press('Escape');
      await p.evaluate(g => { window.__NWG.nw.zone.grass = g; }, g);
      /* 有建築的、沒固定地點的、要打魔物的 */
      await p.evaluate(() => { const q = window.__NWG.nw.quest; q.all = q.done.slice(); q.done = q.all.filter(x => !['2-5', '3-5'].includes(x)); });
      await openQ(p);
      ok((await state()).off === false && (await say()) .includes('會站到商店門口'), '有建築的任務：說明「' + await say() + '」');
      await p.click('#nw-quests [data-qpick="3-5"]');
      ok((await state()).off === true && (await say()).includes('法杖、長弓、雙刀、連弩都用過'), '沒固定地點：變灰、寫這個任務的提示「' + await say() + '」');
      await p.click('#nw-quests [data-qpick="2-5"]'); await p.click('#nw-quests [data-fmain]'); await p.waitForTimeout(400);
      const where = await p.evaluate(async () => { const { VILLAGE } = await import('/data/village.js'), { doorTile } = await import('/core/progress/unlocks.js'); return [String(window.__NWV.pos()), String(doorTile(VILLAGE.buildings.find(x => x.id === 'shop')))]; });
      ok(await count(p, '#nw-quests') === 0 && await count(p, '#nw-shop') === 0 && where[0] === where[1], '去建築：關面板、站到商店門口、沒有自動進去 ' + where);
      await p.evaluate(() => { const q = window.__NWG.nw.quest; q.done = q.all.filter(x => x !== '2-1'); });
      await openQ(p);
      ok((await say()).includes('會打開委託板') && !(await say()).includes('困難'), '打魔物的任務：說明「' + await say() + '」');
      await p.click('#nw-quests [data-fmain]'); await p.waitForSelector('#nwbd-board'); ok(await count(p, '#nw-quests') === 0, '「帶我去」→ 委託板');
      ok(p.errs.length === 0, '去處段沒有 JS 錯誤 ' + p.errs.join('|'));
      await p.close();
    }
  } finally { await b.close(); }
  console.log(`PASS ${passes}　FAIL ${fails}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

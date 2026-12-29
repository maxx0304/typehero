/* 圖片導覽（編號 nw73）：進村自動跳一次、翻到最後點禮物、只領一次（重進、佈告欄重看、換電腦）、沒領的可以從佈告欄補看、新人不跳。 */
const { chromium } = require('playwright'); const { openGame, ID } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const OUT = process.env.TH_OUT || process.argv[2] || require('os').tmpdir(), SEL = '#nw-pictour';
const bagOf = p => p.evaluate(() => ({ c: window.__NWG.nw.coins, q: window.__NWG.nw.mats.ust_green || 0 }));
const cloud = p => p.evaluate(id => window.__FS['mg_scores/' + id].nw, ID);
const base = { intro: true, unread: false, events: false };
const board = async p => { await p.evaluate(() => window.__NWV.teleport('notice')); await p.waitForTimeout(300); await p.click('.vb[data-bld="notice"]'); await p.waitForSelector('#nw-notice [data-tour]', { timeout: 5000 }); };
const toEnd = async p => { for (let i = 0; i < 12 && !(await p.isVisible(SEL + ' [data-open]')); i++) { await p.click(SEL + ' [data-next]'); await p.waitForTimeout(60); } await p.waitForTimeout(400); };

(async () => {
  const b = await chromium.launch(); const jobs = [
    async () => {   // 自動跳、鍵盤翻頁、領禮物、只領一次
      const p = await openGame(b, { ...base, nw: { seenNotice: '' }, viewport: { width: 1366, height: 768 } }); await p.waitForSelector(SEL, { timeout: 8000 });
      ok(await p.$('#nw-notice') === null, '進村：先看圖片導覽，不會連跳兩個視窗');
      ok((await p.textContent(SEL + ' [data-float]')).includes('往後翻有禮物') && await p.isVisible(SEL + ' [data-float]'), '下一頁上面飄著「往後翻有禮物」');
      const pos = await p.evaluate(() => JSON.stringify(window.__NWG.nw.pos || null)), a = await bagOf(p);
      const n = await p.locator(SEL + ' .pic img').count(), loaded = await p.evaluate(async s => { const im = [...document.querySelectorAll(s + ' .pic img')]; await Promise.all(im.map(i => i.decode().catch(() => {}))); return im.filter(i => i.naturalWidth > 0).length; }, SEL);
      ok(n >= 4 && loaded === n, `每頁的圖都載得到（${loaded}/${n}）`);
      await p.click(SEL + ' .pg.on .pic'); for (let i = 0; i < n; i++) await p.keyboard.press('ArrowRight'); await p.waitForTimeout(500);
      ok(await p.isVisible(SEL + ' [data-open]') && !(await p.isVisible(SEL + ' [data-float]')) && await p.evaluate(() => JSON.stringify(window.__NWG.nw.pos || null)) === pos, '點過圖片後方向鍵照樣翻到最後，村莊裡的人沒有跟著走');
      await p.screenshot({ path: OUT + '/tour-gift.png' });
      await p.evaluate(s => { const x = document.querySelector(s + ' [data-open]'); x.click(); x.click(); }, SEL); await p.waitForTimeout(500);
      const c = await bagOf(p); ok(c.c - a.c === 100 && c.q - a.q === 1, `連點兩下只拿一份：字元 +${c.c - a.c}、綠通用材料 +${c.q - a.q}`);
      await p.screenshot({ path: OUT + '/tour-got.png' });
      await p.waitForTimeout(600); const cl = await cloud(p); ok(cl.intro['tour_2026-12-29'] === 2 && cl.coins === c.c, '禮物和「領過了」一起寫進雲端');
      await p.click(SEL + ' [data-next]'); await p.waitForTimeout(300); ok(await p.$(SEL) === null, '按「去玩囉」關掉'); ok((await p.textContent('[data-hud-coin]')).includes(String(c.c)), '村莊上方的字元數字馬上更新');
      await p.evaluate(() => window.__NWG.leave()); await p.waitForTimeout(500); await p.click('#nw-door'); await p.waitForTimeout(2200);
      ok(await p.$(SEL) === null && await p.$('#nw-notice') === null, '再進一次村莊：導覽和文字公告都不會再跳');
      await board(p); ok(!(await p.textContent('#nw-notice [data-tour]')).includes('有禮物'), '佈告欄可以再看，按鈕不再寫有禮物');
      await p.click('#nw-notice [data-tour]'); await p.waitForSelector(SEL); for (let i = 0; i < n; i++) await p.click(SEL + ' [data-next]'); await p.waitForTimeout(400);
      ok(await p.$(SEL + ' [data-open]') === null && (await bagOf(p)).c === c.c, '再看一次：禮物箱不能再打開'); ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.close();
      const q = await openGame(b, { ...base, nw: { intro: cl.intro } }); await q.waitForTimeout(1500); ok(await q.$(SEL) === null && await q.$('#nw-gift') === null, '換一台電腦（用雲端存檔）：不會再跳、不會再領'); await q.close();
    },
    async () => {   // 先關掉，之後從佈告欄補領；手機寬度
      const p = await openGame(b, { ...base, viewport: { width: 360, height: 740 } }); await p.waitForSelector(SEL, { timeout: 8000 });
      const over = await p.evaluate(s => { const r = document.querySelector(s + ' .tr').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && document.querySelector(s + ' [data-float]').getBoundingClientRect().right <= r.right; }, SEL); ok(over, '手機寬度：整個視窗都在畫面裡'); await p.screenshot({ path: OUT + '/tour-phone.png' });
      await p.keyboard.press('Escape'); await p.waitForTimeout(400); ok(await p.$(SEL) === null, 'Esc 可以關掉');
      const a = await bagOf(p); await board(p); ok((await p.textContent('#nw-notice [data-tour]')).includes('有禮物'), '沒領的：佈告欄按鈕寫「有禮物」'); await p.screenshot({ path: OUT + '/tour-board.png' });
      await p.click('#nw-notice [data-tour]'); await toEnd(p); await p.click(SEL + ' [data-open]'); await p.waitForTimeout(400); ok((await bagOf(p)).c - a.c === 100, '從佈告欄補看，也領得到'); ok((await p.textContent('[data-hud-coin]')).includes(String((await bagOf(p)).c)), '從佈告欄領：上方數字也更新');
      await p.click(SEL + ' [data-x]'); await p.waitForTimeout(300); ok(!(await p.textContent('#nw-notice [data-tour]')).includes('有禮物'), '關掉後佈告欄的按鈕跟著更新'); ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.close();
    },
    async () => {   // 領過舊禮物：進村補差額，只補一次
      const nw = { intro: { hub: 1, notice: 1, 'tour_2026-12-29': 2 }, coins: 1000, mats: { ust_green: 0 } };
      const p = await openGame(b, { ...base, nw }); await p.waitForSelector('#nw-gift', { timeout: 8000 }); const a = await bagOf(p), t = await p.textContent('#nw-gift');
      ok(a.q === 1 && t.includes('字元 ×50') && t.includes('綠通用材料'), '領過舊禮物的人：進村補字元 50 與綠通用材料'); await p.screenshot({ path: OUT + '/tour-up.png' });
      await p.click('#nw-gift [data-ok]'); await p.waitForTimeout(900); const cl = await cloud(p); ok(cl.intro['tour_2026-12-29_up'] === 1 && cl.mats.ust_green === 1, '補發紀錄寫進雲端'); ok(await p.$(SEL) === null, '補發不會再跳導覽');
      const c0 = (await bagOf(p)).c; await p.evaluate(() => window.__NWG.leave()); await p.waitForTimeout(500); await p.click('#nw-door'); await p.waitForTimeout(2000);
      ok(await p.$('#nw-gift') === null && (await bagOf(p)).q === 1 && (await bagOf(p)).c === c0, '再進村：不會補第二次'); ok(!p.errs.length, '沒有 JS 錯誤 ' + p.errs.join('|')); await p.close();
    },
    async () => {   // 新人不跳、老師公告先跳
      const p = await openGame(b, { ...base, nw: { intro: {} } }); for (let i = 0; i < 6; i++) { if (await p.$('#nw-intro')) await p.click('#nw-intro [data-next]'); await p.waitForTimeout(350); }
      ok(await p.$(SEL) === null, '第一次來的新人：不跳導覽'); await p.close();
      const q = await openGame(b, { ...base, unread: true }); await q.waitForSelector('#nw-notice', { timeout: 8000 }); ok(await q.$(SEL) === null, '老師有新公告：先跳公告'); await q.click('#nw-notice [data-close]'); await q.waitForSelector(SEL, { timeout: 4000 }); ok(true, '關掉公告才跳導覽'); await q.close();
    }];
  await Promise.all(jobs.map(j => j().catch(e => ok(false, '情境跑不完：' + e.message.split('\n')[0]))));
  await b.close(); console.log(fails ? `FAIL ${fails}` : '全部通過'); process.exit(fails ? 1 : 0);
})();

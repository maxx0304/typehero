/* 全開測試存檔（fixtures/full-open.js）的覆蓋驗證：用它開遊戲，逐一進村莊、委託板、背包五個分頁、裝備卡、鐵匠鋪強化／分解、商店、榮譽碑、組隊房間、困難模式、佈告欄，
   每處不報錯、畫面有預期元素。截圖放 $TH_SHOTS（預設 OUT）：fixture-forge-up.png、fixture-bag-card.png。 */
const { chromium } = require('playwright'); const OUT = process.argv[2] || require('os').tmpdir(); const SHOTS = process.env.TH_SHOTS || OUT;
const { openGame, fullOpenSave, emptySave, lateGameSave } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const closeAll = async p => { for (let i = 0; i < 4; i++) { await p.keyboard.press('Escape'); await p.waitForTimeout(80); } await p.evaluate(() => document.querySelectorAll('.nw-sheet').forEach(e => e.querySelector('[data-bag-close],[data-forge-close],[data-close],[data-shop-close],[data-rank-close]') && e.querySelector('[data-bag-close],[data-forge-close],[data-close],[data-shop-close],[data-rank-close]').click())); await p.waitForTimeout(250); };
const openBag = async p => { if (!await p.$('#nw-bag')) { await p.keyboard.press('b'); await p.waitForTimeout(500); } if (!await p.$('#nw-bag')) await p.click('[data-act="bagopen"], [data-bag-open], #btn-bag').catch(() => {}); };
const closeBag = async p => { if (await p.$('#nw-mail [data-close]')) await p.click('#nw-mail [data-close]', { timeout: 1500 }).catch(() => {}); await p.waitForTimeout(200); if (await p.$('#nw-bag [data-bag-close]')) await p.click('#nw-bag [data-bag-close]', { timeout: 1500 }).catch(() => {}); await p.waitForTimeout(300); };
const backToVillage = async p => { if (!await p.$('.vb')) { await p.click('[data-act="nwlobby"], [data-act="nwback"], button:has-text("回獵人村")', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(700); } };
const see = async (p, sel, name, t = 5000) => { try { await p.waitForSelector(sel, { timeout: t }); ok(true, name); return true; } catch (e) { ok(false, name + '（找不到 ' + sel + '）'); return false; } };
const noErr = (p, name) => ok(p.errs.length === 0, name + '：console 無 error' + (p.errs.length ? ' → ' + p.errs.slice(0, 3).join(' | ') : ''));

(async () => {
  /* 存檔本身 */
  const f = await fullOpenSave(), e0 = await emptySave(), L = await lateGameSave();
  const cs = new Set(f.gear.map(g => g.c)), slotOf = {}; f.gear.forEach(g => { slotOf[g.id] = g; });
  ok(['gray', 'green', 'blue', 'purple', 'orange', 'gold'].every(c => cs.has(c)), '全開存檔：六種品質都有裝備');
  ok(Object.values(f.eq).every(id => id && slotOf[id]), '全開存檔：5 格都有穿');
  ok(new Set(f.gear.map(g => g.p)).size === 11, '全開存檔：強化 +0～+10 都有');
  ok(f.gear.some(g => g.af && g.af.length === 4) && f.gear.some(g => g.af && g.af.length === 3) && f.gear.some(g => !g.af || g.af.length === 0), '全開存檔：詞條 4／3 條與空槽（灰）都有');
  ok(f.gear.some(g => (g.af || []).some(a => a.k === 'freeze')) && f.gear.some(g => (g.af || []).some(a => a.k === 'burn')) && f.gear.some(g => (g.af || []).some(a => a.k === 'def_pct')), '全開存檔：含冰凍、燒傷、厚甲（減傷）詞條');
  ok(f.gear.filter(g => g.k === 'cloth_hat' && g.c === 'gray' && g.p === 0).length >= 3, '全開存檔：有重複件可分解');
  ok(f.gear.length <= 100 && f.hr >= 20 && f.coins > 100000 && f.items.protectStone > 0 && f.mats.ust_gray > 0, '全開存檔：背包沒爆、等級夠、字元／保護石／通用材料充足');
  ok(e0.gear.length === 1 && e0.hr === 1 && L.hr === 50 && L.gear.filter(g => !g.s).every(g => g.p === 10), '三個預設：empty 只有初心武器、late 等級 50 且全 +10');

  const b = await chromium.launch();
  const p = await openGame(b, { out: OUT });
  ok(await p.isVisible('#nw-village, .vb'), '進得了村莊');
  const blds = await p.$$eval('.vb', els => els.map(e => e.dataset.bld));
  ok(['board', 'notice', 'forge', 'shop', 'storage', 'rank'].every(x => blds.includes(x)), '村莊建築都在：' + blds.join(','));
  const locked = await p.$$eval('.vb', els => els.filter(e => /lock|wip|🔒|施工/.test(e.className + e.textContent)).map(e => e.dataset.bld));
  console.log('INFO 村莊上鎖／施工中的建築（正式 OPEN_STAGES 沒開，刻意不開）：' + locked.join(','));
  noErr(p, '村莊');

  /* 委託板＋困難模式＋組隊房間 */
  await p.click('.vb[data-bld="board"]'); await see(p, '#nwbd-board', '委託板開得了');
  await p.waitForSelector('[data-diff]', { timeout: 4000 }).catch(() => {});
  ok(await p.$('[data-diff="hard"]:not([disabled])') !== null, '困難模式選項已解鎖（可按）');
  await p.click('.nwbd-tab[data-tab="rooms"]').catch(() => {}); await p.waitForTimeout(500);
  ok(await p.$('.nwbd-tab[data-tab="rooms"]') !== null && (await p.textContent('#nwbd-board')).includes('房'), '組隊房間分頁可進');
  noErr(p, '委託板／困難／房間'); await backToVillage(p);

  /* 背包五分頁＋裝備卡 */
  await openBag(p);
  await see(p, '#nw-bag', '背包開得了');
  ok(await p.isVisible('#nw-bag [data-bagdot]'), '背包信箱分頁有未讀紅點');
  await p.click('#nw-bag [data-bag-tab="equip"]'); await p.waitForTimeout(400);
  ok(await p.$$eval('#nw-bag [data-gear-k]', e => e.length) >= 20, '裝備背包列出 20 件以上裝備');
  await p.click('#nw-bag [data-card] .bp-slot.on[data-slot="weapon"]'); await p.waitForTimeout(500);
  const cardTxt = await p.evaluate(() => document.body.innerText);
  ok(/冰凍|燒傷|鋒利|強襲|會心|吸血|借力|先手|終結/.test(cardTxt), '人物欄點武器：裝備卡出現詞條文字');
  ok(/\+10|\+7|\+/.test(cardTxt) && /戰力|攻擊|防禦/.test(cardTxt), '裝備卡有強化與數值');
  await p.screenshot({ path: SHOTS + '/fixture-bag-card.png' });
  noErr(p, '背包／裝備卡'); await p.mouse.click(5, 5); await p.waitForTimeout(300); await closeBag(p); await openBag(p);
  for (const [t, name] of [['items', '道具'], ['mats', '材料'], ['dex', '圖鑑'], ['mail', '信箱']]) {
    await p.click(`#nw-bag [data-bag-tab="${t}"]`); await p.waitForTimeout(450);
    ok((await p.textContent('#nw-bag [data-body]')).trim().length > 5, '背包「' + name + '」有內容');
  }
  noErr(p, '背包各分頁'); await closeBag(p); await closeAll(p);

  /* 鐵匠鋪 */
  await p.click('.vb[data-bld="forge"]'); await see(p, '#nw-forge', '鐵匠鋪開得了（沒有「還沒開」）');
  ok(!(await p.textContent('#nw-forge')).includes('還沒開'), '鐵匠鋪沒有擋門訊息');
  await p.click('#nw-forge [data-tab="up"]'); await p.waitForTimeout(600);
  ok(await p.$('#nw-forge [data-up], #nw-forge .fg-card, #nw-forge canvas') !== null, '鐵匠鋪強化頁有裝備與強化內容');
  await p.screenshot({ path: SHOTS + '/fixture-forge-up.png' });
  const tabs = await p.$$eval('#nw-forge [data-tab]', e => e.map(x => x.dataset.tab));
  console.log('INFO 鐵匠鋪分頁：' + tabs.join(','));
  for (const t of tabs.filter(x => x !== 'up')) { await p.click(`#nw-forge [data-tab="${t}"]`); await p.waitForTimeout(450); ok((await p.textContent('#nw-forge')).length > 30, '鐵匠鋪「' + t + '」頁有內容（鍛造／分解）'); }
  noErr(p, '鐵匠鋪'); await p.click('#nw-forge [data-forge-close]'); await p.waitForTimeout(300);

  /* 商店、倉庫、榮譽碑、佈告欄、信箱 */
  await p.click('.vb[data-bld="shop"]'); await see(p, '#nw-shop', '商店開得了'); noErr(p, '商店'); await p.keyboard.press('Escape'); await closeAll(p);
  await p.click('.vb[data-bld="rank"]'); await see(p, '#nw-rank', '榮譽碑開得了'); noErr(p, '榮譽碑'); await closeAll(p);
  ok((await p.$eval('.vb[data-bld="notice"]', e => e.innerText)).includes('！'), '佈告欄有「！」未讀徽章');
  ok(/✉\s*2/.test(await p.$eval('.vb[data-bld="mail"]', e => e.innerText)), '郵筒顯示 2 封未讀信');
  await p.click('.vb[data-bld="notice"]'); await see(p, '#nw-notice', '佈告欄開得了');
  const nt = await p.$eval('#nw-notice', e => e.innerText); ok(/電腦課要換位子/.test(nt) && /改版公告/.test(nt), '佈告欄公告分頁有老師公告與改版公告');
  await p.click('#nw-notice [data-tab="ev"], #nw-notice button:has-text("活動")', { timeout: 3000 }).catch(() => {}); await p.waitForTimeout(500);
  ok(/運動會|擊殺王/.test(await p.$eval('#nw-notice', e => e.innerText)), '佈告欄活動分頁有進行中的運動會／排名活動'); noErr(p, '佈告欄'); await closeAll(p);
  await p.waitForTimeout(600); await p.click('.vb[data-bld="mail"]'); if (!await p.waitForSelector('#nw-mail', { timeout: 3000 }).catch(() => null)) await p.click('.vb[data-bld="mail"]', { force: true }); await see(p, '#nw-mail', '郵筒開得了（信箱有信）', 8000); ok(/測試信/.test(await p.$eval('#nw-mail', e => e.innerText)), '信箱列出測試信'); noErr(p, '信箱'); await closeAll(p);

  /* 鍛造頁：掉落制（預設）沒有「打造」分頁，舊版用 __NW_LOOT__=false 才有；同一份存檔開舊版確認進得去 */
  const q = await openGame(b, { out: OUT, flags: { __NW_LOOT__: false } });
  await q.click('.vb[data-bld="forge"]'); await see(q, '#nw-forge', '舊版（__NW_LOOT__=false）鐵匠鋪開得了');
  ok(await q.$('#nw-forge [data-tab="make"]') !== null, '舊版鐵匠鋪有「打造」分頁'); await q.click('#nw-forge [data-tab="make"]'); await q.waitForTimeout(500);
  ok((await q.textContent('#nw-forge')).length > 50, '鍛造頁有內容'); noErr(q, '鍛造頁'); await q.close();

  /* 新世界預告 */
  const pv = await b.newPage(); pv.errs = []; pv.on('pageerror', e => pv.errs.push(e.message)); pv.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) pv.errs.push(m.text()); });
  await require('./fixtures/full-open.js').seedPage(pv, await fullOpenSave(), { out: OUT });
  await pv.goto((process.env.TH_BASE || 'http://localhost:8765') + '/index.html'); await pv.waitForTimeout(1200);
  await pv.click('#btn-nw'); await pv.waitForTimeout(400);
  ok(await pv.isVisible('#nw-modal') && (await pv.textContent('#nwp-page')).length > 20, '新世界預告開得了、有內容'); noErr(pv, '新世界預告');
  await b.close(); console.log(fails ? 'FAIL ' + fails : 'FAIL 0'); process.exit(fails ? 1 : 0);
})();

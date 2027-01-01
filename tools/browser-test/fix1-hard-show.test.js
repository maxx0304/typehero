/* 困難模式畫面上的魔物等級／建議戰力要跟戰鬥一樣（單人 +10）、任務列建築名、委託板上換裝備後戰力更新。 */
const { chromium } = require('playwright'); const OUT = process.argv[2] || require('os').tmpdir();
const { openGame } = require('./fixtures/full-open.js');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const lvs = p => p.$$eval('.qs:not(.lock) .qs-meta', a => a.map(e => +/Lv (\d+)/.exec(e.textContent)[1]));
const power = p => p.textContent('[data-my-power]').then(t => +t.replace(/\D/g, ''));

(async () => {
  const b = await chromium.launch();
  const errs = [];
  {
    const p = await openGame(b, { out: OUT, nw: { boards: {}, board: null, intro: { hub: 1, notice: 1, forge: 1, hardDiff: 1 }, eq: { weapon: 'g0', helm: null, armor: null, gloves: null, boots: null } } });
    await p.click('.vb[data-bld="board"]'); await p.waitForSelector('.qs:not(.lock)');
    const base = await lvs(p);
    await p.click('[data-diff="hard"]'); await p.waitForTimeout(600);
    const hard = await lvs(p);
    ok(base.length > 0 && hard.length === base.length && hard.every((v, i) => v === base[i] + 10), '委託單 Lv +10 → ' + base + ' / ' + hard);
    const q = await p.$('.qs:not(.lock)'); await q.click();
    const info = +/Lv (\d+)/.exec(await p.textContent('#nwbd-info'))[1];
    ok(hard.includes(info), '說明欄 Lv ' + info);

    const pw0 = await power(p);
    await p.keyboard.press('b'); await p.waitForSelector('[data-best-btn="apply"].gold', { timeout: 5000 });
    await p.click('[data-best-btn="apply"]'); await p.waitForTimeout(900);   // 超過 bag-best 的連點保護 700ms
    const pw1 = await power(p);
    ok(pw1 > pw0, `一鍵穿最強：板上戰力 ${pw0} → ${pw1}`);
    await p.click('[data-best-btn="undo"]'); await p.waitForTimeout(500);
    ok(await power(p) === pw0, '換回剛剛的：戰力回到原本');
    const cell = await p.$('[data-equip]:not([data-equip="g0"])');
    if (cell) { await cell.click(); await p.waitForTimeout(500); ok(await power(p) !== pw0, '點一件穿上：戰力跟著變'); } else ok(false, '背包裡找不到可穿的裝備');
    await p.keyboard.press('Escape');

    await p.click('[data-go]'); await p.waitForSelector('[data-room-lv], [data-act="startroom"]', { timeout: 8000 });
    const room = await p.textContent('#nw-root');
    ok(room.includes('Lv ' + info) || (await p.textContent('[data-room-lv]').catch(() => '')) === String(info), '房間寫 Lv ' + info);
    /* 隊友進房：戰鬥變組隊（沒有 +10），房間要改回基準 */
    const roomLv = () => p.textContent('[data-room-lv]');
    if (await p.$('[data-room-lv]')) {
      ok(+await roomLv() === info, '只有房主：困難 +10');
      const { ID, CLASS } = require('./fixtures/full-open.js');
      await p.evaluate(async a => { const m = await import('https://www.gstatic.com/firebasejs/11.0.1/firebase-firestore.js'); await m.setDoc(m.doc({ db: null }, 'mg_rooms/' + a.ID + '/members/' + a.CLASS + '_8號'), { name: '同學乙', cls: a.CLASS, chibi: { style: 1, hair: 2, skin: 1 }, wk: 'dagger', j: Date.now(), t: Date.now() }, { merge: true }); }, { ID, CLASS });
      await p.waitForTimeout(1500);
      ok(+await roomLv() === info - 10, '兩個人：回到基準 Lv ' + await roomLv());
    } else ok(false, '沒有進到組隊等待室');
    /* 結算：直接餵一場困難勝場（戰鬥裡的 Lv 是 lvR） */
    await p.evaluate(() => window.__NWG.afterHunt({ result: 'win', rk: 'forest', mk: 'wolf', star: 5, diff: 'hard', ht: 1, lvR: 32, secs: 90, live: 90, accuracy: .95, answered: 20, dodgeOk: 0, dodgeAll: 0, defOk: 0, defAll: 0, maxCombo: 5, flags: {}, tier: 'B', weapon: 'dagger', valid: true, lvAcc: true, t0: Date.now() }));
    await p.waitForSelector('#nw-result', { timeout: 10000 });
    ok((await p.textContent('#nw-result')).includes('Lv 32'), '結算寫戰鬥的 Lv 32');
    errs.push(...p.errs); await p.close();
  }
  {
    /* 主線停在 2-5（到商店買一次材料）時，委託板任務列要寫得出「商店」 */
    const { MAIN_QUEST_ROWS } = await import('../../data/quests.js');
    const i = MAIN_QUEST_ROWS.findIndex(q => q.id === '2-5');
    const p = await openGame(b, { out: OUT, flags: { __BOARD_ROT__: true }, nw: { boards: {}, board: null, quest: { done: MAIN_QUEST_ROWS.slice(0, i).map(q => q.id) }, shop: { n: 0 } } });
    await p.click('.vb[data-bld="board"]'); await p.waitForTimeout(800);
    const t = await p.textContent('.nwbd-goal').catch(() => '');
    ok(t.includes('去村莊的「商店」'), '任務列寫商店 → ' + t);
    errs.push(...p.errs); await p.close();
  }
  ok(!errs.length, '沒有頁面錯誤 ' + errs.join(' | '));
  await b.close(); process.exit(fails ? 1 : 0);
})();

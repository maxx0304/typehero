/* 珊瑚海岸（編號 nw74，docs/SPEC-COAST-V2.md）：'3b' 關看不到任何海岸內容；開了主線 5-1～5-7、五隻魔物、浪潮、縮殼、三連啄。
   截圖 tide.png、shell.png 放第一個參數指定的資料夾。 */
const { chromium } = require('playwright'); const path = require('path');
const { openGame, fullOpenSave } = require('./fixtures/full-open.js');
const OUT = process.argv[2] || require('os').tmpdir();
const STAGES = ['1', '2a', '2b', '3a', '3s', '3t', '3q'], OPEN = [...STAGES, '3b'];
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const SECRET = /螃蟹|彈塗魚|海鷗|海龜|螳螂蝦|大鉗尖|泥巴球|暗紫背鰭|橘鉤嘴|紅棕龜甲|綠海藻|墨綠硬殼|橘紅錘|沙灘殼甲|沙灘靴|沙灘羽帽|沙灘護手|龜甲|浪花|打倒螃蟹|征服珊瑚/;

/* 快轉時間用：浪與三連啄都照 performance.now */
const clock = b => ({ newPage: async o => { const p = await b.newPage(o); await p.addInitScript(() => { window.__tOff = 0; const n = performance.now.bind(performance); performance.now = () => n() + window.__tOff; }); return p; } });
const DONE3 = async () => { const { MAIN_QUEST_ROWS } = await import('../../data/quests.js'); return MAIN_QUEST_ROWS.filter(q => q.ch <= 3 && !q.side4).map(q => q.id); };
const OLD4 = { coo: 60, frog: 60, shroom: 60, wolf: 60 };

const S = (p, f) => p.evaluate(`(() => { const S = window.__NWB.S; return (${f})(S); })()`);
const skip = (p, s) => p.evaluate(x => { window.__tOff += x * 1000; }, s);
const nwv = (p, f) => p.evaluate(`(() => { const nw = window.__NWG.nw; return (${f})(nw); })()`);
const qText = p => p.$$eval('#nwb-q .zy-han', els => els.map(e => e.textContent).join(''));
async function answer(p) { await p.fill('#nwb-in', await qText(p)); await skip(p, 3); await p.press('#nwb-in', 'Enter'); await p.waitForTimeout(120); }
const board = async p => { if (!(await p.$('#nwbd-board'))) await p.click('.vb[data-bld="board"]'); await p.waitForSelector('#nwbd-board'); await p.waitForTimeout(200); };
async function fight(p, mk, star, rk = 'coast') {
  await board(p);
  await p.click(`.qs[data-q="${rk}:${mk}:${star}"]`);
  await p.click('[data-go]'); await p.waitForTimeout(700);
  if (await p.waitForSelector('[data-pstart]', { timeout: 4000 }).catch(() => null)) await p.click('[data-pstart]');   // 有組隊房間才多一步
  await p.waitForFunction(() => window.__NWB, null, { timeout: 12000 }).catch(async e => { await p.screenshot({ path: path.join(OUT, 'fail.png') }); console.log(p.errs); throw e; }); await p.waitForTimeout(250);
  await p.evaluate(() => { window.__NWB.S.nextCast = 1e9; });
}
async function win(p) {
  await p.evaluate(() => { const S = window.__NWB.S; S.mon.hp = 1; S.me.hp = S.me.max; });
  for (let i = 0; i < 6; i++) { if (await S(p, 'S => S.over')) break; await answer(p); }
  await p.waitForSelector('#nwb-root', { state: 'detached', timeout: 8000 }).catch(() => {});
  await p.waitForSelector('[data-close]', { timeout: 8000 }); await p.waitForTimeout(1800);
  await p.click('[data-close]'); await p.waitForTimeout(800);
  /* 掉裝備的開獎框會擋住畫面，可能晚一點才跳出來 */
  for (let i = 0; i < 6 && await p.waitForSelector('#nw-lootroll', { timeout: 1500 }).catch(() => null); i++) {
    await p.click('#nw-lootroll [data-lrok]', { timeout: 20000 }).catch(async e => { await p.screenshot({ path: path.join(OUT, 'fail.png') }); console.log(await p.$eval('#nw-lootroll', x => x.innerHTML.slice(0, 1500)).catch(() => 'gone'), p.errs); throw e; }); await p.waitForTimeout(400);
  }
  await p.evaluate(() => { delete window.__NWB; });
}
const cast = async (p, kind) => {
  await p.evaluate(k => { window.__NW_PATTERN__ = k; window.__NWB.S.nextCast = 0; }, kind);
  await p.waitForFunction(() => window.__NWB.S.cast, null, { timeout: 5000 });
  await p.evaluate(() => { window.__NWB.S.nextCast = 1e9; });
};
const to = async (p, expr) => { await p.evaluate(`(() => { const S = window.__NWB.S; window.__tOff += ((${expr})(S) - performance.now() / 1000) * 1000; })()`); await p.waitForTimeout(80); };
const noErr = (p, m) => { ok(p.errs.length === 0, `${m}：主控台沒有錯誤${p.errs.length ? ' ' + p.errs.slice(0, 3).join(' | ') : ''}`); p.errs.length = 0; };

(async () => {
  const b = await chromium.launch(), c = clock(b), done = await DONE3();
  const base = { dex: OLD4, quest: { done }, zone: { grass: 5, forest: 5 } };

  /* 一、'3b' 關：委託板（含地圖）、背包圖鑑、圖鑑網頁都沒有海岸內容 */
  let p = await openGame(c, { events: false, unread: false, stages: STAGES, nw: base });
  await board(p);
  let t = await p.evaluate(() => document.body.innerText);
  ok(!SECRET.test(t) && !(await p.$('.qs[data-q^="coast"]')), "'3b' 關：委託板沒有海岸單子與名字" + (SECRET.exec(t) || ''));
  ok(!String(await nwv(p, 'nw => nw.quest.done.join()')).includes('5-'), "'3b' 關：5-x 沒有完成紀錄");
  await p.close();
  p = await openGame(c, { events: false, unread: false, stages: STAGES, nw: base });
  await p.keyboard.press('b'); await p.waitForSelector('#nw-bag'); 
  for (const tab of await p.$$eval('#nw-bag [data-bag-tab]', l => l.map(e => e.dataset.bagTab))) {
    await p.click(`#nw-bag [data-bag-tab="${tab}"]`); await p.waitForTimeout(400);
    const txt = await p.$eval('#nw-bag', e => e.innerText + [...e.querySelectorAll('[title]')].map(x => x.title).join());
    ok(!SECRET.test(txt), `'3b' 關：背包「${tab}」沒有海岸內容 ${SECRET.exec(txt) || ''}`);
  }
  noErr(p, "'3b' 關");
  await p.goto((process.env.TH_BASE || 'http://localhost:8765') + '/wiki.html'); await p.waitForTimeout(2500);
  const tabs = await p.$$('[data-tab], nav button'); let all = await p.evaluate(() => document.body.innerText);
  for (let i = 0; i < tabs.length; i++) { await tabs[i].click({ timeout: 1000 }).catch(() => {}); await p.waitForTimeout(250); all += await p.evaluate(() => document.body.textContent); }
  ok(all.length > 500 && !SECRET.test(all), `'3b' 關：圖鑑網頁（${tabs.length} 個分頁）沒有海岸內容 ${SECRET.exec(all) || ''}`);
  noErr(p, '圖鑑網頁'); await p.close();

  /* 二、開：第 3 章做完的存檔，目前任務是 5-1；五隻 ★1 一路打完 5-1～5-5 */
  const few = (await fullOpenSave({})).gear.slice(0, 40);   // 全開存檔的裝備超過背包上限，任務給的裝備會改發字元
  p = await openGame(c, { events: false, unread: false, stages: OPEN, nw: Object.assign({ gear: few }, base) });
  await board(p);
  t = await p.evaluate(() => document.body.innerText);
  ok(/走進珊瑚海岸/.test(t), "開：目前任務是 5-1「走進珊瑚海岸」");
  ok(!!(await p.$('.qs[data-q^="coast"]')), '開：委託板有海岸單子');
  const HINT = { crab: ['single', 'slam'], mudskipper: ['single', 'sweep'], gull: ['single', 'pair', 'peck'], turtle: ['slam'], mantis: ['single', 'fake', 'pair'] };
  const NAME = { crab: '螃蟹', mudskipper: '彈塗魚', gull: '海鷗', turtle: '海龜', mantis: '螳螂蝦' };
  const Q = { crab: ['5-1', '5-2'], mudskipper: ['5-3'], gull: ['5-4'], turtle: [], mantis: ['5-5'] };
  for (const mk of Object.keys(NAME)) {
    await fight(p, mk, 1);
    ok((await p.textContent('#nwb-mname')).includes(NAME[mk]) && await S(p, 'S => S.coast.tide === null'), `${NAME[mk]} ★1 開得起來、★1 沒有浪`);
    for (const kind of HINT[mk].filter(k => k !== 'peck')) {
      await cast(p, kind);
      const h = await p.textContent('#nwb-cast-h');
      ok(kind === 'slam' ? /按 Alt/.test(h) : /紅色的線/.test(h), `${NAME[mk]} ${kind} 提示：${await p.textContent('#nwb-cast-t')}／${h}`);
      await to(p, 'S => S.cast.hitAt + .3'); await p.waitForFunction(() => !window.__NWB.S.cast);
    }
    await p.screenshot({ path: path.join(OUT, `mon-${mk}.png`) });
    await win(p);
    const d = await nwv(p, 'nw => nw.quest.done.join()');
    ok(Q[mk].every(id => d.includes(id)), `打贏${NAME[mk]} → 完成 ${Q[mk].join('、') || '（等螳螂蝦）'}`);
  }
  const after = await nwv(p, 'nw => ({ v: nw.gear.filter(g => g.k === "shore_c_vest").map(g => g.c + g.lv), g: nw.mats.ust_green, mats: Object.keys(nw.mats) })');
  ok(after.v.includes('blue11'), `5-2 給藍色沙灘殼甲 Lv11（${after.v}）`);
  ok(['crab_shell', 'mudskipper_mud', 'gull_feather', 'turtle_shell', 'mantis_shell'].every(k => after.mats.includes(k)), '五隻都掉了自己的素材');
  noErr(p, '五隻 ★1');

  /* 三、三連啄：站著不動中三下；每下都換線不受傷 */
  await fight(p, 'gull', 1);
  for (const move of [false, true]) {
    await S(p, 'S => { S.me.hp = S.me.max = 999; S.me.bar = 0; S.shieldUntil = 0; }');
    const n0 = await S(p, 'S => S.hitsTaken');
    await cast(p, 'peck');
    for (let i = 0; i < 3; i++) {
      await to(p, `S => S.cast.strikes[${i}].warn + .05`);
      const [l, me] = await S(p, `S => [S.cast.strikes[${i}].lane, S.lane]`);
      if (i === 0 || move) ok(l === me, `三連啄第 ${i + 1} 下瞄準現在的線（${l}／${me}）`);
      if (move) { await p.keyboard.press(me === 2 ? 'ControlLeft' : 'ControlRight'); await p.waitForTimeout(50); }
      await to(p, `S => S.cast.strikes[${i}].hit + .05`);
    }
    await p.waitForFunction(() => !window.__NWB.S.cast);
    const hit = await S(p, 'S => S.hitsTaken') - n0;
    ok(hit === (move ? 0 : 3), `三連啄 ${move ? '每下換線' : '站著不動'}：中 ${hit} 下`);
    if (move) ok((await p.textContent('#nwb-ov')).includes('全部閃開'), '跳「全部閃開！」');
  }
  await win(p); noErr(p, '三連啄');

  /* 四、縮殼（單人） */
  await fight(p, 'turtle', 1);
  await S(p, 'S => { S.mon.hp = Math.floor(S.mon.max * .7); }'); await p.waitForTimeout(150);
  ok((await p.textContent('#nwb-shell')).includes('敲殼 0／3') && await S(p, 'S => S.coast.hit(100)') === 50, '血量跌到 75% 以下 → 縮殼、傷害減半');
  await answer(p); await answer(p);
  ok((await p.textContent('#nwb-shell')).includes('敲殼 2／3'), '打對 2 題 → 敲殼 2／3');
  await p.setViewportSize({ width: 390, height: 780 }); await p.waitForTimeout(400); await p.screenshot({ path: path.join(OUT, 'shell.png') }); await p.setViewportSize({ width: 1200, height: 900 });
  await answer(p);
  ok((await p.textContent('#nwb-shell')).includes('殼破了') && await S(p, 'S => S.coast.hit(100)') === 150, '第 3 題 → 殼破了、傷害 ×1.5');
  await skip(p, 9); await p.waitForTimeout(150);
  ok(await S(p, 'S => S.coast.hit(100)') === 100, '8 秒後恢復');
  await win(p); noErr(p, '縮殼');
  await p.close();

  /* 五、5-6、5-7 */
  const nw0 = await fullOpenSave({});
  const gear = nw0.gear.slice(0, 40).concat([{ id: 'cv', k: 'shore_c_vest', c: 'blue', p: 0, t: 2, lv: 11 }, { id: 'cb', k: 'shore_c_boots', c: 'green', p: 0, t: 3, lv: 11 }]);
  p = await openGame(c, { events: false, unread: false, stages: OPEN, nw: { dex: Object.assign({ crab: 1, mudskipper: 1, gull: 1, turtle: 1, mantis: 1 }, OLD4), quest: { done: done.concat(['5-1', '5-2', '5-3', '5-4', '5-5']) }, zone: { grass: 5, forest: 5, coast: 4 }, gear, eq: { weapon: nw0.eq.weapon, helm: null, armor: 'cv', gloves: null, boots: 'cb' } } });
  await fight(p, 'crab', 5); await win(p);
  const end = await nwv(p, 'nw => ({ d: nw.quest.done, w: nw.words, b: nw.mats.ust_blue })');
  ok(end.d.includes('5-6') && end.d.includes('5-7') && end.w.includes('shore5'), '穿 2 件＋打倒 ★5 → 5-6、5-7 完成、拿到「浪花行者」');
  noErr(p, '5-6、5-7'); await p.close();

  /* 六、浪潮（★2） */
  const q = await openGame(c, { events: false, unread: false, stages: OPEN, nw: Object.assign({}, base, { zone: { grass: 5, forest: 5, coast: 1 } }), viewport: { width: 390, height: 780 } });
  await q.close();
  const hi = await (await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2 }));
  p = await openGame(clock(hi), { events: false, unread: false, stages: OPEN, nw: Object.assign({}, base, { zone: { grass: 5, forest: 5, coast: 1 } }), viewport: undefined });
  await fight(p, 'crab', 2);
  await S(p, 'S => { S.lane = 0; S.coast.tide.next = 0; }'); await p.waitForTimeout(150);
  ok((await p.textContent('#nwb-ov')).includes('海浪來了'), '★2 出浪、第一次跳提示');
  await S(p, 'S => { S.coast.tide.lane = 1; }');
  await p.keyboard.press('ControlRight'); await p.keyboard.press('ControlRight'); await p.waitForTimeout(150);
  ok(await p.isHidden('#nwb-wet'), '預告中跨過去不會潮濕');
  await to(p, 'S => S.coast.tide.from + .2');
  await p.keyboard.press('ControlLeft'); await p.waitForTimeout(60); await p.keyboard.press('ControlLeft'); await p.waitForTimeout(150);
  ok(await p.isVisible('#nwb-wet') && await S(p, 'S => S.coast.hit(100)') === 85 && await S(p, 'S => S.coast.defMul()') === .8, '浪停留時跨過中間 → 潮濕（攻 ×0.85、防 ×0.8）');
  await p.keyboard.press('ControlRight'); await p.waitForTimeout(2200);   // 站回水裡截圖（手機寬度看得到中間那條線），等提示字淡掉
  await p.screenshot({ path: path.join(OUT, 'tide.png') });
  await S(p, 'S => { S.coast.tide.next = 1e9; }');
  await skip(p, 9); await p.waitForTimeout(150);
  ok(await p.isHidden('#nwb-wet') && await S(p, 'S => S.coast.hit(100)') === 100, '到期恢復');
  await win(p); noErr(p, '浪潮'); await p.close();

  p = await openGame(c, { events: false, unread: false, stages: OPEN, nw: base });
  await fight(p, 'coo', 3, 'grass');
  ok(await S(p, 'S => S.coast.tide === null && S.coast.shell === null && S.coast.hit(100) === 100'), '草原沒有浪、沒有縮殼');
  noErr(p, '草原'); await p.close();

  await b.close(); console.log(fails ? `\n${fails} 項失敗` : '\n全部通過'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });

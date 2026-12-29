/* 圖片導覽每一頁怎麼拍（id 對應 data/tour.js）。新增一頁＝這裡加一筆＋data/tour.js 加一筆，再跑 shoot.cjs。 */
const wait = (p, ms) => p.waitForTimeout(ms);
const bag = async p => { await p.keyboard.press('b'); await p.waitForSelector('[data-best-btn]'); await wait(p, 500); };
const teleport = async (p, k) => { await p.evaluate(k => window.__NWV.teleport(k), k); await wait(p, 500); };
module.exports = [
  { id: 'gear', box: ['[data-gear-tip] [data-gc-power]'], minW: 380, ring: ['[data-gear-tip] [data-gc-power]'],
    go: async p => { await bag(p); await p.hover('[data-equip="fx_weapon_gold_58"]'); await p.waitForSelector('[data-gear-tip]'); } },
  { id: 'affix', box: ['#nw-affix-tip', '[data-tipk][aria-describedby]'], minW: 560, ring: ['#nw-affix-tip'],
    go: async p => { await bag(p); await p.click('[data-equip="fx_weapon_gold_58"]', { button: 'right' }); await wait(p, 500); await p.locator('[data-tipk]:visible').first().hover(); await p.waitForSelector('#nw-affix-tip', { timeout: 4000 }); } },
  { id: 'best', box: ['.nw-sheet [data-hero]', '[data-best-btn]'], minW: 620, ring: ['[data-best-btn]'], go: bag },
  { id: 'hard', box: ['.hd-bar [data-diff="normal"]', '.hd-bar [data-diff="hard"]'], minW: 640, ring: ['.hd-bar [data-diff="hard"]'],
    go: async p => { await p.click('.vb[data-bld="board"]'); await p.waitForSelector('.hd-bar'); await p.click('.hd-bar [data-diff="hard"]'); await wait(p, 600); const h = await p.$('#hd-help [data-hd-ok]'); if (h) await h.click(); } },
  { id: 'shop', box: ['.s2-grid [data-cell]:first-child', '.s2-grid [data-cell]:nth-child(4)', '.s2-grid [data-cell]:last-child'], minW: 480, ring: ['.s2-grid [data-cell]:first-child', '.s2-grid [data-cell]:nth-child(4)', '.s2-grid [data-cell]:last-child'],
    go: async p => { await p.click('.vb[data-bld="shop"]'); await p.waitForSelector('[data-tab="title"]'); await p.click('[data-tab="title"]'); } },
  { id: 'lock', box: ['[data-lock]', '[data-pin]'], minW: 560, ring: ['[data-lock]', '[data-pin]'],
    go: async p => { await p.click('.vb[data-bld="board"]'); await p.waitForSelector('.qs[data-q]:not(.lock)'); await p.click('.qs[data-q]:not(.lock)'); await wait(p, 400); await p.click('[data-go], [data-hunt], [data-act="hunt"]'); await p.waitForSelector('[data-lock]'); await p.click('[data-lock]'); } }
];

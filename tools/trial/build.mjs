/* 為什麼有這個檔：老師要在推正式版之前先玩到開發中的內容。把整個遊戲打包成一個網頁，配假資料庫與「全開測試存檔」，
   不連 Firebase、不影響學生。用法：node tools/trial/build.mjs <輸出.html> [esbuild 套件路徑]
   esbuild 不列進專案相依（專案是零建置）：先在暫存區 npm i esbuild，再把 node_modules/esbuild 的路徑傳進來。 */
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'; import { fileURLToPath, pathToFileURL } from 'node:url';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../..'), at = p => path.join(ROOT, p), read = p => fs.readFileSync(at(p), 'utf8');
const [out, esb = 'esbuild'] = process.argv.slice(2), require = createRequire(import.meta.url), esbuild = require(esb);
const { fullOpenSave, seedDocs } = require('../browser-test/fixtures/full-open.js');
const { ALL_STAGES } = await import(pathToFileURL(at('config/sandbox.js')).href);
const base = { bundle: true, write: false, target: 'es2022', charset: 'utf8', legalComments: 'none', minifyWhitespace: true, logLevel: 'error' };
const worker = (await esbuild.build({ ...base, entryPoints: [at('art/hd/village-walk-worker.js')], format: 'esm' })).outputFiles[0].text;
const swap = (s, a, b) => { if (!s.includes(a)) throw new Error('原始碼變了，找不到：' + a); return s.replace(a, () => b); };
const plugin = { name: 'trial', setup(b) {
  b.onResolve({ filter: /^https:\/\/www\.gstatic\.com\/firebasejs/ }, a => ({ path: at('tools/browser-test/mock/' + (a.path.includes('auth') ? 'auth' : a.path.includes('firestore') ? 'fs' : 'app') + '.js') }));
  b.onLoad({ filter: /config[\\/]flags\.js$/ }, () => ({ contents: swap(read('config/flags.js'), "location.hostname === 'localhost'", 'true') }));   // 試玩頁不在 localhost，段號覆寫要放行
  b.onLoad({ filter: /config[\\/]firebase\.js$/ }, () => ({ contents: read('config/firebase.js').replace(/(\w+):\s*"[^"]*"/g, '$1: "trial"') }));   // 試玩頁用假資料庫，不帶正式專案設定
  b.onLoad({ filter: /village-walk\.js$/ }, () => ({ contents: swap(read('art/hd/village-walk.js'), "new URL('./village-walk-worker.js', import.meta.url)", `URL.createObjectURL(new Blob([${JSON.stringify(worker)}], { type: 'text/javascript' }))`) }));
} };
const js = (await esbuild.build({ ...base, entryPoints: [at('app/main.js')], format: 'esm', plugins: [plugin] })).outputFiles[0].text;
const nw = await fullOpenSave({ nw: { zone: { grass: 5, forest: 5, coast: 5 } } });
nw.quest.done = nw.quest.done.filter(id => !id.startsWith('5-')); ['crab', 'mudskipper', 'gull', 'turtle', 'mantis'].forEach(k => { delete nw.dex[k]; });   // 主線第 5 章從頭玩
/* 預設穿綠裝（貼近剛到海岸的學生），才試得出難度；好裝備留在背包可以自己換 */
const slotOf = Object.fromEntries(Object.entries(nw.eq).map(([slot, id]) => [slot, id && nw.gear.find(g => g.id === id)]));
const { gearDef } = await import(pathToFileURL(at('core/gear/items.js')).href);
for (const slot of Object.keys(slotOf)) { const g = nw.gear.filter(x => x.c === 'green' && gearDef(x.k).slot === slot).sort((a, b) => a.p - b.p)[0]; if (g) { nw.eq[slot] = g.id; g.p = 3; g.lv = 10; } }
const safe = s => s.replace(/<\/(script)/gi, '<\\/$1').replace(/<!--/g, '<\\!--');
const boot = `try{localStorage.clear();sessionStorage.clear();localStorage.setItem('mg_nw_fast','1')}catch(e){}
window.__NW_STAGES__=${JSON.stringify(ALL_STAGES.filter(s => s !== '5'))};window.__NW_LVGATE__=false;window.__FS=${JSON.stringify(seedDocs(nw, { events: false, unread: false }))};
window.__BOARD_ROT__=false;window.__NW_NOGIFT__=true;window.__NW_NOINTRO__=true;window.confirm=()=>true;window.alert=()=>{};window.confetti=()=>{};window.html2canvas=async()=>document.createElement('canvas');`;
const login = `(async()=>{const $=i=>document.getElementById(i),w=ms=>new Promise(r=>setTimeout(r,ms)),set=(i,v)=>{const e=$(i);e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))};
for(let i=0;i<60&&!$('in-grade');i++)await w(100);await w(900);set('in-grade','五年級');await w(100);set('in-class','3班');set('in-seat','5');await w(900);$('btn-enter').click();await w(1000);$('nw-door').click()})()`;
let html = read('index.html');
html = html.replace(/<!-- importmap:start -->[\s\S]*?<!-- importmap:end -->/, '').replace(/<link rel="stylesheet" href="(assets\/\w+\.css)[^"]*">/g, (_, f) => `<style>${read(f)}</style>`);
html = html.replace(/<title>[^<]*<\/title>/, () => `<title>打字勇者海岸試玩</title>\n<meta name="claude:search" content="打字勇者珊瑚海岸的試玩頁：像素風打字冒險遊戲，選海岸魔物、打字攻擊、換線躲浪潮。用假資料，重新整理就重來。">\n<script>${safe(boot)}</script>`);
html = html.replace(/<script type="module" src="\.\/app\/main\.js[^"]*"><\/script>/, () => `<script type="module">${safe(js)}</script>\n<script type="module">${login}</script>`);
if (/src="\.\/app\/main/.test(html)) throw new Error('入口沒換到');
fs.writeFileSync(out, html); console.log(out, Math.round(html.length / 1024) + ' KB');
process.exit(0);
